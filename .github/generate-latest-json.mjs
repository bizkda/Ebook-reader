// Builds the Tauri updater manifest (latest.json) from the signed release
// artifacts downloaded into <distDir>. Run from the GitHub release job.
//
// Usage: RELEASE_TAG=v1.2.3 node .github/generate-latest-json.mjs dist
import fs from 'node:fs';
import path from 'node:path';

const distDir = process.argv[2] ?? 'dist';
const repo = process.env.GITHUB_REPOSITORY ?? 'bizkda/Ebook-reader';
const tag = process.env.RELEASE_TAG ?? process.env.GITHUB_REF_NAME;

if (!tag) {
  throw new Error('RELEASE_TAG (or GITHUB_REF_NAME) is required');
}

const version = tag.replace(/^v/i, '');
const entries = fs
  .readdirSync(distDir)
  .filter((name) => fs.statSync(path.join(distDir, name)).isFile());

const assetUrl = (name) =>
  `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(name)}`;

function signedAsset(predicate, label) {
  const name = entries.find(predicate);
  if (!name) {
    console.warn(`[latest.json] no ${label} artifact found, skipping`);
    return null;
  }
  const sigName = `${name}.sig`;
  if (!entries.includes(sigName)) {
    throw new Error(`Missing signature for ${name} (expected ${sigName})`);
  }
  const signature = fs
    .readFileSync(path.join(distDir, sigName), 'utf8')
    .trim();
  return { url: assetUrl(name), signature };
}

const linuxAppImage = signedAsset(
  (name) => name.endsWith('.AppImage'),
  'Linux AppImage',
);
const linuxDeb = signedAsset((name) => name.endsWith('.deb'), 'Linux deb');
const linuxRpm = signedAsset((name) => name.endsWith('.rpm'), 'Linux RPM');
const windowsNsis = signedAsset(
  (name) => /-setup\.exe$/i.test(name) || name.endsWith('.exe'),
  'Windows NSIS',
);
const windowsMsi = signedAsset((name) => name.endsWith('.msi'), 'Windows MSI');
const macos = signedAsset(
  (name) => name.endsWith('.app.tar.gz'),
  'macOS app archive',
);

// The updater looks up `{os}-{arch}-{bundle}` first, then falls back to
// `{os}-{arch}`. Providing explicit per-bundle entries lets .deb/.rpm/MSI
// installs download the matching package type; the fallback stays AppImage
// on Linux and NSIS on Windows.
const platforms = {};
if (linuxAppImage) {
  platforms['linux-x86_64'] = linuxAppImage;
  platforms['linux-x86_64-appimage'] = linuxAppImage;
}
if (linuxDeb) platforms['linux-x86_64-deb'] = linuxDeb;
if (linuxRpm) platforms['linux-x86_64-rpm'] = linuxRpm;
if (windowsNsis) {
  platforms['windows-x86_64'] = windowsNsis;
  platforms['windows-x86_64-nsis'] = windowsNsis;
}
if (windowsMsi) platforms['windows-x86_64-msi'] = windowsMsi;
if (macos) {
  // The macOS build is universal, so both architectures use the same bundle.
  platforms['darwin-x86_64'] = macos;
  platforms['darwin-aarch64'] = macos;
  platforms['darwin-x86_64-app'] = macos;
  platforms['darwin-aarch64-app'] = macos;
}

if (Object.keys(platforms).length === 0) {
  throw new Error('No updater artifacts found to build latest.json');
}

const manifest = {
  version,
  notes: process.env.RELEASE_NOTES ?? 'See the release notes on GitHub.',
  pub_date: new Date().toISOString(),
  platforms,
};

const outPath = path.join(distDir, 'latest.json');
fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `[latest.json] wrote ${outPath} for v${version}:`,
  Object.keys(platforms).join(', '),
);
