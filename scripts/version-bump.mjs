import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function bumpVersion(pkg, app, kind = 'patch') {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(pkg.version);
  if (!match) throw new Error('Expected a stable major.minor.patch version.');
  if (!['patch', 'minor', 'major'].includes(kind)) throw new Error('Usage: pnpm version:bump [patch|minor|major]');
  const parts = match.slice(1).map(Number);
  const index = ['major', 'minor', 'patch'].indexOf(kind);
  parts[index]++;
  for (let i = index + 1; i < 3; i++) parts[i] = 0;
  const android = app.expo.android.versionCode;
  const iosRaw = app.expo.ios.buildNumber;
  const ios = Number(iosRaw);
  if (!parts.every(Number.isSafeInteger) || !Number.isSafeInteger(android) || android < 1 || android >= 2100000000 ||
      typeof iosRaw !== 'string' || !/^[1-9]\d*$/.test(iosRaw) || !Number.isSafeInteger(ios + 1)) {
    throw new Error('Invalid version or build number.');
  }
  const version = parts.join('.');
  return {
    pkg: { ...pkg, version },
    app: { ...app, expo: { ...app.expo,
      ...(app.expo.version !== undefined ? { version } : {}),
      android: { ...app.expo.android, versionCode: android + 1 },
      ios: { ...app.expo.ios, buildNumber: String(ios + 1) }
    } }
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length > 3) throw new Error('Usage: pnpm version:bump [patch|minor|major]');
    const pkgPath = new URL('../package.json', import.meta.url);
    const appPath = new URL('../app.json', import.meta.url);
    const pkgText = readFileSync(pkgPath, 'utf8');
    const appText = readFileSync(appPath, 'utf8');
    const { pkg, app } = bumpVersion(JSON.parse(pkgText), JSON.parse(appText), process.argv[2]);
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
    try {
      writeFileSync(appPath, JSON.stringify(app, null, 2) + '\n');
    } catch (error) {
      writeFileSync(pkgPath, pkgText);
      throw error;
    }
    console.log(`Version: ${pkg.version} | Android: ${app.expo.android.versionCode} | iOS: ${app.expo.ios.buildNumber}`);
    console.log('Review and commit changes before building.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
