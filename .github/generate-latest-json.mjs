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

const linux = signedAsset(
  (name) => name.endsWith('.AppImage'),
  'Linux AppImage',
);
const windows = signedAsset(
  (name) => /-setup\.exe$/i.test(name) || name.endsWith('.exe'),
  'Windows NSIS',
);
const macos = signedAsset(
  (name) => name.endsWith('.app.tar.gz'),
  'macOS app archive',
);

const platforms = {};
if (linux) platforms['linux-x86_64'] = linux;
if (windows) platforms['windows-x86_64'] = windows;
if (macos) {
  // The macOS build is universal, so both architectures use the same bundle.
  platforms['darwin-x86_64'] = macos;
  platforms['darwin-aarch64'] = macos;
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
