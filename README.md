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
- **Update notifications** — a bottom-right toast alerts you when a new version is available, with Update and dismiss buttons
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

### Download

Grab the latest release for your platform from the [Releases page](https://github.com/bizkda/Ebook-reader/releases).

- **Linux:**
  - **Ubuntu, Debian, Mint:** `.deb`
  - **Arch, CachyOS:** use the [install script](#linux-install-script-arch-and-cachyos) (best performance)
  - **Other distros:** `.AppImage` (may be slower)
- **Windows:** `.msi` or `.exe` (NSIS installer)
- **macOS:** `.dmg` (universal: Apple Silicon and Intel)
- **Android:** `.apk`, built locally and attached manually to each release (not yet available via CI or an app store). Download it and install it on your device. The first time, you'll need to allow installs from unknown sources in your Android settings.

### Linux install script (Arch and CachyOS)

The script builds from source and installs Ebook Reader as a desktop app (binary in `/usr/local/bin`, icon, and app launcher entry). It needs the same [prerequisites](#build-from-source) as a manual build.

```bash
git clone https://github.com/bizkda/Ebook-reader.git
cd Ebook-reader
./install.sh
```

Then launch Ebook Reader from your app menu/launcher (rofi, wofi, etc.) or type `ebook-reader` in a terminal. To update, pull the latest changes and run the script again.

### Build from source

Prerequisites:

- Node.js (v18+)
- Rust toolchain
- [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS

```bash
git clone https://github.com/bizkda/Ebook-reader.git
cd Ebook-reader
npm install
npm run tauri build
```

The raw binary is in `src-tauri/target/release/` and the installers are in `src-tauri/target/release/bundle/`.

**Note:** each desktop platform's installers are built on that platform. Android builds are produced and signed locally (see [Releasing](#releasing-for-maintainers)).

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

Desktop releases (Linux, Windows, macOS) are built by GitHub Actions and attached to a draft release. To cut a new release:

```bash
git tag v1.0.x
git push origin v1.0.x
```

This triggers `.github/workflows/release.yml`.

**Android is not currently built by CI** (the build fails at the Gradle signing/bundling step). Until that's resolved, build and sign the `.apk` locally with `cargo tauri android build`, then upload it to the draft release.

Review the draft (desktop installers and `.apk`), then publish it from the Releases tab.

## Tech stack

- **Frontend:** Vue 3 + TypeScript
- **Backend:** Rust (Tauri)
- **Styling:** Tailwind CSS

## Troubleshooting

- **Android install blocked / "app not installed":** allow installs from unknown sources for the browser or file manager you used, and uninstall any older version signed with a different key.
- **Linux build fails at the `linuxdeploy` / AppImage step:** run `NO_STRIP=true APPIMAGE_EXTRACT_AND_RUN=1 npm run tauri build`.
- **AppImage doesn't start:** install FUSE 2 (`sudo pacman -S fuse2` on Arch).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, see [SECURITY.md](SECURITY.md).

## License

MIT License. See [LICENSE](LICENSE) for details.