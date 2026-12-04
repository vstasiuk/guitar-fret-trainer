import AVFoundation
import ExpoModulesCore

public final class MetronomeModule: Module {
  private var engine: AVAudioEngine?
  private var player: AVAudioPlayerNode?
  private var ticker: Timer?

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
        let volume = strong ? 0.65 : primary ? 0.42 : 0.24
        for i in 0..<min(Int(rate / 40), frames - start) {
          let envelope = min(1, Double(i) / 48) * exp(-Double(i) / (rate * 0.006))
          samples[start+i] = Float(volume * envelope * sin(2 * Double.pi * hz * Double(i) / rate))
        }
      }
      let session = AVAudioSession.sharedInstance()
      try session.setCategory(.playback, options: [.mixWithOthers])
      try session.setActive(true)
      let engine = AVAudioEngine()
      let player = AVAudioPlayerNode()
      self.engine = engine
      self.player = player
      engine.attach(player)
      engine.connect(player, to: engine.mainMixerNode, format: format)
      do { try engine.start() } catch { self.stop(); throw error }
      player.scheduleBuffer(buffer, at: nil, options: [.loops])
      player.play()
      var last: Int64 = -1
      self.ticker = Timer.scheduledTimer(withTimeInterval: 0.012, repeats: true) { [weak self, weak player] _ in
        guard let self, let player, self.player === player,
              let nodeTime = player.lastRenderTime, let time = player.playerTime(forNodeTime: nodeTime) else { return }
        let index = Int64(floor(Double(max(0, time.sampleTime)) * Double(ticks) / Double(frames)))
        if index != last {
          last = index
          let tick = Int(index % Int64(ticks))
          self.sendEvent("onBeat", ["beat": tick / subdivision, "subdivision": tick % subdivision, "bar": Int(index / Int64(ticks))])
        }
      }
    }.runOnQueue(.main)
    AsyncFunction("stop") { self.stop() }.runOnQueue(.main)
    OnDestroy { self.stop() }
  }

  private func stop() {
    ticker?.invalidate()
    ticker = nil
    guard let engine else { return }
    player?.stop()
    engine.stop()
    player = nil
    self.engine = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
}
