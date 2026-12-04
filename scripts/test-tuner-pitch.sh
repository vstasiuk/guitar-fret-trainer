#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
{
  echo 'import Foundation'
  sed -n '/^func detectPitch/,/^}/p' modules/guitar-tuner/ios/GuitarTunerModule.swift
  cat <<'SWIFT'
for rate in [44100.0, 48000.0] {
  for frequency in [82.4069, 110, 146.832, 196, 246.942, 329.628] {
    let samples = (0..<4096).map { i -> Float in
      let phase = 2 * Double.pi * frequency * Double(i) / rate
      return Float(0.2 * sin(phase) + 0.1 * sin(2 * phase) + 0.05 * sin(3 * phase))
    }
    let measured = detectPitch(samples, rate: rate)
    precondition(abs(1200 * log2(measured / frequency)) < 3, "Incorrect pitch")
    print(rate, frequency, measured)
  }
  precondition(detectPitch(Array(repeating: 0, count: 4096), rate: rate) == 0)
}
SWIFT
} > "$work/main.swift"
swift -module-cache-path "$work/cache" "$work/main.swift"
