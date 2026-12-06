Pod::Spec.new do |s|
  s.name = 'FretboardOrientation'
  s.version = '1.0.0'
  s.summary = 'Screen orientation control for Guitar Note Quest'
  s.homepage = 'https://expo.dev'
  s.license = { :type => 'UNLICENSED' }
  s.author = 'Guitar Note Quest'
  s.platform = :ios, '16.4'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = 'ios/*.swift'
  s.swift_version = '5.9'
end
