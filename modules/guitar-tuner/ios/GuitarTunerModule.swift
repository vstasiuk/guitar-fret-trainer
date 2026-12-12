import AVFoundation
import Accelerate
import ExpoModulesCore

public final class GuitarTunerModule: Module {
  private var engine: AVAudioEngine?
  private var tapInstalled = false
  private var sessionConfigured = false
  private let audioQueue = DispatchQueue(label: "guitar.tuner.audio", qos: .userInitiated)
  // Protect only the event token, never hold the lock across AVFoundation calls.
  private let eventLock = NSLock()
  private var activeRun: UUID?

  private func setRun(_ run: UUID?) {
    eventLock.lock()
    activeRun = run
    eventLock.unlock()
  }

  private func isCurrent(_ run: UUID) -> Bool {
    eventLock.lock()
    defer { eventLock.unlock() }
    return activeRun == run
  }
  private var targetHz = 0.0
  private let processing = DispatchQueue(label: "guitar.tuner.pitch")

  public func definition() -> ModuleDefinition {
    Name("GuitarTuner")
    Events("onPitch")
    AsyncFunction("requestPermission") { (promise: Promise) in
      AVAudioSession.sharedInstance().requestRecordPermission { granted in
        promise.resolve(granted)
      }
    }
    AsyncFunction("setTarget") { (frequency: Double) in
      self.targetHz = frequency
    }.runOnQueue(processing)
    AsyncFunction("start") { try self.start(practice: false) }.runOnQueue(audioQueue)
    AsyncFunction("startPractice") { try self.start(practice: true) }.runOnQueue(audioQueue)
    AsyncFunction("stop") { self.stop() }.runOnQueue(audioQueue)
    OnDestroy { self.audioQueue.async { self.stop() } }
  }

  private func start(practice: Bool) throws {
    self.stop()
    let session = AVAudioSession.sharedInstance()
    guard session.recordPermission == .granted else { throw NSError(domain: "GuitarTuner", code: 1) }
    do {
      try session.setCategory(.record, mode: .measurement)
      self.sessionConfigured = true
      try session.setActive(true)
    } catch {
      self.stop()
      throw error
    }
    let run = UUID()
    self.setRun(run)
    let engine = AVAudioEngine()
    self.engine = engine
    let input = engine.inputNode
    let format = input.outputFormat(forBus: 0)
    guard format.sampleRate > 0, format.channelCount > 0 else {
      self.stop()
      throw NSError(domain: "GuitarTuner", code: 2)
    }
    // Keep the observation duration consistent across microphone routes.
    let windowSize = Int((format.sampleRate * 0.18).rounded())
    let hopSize = Int((format.sampleRate * 0.045).rounded())
    let accumulator = PitchAccumulator()
    input.installTap(onBus: 0, bufferSize: AVAudioFrameCount(hopSize), format: format) { [weak self] buffer, _ in
      guard let samples = buffer.floatChannelData?[0] else { return }
      let copy = Array(UnsafeBufferPointer(start: samples, count: Int(buffer.frameLength)))
      self?.processing.async { [weak self] in
        guard let self, self.isCurrent(run) else { return }
        accumulator.pending.append(contentsOf: copy)
        if accumulator.pending.count >= windowSize {
          // Analyze the most recent samples once per callback; never publish a burst of old readings.
          let frame = Array(accumulator.pending.suffix(windowSize))
          accumulator.pending = Array(frame.suffix(windowSize - hopSize))
          let pitch = detectPitch(frame, rate: format.sampleRate,
                                targetHz: practice ? 0 : self.targetHz, maxFrequency: practice ? 750 : 450)
          let level = signalLevel(frame)
          DispatchQueue.main.async { [weak self] in
            guard let self, self.isCurrent(run) else { return }
            self.sendEvent("onPitch", ["frequency": pitch, "level": level])
          }
        }
      }
    }
    self.tapInstalled = true
    do { try engine.start() } catch { self.stop(); throw error }
  }

  // All engine and session state is owned by audioQueue.
  private func stop() {
    setRun(nil)
    if let engine {
      self.engine = nil
      engine.stop()
      if tapInstalled { engine.inputNode.removeTap(onBus: 0) }
    }
    tapInstalled = false
    if sessionConfigured {
      sessionConfigured = false
      let session = AVAudioSession.sharedInstance()
      try? session.setActive(false, options: .notifyOthersOnDeactivation)
      try? session.setCategory(.playback)
    }
  }
}

