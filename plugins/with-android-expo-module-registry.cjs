const fs = require('node:fs/promises');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

// Expo resolves this generated class by its original name at runtime.
const rule = '-keep class expo.modules.ExpoModulesPackageList { public *; }';

module.exports = function withAndroidExpoModuleRegistry(config) {
  return withDangerousMod(config, ['android', async config => {
    const rulesFile = path.join(config.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
    const rules = await fs.readFile(rulesFile, 'utf8');
    if (!rules.includes(rule)) {
      await fs.appendFile(rulesFile, `\n# Preserve the Expo module registry that is loaded by name.\n${rule}\n`);
    }
    return config;
  }]);
};
