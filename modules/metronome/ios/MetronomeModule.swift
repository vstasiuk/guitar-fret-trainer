import AVFoundation
import ExpoModulesCore

private let sampleRate = 48000.0
private let chunkFrames = 480
// Leave a gap even at 500 BPM with four subdivisions (30 ms between clicks).
private let clickFrames = Int(sampleRate * 0.028)
private let releaseFrames = sampleRate * 0.006
private let lookaheadFrames = 3840

private struct Rhythm: Decodable {
  let bpm: Int
  let meter: String
  let divisions: Int
  let sounds: [Int]
  let subdivisionMask: Int
  let exercise: Int

  var isValid: Bool {
    (10...500).contains(bpm) && ["2/4", "3/4", "4/4", "6/8", "5/8", "5/4", "7/8", "7/4"].contains(meter)
      && (1...4).contains(divisions) && sounds.count == max(4, beats) && sounds.allSatisfy { (0...3).contains($0) }
      && (0...14).contains(subdivisionMask)
  }

  func sound(beat: Int, subdivision: Int) -> Int {
    if subdivision == 0 { return sounds[beat] }
    return (subdivisionMask & (1 << subdivision)) == 0 ? 3 : 0
  }

  var beats: Int {
    switch meter {
    case "2/4", "6/8": return 2
    case "3/4": return 3
    case "5/8", "5/4": return 5
    case "7/8", "7/4": return 7
    default: return 4
    }
  }
}

private struct Track: Decodable {
  struct Block: Decodable {
    struct Ramp: Decodable {
      let every: Int
      let step: Int
      let maxBpm: Int
    }

    let rhythm: Rhythm
    let bars: Int
    let ramp: Ramp?

    var isValid: Bool {
      guard rhythm.isValid, (1...Int(Int32.max)).contains(bars) else { return false }
      guard let ramp else { return true }
      return (1...Int(Int32.max)).contains(ramp.every) && (1...500).contains(ramp.step)
        && (rhythm.bpm...500).contains(ramp.maxBpm)
    }

    func bpm(bar: Int) -> Int {
      guard let ramp else { return rhythm.bpm }
      return min(ramp.maxBpm, rhythm.bpm + (bar / ramp.every) * ramp.step)
    }
  }

  let loop: Bool
  let blocks: [Block]

  var isValid: Bool { !blocks.isEmpty && blocks.allSatisfy { $0.isValid } }
}

private struct Beat {
  let frame: Int64
  let index: Int
  let subdivision: Int
  let bar: Int
  let rhythm: Rhythm
  let sound: Int
  let bpm: Int
  let block: Int

  var event: [String: Any] {
    ["beat": index, "subdivision": subdivision, "bar": bar, "meter": rhythm.meter,
     "divisions": rhythm.divisions, "sound": sound, "exercise": rhythm.exercise, "bpm": bpm, "block": block]
  }
}

private final class Playback {
  let engine = AVAudioEngine()
  let player = AVAudioPlayerNode()
  var timer: DispatchSourceTimer?
  private var step: Double
  private let track: Track?
  private var bpm: Int
  private var block = 0
  private(set) var finishFrame: Int64?
  var requested: Rhythm
  private var rhythm: Rhythm
  // Keep the fractional beat when BPM changes. Latch the rhythm on primary clicks.
  private var phase = 1.0
  private var beat = -1
  private var subdivision = -1
  private var bar = 0
  private var click = 0
  private var clickOffset = clickFrames
  private var events: [Beat] = []
  private(set) var written: Int64 = 0

  private static let clicks = [(750.0, 0.54), (1100.0, 0.80), (1760.0, 0.97)].map { hz, volume in
    (0..<clickFrames).map { i -> Float in
      let frame = Double(i)
      let attack = min(1, frame / 48)
      let release = min(1, Double(clickFrames - 1 - i) / releaseFrames)
      let envelope = attack * exp(-frame / (sampleRate * 0.010)) * release
      return Float(volume * envelope * sin(2 * Double.pi * hz * frame / sampleRate))
    }
  }

  init(rhythm: Rhythm, track: Track? = nil) {
    self.track = track
    self.bpm = rhythm.bpm
    let step = Double(rhythm.bpm) / (sampleRate * 60)
    self.step = step
    self.requested = rhythm
    self.rhythm = rhythm
  }

  func update(rhythm: Rhythm, onBeat: Bool) {
    guard track == nil else { return }
    requested = rhythm
    if !onBeat { setTempo(rhythm.bpm) }
  }

