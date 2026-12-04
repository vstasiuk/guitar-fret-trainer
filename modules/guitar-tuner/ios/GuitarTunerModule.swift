import AVFoundation
import ExpoModulesCore

public final class GuitarTunerModule: Module {
  private var engine: AVAudioEngine?
  private var tapInstalled = false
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
      self.processing.async { self.targetHz = frequency }
    }.runOnQueue(.main)
    AsyncFunction("start") {
      self.stop()
      let session = AVAudioSession.sharedInstance()
      guard session.recordPermission == .granted else { throw NSError(domain: "GuitarTuner", code: 1) }
      try session.setCategory(.record, mode: .measurement)
      try session.setActive(true)
      let engine = AVAudioEngine()
      self.engine = engine
      let input = engine.inputNode
      let format = input.outputFormat(forBus: 0)
      guard format.sampleRate > 0, format.channelCount > 0 else {
        self.stop()
        throw NSError(domain: "GuitarTuner", code: 2)
      }
      let accumulator = PitchAccumulator()
      input.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self, weak engine] buffer, _ in
        guard let samples = buffer.floatChannelData?[0] else { return }
        let copy = Array(UnsafeBufferPointer(start: samples, count: Int(buffer.frameLength)))
        self?.processing.async {
          accumulator.pending.append(contentsOf: copy)
          while accumulator.pending.count >= 8192 {
            let frame = Array(accumulator.pending.prefix(8192))
            accumulator.pending.removeFirst(2048)
            let pitch = detectPitch(frame, rate: format.sampleRate, targetHz: self?.targetHz ?? 0)
            let level = signalLevel(frame)
            DispatchQueue.main.async { [weak self, weak engine] in
              guard let self, let engine, self.engine === engine else { return }
              self.sendEvent("onPitch", ["frequency": pitch, "level": level])
            }
          }
        }
      }
      self.tapInstalled = true
      do { try engine.start() } catch { self.stop(); throw error }
    }.runOnQueue(.main)
    AsyncFunction("stop") { self.stop() }.runOnQueue(.main)
    OnDestroy { self.stop() }
  }

  private func stop() {
    guard let engine else { return }
    self.engine = nil
    engine.stop()
    if tapInstalled { engine.inputNode.removeTap(onBus: 0) }
    tapInstalled = false
    try? AVAudioSession.sharedInstance().setCategory(.playback)
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
}

func signalLevel(_ samples: [Float]) -> Double {
  let mean = samples.reduce(0.0) { $0 + Double($1) } / Double(samples.count)
  return sqrt(samples.reduce(0.0) { $0 + pow(Double($1) - mean, 2) } / Double(samples.count))
}

func detectPitch(_ samples: [Float], rate: Double, targetHz: Double = 0) -> Double {
  guard signalLevel(samples) >= 0.0005 else { return 0 }
  if rate >= 40000 && samples.count >= 8192 {
    let reduced = stride(from: 0, to: samples.count - 1, by: 2).map { (samples[$0] + samples[$0 + 1]) / 2 }
    return detectPitch(reduced, rate: rate / 2, targetHz: targetHz)
  }
  let minLag = Int(rate / 450)
  let maxLag = Int(rate / 55)
  let window = samples.count - maxLag
  guard minLag > 0, window > 0 else { return 0 }
  var curve = Array(repeating: 0.0, count: maxLag + 1)
  var sum = 0.0
  for lag in 1...maxLag {
    var diff = 0.0
    for i in 0..<window {
      let delta = samples[i] - samples[i + lag]
      diff += Double(delta * delta)
    }
    sum += diff
    curve[lag] = sum > 0 ? diff * Double(lag) / sum : 1
  }
  let candidates = (minLag..<maxLag).filter { curve[$0] < 0.25 && curve[$0] <= curve[$0 - 1] && curve[$0] < curve[$0 + 1] }
  guard let first = candidates.first else { return 0 }
  func spectralPower(_ lag: Int) -> Double {
    let omega = 2 * Double.pi / Double(lag)
    var real = 0.0, imag = 0.0
    for i in samples.indices {
      let weight = 0.5 - 0.5 * cos(2 * Double.pi * Double(i) / Double(samples.count - 1))
      let value = Double(samples[i]) * weight
      real += value * cos(omega * Double(i))
      imag += value * sin(omega * Double(i))
    }
    return real * real + imag * imag
  }
  let firstPower = spectralPower(first)
  func hasFundamental(_ candidate: Int) -> Bool { spectralPower(candidate) >= firstPower * 0.0036 }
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
  return rate / (Double(lag) + correction)
}

private final class PitchAccumulator: @unchecked Sendable { var pending = [Float]() }
