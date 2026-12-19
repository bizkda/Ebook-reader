// src/App.tsx
import { ReaderView } from './views/Reader/ReaderView';
import { Library } from './views/Library/Library';
import { useLibraryViewModel } from './viewmodels/useLibraryViewModel';

function App() {
  const library = useLibraryViewModel();

  return (
    <>
      <style>{`
        /* ── Design tokens ── */
        :root {
          --color-canvas: #fbf4ec;
          --color-surface-recessed: #f1eae3;
          --color-surface: #ffffff;
          --color-surface-elevated: #f5f5f5;
          --color-divider: rgba(0, 0, 0, 0.04);
          --color-fg: #1a1a1a;
          --color-fg-muted: #6e655e;
          --color-primary: #ffad61;
          --color-on-accent: #000000;
          --color-accent-text: #8c5f35;
          --color-secondary: #c95be0;
          --color-accent-2-text: #a149b3;
          --color-neutral-50: #fbf4ec;
          --color-neutral-100: #ffffff;
          --color-neutral-200: #e0dfdc;
          --color-neutral-300: #c2bfbb;
          --color-neutral-400: #a5a09a;
          --color-neutral-500: #89827b;
          --color-neutral-600: #6e655e;
          --color-neutral-700: #4f4b46;
          --color-neutral-800: #33322f;
          --color-neutral-900: #1a1a1a;
          --color-neutral-950: #171717;
          --color-success: #149343;
          --color-warning: #c36b05;
          --color-error: #dc2626;
          --color-data-1: #85049b;
          --color-data-2: #9f2eb5;
          --color-data-3: #b94bd0;
          --color-data-4: #d365eb;
          --color-data-5: #ea86ff;
          --color-data-6: #f2b3ff;

          --font-display: "Source Serif 4", ui-sans-serif, system-ui, sans-serif;
          --font-body: "Newsreader", ui-sans-serif, system-ui, sans-serif;

          --radius-sm: 8px;
          --radius-md: 16px;
          --radius-lg: 24px;

          --gesso-duration-fast: 150ms;
          --gesso-easing-default: ease-out;

          font-family: var(--font-body);
          font-size: 16px;
          line-height: 24px;
          font-weight: 400;
          color: var(--color-fg);
          background-color: var(--color-canvas);
          font-synthesis: none;
          text-rendering: optimizeLegibility;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          -webkit-text-size-adjust: 100%;
        }

        /* ── Base / reset ── */
        *,
        *::before,
        *::after {
          box-sizing: border-box;
          border: 0 solid;
        }
        body {
          margin: 0;
          line-height: inherit;
        }
        h1, h2, h3, h4, h5, h6, p {
          margin: 0;
        }
        h1, h2, h3 {
          font-family: var(--font-display);
          font-weight: 400;
          line-height: 1.1;
          letter-spacing: -0.02em;
        }
        button, input, textarea, select {
          margin: 0;
          padding: 0;
          font: inherit;
          color: inherit;
          background-color: transparent;
        }
        button { cursor: pointer; }
        button:disabled { cursor: default; }
        img, svg, video, canvas, audio, iframe, embed, object {
          display: block;
          vertical-align: middle;
        }
        img, video {
          max-width: 100%;
          height: auto;
        }
        ol, ul {
          margin: 0;
          padding: 0;
          list-style: none;
        }

        /* ── Shared: Button ── */
        .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border-radius: 9999px;
          background: #f3c9a0;
          font-weight: 500;
          color: #000000;
          box-shadow: 0 6px 16px rgba(26, 26, 26, 0.12);
          transition:
            transform var(--gesso-duration-fast) ease,
            opacity var(--gesso-duration-fast) ease;
        }
        .btn:hover { transform: translateY(-1px); }
        .btn:active { transform: translateY(1px) scale(0.98); }
        .btn:focus-visible {
          outline: 2px solid #1a1a1a;
          outline-offset: 2px;
        }
        .btn:disabled { opacity: 0.5; }
        .btn--sm {
          padding: 8px 16px;
          font-size: 14px;
        }
        .btn--md {
          padding: 16px 24px;
          font-size: 16px;
        }

        /* ── Shared: IconButton ── */
        .icon-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 9999px;
          background: #ffffff;
          color: #6d6965;
          transition:
            opacity var(--gesso-duration-fast) ease,
            transform var(--gesso-duration-fast) ease;
        }
        .icon-button:hover { opacity: 0.85; }
        .icon-button:active { transform: scale(0.98); }
        .icon-button:focus-visible {
          outline: 2px solid #1a1a1a;
          outline-offset: 2px;
        }
        .icon-button--md { height: 40px; width: 40px; }
        .icon-button--sm { height: 36px; width: 36px; }
        .icon-button--reader {
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          background: var(--color-surface);
          color: var(--color-fg);
          transition:
            opacity var(--gesso-duration-fast) var(--gesso-easing-default),
            transform var(--gesso-duration-fast) var(--gesso-easing-default);
        }
        .icon-button--reader:hover { opacity: 0.85; }
        .icon-button--reader:active {
          transform: translateY(1px) scale(0.98);
        }
        .icon-button--reader:focus-visible {
          outline: 2px solid var(--color-fg);
          outline-offset: 2px;
        }

        /* ── Shared: EPUB reader content ── */
        .dropcap::first-letter {
          font-family: var(--font-display);
          font-size: 56px;
          line-height: 56px;
          float: left;
          padding: 4px 8px 0 0;
          color: var(--color-fg);
        }
        .hl {
          background: rgba(255, 173, 97, 0.28);
          border-radius: 6px 12px 8px 14px;
          padding: 1px 4px;
          box-decoration-break: clone;
          -webkit-box-decoration-break: clone;
        }
        .notebracket {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 24px;
          height: 24px;
          border-radius: 8px;
          margin: 0 2px;
          font-size: 13px;
          line-height: 1;
          background: color-mix(in srgb, var(--color-secondary) 12%, var(--color-surface));
          color: var(--color-accent-2-text);
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>

      {library.activeBook ? (
        <ReaderView book={library.activeBook} onClose={library.closeBook} />
      ) : (
        <Library library={library} />
      )}
    </>
  );
}

export default App;
