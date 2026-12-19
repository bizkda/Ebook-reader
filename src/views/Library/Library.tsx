// src/views/Library/Library.tsx
import type { useLibraryViewModel } from '../../viewmodels/useLibraryViewModel';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Button } from '../../components/Button';
import { CloseIcon } from '../../components/icons';
import { BookCard, BookCardStyles } from './Books';
import cover from '../../assets/cover.jpg';

type Props = { library: ReturnType<typeof useLibraryViewModel> };

export function Library({ library }: Props) {
  const term = library.query.trim();

  return (
    <>
      <style>{`
        .library-screen {
          min-height: 100vh;
          width: 100%;
          background-color: var(--color-canvas);
          background-image:
            linear-gradient(rgba(247, 244, 239, 0.25), rgba(247, 244, 239, 0.25)),
            url("${cover}");
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
        }
        @media (min-width: 768px) {
          .library-screen { background-attachment: fixed; }
        }

        .library-content {
          margin: 0 auto;
          display: flex;
          width: 100%;
          max-width: 640px;
          flex-direction: column;
          gap: 24px;
          padding: 48px 16px 40px;
        }
        @media (min-width: 768px) {
          .library-content {
            max-width: 720px;
            gap: 32px;
            padding: 64px 24px 40px;
          }
        }
        @media (min-width: 1024px) {
          .library-content { max-width: 1120px; }
        }
        @media (min-width: 1280px) {
          .library-content { max-width: 1400px; }
        }
        @media (min-width: 1536px) {
          .library-content { max-width: 1680px; }
        }

        .update-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border-radius: var(--radius-sm);
          background-color: var(--color-surface);
          border: 1px solid var(--color-primary);
          padding: 12px 16px;
          font-size: 13px;
        }
        @media (min-width: 768px) {
          .update-banner {
            border-radius: var(--radius-md);
            font-size: 15px;
          }
        }
        .update-banner-actions {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          gap: 8px;
        }

        .lib-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
        }
        .lib-title-wrap { min-width: 0; }
        .lib-title {
          font-family: var(--font-display);
          font-weight: 400;
          font-size: 44px;
          line-height: 1;
          letter-spacing: -0.01em;
        }
        .lib-meta {
          font-size: 13px;
          color: var(--color-fg-muted);
          margin-top: 8px;
        }

        .search-row {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .search-well {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 10px;
          background: var(--color-surface);
          border-radius: var(--radius-lg);
          padding: 12px 16px;
        }
        .search-icon {
          color: var(--color-fg-muted);
          flex-shrink: 0;
        }
        .search-well input {
          border: none;
          background: transparent;
          outline: none;
          font: inherit;
          font-size: 16px;
          color: var(--color-fg);
          width: 100%;
        }
        .search-well input::placeholder {
          color: var(--color-fg-muted);
        }

        .library-message {
          padding: 0 4px;
          font-size: 13px;
          color: var(--color-fg-muted);
        }
        @media (min-width: 768px) {
          .library-message {
            padding: 0;
            font-size: 15px;
          }
        }

        .empty-shelf {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          border-radius: var(--radius-sm);
          background: var(--color-surface);
          padding: 56px 24px;
          text-align: center;
        }
        @media (min-width: 768px) {
          .empty-shelf {
            gap: 20px;
            border-radius: var(--radius-md);
          }
        }
        .empty-shelf-icon {
          font-size: 32px;
          line-height: 1;
        }
        @media (min-width: 768px) {
          .empty-shelf-icon { font-size: 44px; }
        }
        .empty-shelf-title {
          font-family: var(--font-display);
          font-size: 17px;
          line-height: 22px;
        }
        @media (min-width: 768px) {
          .empty-shelf-title {
            font-size: 26px;
            line-height: 30px;
          }
        }
        .empty-shelf-text {
          max-width: 420px;
          font-size: 13px;
          color: var(--color-fg-muted);
        }
        @media (min-width: 768px) {
          .empty-shelf-text { font-size: 15px; }
        }

        .book-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        @media (min-width: 640px) {
          .book-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (min-width: 1024px) {
          .book-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (min-width: 1280px) {
          .book-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        @media (min-width: 1536px) {
          .book-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
        }

        .import-row {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px 0;
          text-align: left;
          width: 100%;
        }
        .import-row .book-title { opacity: 0.8; }
        .import-icon { color: var(--color-fg-muted); }
      `}</style>

      <main className="library-screen">
        <div className="library-content">
          {library.updateInfo && (
            <div className="update-banner" role="status">
              <span>
                Version <strong>{library.updateInfo.latestVersion}</strong> is
                available (you have {library.updateInfo.currentVersion}).
              </span>
              <span className="update-banner-actions">
                <Button
                  size="sm"
                  onClick={library.installUpdate}
                  disabled={!library.updateInfo.apkUrl}
                >
                  Update
                </Button>
                <IconButton
                  size="sm"
                  onClick={library.dismissUpdate}
                  aria-label="Dismiss update notice"
                >
                  <CloseIcon />
                </IconButton>
              </span>
            </div>
          )}

          {/* Header */}
          <header className="lib-head">
            <div className="lib-title-wrap">
              <h1 className="lib-title">Library</h1>
              <div className="lib-meta">
                {library.books.length === 1
                  ? '1 book'
                  : `${library.books.length} books`}
              </div>
            </div>
          </header>

          {/* Search + import */}
          <section className="search-row" aria-label="Search and import">
            <div className="search-well">
              <Icon className="search-icon">
                <path d="m21 21l-4.34-4.34" />
                <circle cx="11" cy="11" r="8" />
              </Icon>
              <input
                type="search"
                value={library.query}
                onChange={(e) => library.setQuery(e.target.value)}
                placeholder="Search titles & authors"
                aria-label="Search library"
              />
            </div>
            <IconButton
              onClick={library.importBook}
              disabled={library.importing}
              aria-label="Import books"
            >
              <Icon size={22}>
                <path d="M12 3v12m-4-4l4 4l4-4" />
                <path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4" />
              </Icon>
            </IconButton>
          </section>

          {/* Shelf */}
          {library.loadingLibrary ? (
            <p className="library-message">Loading library…</p>
          ) : library.books.length === 0 ? (
            <div className="empty-shelf">
              <span className="empty-shelf-icon">📖</span>
              <h2 className="empty-shelf-title">Nothing on the shelf yet</h2>
              <p className="empty-shelf-text">
                Import an EPUB or PDF and it will show up here, ready to open in
                the reader.
              </p>
              <Button onClick={library.importBook} disabled={library.importing}>
                {library.importing ? 'Importing…' : 'Add a book'}
              </Button>
              
            </div>
          ) : (
            <>
              {term && library.visibleBooks.length === 0 ? (
                <p className="library-message">
                  Nothing matches “{library.query}”.
                </p>
              ) : (
                <section className="book-grid" aria-label="Your books">
                  {library.visibleBooks.map((book, i) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      progress={library.progressById[book.id]}
                      index={i}
                      onOpen={library.openBook}
                      onRemove={library.removeBook}
                    />
                  ))}
                </section>
              )}

              {/* Import row */}
              <button
                className="import-row"
                onClick={library.importBook}
                disabled={library.importing}
              >
                <span
                  className="book-cover book-cover--dashed"
                  aria-hidden="true"
                >
                  <Icon className="import-icon">
                    <path d="M5 12h14m-7-7v14" />
                  </Icon>
                </span>
                <span className="book-text">
                  <span className="book-title">
                    {library.importing ? 'Importing…' : 'Import a book'}
                  </span>
                  <span className="book-meta">
                    EPUB or PDF · added to this shelf
                  </span>
                </span>
              </button>
            </>
          )}
        </div>
      </main>

      <BookCardStyles />
    </>
  );
}
