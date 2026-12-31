# Ebook Reader

A fast, native ebook reader you can launch with one click — built with Tauri.

## Features

- Clean, native reading interface
- Lightweight — built with Tauri (Rust backend + web frontend), not Electron
- Import and read EPUB and PDF files
- **Library tabs** — switch between *My books* and *Discover* (Project Gutenberg)
- **My books** — search your shelf by title/author, track reading progress, and remove books
- **Discover free books** — search Project Gutenberg by title, author, or subject; browse categories; filter by genre; sort by popularity, release date, title, or random; load more results as you browse
- **Download and read from Gutenberg** — tap a cover to download the EPUB and open it straight in the reader
- **Update notifications** — a bottom-right toast alerts you when a new version is available, with Update and dismiss buttons. On desktop, **Update** downloads, verifies and installs the new version in-app and relaunches; on Android it opens the APK download in your browser
- Adjustable zoom and a warmth/brightness slider for comfortable reading
- Light/dark mode toggle
- Cross-platform: Linux, Windows, macOS, and Android

## Screenshots

| My books | Discover Gutenberg |
| --- | --- |
| ![My books tab showing the library](docs/screenshots/library-my-books.png) | ![Discover tab with Gutenberg search, category filters, and sorting](docs/screenshots/library-discover.png) |

| Update notification | Reading view |
| --- | --- |
| ![Bottom-right update notification toast](docs/screenshots/update-notification.png) | ![Reading view with zoom and warmth controls](docs/screenshots/reading-view.png) |

## Installation

### Download (recommended)

Grab the latest release for your platform from the [Releases page](https://github.com/bizkda/Ebook-reader/releases).

- **Linux:** `.deb` (Debian/Ubuntu) or `.rpm` (Fedora/RHEL/openSUSE). Arch/other distros — use the install script below.
- **Windows:** `.msi` or `.exe` (NSIS installer)
- **macOS:** `.dmg`
- **Android:** `.apk` — built locally and attached manually to each release (not yet available via CI or an app store). Download the `.apk` from the Releases page and install it directly on your device. You'll need to allow installs from unknown sources / this browser in your Android settings the first time.

### Linux install script (Arch and other distros)

For distros without `.deb`/`.rpm` support (e.g. Arch, CachyOS), use the included install script — it builds from source and sets Ebook Reader up as a proper desktop app (binary in `/usr/local/bin`, icon, and app launcher entry):

```bash
git clone https://github.com/bizkda/Ebook-reader.git
cd Ebook-reader
./install.sh
```

After that, launch Ebook Reader from your app menu/launcher (rofi, wofi, etc.) or by typing `ebook-reader` in a terminal.

### Build from source (manual)

Prerequisites:

- Node.js (v18+)
- Rust toolchain
- Tauri prerequisites for your OS

```bash
git clone https://github.com/bizkda/Ebook-reader.git
cd Ebook-reader
npm install
npm run tauri build
```

The built app and installers will be in `src-tauri/target/release/` (raw binary) and `src-tauri/target/release/bundle/` (platform installers — `.deb`/`.rpm` on Linux, `.msi`/`.exe` on Windows, `.dmg` on macOS).

**Note:** cross-compiling isn't supported — building on Linux only produces Linux installers, building on Windows only produces Windows installers, and so on. Android builds are currently produced and signed locally (see [Releasing](#releasing-for-maintainers) below) rather than via CI.

## Usage

1. Launch Ebook Reader.
2. In **My books**, search your library, import an EPUB/PDF, or open a book.
3. Switch to **Discover** to search Project Gutenberg, filter by category, and sort results. Tap a cover to download the EPUB and start reading.
4. Read, bookmark, and adjust zoom and warmth from the reader toolbar. Use the back button to return to your library.
5. If a new version is available, an update toast appears in the bottom-right corner; choose **Update** or dismiss it.

## Configuration

Ebook Reader stores its settings at:

```
~/.config/ebook-reader/config.toml
```

## Releasing (for maintainers)

Desktop releases (Linux, Windows, macOS) are built and published automatically via GitHub Actions. To cut a new release:

```bash
git tag v1.0.x
git push origin v1.0.x
```

This triggers `.github/workflows/release.yml`, which builds the desktop installers and updater bundles (signed with the Tauri updater key), generates `latest.json`, and attaches everything to a draft GitHub Release.

**Updater signing secrets:** the CI build needs two repository secrets (Settings → Secrets and variables → Actions):

- `TAURI_SIGNING_PRIVATE_KEY` — the full contents of the private key generated with `npm run tauri signer generate -- -w ~/.tauri/ebook-reader.key` (the corresponding public key is already in `src-tauri/tauri.conf.json`).
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — the key's password, or an empty value if it has none.

Keep the private key backed up: losing it means future releases cannot be delivered as updates to installed apps. In-app updates are verified against the public key and use the `latest.json` manifest from the latest published GitHub Release.

**Platform notes:** Windows, macOS, and Linux AppImage builds update in-app. `.deb`/`.rpm` and `./install.sh` (source) installs on Linux cannot be replaced by the updater, so those users should install the new package or re-run the script. The updater only activates on a published (non-draft, non-prerelease) release whose tag is newer than the installed version.

**Android is not currently built by CI** (the Android CI build fails at the Gradle signing/bundling step). Until that's resolved, the Android `.apk` is built and signed locally with `cargo tauri android build`, then uploaded manually as an extra asset on the same GitHub Release before publishing.

Review the draft (desktop installers + manually-added `.apk`), then publish it manually from the Releases tab.

## Tech stack

- **Frontend:** Vue 3 + TypeScript
- **Backend:** Rust (Tauri)
- **Styling:** Tailwind CSS

## Troubleshooting

- **Android install blocked / "app not installed":** make sure you've enabled installs from unknown sources for the browser or file manager you used to download the `.apk`, and that no older version signed with a different key is already installed (uninstall it first if so).
- **Linux build fails at `linuxdeploy` / AppImage step:** AppImage isn't currently part of this project's bundle targets — if you're building from a fork or an older config, remove `appimage` from `targets` in `src-tauri/tauri.conf.json`, or install `fuse2` (`sudo pacman -S fuse2` on Arch) if you do want AppImage output.

## License

MIT License — see LICENSE for details.
