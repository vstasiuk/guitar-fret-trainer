import console from 'node:console';
import { createHash, randomUUID } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath, pathToFileURL } from 'node:url';

const usage = 'Usage: pnpm version:bump [patch|minor|major]';
const versionParts = ['major', 'minor', 'patch'];

function nextVersion(version, kind) {
  const index = versionParts.indexOf(kind);
  if (index === -1) throw new Error(usage);
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  if (!match) throw new Error('Expected a stable major.minor.patch version.');

  const parts = match.slice(1).map(Number);
  const next = parts.map((part, position) =>
    position < index ? part : position === index ? part + 1 : 0,
  );
  if (!parts.every(Number.isSafeInteger) || !next.every(Number.isSafeInteger)) {
    throw new Error('Invalid version.');
  }
  return next.join('.');
}

function nextBuildNumber(values, limit, platform) {
  const numbers = values.map((value) => {
    if (!/^[1-9]\d*$/.test(String(value))) {
      throw new Error(`Invalid ${platform} build number: ${value}`);
    }
    return Number(value);
  });
  const next = Math.max(...numbers) + 1;
  if (!Number.isSafeInteger(next) || next > limit) {
    throw new Error(`The next ${platform} build number exceeds its limit.`);
  }
  return next;
}

const json = (data) => JSON.stringify(data, null, 2) + '\n';

function readFile(path, optional = false) {
  try {
    return { path, original: readFileSync(path, 'utf8') };
  } catch (error) {
    if (optional && error.code === 'ENOENT') return null;
    throw error;
  }
}

function matches(file, pattern) {
  if (!file) return [];
  const found = [...file.original.matchAll(pattern)];
  if (found.length === 0) {
    throw new Error(`Could not find ${pattern.source} in ${file.path}`);
  }
  return found.map((match) => match[2]);
}

function update(file, ...fields) {
  if (!file) return null;
  let content = file.original;
  for (const [pattern, value] of fields) {
    matches(file, pattern);
    content = content.replace(pattern, (_, prefix, current, suffix) =>
      prefix + (current.startsWith('$(') ? current : value) + suffix,
    );
  }
  return { ...file, content };
}

function writeFile(path, content) {
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temp, content, { flag: 'wx', mode: statSync(path).mode & 0o777 });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

function saveChanges(changes) {
  const written = [];
  try {
    for (const file of changes.filter(Boolean)) {
      if (file.content === file.original) continue;
      if (readFileSync(file.path, 'utf8') !== file.original) {
        throw new Error(`File changed while preparing the version bump: ${file.path}`);
      }
      writeFile(file.path, file.content);
      written.push(file);
    }
  } catch (error) {
    const failed = [];
    for (const file of written.reverse()) {
      try {
        if (readFileSync(file.path, 'utf8') !== file.content) {
          throw new Error('The file was edited after the version bump.');
        }
        writeFile(file.path, file.original);
      } catch {
        failed.push(file.path);
      }
    }
    if (failed.length) {
      throw new Error(`${error.message}\nCheck these files before retrying: ${failed.join(', ')}`);
    }
    throw error;
  }
}

function bumpApp(root, configName, iosName, kind) {
  const read = (name, optional) => readFile(join(root, name), optional);
  const pkg = read('package.json');
  const manifest = JSON.parse(pkg.original);
  const version = nextVersion(manifest.version, kind);
  const config = read(configName);
  const app = configName.endsWith('.json') ? JSON.parse(config.original) : null;
  const plist = read(`ios/${iosName}/Info.plist`, true);
  const project = read(`ios/${iosName}.xcodeproj/project.pbxproj`, true);
  const gradle = read('android/app/build.gradle', true);

  const iosConfigBuild = /^(\s*buildNumber:\s*['"])(\d+)(['"],)/gm;
  const androidConfigBuild = /^(\s*versionCode:\s*)(\d+)(,)/gm;
  const iosProjectBuild = /^(\s*CURRENT_PROJECT_VERSION\s*=\s*)(\d+)(;)/gm;
  const iosProjectVersion = /^(\s*MARKETING_VERSION\s*=\s*)([\d.]+)(;)/gm;
  const iosPlistBuild = /(<key>CFBundleVersion<\/key>\s*<string>)([^<]+)(<\/string>)/g;
  const iosPlistVersion = /(<key>CFBundleShortVersionString<\/key>\s*<string>)([^<]+)(<\/string>)/g;
  const androidBuild = /^(\s*versionCode[ \t]+)(\d+)(\b)/gm;
  const androidVersion = /^(\s*versionName[ \t]+["'])([^"']+)(["'])/gm;

  const ios = nextBuildNumber(
    [
      ...(app ? [app.expo.ios.buildNumber] : matches(config, iosConfigBuild)),
      ...matches(project, iosProjectBuild),
      ...matches(plist, iosPlistBuild).filter((value) => value !== '$(CURRENT_PROJECT_VERSION)'),
    ],
    Number.MAX_SAFE_INTEGER,
    'iOS',
  );
  const android = nextBuildNumber(
    [
      ...(app ? [app.expo.android.versionCode] : matches(config, androidConfigBuild)),
      ...matches(gradle, androidBuild),
    ],
    2_100_000_000,
    'Android',
  );

  if (app) {
    if (app.expo.version !== undefined) app.expo.version = version;
    app.expo.ios.buildNumber = String(ios);
    app.expo.android.versionCode = android;
  }

  saveChanges([
    { ...pkg, content: json({ ...manifest, version }) },
    app
      ? { ...config, content: json(app) }
      : update(config, [iosConfigBuild, ios], [androidConfigBuild, android]),
    update(plist, [iosPlistVersion, version], [iosPlistBuild, ios]),
    update(project, [iosProjectVersion, version], [iosProjectBuild, ios]),
    update(gradle, [androidVersion, version], [androidBuild, android]),
  ]);

  console.log(`Version: ${version} | Local Android: ${android} | Local iOS: ${ios}`);
}

function run(appDirectory, configName, iosName) {
  try {
    const [kind = 'patch', ...extra] = process.argv.slice(2);
    if (extra.length || !versionParts.includes(kind)) throw new Error(usage);
    const root = realpathSync(fileURLToPath(appDirectory));
    const key = createHash('sha256').update(root).digest('hex');
    const lock = join(tmpdir(), `app-version-bump-${key}.lock`);
    try {
      mkdirSync(lock);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      throw new Error(`Another version bump is in progress. Lock: ${lock}`);
    }
    try {
      bumpApp(root, configName, iosName, kind);
    } finally {
      rmdirSync(lock);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

export function bumpVersion(pkg, app, kind = 'patch') {
  const version = nextVersion(pkg.version, kind);
  const ios = app.expo.ios.buildNumber;
  const android = app.expo.android.versionCode;
  if (typeof ios !== 'string' || !Number.isInteger(android)) {
    throw new Error('Invalid build number.');
  }
  return {
    pkg: { ...pkg, version },
    app: {
      ...app,
      expo: {
        ...app.expo,
        ...(app.expo.version !== undefined ? { version } : {}),
        ios: { ...app.expo.ios, buildNumber: String(nextBuildNumber([ios], Number.MAX_SAFE_INTEGER, 'iOS')) },
        android: { ...app.expo.android, versionCode: nextBuildNumber([android], 2_100_000_000, 'Android') },
      },
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(new URL('../', import.meta.url), 'app.json', 'GuitarNoteQuest');
}