  func fill(format: AVAudioFormat, through target: Int64) throws {
    while written < target {
      guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(chunkFrames)),
            let samples = buffer.floatChannelData?[0] else { throw NSError(domain: "Metronome", code: 2) }
      buffer.frameLength = AVAudioFrameCount(chunkFrames)
      for offset in 0..<chunkFrames {
        if finishFrame != nil {
          samples[offset] = 0
          continue
        }
        if phase >= 1 {
          phase -= 1
          if !advanceBeat() {
            finishFrame = written + Int64(offset)
            samples[offset] = 0
            continue
          }
          subdivision = -1
        }
        let tick = Int(phase * Double(rhythm.divisions))
        if tick != subdivision {
          subdivision = tick
          click = rhythm.sound(beat: beat, subdivision: tick)
          clickOffset = click == 3 ? clickFrames : 0
          events.append(Beat(frame: written + Int64(offset), index: beat, subdivision: tick, bar: bar,
                             rhythm: rhythm, sound: click, bpm: bpm, block: track == nil ? -1 : block))
        }
        samples[offset] = clickOffset < clickFrames ? Self.clicks[click][clickOffset] : 0
        if clickOffset < clickFrames { clickOffset += 1 }
        phase += step
      }
      player.scheduleBuffer(buffer, completionHandler: nil)
      written += Int64(chunkFrames)
    }
  }

  private func setTempo(_ value: Int) {
    bpm = value
    step = Double(value) / (sampleRate * 60)
  }

  private func advanceBeat() -> Bool {
    if let track {
      beat += 1
      if beat == rhythm.beats {
        beat = 0
        bar += 1
        if bar == track.blocks[block].bars {
          if block + 1 < track.blocks.count { block += 1 }
          else if track.loop { block = 0 }
          else { return false }
          bar = 0
        }
        let next = track.blocks[block]
        rhythm = next.rhythm
        setTempo(next.bpm(bar: bar))
      }
      return true
    }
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
    setTempo(rhythm.bpm)
    return true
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
    Events("onBeat", "onPlaybackError", "onTrackEnd")
    AsyncFunction("startPattern") { (settings: String) in
      try self.start(rhythm: self.decodeRhythm(settings))
    }.runOnQueue(audioQueue)
    AsyncFunction("startTrack") { (settings: String) in
      let track = try JSONDecoder().decode(Track.self, from: Data(settings.utf8))
      guard track.isValid, let first = track.blocks.first else { throw NSError(domain: "Metronome", code: 1) }
      try self.start(rhythm: first.rhythm, track: track)
    }.runOnQueue(audioQueue)
    AsyncFunction("updatePattern") { (settings: String, onBeat: Bool) in
      let rhythm = try self.decodeRhythm(settings)
      self.playback?.update(rhythm: rhythm, onBeat: onBeat)
    }.runOnQueue(audioQueue)
    AsyncFunction("stop") { self.stop() }.runOnQueue(audioQueue)
    OnDestroy { self.audioQueue.async { self.stop() } }
  }

  private func start(rhythm: Rhythm, track: Track? = nil) throws {
    self.stop()
    let session = AVAudioSession.sharedInstance()
    do {
      try session.setCategory(.playback, options: [.mixWithOthers])
      self.sessionConfigured = true
      try session.setActive(true)
      guard let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1) else {
        throw NSError(domain: "Metronome", code: 2)
      }
      let playback = Playback(rhythm: rhythm, track: track)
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
      timer.setEventHandler { [weak self, weak playback] in
        guard let self, let playback, self.playback === playback,
              let nodeTime = playback.player.lastRenderTime,
              let time = playback.player.playerTime(forNodeTime: nodeTime) else { return }
        let frame = max(0, time.sampleTime)
        if let end = playback.finishFrame, frame >= end {
          self.finish(run: run, event: "onTrackEnd")
          return
        }
        do {
          try playback.fill(format: format, through: frame + Int64(lookaheadFrames))
        } catch {
          self.finish(run: run, event: "onPlaybackError")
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
  }

  private func finish(run: UUID, event: String) {
    stop(invalidateRun: false)
    DispatchQueue.main.async { [weak self] in
      guard let self, self.isCurrent(run) else { return }
      self.sendEvent(event, [:])
    }
  }

  private func decodeRhythm(_ settings: String) throws -> Rhythm {
    let rhythm = try JSONDecoder().decode(Rhythm.self, from: Data(settings.utf8))
    guard rhythm.isValid else { throw NSError(domain: "Metronome", code: 1) }
    return rhythm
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
