// src/services/BookService.ts
import { invoke } from '@tauri-apps/api/core';
import { pickBookFile, importBookFile } from './FileSystemService';

export interface Book {
  id: string;
  title: string;
  author: string | null;
  file_path: string;
  cover_path: string | null;
  format: string;
  added_at: string;
  total_pages: number | null;
  updated_at: string;
}

export async function importAndAddBook(): Promise<Book | null> {
  const picked = await pickBookFile();
  if (!picked) return null;

  const destPath = await importBookFile(picked);
  const format = destPath.split('.').pop()!.toLowerCase();
  const fileName = destPath.split(/[\\/]/).pop()!;
  const title = fileName.replace(/\.(epub|pdf)$/i, '');

  return await invoke<Book>('add_book', {
    new: {
      title,
      author: null,
      file_path: destPath,
      cover_path: null,
      format,
      total_pages: null,
    },
  });
}

export interface CatalogEntry {
  id: number;
  title: string;
  author: string | null;
  epub?: string;
}

export function catalogBookFileName(id: number): string {
  return `gutenberg-${id}.epub`;
}

/** Downloads a catalog EPUB, saves it locally, and adds it to the library. */
export async function downloadAndAddBook(entry: CatalogEntry): Promise<Book> {
  if (!entry.epub) throw new Error('No EPUB available for this book');

  const destPath = await invoke<string>('download_catalog_book', {
    url: entry.epub,
    fileName: catalogBookFileName(entry.id),
  });

  return await invoke<Book>('add_book', {
    new: {
      title: entry.title,
      author: entry.author,
      file_path: destPath,
      cover_path: null,
      format: 'epub',
      total_pages: null,
    },
  });
}

export async function getAllBooks(): Promise<Book[]> {
  return await invoke<Book[]>('list_books');
}

export async function getBook(id: string): Promise<Book | null> {
  return await invoke<Book | null>('get_book', { id });
}

export async function removeBook(id: string): Promise<void> {
  await invoke('delete_book', { id });
}
export async function setBookCover(id: string, coverPath: string): Promise<void> {
  await invoke('set_book_cover', { id, coverPath });
}