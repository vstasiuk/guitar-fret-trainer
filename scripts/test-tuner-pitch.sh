#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
{
  echo 'import Foundation'
  sed -n '/^func signalLevel/,/^}/p; /^func detectPitch/,/^}/p' modules/guitar-tuner/ios/GuitarTunerModule.swift
  cat <<'SWIFT'
for rate in [44100.0, 48000.0] {
  for frequency in [82.4069, 110, 146.832, 196, 246.942, 329.628] {
    let samples = (0..<8192).map { i -> Float in
      let phase = 2 * Double.pi * frequency * Double(i) / rate
      return Float(0.2 * sin(phase) + 0.1 * sin(2 * phase) + 0.05 * sin(3 * phase))
    }
    let measured = detectPitch(samples, rate: rate)
    precondition(abs(1200 * log2(measured / frequency)) < 3, "Incorrect pitch")
    print(rate, frequency, measured)
  }
  precondition(detectPitch(Array(repeating: 0, count: 8192), rate: rate) == 0)
  precondition(detectPitch(Array(repeating: 0.02, count: 8192), rate: rate) == 0)
  let quiet = (0..<8192).map { Float(0.002 * sin(2 * Double.pi * 82.4069 * Double($0) / rate)) }
  precondition(abs(1200 * log2(detectPitch(quiet, rate: rate) / 82.4069)) < 3)
  for fundamental in [82.4069, 110.0] {
    for harmonic in [2.0, 3.0] {
      let strongOvertones = (0..<8192).map { i -> Float in
        let phase = 2 * Double.pi * fundamental * Double(i) / rate
        let noise = Double((i * 7919) % 997) / 997 - 0.5
        return Float(0.035 * sin(phase) + 0.24 * sin(harmonic * phase) + 0.008 * noise)
      }
      for target in [0.0, fundamental] {
        let measured = detectPitch(strongOvertones, rate: rate, targetHz: target)
        print("Harmonic", harmonic, "fundamental", fundamental, "target", target, "measured", measured)
        precondition(abs(1200 * log2(measured / fundamental)) < 5, "Octave error")
      }
    }
  }
  let pureUpper = (0..<8192).map { Float(0.2 * sin(2 * Double.pi * 329.628 * Double($0) / rate)) }
  precondition(abs(1200 * log2(detectPitch(pureUpper, rate: rate) / 329.628)) < 3)
  precondition(abs(1200 * log2(detectPitch(pureUpper, rate: rate, targetHz: 82.4069) / 329.628)) < 3)
}
struct GuitarFrame: Decodable { let midi: Int; let rate: Double; let samples: [Float] }
let frames = try JSONDecoder().decode([GuitarFrame].self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
for frame in frames {
  let expected = 440 * pow(2.0, Double(frame.midi - 69) / 12)
  for scale: Float in [1, 0.03] {
    let measured = detectPitch(frame.samples.map {$0 * scale}, rate: frame.rate)
    let cents = 1200 * log2(measured / expected)
    print("WAV MIDI", frame.midi, "scale", scale, "Hz", measured, "cents", cents)
    precondition(abs(cents) < 12, "Incorrect guitar sample pitch midi=\(frame.midi) scale=\(scale) measured=\(measured)")
  }
}
SWIFT
} > "$work/main.swift"
python3 - "$work/frames.json" <<'PYTHON'
import json, struct, sys, wave
frames = []
for midi in (40, 45, 50, 55, 59, 64):
    with wave.open(f'modules/guitar-audio/samples/guitar_{midi}.wav', 'rb') as audio:
        assert audio.getnchannels() == 1 and audio.getsampwidth() == 2
        rate = audio.getframerate()
        audio.setpos(int(rate * .04))
        raw = audio.readframes(4096)
        samples = [x / 32768 for x in struct.unpack('<' + 'h' * (len(raw)//2), raw)]
        # Linear interpolation to match the microphone frame size and sample rate.
        upsampled = [v for a,b in zip(samples, samples[1:]) for v in (a, (a+b)/2)] + [samples[-1]]*2
        frames.append(dict(midi=midi, rate=rate*2, samples=upsampled))
with open(sys.argv[1], 'w') as output:
    json.dump(frames, output)
PYTHON
swift -module-cache-path "$work/cache" "$work/main.swift" "$work/frames.json"
