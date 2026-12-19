const { withPodfile } = require('expo/config-plugins');

const hook = '  post_install do |installer|';
const marker = '# Match the AsyncStorage resource bundle to the app deployment target.';

module.exports = function withAsyncStorageIosResourceTarget(config) {
  return withPodfile(config, (config) => {
    const podfile = config.modResults.contents;
    if (podfile.includes(marker)) return config;
    if (!podfile.includes(hook)) throw new Error('Expo Podfile is missing its CocoaPods post_install hook.');

    config.modResults.contents = podfile.replace(hook, `${hook}
    ${marker}
    app_deployment_target = installer.podfile.target_definitions['GuitarNoteQuest'].platform.deployment_target.to_s
    resource_bundle = installer.pods_project.targets.find { |target| target.name == 'RNCAsyncStorage-RNCAsyncStorage_resources' }
    resource_bundle&.build_configurations&.each do |configuration|
      configuration.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = app_deployment_target
    end`);
    return config;
  });
};
