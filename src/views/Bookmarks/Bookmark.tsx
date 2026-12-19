import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Bookmark } from '../../services/BookmarkService';
import { useBookmarkViewModel } from '../../viewmodels/useBookmarkViewModel';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Button } from '../../components/Button';

interface BookmarkViewProps {
  bookId: string;
  currentPage?: number;
  currentCfi?: string;
  onSelect?: (bookmark: Bookmark) => void;
  onClose?: () => void;
}

export function BookmarkView({
  bookId,
  currentPage,
  currentCfi,
  onSelect,
  onClose,
}: BookmarkViewProps) {
  const { bookmarks, loadingBookmarks, addBookmark, removeBookmark } =
    useBookmarkViewModel(bookId);

  const [page, setPage] = useState<number | null>(currentPage ?? null);
  const [label, setLabel] = useState('');
  const [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (page === null) return;
    setSaving(true);
    try {
      await addBookmark({
        page,
        // only attach the CFI if the page is the one the reader is on
        cfi: page === currentPage ? (currentCfi ?? null) : null,
        label: label.trim() || null,
        note: note.trim() || null,
      });
      setLabel('');
      setNote('');
    } catch (err) {
      console.error('Failed to add bookmark:', err);
    } finally {
      setSaving(false);
    }
  };

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const sorted = [...bookmarks].sort((a, b) => (a.page ?? 0) - (b.page ?? 0));
    if (!term) return sorted;
    return sorted.filter(
      (b) =>
        (b.label ?? '').toLowerCase().includes(term) ||
        (b.note ?? '').toLowerCase().includes(term) ||
        String(b.page).includes(term),
    );
  }, [bookmarks, query]);

  return (
    <>
      <style>{`
        .bookmarks-panel {
          display: flex;
          min-height: 0;
          flex: 1;
          flex-direction: column;
          gap: 24px;
          overflow-y: auto;
          background: #f7f4ef;
          padding: 32px 16px 40px;
          color: #1a1a1a;
        }
        .bookmarks-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .bookmarks-title {
          font-family: var(--font-display);
          font-size: 34px;
          font-weight: 500;
          line-height: 36px;
          letter-spacing: -0.02em;
        }

        .bookmarks-search {
          display: flex;
          align-items: center;
          gap: 12px;
          border-radius: 9999px;
          background: #edeae5;
          padding: 12px 20px;
          color: #6d6965;
        }
        .bookmarks-search:focus-within {
          outline: 2px solid rgba(0, 0, 0, 0.06);
          outline-offset: 2px;
        }
        .bookmarks-search-input {
          flex: 1;
          background: transparent;
          font-size: 16px;
          color: #1a1a1a;
          outline: none;
        }
        .bookmarks-search-input::placeholder {
          color: #6d6965;
        }

        .bookmark-form {
          display: flex;
          flex-direction: column;
          gap: 12px;
          border-radius: 16px;
          background: #ffffff;
          padding: 16px;
        }
        .bookmark-form-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .bookmark-form-title {
          font-family: var(--font-display);
          font-size: 24px;
          font-weight: 500;
          line-height: 24px;
        }
        .bookmark-form-hint {
          margin-top: 4px;
          font-size: 13px;
          color: #6d6965;
        }
        .bookmark-page-field {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #6d6965;
        }
        .bookmark-page-input {
          width: 64px;
          border-radius: 9999px;
          background: #edeae5;
          padding: 8px 12px;
          text-align: center;
          font-size: 16px;
          color: #1a1a1a;
          outline: none;
          appearance: textfield;
          -moz-appearance: textfield;
        }
        .bookmark-page-input:focus {
          outline: 2px solid rgba(0, 0, 0, 0.06);
        }
        .bookmark-page-input::-webkit-inner-spin-button,
        .bookmark-page-input::-webkit-outer-spin-button {
          appearance: none;
          -webkit-appearance: none;
        }
        .bookmark-input {
          border-radius: 9999px;
          background: #edeae5;
          padding: 12px 20px;
          font-size: 16px;
          color: #1a1a1a;
          outline: none;
        }
        .bookmark-input::placeholder,
        .bookmark-note::placeholder {
          color: #6d6965;
        }
        .bookmark-input:focus,
        .bookmark-note:focus {
          outline: 2px solid rgba(0, 0, 0, 0.06);
        }
        .bookmark-note {
          resize: none;
          border-radius: 16px;
          background: #edeae5;
          padding: 12px 20px;
          font-size: 16px;
          color: #1a1a1a;
          outline: none;
        }

        .bookmarks-dateline {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #6d6965;
        }
        .bookmarks-dateline::before,
        .bookmarks-dateline::after {
          content: '';
          height: 1px;
          flex: 1;
          background: rgba(0, 0, 0, 0.04);
        }
        .bookmarks-count {
          white-space: nowrap;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }

        .bookmarks-list {
          display: flex;
          flex-direction: column;
        }
        .bookmarks-list-title {
          margin-bottom: 16px;
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 500;
          line-height: 24px;
        }
        .bookmarks-message {
          padding: 24px 0;
          font-size: 13px;
          color: #6d6965;
        }

        .bookmark-item {
          display: flex;
          min-height: 96px;
          align-items: center;
          gap: 16px;
          border-top: 1px solid rgba(0, 0, 0, 0.04);
          padding: 16px 0;
          animation-delay: var(--stagger-delay, 0ms);
        }
        .bookmark-item:first-child { border-top: 0; }

        .bookmark-select {
          display: flex;
          min-width: 0;
          flex: 1;
          align-items: center;
          gap: 16px;
          text-align: left;
        }
        .bookmark-page-badge {
          display: flex;
          height: 64px;
          width: 64px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          border-radius: 9999px;
          background: #edeae5;
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 500;
          outline: 1px solid rgba(0, 0, 0, 0.05);
          outline-offset: -1px;
        }
        .bookmark-body { min-width: 0; }
        .bookmark-label {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-family: var(--font-display);
          font-size: 16px;
          font-weight: 500;
          line-height: 22px;
          letter-spacing: -0.01em;
        }
        .bookmark-note-text {
          margin-top: 8px;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          overflow: hidden;
          font-size: 13px;
          color: #6d6965;
        }
      `}</style>

      <div className="bookmarks-panel">
        {/* Masthead */}
        <header className="bookmarks-header">
          <h1 className="bookmarks-title">Bookmarks</h1>
          <IconButton onClick={onClose} aria-label="Close bookmarks">
            <Icon>
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </Icon>
          </IconButton>
        </header>

        {/* Search well */}
        <label className="bookmarks-search">
          <Icon>
            <path d="m21 21-4.34-4.34" />
            <circle cx="11" cy="11" r="8" />
          </Icon>
          <input
            type="search"
            placeholder="Search bookmarks"
            aria-label="Search bookmarks"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="bookmarks-search-input"
          />
        </label>

        {/* Add strip */}
        <section className="bookmark-form">
          <div className="bookmark-form-row">
            <div>
              <div className="bookmark-form-title">Save this spot</div>
              <p className="bookmark-form-hint">
                Add a label or note, if you like
              </p>
            </div>
            <label className="bookmark-page-field">
              Page
              <input
                type="number"
                min={1}
                value={page ?? ''}
                onChange={(e) =>
                  setPage(e.target.value ? Number(e.target.value) : null)
                }
                className="bookmark-page-input"
              />
            </label>
          </div>

          <input
            type="text"
            placeholder="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="bookmark-input"
          />
          <textarea
            placeholder="Note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="bookmark-note"
          />

          <Button onClick={handleAdd} disabled={page === null || saving}>
            <Icon>
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </Icon>
            {saving ? 'Saving…' : 'Add bookmark'}
          </Button>
        </section>

        {/* Dateline */}
        <div className="bookmarks-dateline">
          <span className="bookmarks-count">
            {bookmarks.length} saved
          </span>
        </div>

        {/* Front page */}
        <section className="bookmarks-list">
          <h2 className="bookmarks-list-title">Saved pages</h2>

          {loadingBookmarks ? (
            <p className="bookmarks-message">Loading…</p>
          ) : visible.length === 0 ? (
            <p className="bookmarks-message">
              {bookmarks.length === 0 ? 'Nothing saved yet.' : 'No matches.'}
            </p>
          ) : (
            visible.map((bookmark, i) => {
              const stagger = {
                '--stagger-delay': `${Math.min(i, 6) * 60}ms`,
              } as CSSProperties;

              return (
                <div
                  key={bookmark.id}
                  className="bookmark-item"
                  style={stagger}
                >
                  <button
                    className="bookmark-select"
                    onClick={() => onSelect?.(bookmark)}
                  >
                    <span className="bookmark-page-badge">
                      {bookmark.page}
                    </span>
                    <span className="bookmark-body">
                      <span className="bookmark-label">
                        {bookmark.label ?? `Page ${bookmark.page}`}
                      </span>
                      <span className="bookmark-note-text">
                        {bookmark.note ?? `Page ${bookmark.page}`}
                      </span>
                    </span>
                  </button>
                  <IconButton
                    size="sm"
                    onClick={() => removeBookmark(bookmark.id)}
                    aria-label="Delete bookmark"
                  >
                    <Icon>
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </Icon>
                  </IconButton>
                </div>
              );
            })
          )}
        </section>
      </div>
    </>
  );
}
