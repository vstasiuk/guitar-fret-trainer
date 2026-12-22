import AVFoundation
import ExpoModulesCore

private let sampleRate = 48000.0
private let chunkFrames = 480
private let lookaheadFrames = 3840

private struct Rhythm: Equatable {
  let meter: String
  let divisions: Int
  let accent: Bool
  let exercise: Int

  var beats: Int {
    switch meter {
    case "2/4", "6/8": return 2
    case "3/4": return 3
    default: return 4
    }
  }
}

private struct Beat {
  let frame: Int64
  let index: Int
  let subdivision: Int
  let bar: Int
  let rhythm: Rhythm

  var event: [String: Any] {
    ["beat": index, "subdivision": subdivision, "bar": bar, "meter": rhythm.meter,
     "divisions": rhythm.divisions, "accent": rhythm.accent, "exercise": rhythm.exercise]
  }
}

private final class Playback {
  let engine = AVAudioEngine()
  let player = AVAudioPlayerNode()
  var timer: DispatchSourceTimer?
  private var step: Double
  private var requestedStep: Double
  var requested: Rhythm
  private var rhythm: Rhythm
  // Keep the fractional beat when BPM changes. Latch the rhythm on primary clicks.
  private var phase = 1.0
  private var beat = -1
  private var subdivision = -1
  private var bar = 0
  private var click = 0
  private var clickOffset = 1200
  private var events: [Beat] = []
  private(set) var written: Int64 = 0

  private static let clicks = [(750.0, 0.40), (1100.0, 0.65), (1760.0, 0.95)].map { hz, volume in
    (0..<1200).map { i -> Float in
      let frame = Double(i)
      let envelope = min(1, frame / 48) * exp(-frame / (sampleRate * 0.006))
      return Float(volume * envelope * sin(2 * Double.pi * hz * frame / sampleRate))
    }
  }

  init(bpm: Int, rhythm: Rhythm) {
    let step = Double(bpm) / (sampleRate * 60)
    self.step = step
    self.requestedStep = step
    self.requested = rhythm
    self.rhythm = rhythm
  }

  func update(bpm: Int, rhythm: Rhythm, onBeat: Bool) {
    requestedStep = Double(bpm) / (sampleRate * 60)
    requested = rhythm
    if !onBeat { step = requestedStep }
  }

  func fill(format: AVAudioFormat, through target: Int64) throws {
    while written < target {
      guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(chunkFrames)),
            let samples = buffer.floatChannelData?[0] else { throw NSError(domain: "Metronome", code: 2) }
      buffer.frameLength = AVAudioFrameCount(chunkFrames)
      for offset in 0..<chunkFrames {
        if phase >= 1 {
          phase -= 1
          step = requestedStep
          let newExercise = requested.exercise >= 0 && requested.exercise != rhythm.exercise
          if beat < 0 || newExercise {
            beat = 0
            bar = 0
          } else if requested.meter != rhythm.meter || beat + 1 == rhythm.beats {
            beat = 0
            bar += 1
          } else {
            beat += 1
          }
          rhythm = requested
          subdivision = -1
        }
        let tick = Int(phase * Double(rhythm.divisions))
        if tick != subdivision {
          subdivision = tick
          click = tick > 0 ? 0 : (rhythm.accent && beat == 0 ? 2 : 1)
          clickOffset = 0
          events.append(Beat(frame: written + Int64(offset), index: beat, subdivision: tick, bar: bar, rhythm: rhythm))
        }
        samples[offset] = clickOffset < 1200 ? Self.clicks[click][clickOffset] : 0
        if clickOffset < 1200 { clickOffset += 1 }
        phase += step
      }
      player.scheduleBuffer(buffer, completionHandler: nil)
      written += Int64(chunkFrames)
    }
  }

  func latestBeat(at frame: Int64) -> Beat? {
    let count = events.firstIndex { $0.frame > frame } ?? events.count
    guard count > 0 else { return nil }
    let latest = events[count - 1]
    events.removeFirst(count)
    return latest
  }
}

public final class MetronomeModule: Module {
  private var playback: Playback?
  private var sessionConfigured = false
  private let audioQueue = DispatchQueue(label: "guitar.metronome.audio", qos: .userInitiated)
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

  public func definition() -> ModuleDefinition {
    Name("Metronome")
    Events("onBeat", "onPlaybackError")
    AsyncFunction("startLive") { (bpm: Int, meter: String, divisions: Int, accent: Bool, exercise: Int) in
      let rhythm = try self.validate(bpm, meter, divisions, accent, exercise)
      self.stop()
      let session = AVAudioSession.sharedInstance()
      do {
        try session.setCategory(.playback, options: [.mixWithOthers])
        self.sessionConfigured = true
        try session.setActive(true)
        guard let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1) else {
          throw NSError(domain: "Metronome", code: 2)
        }
        let playback = Playback(bpm: bpm, rhythm: rhythm)
        playback.engine.attach(playback.player)
        self.playback = playback
        playback.engine.connect(playback.player, to: playback.engine.mainMixerNode, format: format)
        try playback.engine.start()
        try playback.fill(format: format, through: Int64(lookaheadFrames))
        playback.player.play()

        let run = UUID()
        self.setRun(run)
        let timer = DispatchSource.makeTimerSource(queue: self.audioQueue)
        timer.schedule(deadline: .now(), repeating: .milliseconds(8), leeway: .milliseconds(2))
        timer.setEventHandler { [weak self = self, weak playback] in
          guard let self, let playback, self.playback === playback,
                let nodeTime = playback.player.lastRenderTime,
                let time = playback.player.playerTime(forNodeTime: nodeTime) else { return }
          let frame = max(0, time.sampleTime)
          do {
            try playback.fill(format: format, through: frame + Int64(lookaheadFrames))
          } catch {
            self.stop(invalidateRun: false)
            DispatchQueue.main.async { [weak self] in
              guard let self, self.isCurrent(run) else { return }
              self.sendEvent("onPlaybackError", [:])
            }
            return
          }
          if let beat = playback.latestBeat(at: frame) {
            DispatchQueue.main.async { [weak self] in
              guard let self, self.isCurrent(run) else { return }
              self.sendEvent("onBeat", beat.event)
            }
          }
        }
        playback.timer = timer
        timer.resume()
      } catch {
        self.stop()
        throw error
      }
    }.runOnQueue(audioQueue)
    AsyncFunction("update") { (bpm: Int, meter: String, divisions: Int, accent: Bool, exercise: Int, onBeat: Bool) in
      let rhythm = try self.validate(bpm, meter, divisions, accent, exercise)
      self.playback?.update(bpm: bpm, rhythm: rhythm, onBeat: onBeat)
    }.runOnQueue(audioQueue)
    AsyncFunction("stop") { self.stop() }.runOnQueue(audioQueue)
    OnDestroy { self.audioQueue.async { self.stop() } }
  }

  private func validate(_ bpm: Int, _ meter: String, _ divisions: Int, _ accent: Bool, _ exercise: Int) throws -> Rhythm {
    guard (10...500).contains(bpm), ["2/4", "3/4", "4/4", "6/8"].contains(meter), (1...4).contains(divisions) else {
      throw NSError(domain: "Metronome", code: 1)
    }
    return Rhythm(meter: meter, divisions: divisions, accent: accent, exercise: exercise)
  }

  private func stop(invalidateRun: Bool = true) {
    if invalidateRun { setRun(nil) }
    playback?.timer?.cancel()
    playback?.player.stop()
    playback?.engine.stop()
    playback = nil
    if sessionConfigured {
      sessionConfigured = false
      try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
  }
}
