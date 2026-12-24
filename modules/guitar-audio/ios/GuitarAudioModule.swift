import AVFoundation
import ExpoModulesCore

public final class GuitarAudioModule: Module {
  // Keep headroom as more of the bundled samples overlap in a strum.
  private static let strumVolumes: [Float] = [1, 1, 0.77, 0.62, 0.53, 0.45]
  private var player: AVAudioPlayer?
  private var currentPitch: Int?
  private var chordPlayers: [AVAudioPlayer] = []
  private var referenceSession: (category: AVAudioSession.Category, mode: AVAudioSession.Mode, options: AVAudioSession.CategoryOptions)?

  private func stopChord() {
    chordPlayers.forEach { $0.stop() }
    chordPlayers.removeAll()
  }
  // Serialize player state and potentially blocking audio operations off the UI thread.
  private let audioQueue = DispatchQueue(label: "guitar.samples.audio", qos: .userInitiated)

  private lazy var samples: Bundle? = {
    let owner = Bundle(for: GuitarAudioModule.self)
    let url = owner.url(forResource: "GuitarAudioSamples", withExtension: "bundle")
      ?? Bundle.main.url(forResource: "GuitarAudioSamples", withExtension: "bundle")
    return url.flatMap { Bundle(url: $0) }
  }()

  private func playSample(_ pitch: Int) throws {
    stopChord()
    if currentPitch != pitch {
      guard let url = samples?.url(forResource: "guitar_\(pitch)", withExtension: "wav") else {
        throw NSError(domain: "GuitarAudio", code: 2)
      }
      let next = try AVAudioPlayer(contentsOf: url)
      player?.stop()
      player = next
      currentPitch = pitch
    }
    player?.currentTime = 0
    guard player?.play() == true else { throw NSError(domain: "GuitarAudio", code: 3) }
  }

  private func restoreReferenceSession() {
    guard let previous = referenceSession else { return }
    referenceSession = nil
    let session = AVAudioSession.sharedInstance()
    guard session.category == .playback, session.mode == .default,
          session.categoryOptions == .mixWithOthers else { return }
    try? session.setCategory(previous.category, mode: previous.mode, options: previous.options)
  }

  public func definition() -> ModuleDefinition {
    Name("GuitarAudio")

    AsyncFunction("play") { (pitch: Int) in
      guard (36...83).contains(pitch) else { return }
      try self.playSample(pitch)
    }.runOnQueue(audioQueue)

    AsyncFunction("playTuningConfirmation") {
      guard let url = self.samples?.url(forResource: "tuning_confirmation", withExtension: "wav") else {
        throw NSError(domain: "GuitarAudio", code: 2)
      }
      let cue = try AVAudioPlayer(contentsOf: url)
      self.stopChord()
      self.player?.stop()
      self.currentPitch = nil
      self.player = cue
      guard cue.play() else { throw NSError(domain: "GuitarAudio", code: 3) }
    }.runOnQueue(audioQueue)

    AsyncFunction("playReference") { (pitch: Int) in
      guard (36...83).contains(pitch) else { return }
      let session = AVAudioSession.sharedInstance()
      // A deliberately selected lesson example should also play in Silent mode.
      if session.category == .ambient || session.category == .soloAmbient {
        let previous = (session.category, session.mode, session.categoryOptions)
        try session.setCategory(.playback, mode: .default, options: .mixWithOthers)
        self.referenceSession = previous
      }
      do {
        try self.playSample(pitch)
      } catch {
        self.restoreReferenceSession()
        throw error
      }
    }.runOnQueue(audioQueue)

    AsyncFunction("playChord") { (pitches: [Int], arpeggio: Bool) in
      guard !pitches.isEmpty, pitches.count <= 6, pitches.allSatisfy({ (36...83).contains($0) }) else { return }
      self.stopChord()
      self.player?.stop()
      let volume: Float = arpeggio ? 0.95 : Self.strumVolumes[pitches.count - 1]
      self.chordPlayers = try pitches.map { pitch in
        guard let url = self.samples?.url(forResource: "guitar_\(pitch)", withExtension: "wav") else {
          throw NSError(domain: "GuitarAudio", code: 2)
        }
        let voice = try AVAudioPlayer(contentsOf: url)
        voice.volume = volume
        voice.prepareToPlay()
        return voice
      }
      let start = (self.chordPlayers.first?.deviceCurrentTime ?? 0) + 0.04
      for (index, voice) in self.chordPlayers.enumerated() {
        voice.play(atTime: start + Double(index) * (arpeggio ? 0.16 : 0.012))
      }
    }.runOnQueue(audioQueue)

    // Retune the bundled PCM sample by changing its playback sample rate,
    // not AVAudioPlayer.rate (which may preserve pitch).
    AsyncFunction("playCalibrated") { (pitch: Int, a4: Int) in
      guard (36...83).contains(pitch), (415...466).contains(a4),
            let url = self.samples?.url(forResource: "guitar_\(pitch)", withExtension: "wav") else { return }
      self.stopChord()
      var data = try Data(contentsOf: url)
      // Our generated samples use the canonical 44-byte mono PCM WAV header.
      guard data.count >= 44,
            data.prefix(4) == Data("RIFF".utf8),
            data[8..<16] == Data("WAVEfmt ".utf8),
            data[12..<20] == Data([102,109,116,32,16,0,0,0]),
            data[20..<24] == Data([1,0,1,0]),
            data[24..<36] == Data([34,86,0,0,68,172,0,0,2,0,16,0]),
            data[36..<40] == Data("data".utf8) else {
        throw NSError(domain: "GuitarAudio", code: 1)
      }
      let sampleRate = UInt32((22050 * Double(a4) / 440).rounded())
      func writeUInt32(_ value: UInt32, at offset: Int) {
        var little = value.littleEndian
        withUnsafeBytes(of: &little) { data.replaceSubrange(offset..<offset+4, with: $0) }
      }
      writeUInt32(sampleRate, at: 24)
      writeUInt32(sampleRate * 2, at: 28)
      self.player?.stop()
      self.currentPitch = nil
      self.player = try AVAudioPlayer(data: data)
      self.player?.play()
    }.runOnQueue(audioQueue)

    AsyncFunction("stop") {
      self.stopChord()
      self.player?.stop()
      self.restoreReferenceSession()
    }.runOnQueue(audioQueue)
    OnDestroy {
      self.audioQueue.async {
        self.stopChord()
        self.player?.stop()
        self.player = nil
        self.currentPitch = nil
        self.restoreReferenceSession()
      }
    }
  }
}
