Pod::Spec.new do |s|
  s.name = 'GuitarAudio'
  s.version = '1.0.0'
  s.summary = 'Local guitar note playback for Guitar Note Quest'
  s.homepage = 'https://expo.dev'
  s.license = { :type => 'UNLICENSED' }
  s.author = 'Guitar Note Quest'
  s.platform = :ios, '16.4'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = 'ios/*.swift'
  s.resource_bundles = { 'GuitarAudioSamples' => ['samples/*.wav'] }
  s.swift_version = '5.9'
end
