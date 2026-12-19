import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useReaderViewModel } from '../../viewmodels/useReaderViewModel';
import { Book } from '../../services/BookService';
import { usePinchZoom } from '../../hooks/usePinchZoom';
import { IconButton } from '../../components/IconButton';
import {
  ArrowLeftIcon,
  BookmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MinusIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  ThermometerIcon,
} from '../../components/icons';
import { BookmarkView } from '../Bookmarks/Bookmark';
import { Bookmark } from '../../services/BookmarkService';

interface ReaderViewProps {
  book: Book;
  onClose: () => void;
}

export function ReaderView({ book, onClose }: ReaderViewProps) {
  const {
    attachContainer, loading, isPdf, zoom, setZoom, nextPage, prevPage,
    darkMode, setDarkMode, temperature, setTemperature,
    contentClickTick, currentPage, currentCfi, goToBookmark,
  } = useReaderViewModel(book);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const ZOOM_STEP = 0.1;
  const MIN_ZOOM = 0.5;
  const MAX_ZOOM = 5;
  const overlayOpacity = (temperature / 100) * 0.4;

  const toggleControls = () => setControlsVisible((v) => !v);
  const [zoomDraft, setZoomDraft] = useState<string | null>(null);

  const commitZoom = () => {
    if (zoomDraft === null) return;
    const value = Number(zoomDraft);
    if (!Number.isNaN(value) && zoomDraft.trim() !== '') {
      setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value / 100)));
    }
    setZoomDraft(null);
  };
  const [controlsVisible, setControlsVisible] = useState(true);
  const isFirstClick = useRef(true);
  const viewerRef = useRef<HTMLDivElement>(null);
  usePinchZoom(viewerRef, zoom, setZoom, MIN_ZOOM, MAX_ZOOM);

  useEffect(() => {
    if (isFirstClick.current) {
      isFirstClick.current = false;
      return;
    }
    setControlsVisible((v) => !v);
  }, [contentClickTick]);

  const controlsClass = controlsVisible ? 'is-visible' : 'is-hidden';
  const warmthStyle = { '--warmth-opacity': overlayOpacity } as CSSProperties;

  return (
    <>
      <style>{`
        /* ── PDF text layer ── */
        .textLayer {
          position: absolute;
          inset: 0;
          overflow: hidden;
          line-height: 1;
          text-size-adjust: none;
          forced-color-adjust: none;
          transform-origin: 0 0;
        }
        .textLayer :is(span, br) {
          color: transparent;
          position: absolute;
          white-space: pre;
          cursor: text;
          transform-origin: 0% 0%;
        }
        .textLayer ::selection {
          background: rgba(0, 100, 255, 0.25);
        }
        .textLayer span.markedContent {
          top: 0;
          height: 0;
        }
        .textLayer br::selection {
          background: transparent;
        }

        /* ── Reader surface ── */
        .reader-screen {
          position: relative;
          height: 100vh;
          width: 100%;
          overflow: hidden;
          background-color: var(--color-canvas);
          background-image: radial-gradient(
            rgba(26, 26, 26, 0.045) 1px,
            transparent 1px
          );
          background-size: 24px 24px;
        }
        .reader-viewer {
          position: absolute;
          inset: 0;
          touch-action: pan-x pan-y;
        }
        .reader-loading {
          padding: 16px;
          color: var(--color-fg-muted);
        }
        .reader-content {
          height: 100%;
          width: 100%;
          overflow: auto;
        }
        .reader-warmth-overlay {
          pointer-events: none;
          position: absolute;
          inset: 0;
          background-color: rgb(255, 158, 0);
          mix-blend-mode: multiply;
          opacity: var(--warmth-opacity, 0);
        }

        /* ── Top bar ── */
        .reader-topbar {
          pointer-events: none;
          position: absolute;
          left: 0;
          right: 0;
          top: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          padding: 32px 16px 0;
          background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35), transparent);
          transition: opacity 200ms;
        }
        @media (min-width: 768px) {
          .reader-topbar { padding-left: 40px; padding-right: 40px; }
        }
        .reader-topbar.is-visible { opacity: 1; }
        .reader-topbar.is-hidden { opacity: 0; }
        .reader-topbar.is-visible .reader-topbar-left,
        .reader-topbar.is-visible .reader-topbar-right {
          pointer-events: auto;
        }
        .reader-topbar .icon-button {
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        .reader-topbar-left {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 12px;
          padding-bottom: 16px;
        }
        @media (min-width: 768px) {
          .reader-topbar-left { gap: 16px; }
        }
        .reader-topbar-right {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          gap: 8px;
          padding-bottom: 16px;
        }
        @media (min-width: 768px) {
          .reader-topbar-right { gap: 16px; }
        }

        .icon-button.reader-back-desktop { display: none; }
        @media (min-width: 768px) {
          .icon-button.reader-back-desktop { display: inline-flex; }
        }
        .icon-button.reader-back-mobile { display: inline-flex; }
        @media (min-width: 768px) {
          .icon-button.reader-back-mobile { display: none; }
        }

        .reader-title-group {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 4px;
        }
        .reader-book-title {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--color-fg-muted);
        }
        .reader-page-label {
          font-family: var(--font-display);
          font-size: 17px;
          line-height: 22px;
        }
        @media (min-width: 768px) {
          .reader-page-label {
            font-size: 22px;
            line-height: 26px;
          }
        }

        .reader-desktop-controls {
          display: none;
          align-items: center;
          gap: 12px;
        }
        @media (min-width: 768px) {
          .reader-desktop-controls { display: flex; }
        }
        .reader-warmth-desktop {
          display: flex;
          align-items: center;
          gap: 8px;
          border-radius: 9999px;
          background: rgba(0, 0, 0, 0.2);
          padding: 6px 12px;
          color: var(--color-fg-muted);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        .reader-range-desktop {
          width: 140px;
          accent-color: var(--color-primary);
        }

        .pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 9999px;
          background: color-mix(in srgb, var(--color-fg) 5%, transparent);
          font-size: 13px;
          color: var(--color-fg);
          white-space: nowrap;
        }
        .pill.solid {
          background: var(--color-secondary);
          color: #ffffff;
        }
        .reader-zoom-pill {
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }

        /* ── Page-turn rails ── */
        .icon-button.reader-rail {
          display: none;
          position: absolute;
          top: 50%;
          translate: 0 -50%;
          pointer-events: auto;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          transition: opacity 200ms;
        }
        @media (min-width: 768px) {
          .icon-button.reader-rail { display: inline-flex; }
        }
        .reader-rail--prev { left: 16px; }
        .reader-rail--next { right: 16px; }
        .icon-button.reader-rail.is-visible { opacity: 1; }
        .icon-button.reader-rail.is-hidden {
          opacity: 0;
          pointer-events: none;
        }

        /* ── Bottom chrome ── */
        .reader-bottombar {
          pointer-events: none;
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 40px 16px 24px;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.35), transparent);
          transition: opacity 200ms;
        }
        @media (min-width: 768px) {
          .reader-bottombar {
            flex-direction: row;
            align-items: center;
            justify-content: center;
            padding-left: 40px;
            padding-right: 40px;
            padding-bottom: 40px;
          }
        }
        .reader-bottombar.is-visible { opacity: 1; }
        .reader-bottombar.is-hidden { opacity: 0; }
        .reader-bottombar.is-visible .reader-tools,
        .reader-bottombar.is-visible .reader-warmth-mobile {
          pointer-events: auto;
        }

        .reader-tools {
          display: flex;
          justify-content: center;
          gap: 12px;
          margin: 0 auto;
          padding: 12px 16px;
          border-radius: 9999px;
          background: rgba(0, 0, 0, 0.2);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        .icon-button.reader-tools-mobile { display: inline-flex; }
        @media (min-width: 768px) {
          .icon-button.reader-tools-mobile { display: none; }
        }

        .reader-zoom-input {
          height: 44px;
          width: 56px;
          border-radius: 9999px;
          border: 0;
          background: transparent;
          padding: 0;
          text-align: center;
          font-size: 13px;
          color: var(--color-fg-muted);
          outline: none;
          transition: background-color 150ms, box-shadow 150ms;
          appearance: textfield;
          -moz-appearance: textfield;
        }
        .reader-zoom-input:hover,
        .reader-zoom-input:focus {
          background: var(--color-surface-elevated);
        }
        .reader-zoom-input:focus {
          box-shadow: 0 0 0 2px var(--color-fg);
        }
        .reader-zoom-input::-webkit-inner-spin-button,
        .reader-zoom-input::-webkit-outer-spin-button {
          appearance: none;
          -webkit-appearance: none;
        }

        .reader-warmth-mobile {
          display: flex;
          align-items: center;
          gap: 8px;
          border-radius: 9999px;
          background: rgba(0, 0, 0, 0.2);
          padding: 8px 12px;
          color: var(--color-fg-muted);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        @media (min-width: 768px) {
          .reader-warmth-mobile { display: none; }
        }
        .reader-range-mobile {
          width: 100%;
          accent-color: var(--color-primary);
        }

        /* ── Bookmarks panel ── */
        .bookmarks-backdrop {
          position: absolute;
          inset: 0;
          z-index: 20;
          background: rgba(26, 26, 26, 0.4);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        .bookmarks-drawer {
          pointer-events: auto;
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 30;
          display: flex;
          height: 85dvh;
          flex-direction: column;
          overflow: hidden;
          border-radius: 16px 16px 0 0;
          background: #f7f4ef;
          box-shadow: 0 16px 40px rgba(26, 26, 26, 0.14);
        }
        @media (min-width: 768px) {
          .bookmarks-drawer {
            left: auto;
            right: 0;
            top: 0;
            height: 100%;
            width: 393px;
            border-radius: 0;
          }
        }
      `}</style>

      <div className="reader-screen">
        {/* Full-bleed reader surface, always full window */}
        <div
          ref={viewerRef}
          className="reader-viewer"
          onClick={toggleControls}
        >
          {loading && <div className="reader-loading">Loading…</div>}
          <div ref={attachContainer} className="reader-content" />
          <div className="reader-warmth-overlay" style={warmthStyle} />
        </div>

        {/* Top bar — floating, transparent, fades in/out */}
        <div className={`reader-topbar ${controlsClass}`}>
          <div className="reader-topbar-left">
            <IconButton
              variant="reader"
              className="reader-back-desktop"
              onClick={onClose}
              aria-label="Back to library"
            >
              <ArrowLeftIcon />
            </IconButton>
            <div className="reader-title-group">
              <span className="reader-book-title">{book.title}</span>
              <span className="reader-page-label">page {currentPage}</span>
            </div>
          </div>

          <div className="reader-topbar-right">
            <div className="reader-desktop-controls">
              <label className="reader-warmth-desktop">
                <ThermometerIcon />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  aria-label="Warmth"
                  className="reader-range-desktop"
                />
              </label>
              <span className="pill reader-zoom-pill">
                {Math.round(zoom * 100)}%
              </span>
            </div>

            <IconButton
              variant="reader"
              className="reader-back-mobile"
              onClick={onClose}
              aria-label="Back to library"
            >
              <ArrowLeftIcon />
            </IconButton>
            <IconButton
              variant="reader"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Toggle dark mode"
            >
              {darkMode ? <SunIcon /> : <MoonIcon />}
            </IconButton>
            <IconButton
              variant="reader"
              onClick={() => setShowBookmarks((s) => !s)}
              aria-label="Bookmarks"
            >
              <BookmarkIcon />
            </IconButton>
          </div>
        </div>

        {/* Desktop page-turn rails — floating over the page */}
        <IconButton
          variant="reader"
          className={`reader-rail reader-rail--prev ${controlsClass}`}
          onClick={(e) => {
            e.stopPropagation();
            prevPage();
          }}
          aria-label={isPdf ? 'Prev page' : 'Prev chapter'}
        >
          <ChevronLeftIcon />
        </IconButton>
        <IconButton
          variant="reader"
          className={`reader-rail reader-rail--next ${controlsClass}`}
          onClick={(e) => {
            e.stopPropagation();
            nextPage();
          }}
          aria-label={isPdf ? 'Next page' : 'Next chapter'}
        >
          <ChevronRightIcon />
        </IconButton>

        {/* Bottom chrome — floating, transparent, fades in/out */}
        <div className={`reader-bottombar ${controlsClass}`}>
          <div className="reader-tools">
            <IconButton
              variant="reader"
              className="reader-tools-mobile"
              onClick={prevPage}
              aria-label={isPdf ? 'Prev page' : 'Prev chapter'}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              variant="reader"
              onClick={() => setZoom(Math.max(MIN_ZOOM, zoom - ZOOM_STEP))}
              aria-label="Zoom out"
            >
              <MinusIcon />
            </IconButton>

            <input
              type="number"
              min={MIN_ZOOM * 100}
              max={MAX_ZOOM * 100}
              value={zoomDraft ?? Math.round(zoom * 100)}
              onChange={(e) => setZoomDraft(e.target.value)}
              onBlur={commitZoom}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitZoom();
                  e.currentTarget.blur();
                }
              }}
              aria-label="Zoom percentage"
              className="reader-zoom-input"
            />

            <IconButton
              variant="reader"
              onClick={() => setZoom(Math.min(MAX_ZOOM, zoom + ZOOM_STEP))}
              aria-label="Zoom in"
            >
              <PlusIcon />
            </IconButton>

            <IconButton
              variant="reader"
              className="reader-tools-mobile"
              onClick={nextPage}
              aria-label={isPdf ? 'Next page' : 'Next chapter'}
            >
              <ChevronRightIcon />
            </IconButton>
          </div>

          {/* Phone-only warmth slider */}
          <label className="reader-warmth-mobile">
            <ThermometerIcon />
            <input
              type="range"
              min={0}
              max={100}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              aria-label="Warmth"
              className="reader-range-mobile"
            />
          </label>
        </div>

        {/* Bookmarks panel — direct child of the root so it sizes against the screen */}
        {showBookmarks && (
          <>
            <div
              className="bookmarks-backdrop"
              onClick={() => setShowBookmarks(false)}
            />
            <aside
              className="bookmarks-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <BookmarkView
                bookId={book.id}
                currentPage={currentPage}
                currentCfi={currentCfi}
                onClose={() => setShowBookmarks(false)}
                onSelect={(bookmark: Bookmark) => {
                  void goToBookmark(bookmark);
                  setShowBookmarks(false);
                }}
              />
            </aside>
          </>
        )}
      </div>
    </>
  );
}
