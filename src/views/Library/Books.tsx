// src/views/Library/Books.tsx
import type { CSSProperties } from 'react';
import { convertFileSrc } from '@tauri-apps/api/core';
import type { Book } from '../../services/BookService';
import { IconButton } from '../../components/IconButton';
import { CloseIcon } from '../../components/icons';

export function BookCardStyles() {
  return (
    <style>{`
      /* Shared book row/cover classes used by the import row and cards. */
      .book-cover {
        width: 64px;
        height: 88px;
        border-radius: 8px;
        flex-shrink: 0;
        display: flex;
        align-items: flex-end;
        justify-content: flex-start;
        padding: 8px;
        box-sizing: border-box;
        outline: 1px solid rgba(0, 0, 0, 0.05);
        outline-offset: -1px;
      }
      .book-cover--dashed {
        background: var(--color-surface-recessed) !important;
        align-items: center;
        justify-content: center;
        opacity: 0.7;
      }
      .book-text {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .book-title {
        font-family: var(--font-display);
        font-weight: 400;
        font-size: 19px;
        line-height: 24px;
        letter-spacing: -0.01em;
        color: var(--color-fg);
        display: block;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .book-meta {
        font-size: 13px;
        color: var(--color-fg-muted);
        display: block;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* ── Book card ── */
      .book-card {
        position: relative;
        display: flex;
        flex-direction: column;
        border-radius: 24px;
        background: #ebebeb;
        padding: 12px;
        font-size: 15px;
        color: #1b1b1f;
        transition: opacity 120ms;
        animation-delay: var(--stagger-delay, 0ms);
      }
      .book-card:hover { opacity: 0.94; }
      .book-card:active { opacity: 0.88; }

      .book-card-main {
        display: flex;
        flex-direction: column;
        gap: 12px;
        border-radius: 16px;
        text-align: left;
      }
      .book-card-main:focus-visible {
        outline: 2px solid #5b3fe4;
        outline-offset: 2px;
      }

      .book-cover-image {
        aspect-ratio: 1 / 1;
        width: 100%;
        border-radius: 16px;
        object-fit: cover;
        object-position: top;
        outline: 1px solid rgba(0, 0, 0, 0.05);
        outline-offset: -1px;
      }
      .book-cover-fallback {
        display: flex;
        aspect-ratio: 1 / 1;
        width: 100%;
        align-items: center;
        justify-content: center;
        border-radius: 16px;
        background: linear-gradient(
          160deg,
          color-mix(in srgb, #5b3fe4 30%, #ebf2f5),
          #ebf2f5
        );
      }
      .book-cover-initial {
        font-size: 64px;
        font-weight: 500;
        line-height: 1;
        color: #5b3fe4;
      }

      .book-card-info {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 0 8px 4px;
      }
      .book-card-title {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        font-size: 20px;
        font-weight: 500;
        line-height: 24px;
        letter-spacing: -0.01em;
      }
      .book-card-author {
        margin-top: -4px;
        font-size: 13px;
        color: #616369;
      }
      .book-card-progress-row {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .book-progress-track {
        display: block;
        height: 12px;
        min-width: 0;
        flex: 1;
        overflow: hidden;
        border-radius: 9999px;
        background: #e3e7e9;
      }
      .book-progress-fill {
        display: block;
        height: 100%;
        width: var(--book-progress, 0%);
        border-radius: 9999px;
        background: #5b3fe4;
        transition: width 360ms cubic-bezier(0.2, 0, 0, 1);
      }
      .book-progress-pct {
        white-space: nowrap;
        font-size: 13px;
        font-weight: 500;
        color: #5b3fe4;
      }
      .book-progress-pages {
        white-space: nowrap;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        color: #616369;
      }
      .book-remove-button {
        position: absolute;
        right: 20px;
        top: 20px;
        box-shadow: 0 1px 2px rgba(27, 27, 31, 0.08);
      }
    `}</style>
  );
}

function BookCover({ book }: { book: Book }) {
  if (book.cover_path) {
    return (
      <img
        src={convertFileSrc(book.cover_path)}
        alt=""
        aria-hidden="true"
        className="book-cover-image"
      />
    );
  }

  return (
    <span aria-hidden="true" className="book-cover-fallback">
      <span className="book-cover-initial">
        {book.title.charAt(0).toUpperCase()}
      </span>
    </span>
  );
}

interface BookCardProps {
  book: Book;
  /** 0–1, or undefined if the book hasn't been opened yet */
  progress?: number;
  /** position in the list, used to stagger the entrance */
  index?: number;
  onOpen: (book: Book) => void;
  onRemove: (id: string) => void;
}

export function BookCard({
  book,
  progress = 0,
  index = 0,
  onOpen,
  onRemove,
}: BookCardProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const pct = Math.round(clamped * 100);
  const pagesRead = book.total_pages
    ? Math.round(clamped * book.total_pages)
    : null;
  const stagger = {
    '--stagger-delay': `${Math.min(index, 6) * 60}ms`,
  } as CSSProperties;

  return (
    <article className="book-card" style={stagger}>
      <button
        type="button"
        onClick={() => onOpen(book)}
        className="book-card-main"
      >
        <BookCover book={book} />

        <span className="book-card-info">
          <span className="book-card-title">{book.title}</span>
          {book.author && (
            <span className="book-card-author">{book.author}</span>
          )}

          <span className="book-card-progress-row">
            <span
              role="progressbar"
              aria-label={`Progress for ${book.title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className="book-progress-track"
            >
              <span
                className="book-progress-fill"
                style={{ '--book-progress': `${pct}%` } as CSSProperties}
              />
            </span>
            <span className="book-progress-pct">{pct}%</span>
            {pagesRead !== null && (
              <span className="book-progress-pages">
                {pagesRead} / {book.total_pages} pages
              </span>
            )}
          </span>
        </span>
      </button>

      <IconButton
        size="sm"
        className="book-remove-button"
        onClick={() => onRemove(book.id)}
        aria-label={`Remove ${book.title}`}
      >
        <CloseIcon />
      </IconButton>
    </article>
  );
}
