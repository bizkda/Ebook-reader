import { fetch } from '@tauri-apps/plugin-http';
import { openUrl } from '@tauri-apps/plugin-opener';
import { getVersion } from '@tauri-apps/api/app';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { invoke } from '@tauri-apps/api/core';

// TODO: fill in your repo details
const REPO_OWNER = 'bizkda';
const REPO_NAME = 'Ebook-reader';
const RELEASES_API = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`;

const isAndroid = /Android/i.test(navigator.userAgent);
const isLinux = /Linux/i.test(navigator.userAgent) && !isAndroid;

// Channels reported by the Rust `get_install_channel` command. A "source"
// build (install.sh / --no-bundle) has no installer package the updater can
// replace, so it gets manual update instructions instead of an Update button.
const CHANNEL_HINTS: Record<string, string> = {
  source: isLinux
    ? 'To update, pull the latest changes and re-run ./install.sh.'
    : 'To update, download the latest release or rebuild from source.',
};

// The desktop updater keeps a resource handle on the Rust side until the
// update is installed (or closed), so remember the update found during the
// check and reuse it when the user clicks "Update".
let pendingDesktopUpdate: Update | null = null;

export interface UpdateInfo {
  available: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes?: string;
  apkUrl?: string;
  /** Whether this build can install the update from inside the app. */
  canInstall: boolean;
  /** Shown instead of the Update button when the update must be applied manually. */
  manualUpdateHint?: string;
}

export interface UpdateProgress {
  downloaded: number;
  total?: number;
}

interface GitHubAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name: string;
  name: string;
  body: string;
  assets: GitHubAsset[];
}

/**
 * Compares two semver-like version strings (tolerates a leading "v" and
 * pre-release suffixes like "-beta.1", which are ignored for comparison).
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
function compareVersions(a: string, b: string): number {
  const clean = (v: string) => v.replace(/^v/i, '').split('-')[0];
  const pa = clean(a).split('.').map(Number);
  const pb = clean(b).split('.').map(Number);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na > nb ? 1 : -1;
  }
  return 0;
}

async function checkAndroidUpdate(): Promise<UpdateInfo> {
  const currentVersion = await getVersion();

  const response = await fetch(RELEASES_API, {
    method: 'GET',
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (!response.ok) {
    throw new Error(`GitHub API returned ${response.status}`);
  }

  const release: GitHubRelease = await response.json();
  const latestVersion = release.tag_name;
  const apkAsset = release.assets.find((a) =>
    a.name.toLowerCase().endsWith('.apk'),
  );

  return {
    available: compareVersions(latestVersion, currentVersion) > 0,
    currentVersion,
    latestVersion,
    releaseNotes: release.body,
    apkUrl: apkAsset?.browser_download_url,
    canInstall: !!apkAsset,
  };
}

async function checkDesktopUpdate(): Promise<UpdateInfo> {
  const currentVersion = await getVersion();
  const channel = await invoke<string>('get_install_channel');
  const manualUpdateHint = CHANNEL_HINTS[channel];
  const canInstall = !manualUpdateHint;

  // Close any update handle left over from a previous check.
  if (pendingDesktopUpdate) {
    await pendingDesktopUpdate.close().catch(() => {});
    pendingDesktopUpdate = null;
  }

  const update = await check();
  if (!update) {
    return {
      available: false,
      currentVersion,
      latestVersion: currentVersion,
      canInstall,
      manualUpdateHint,
    };
  }

  if (canInstall) {
    pendingDesktopUpdate = update;
  } else {
    // Nothing will be installed from this handle; release the Rust resource.
    await update.close().catch(() => {});
  }

  return {
    available: true,
    currentVersion,
    latestVersion: update.version,
    releaseNotes: update.body ?? undefined,
    canInstall,
    manualUpdateHint,
  };
}

/**
 * Checks for a newer release. On desktop this uses the Tauri updater plugin
 * (against the signed latest.json manifest). On Android it falls back to the
 * GitHub API and looks for an APK asset.
 */
export async function checkForUpdate(): Promise<UpdateInfo> {
  return isAndroid ? checkAndroidUpdate() : checkDesktopUpdate();
}

/**
 * Downloads and installs a desktop update, then relaunches the app.
 * On Android, opens the APK download URL in the system browser.
 */
export async function installUpdate(
  info: UpdateInfo,
  onProgress?: (progress: UpdateProgress) => void,
): Promise<void> {
  if (isAndroid) {
    if (!info.apkUrl) throw new Error('No APK asset in the latest release');
    await openUrl(info.apkUrl);
    return;
  }

  const update = pendingDesktopUpdate;
  if (!update) throw new Error('No update available to install');

  let downloaded = 0;
  let total: number | undefined;

  await update.downloadAndInstall((event) => {
    switch (event.event) {
      case 'Started':
        total = event.data.contentLength;
        onProgress?.({ downloaded, total });
        break;
      case 'Progress':
        downloaded += event.data.chunkLength;
        onProgress?.({ downloaded, total });
        break;
      case 'Finished':
        onProgress?.({ downloaded: total ?? downloaded, total });
        break;
    }
  });

  pendingDesktopUpdate = null;
  await relaunch();
}

/**
 * Legacy helper kept for callers that only need the Android APK flow:
 * opens the APK download URL in the system browser.
 */
export async function downloadUpdate(apkUrl: string): Promise<void> {
  await openUrl(apkUrl);
}
