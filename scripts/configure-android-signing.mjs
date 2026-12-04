import { readFileSync, writeFileSync } from 'node:fs';
const path = new URL('../android/app/build.gradle', import.meta.url);
let source = readFileSync(path, 'utf8');
if (!source.includes('// Guitar Note Quest upload signing')) {
  const signing = '    signingConfigs {';
  const release = '            signingConfig signingConfigs.debug';
  const releaseIndex = source.indexOf('        release {');
  if (!source.includes(signing) || releaseIndex < 0 || !source.slice(releaseIndex).includes(release)) {
    throw new Error('Unexpected Expo Gradle template. Review release signing configuration.');
  }
  source = source.replace(signing, `    // Guitar Note Quest upload signing
    signingConfigs {
        upload {
            if (System.getenv('GNQ_KEYSTORE')) {
                storeFile file(System.getenv('GNQ_KEYSTORE'))
                storePassword System.getenv('GNQ_STORE_PASSWORD')
                keyAlias System.getenv('GNQ_KEY_ALIAS')
                keyPassword System.getenv('GNQ_KEY_PASSWORD')
            }
        }`);
  const index = source.indexOf('        release {');
  source = source.slice(0, index) + source.slice(index).replace(release,
    "            signingConfig = System.getenv('GNQ_KEYSTORE') ? signingConfigs.upload : signingConfigs.debug");
  writeFileSync(path, source);
}
