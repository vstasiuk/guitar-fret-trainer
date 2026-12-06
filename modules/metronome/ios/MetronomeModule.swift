import AVFoundation
import ExpoModulesCore

public final class MetronomeModule: Module {
  private var engine: AVAudioEngine?
  private var player: AVAudioPlayerNode?
  private var ticker: DispatchSourceTimer?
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
    Events("onBeat")
    AsyncFunction("start") { (bpm: Int, beats: Int, subdivision: Int, accent: Bool) in
      self.stop()
      guard (30...240).contains(bpm), (2...4).contains(beats), (1...4).contains(subdivision) else {
        throw NSError(domain: "Metronome", code: 1)
      }
      let rate = 48000.0
      let ticks = beats * subdivision
      let frames = Int((rate * 60 * Double(beats) / Double(bpm)).rounded())
      guard let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1),
            let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(frames)),
            let samples = buffer.floatChannelData?[0] else { throw NSError(domain: "Metronome", code: 2) }
      buffer.frameLength = AVAudioFrameCount(frames)
      for i in 0..<frames { samples[i] = 0 }
      for tick in 0..<ticks {
        let start = Int((Double(tick) * Double(frames) / Double(ticks)).rounded())
        let strong = accent && tick == 0
        let primary = tick % subdivision == 0
        let hz = strong ? 1760.0 : primary ? 1100.0 : 750.0
        let volume = strong ? 0.95 : primary ? 0.65 : 0.40
        for i in 0..<min(Int(rate / 40), frames - start) {
          let envelope = min(1, Double(i) / 48) * exp(-Double(i) / (rate * 0.006))
          samples[start+i] = Float(volume * envelope * sin(2 * Double.pi * hz * Double(i) / rate))
        }
      }
      let session = AVAudioSession.sharedInstance()
      do {
        try session.setCategory(.playback, options: [.mixWithOthers])
        self.sessionConfigured = true
        try session.setActive(true)
      } catch {
        self.stop()
        throw error
      }
      let engine = AVAudioEngine()
      let player = AVAudioPlayerNode()
      self.engine = engine
      self.player = player
      engine.attach(player)
      engine.connect(player, to: engine.mainMixerNode, format: format)
      do { try engine.start() } catch { self.stop(); throw error }
      player.scheduleBuffer(buffer, at: nil, options: [.loops])
      player.play()
      let run = UUID()
      self.setRun(run)
      var last: Int64 = -1
      // A dispatch timer runs on the same queue as the player, so it cannot
      // inspect a node while stop() is tearing down its engine.
      let ticker = DispatchSource.makeTimerSource(queue: self.audioQueue)
      ticker.schedule(deadline: .now() + .milliseconds(12), repeating: .milliseconds(12), leeway: .milliseconds(2))
      ticker.setEventHandler { [weak self, weak player] in
        guard let self, let player, self.isCurrent(run), self.player === player,
              let nodeTime = player.lastRenderTime, let time = player.playerTime(forNodeTime: nodeTime) else { return }
        let index = Int64(floor(Double(max(0, time.sampleTime)) * Double(ticks) / Double(frames)))
        if index != last {
          last = index
          let tick = Int(index % Int64(ticks))
          DispatchQueue.main.async { [weak self] in
            guard let self, self.isCurrent(run) else { return }
            self.sendEvent("onBeat", ["beat": tick / subdivision, "subdivision": tick % subdivision, "bar": Int(index / Int64(ticks))])
          }
        }
      }
      self.ticker = ticker
      ticker.resume()
    }.runOnQueue(audioQueue)
    AsyncFunction("stop") { self.stop() }.runOnQueue(audioQueue)
    OnDestroy { self.audioQueue.async { self.stop() } }
  }

  // All player, timer and session state is owned by audioQueue.
  private func stop() {
    setRun(nil)
    ticker?.cancel()
    ticker = nil
    player?.stop()
    engine?.stop()
    player = nil
    engine = nil
    if sessionConfigured {
      sessionConfigured = false
      try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
  }
}
