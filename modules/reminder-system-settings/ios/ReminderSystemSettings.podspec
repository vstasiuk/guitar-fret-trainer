Pod::Spec.new do |s|
  s.name = 'ReminderSystemSettings'
  s.version = '1.0.0'
  s.summary = 'Open the app notification settings'
  s.homepage = 'https://expo.dev'
  s.license = { :type => 'UNLICENSED' }
  s.author = 'Guitar Note Quest'
  s.platform = :ios, '16.4'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
  s.swift_version = '5.9'
end