func signalLevel(_ samples: [Float]) -> Double {
  let mean = samples.reduce(0.0) { $0 + Double($1) } / Double(samples.count)
  return sqrt(samples.reduce(0.0) { $0 + pow(Double($1) - mean, 2) } / Double(samples.count))
}

func detectPitch(_ samples: [Float], rate: Double, targetHz: Double = 0, maxFrequency: Double = 450) -> Double {
  let level = signalLevel(samples)
  // Low strings can be attenuated by the microphone even in measurement mode.
  guard level >= 0.00015 else { return 0 }
  if rate >= 40000 && samples.count >= 2 {
    let reduced = stride(from: 0, to: samples.count - 1, by: 2).map { (samples[$0] + samples[$0 + 1]) / 2 }
    return detectPitch(reduced, rate: rate / 2, targetHz: targetHz, maxFrequency: maxFrequency)
  }
  let minLag = Int(rate / maxFrequency)
  let maxLag = Int(rate / 55)
  let window = samples.count - maxLag
  guard minLag > 0, window > 0 else { return 0 }
  var curve = Array(repeating: 0.0, count: maxLag + 1)
  var sum = 0.0
  samples.withUnsafeBufferPointer { buffer in
    guard let base = buffer.baseAddress else { return }
    for lag in 1...maxLag {
      var squaredDistance: Float = 0
      vDSP_distancesq(base, 1, base.advanced(by: lag), 1, &squaredDistance, vDSP_Length(window))
      let diff = Double(squaredDistance)
      sum += diff
      curve[lag] = sum > 0 ? diff * Double(lag) / sum : 1
    }
  }
  let candidates = (minLag..<maxLag).filter { curve[$0] < 0.25 && curve[$0] <= curve[$0 - 1] && curve[$0] < curve[$0 + 1] }
  guard let first = candidates.first else { return 0 }
  let weighted = samples.enumerated().map { i, sample in
    Double(sample) * (0.5 - 0.5 * cos(2 * Double.pi * Double(i) / Double(samples.count - 1)))
  }
  func spectralPower(_ lag: Int, harmonic: Int = 1) -> Double {
    let omega = 2 * Double.pi * Double(harmonic) / Double(lag)
    var real = 0.0, imag = 0.0
    for i in weighted.indices {
      real += weighted[i] * cos(omega * Double(i))
      imag += weighted[i] * sin(omega * Double(i))
    }
    return real * real + imag * imag
  }
  let firstPower = spectralPower(first)
  func hasFundamental(_ candidate: Int) -> Bool {
    if spectralPower(candidate) >= firstPower * 0.0036 { return true }
    // A weak fundamental can still be established by consecutive harmonics.
    // In particular, the third harmonic distinguishes a low string from its second harmonic.
    let multiple = Int((Double(candidate) / Double(first)).rounded())
    guard multiple >= 2, multiple <= 4 else { return false }
    let adjacent = multiple + 1
    return spectralPower(candidate, harmonic: adjacent) >= firstPower * 0.01
  }
  var lag = first
  for candidate in candidates.dropFirst() {
    let ratio = Double(candidate) / Double(first)
    let harmonic = ratio.rounded()
    guard harmonic >= 2, abs(ratio - harmonic) <= 0.06 else { continue }
    if curve[candidate] + max(0.008, curve[lag] * 0.15) < curve[lag] && hasFundamental(candidate) { lag = candidate }
  }
  if targetHz > 0 {
    let preferred = candidates.filter {
      abs(1200 * log2(rate / Double($0) / targetHz)) < 250 &&
      curve[$0] <= curve[lag] + 0.025 &&
      ($0 <= lag || (curve[$0] + 0.004 < curve[first] && hasFundamental($0)))
    }.min { abs(log2(rate / Double($0) / targetHz)) < abs(log2(rate / Double($1) / targetHz)) }
    if let preferred { lag = preferred }
  }
  let a = curve[lag - 1], b = curve[lag], c = curve[lag + 1]
  let denom = a - 2 * b + c
  let correction = denom != 0 ? 0.5 * (a - c) / denom : 0
  let frequency = rate / (Double(lag) + correction)
  if level < 0.0005 {
    // Require a clear periodic signal in the bass range before accepting quiet input.
    guard frequency <= 130, curve[lag] < 0.15 else { return 0 }
  }
  return frequency
}

private final class PitchAccumulator: @unchecked Sendable { var pending = [Float]() }
