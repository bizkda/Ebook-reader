// src/viewmodels/useLibraryViewModel.ts
import { ref, computed, reactive, onMounted, onBeforeUnmount } from 'vue';
import { listProgress } from '../services/ProgressService';
import {
  checkForUpdate,
  installUpdate as installUpdatePackage,
  UpdateInfo,
  UpdateProgress,
} from '../services/update/UpdateChecker';
import {
  Book,
  getAllBooks,
  importAndAddBook,
  removeBook,
  setBookCover,
  downloadAndAddBook,
  catalogBookFileName,
} from '../services/BookService';
import { generateCover } from '../services/CoverService';
import { useToasts } from '../hooks/useToasts';
import { fetch } from '@tauri-apps/plugin-http';

export type Card = {
  id: number;
  title: string;
  author: string;
  cover?: string;
  topics: string[];
  epub?: string;
};

export type DiscoverSort = 'downloads' | 'release_date' | 'title' | 'random';

export type DiscoverCategory = {
  id: number;
  label: string;
};

// Curated Project Gutenberg category bookshelves. These are served as OPDS
// feeds at /ebooks/bookshelf/{id}.opds, which supports sorting and paging.
export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  { id: 638, label: 'Science Fiction & Fantasy' },
  { id: 640, label: 'Crime & Mystery' },
  { id: 639, label: 'Romance' },
  { id: 644, label: 'Adventure' },
  { id: 649, label: 'Classics' },
  { id: 637, label: 'Poetry' },
  { id: 634, label: 'Short Stories' },
  { id: 643, label: 'Biographies' },
  { id: 691, label: 'Philosophy & Ethics' },
  { id: 656, label: 'American History' },
  { id: 658, label: 'European History' },
  { id: 659, label: 'Ancient History' },
  { id: 636, label: 'Children & Young Adult' },
  { id: 641, label: 'Humour' },
  { id: 642, label: 'Plays & Drama' },
  { id: 646, label: 'Mythology & Folklore' },
  { id: 652, label: 'French Literature' },
  { id: 651, label: 'German Literature' },
  { id: 650, label: 'Russian Literature' },
  { id: 692, label: 'Religion & Spirituality' },
  { id: 675, label: 'Art' },
];

// The catalog comes from Project Gutenberg's own OPDS feed. The Gutendex API
// previously used here sits behind a flaky CDN cache and frequently returns
// 522 or hangs for minutes; gutenberg.org itself is fast and reliable.
const CATALOG_BASE = 'https://www.gutenberg.org';
const DISCOVER_SEARCH_DEBOUNCE_MS = 350;

const FEED_TIMEOUT_MS = 15000;
const FEED_RETRY_DELAY_MS = 3000;
const FEED_ATTEMPTS = 2;
const FEED_CACHE_KEY = 'feed-cache-v4';
const FEED_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

class FeedTimeoutError extends Error {
  constructor(url: string) {
    super(`Gutenberg timed out for ${url}`);
    this.name = 'FeedTimeoutError';
  }
}

function discoverFeedUrl(
  query: string,
  category: number | null,
  sort: DiscoverSort,
): string {
  if (category !== null) {
    return `${CATALOG_BASE}/ebooks/bookshelf/${category}.opds?sort_order=${sort}`;
  }
  const params = [`sort_order=${sort}`];
  if (query) params.unshift(`query=${encodeURIComponent(query)}`);
  return `${CATALOG_BASE}/ebooks/search.opds/?${params.join('&')}`;
}

/** Parse an OPDS Atom feed into book cards plus the next-page URL. */
function parseOpds(xml: string): { cards: Card[]; next: string | null } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Could not parse the Gutenberg catalog feed');
  }

  const cards: Card[] = [];
  const entries = doc.getElementsByTagName('entry');
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const idText = entry.getElementsByTagName('id')[0]?.textContent?.trim() ?? '';
    const match = /\/ebooks\/(\d+)\.opds$/.exec(idText);
    // Skip navigation entries (subjects, authors, bookshelves).
    if (!match) continue;

    const id = Number(match[1]);
    const title =
      entry.getElementsByTagName('title')[0]?.textContent?.trim() || `Book ${id}`;
    const content =
      entry.getElementsByTagName('content')[0]?.textContent?.trim() ?? '';
    const author =
      content
        .split(/[\r\n]+/)
        .map((line) => line.trim())
        .find(Boolean) ?? 'Unknown';

    cards.push({
      id,
      title,
      author,
      cover: `${CATALOG_BASE}/cache/epub/${id}/pg${id}.cover.medium.jpg`,
      topics: [],
      epub: `${CATALOG_BASE}/ebooks/${id}.epub3.images`,
    });
  }

  let next: string | null = null;
  const links = doc.getElementsByTagName('link');
  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    if (link.getAttribute('rel') === 'next') {
      const href = link.getAttribute('href');
      if (href) next = new URL(href, CATALOG_BASE).toString();
      break;
    }
  }

  return { cards, next };
}

async function getText(url: string): Promise<string> {
  const t0 = performance.now();
  console.log('[feed] → request', url);

  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    console.error(`[feed] ⏱ timeout after ${FEED_TIMEOUT_MS / 1000}s`, url);
    ctrl.abort();
  }, FEED_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: ctrl.signal });
    console.log('[feed] ← response', {
      url,
      status: res.status,
      ok: res.ok,
      redirected: res.redirected,
      finalUrl: res.url,
      contentType: res.headers.get('content-type'),
      ms: Math.round(performance.now() - t0),
    });

    if (!res.ok) throw new Error(`Gutenberg ${res.status} for ${url}`);

    return await res.text();
  } catch (err) {
    if (timedOut) throw new FeedTimeoutError(url);
    console.error('[feed] ✗ request failed', url, err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

type FeedCache = { ts: number; cards: Card[]; next?: string | null };

// Last good feed, shown instantly and when the catalog does not answer
const readFeedCache = (): FeedCache | null => {
  try {
    const raw = localStorage.getItem(FEED_CACHE_KEY);
    return raw ? (JSON.parse(raw) as FeedCache) : null;
  } catch {
    return null;
  }
};

const writeFeedCache = (cards: Card[], next: string | null) => {
  try {
    const value: FeedCache = { ts: Date.now(), cards, next };
    localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(value));
  } catch {
    // storage unavailable or full: the cache is optional
  }
};

export function useLibraryViewModel() {
  const { show: showToast, update: updateToast } = useToasts();
  const books = ref<Book[]>([]);
  const activeBook = ref<Book | null>(null);
  const loadingLibrary = ref(true);
  const importing = ref(false);
  const query = ref('');
  const tab = ref<'library' | 'discover'>('library');
  const progressById = ref<Record<string, number>>({});
  const updateInfoRaw = ref<UpdateInfo | null>(null);
  const updateDismissed = ref(false);
  const online = ref(navigator.onLine);
  const feed = ref<Card[]>([]);
  const loadingFeed = ref(false);
  const feedFailed = ref(false);
  const openingBookId = ref<number | null>(null);
  const discoverQuery = ref('');
  const discoverCategory = ref<number | null>(null);
  const discoverSort = ref<DiscoverSort>('downloads');
  const discoverNextUrl = ref<string | null>(null);

  let discoverRequestId = 0;
  let discoverSearchTimer: ReturnType<typeof setTimeout> | undefined;
  let appliedDiscoverKey = '';
  let lastFailedUrl: string | null = null;
  let lastFailedAppend = false;

  const discoverKey = () =>
    `${discoverCategory.value ?? 'all'}\u0000${discoverSort.value}\u0000${discoverQuery.value.trim()}`;
  const isDefaultDiscover = () => discoverKey() === 'all\u0000downloads\u0000';

  const discoverCategoryLabel = computed(
    () =>
      DISCOVER_CATEGORIES.find((c) => c.id === discoverCategory.value)?.label ??
      null,
  );
  const hasDiscoverFilters = computed(
    () =>
      discoverQuery.value.trim() !== '' ||
      discoverCategory.value !== null ||
      discoverSort.value !== 'downloads',
  );
  const discoverCanLoadMore = computed(
    () => feedFailed.value || discoverNextUrl.value !== null,
  );
  const discoverContext = computed(() => {
    const q = discoverQuery.value.trim();
    if (q) return `Results for “${q}”`;
    if (discoverCategoryLabel.value) return discoverCategoryLabel.value;
    switch (discoverSort.value) {
      case 'release_date':
        return 'Newest releases';
      case 'title':
        return 'All books, A–Z';
      case 'random':
        return 'Random picks';
      default:
        return 'Popular on Gutenberg';
    }
  });

  const cancelDiscoverSearchTimer = () => {
    if (discoverSearchTimer) {
      clearTimeout(discoverSearchTimer);
      discoverSearchTimer = undefined;
    }
  };

  /// pagination
  async function getPage(url: string): Promise<{ cards: Card[]; next: string | null }> {
    const xml = await getText(url);
    const page = parseOpds(xml);
    console.log('[feed] ✓ parsed', {
      url,
      results: page.cards.length,
      next: page.next,
    });
    return page;
  }

  // Same as getPage, but tries again after a short pause if the server fails.
  // A timeout is not retried: waiting another full timeout rarely helps.
  async function getPageWithRetry(url: string) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await getPage(url);
      } catch (err) {
        if (err instanceof FeedTimeoutError || attempt >= FEED_ATTEMPTS) throw err;
        console.warn(
          `[feed] attempt ${attempt}/${FEED_ATTEMPTS} failed, retrying in ${FEED_RETRY_DELAY_MS / 1000}s`,
        );
        await sleep(FEED_RETRY_DELAY_MS);
      }
    }
  }

  // Fetch one Discover page. A newer request (new search/filter) makes any
  // older response irrelevant, so stale results are never rendered.
  async function loadDiscoverPage(url: string, append: boolean) {
    const requestId = ++discoverRequestId;
    loadingFeed.value = true;
    feedFailed.value = false;

    try {
      const page = await getPageWithRetry(url);
      if (requestId !== discoverRequestId) return;

      if (append) {
        const existingIds = new Set(feed.value.map((card) => card.id));
        feed.value = [
          ...feed.value,
          ...page.cards.filter((card) => !existingIds.has(card.id)),
        ];
      } else {
        feed.value = page.cards;
      }
      discoverNextUrl.value = page.next;
      lastFailedUrl = null;
      lastFailedAppend = false;
      if (isDefaultDiscover()) writeFeedCache(feed.value, page.next);
    } catch (err) {
      if (requestId !== discoverRequestId) return;
      console.error('Feed failed:', err);
      feedFailed.value = true;
      lastFailedUrl = url;
      lastFailedAppend = append;
      // Nothing on screen yet: show the last good default feed if there is one.
      if (!append && isDefaultDiscover() && feed.value.length === 0) {
        const cache = readFeedCache();
        if (cache && cache.cards.length > 0) {
          console.warn('[feed] showing cached feed instead', cache.cards.length);
          feed.value = cache.cards;
          discoverNextUrl.value = cache.next ?? null;
        }
      }
    } finally {
      if (requestId === discoverRequestId) loadingFeed.value = false;
    }
  }

  async function reloadDiscover(force = false) {
    cancelDiscoverSearchTimer();
    const key = discoverKey();
    if (!force && key === appliedDiscoverKey) return;
    appliedDiscoverKey = key;
    lastFailedUrl = null;
    lastFailedAppend = false;
    feedFailed.value = false;
    discoverNextUrl.value = null;

    if (!online.value) {
      discoverRequestId++;
      loadingFeed.value = false;
      feed.value = [];
      return;
    }

    feed.value = [];
    await loadDiscoverPage(
      discoverFeedUrl(
        discoverQuery.value.trim(),
        discoverCategory.value,
        discoverSort.value,
      ),
      false,
    );
  }

  const loadMore = async () => {
    console.log('[feed] loadMore called', {
      loadingFeed: loadingFeed.value,
      online: online.value,
    });
    if (loadingFeed.value || !online.value) {
      console.log('[feed] loadMore skipped');
      return;
    }
    if (feedFailed.value && lastFailedUrl) {
      const append = lastFailedAppend && feed.value.length > 0;
      await loadDiscoverPage(lastFailedUrl, append);
      return;
    }
    if (discoverNextUrl.value) {
      await loadDiscoverPage(discoverNextUrl.value, true);
      return;
    }
    if (feed.value.length === 0) await reloadDiscover(true);
  };

  const syncOnline = () => {
    online.value = navigator.onLine;
    console.log('[feed] syncOnline', { online: online.value, feedLength: feed.value.length });
    if (online.value && feed.value.length === 0 && !loadingFeed.value) {
      void reloadDiscover(true);
    }
  };

  const setTab = (next: 'library' | 'discover') => {
    tab.value = next;
    if (
      next === 'discover' &&
      online.value &&
      feed.value.length === 0 &&
      !loadingFeed.value
    ) {
      void reloadDiscover(true);
    }
  };

  const setDiscoverQuery = (value: string) => {
    discoverQuery.value = value;
    if (value.trim()) discoverCategory.value = null;
    cancelDiscoverSearchTimer();
    discoverSearchTimer = setTimeout(() => {
      discoverSearchTimer = undefined;
      void reloadDiscover();
    }, DISCOVER_SEARCH_DEBOUNCE_MS);
  };

  const clearDiscoverQuery = () => {
    discoverQuery.value = '';
    cancelDiscoverSearchTimer();
    void reloadDiscover();
  };

  const setDiscoverCategory = (category: number | null) => {
    discoverCategory.value = category;
    if (category !== null) discoverQuery.value = '';
    cancelDiscoverSearchTimer();
    void reloadDiscover();
  };

  const setDiscoverSort = (sort: DiscoverSort) => {
    discoverSort.value = sort;
    cancelDiscoverSearchTimer();
    void reloadDiscover();
  };

  const clearDiscoverFilters = () => {
    discoverQuery.value = '';
    discoverCategory.value = null;
    discoverSort.value = 'downloads';
    cancelDiscoverSearchTimer();
    void reloadDiscover();
  };

  // Generate a cover, save it to the database, and update the book on the shelf
  const addCover = async (book: Book) => {
    console.log('[cover] → generating', { id: book.id, title: book.title });
    try {
      const coverPath = await generateCover(book);
      if (!coverPath) {
        console.log('[cover] no cover generated', book.id);
        return;
      }
      await setBookCover(book.id, coverPath);
      books.value = books.value.map((b) =>
        b.id === book.id ? { ...b, cover_path: coverPath } : b,
      );
      console.log('[cover] ✓ saved', { id: book.id, coverPath });
    } catch (err) {
      console.error('Failed to add cover:', err);
    }
  };

  // Download a free catalog book, add it to the shelf, and open it.
  const openDiscoverBook = async (card: Card) => {
    if (openingBookId.value !== null) return;

    const fileName = catalogBookFileName(card.id);
    const existing = books.value.find(
      (b) => b.file_path.split(/[\\/]/).pop() === fileName,
    );
    if (existing) {
      activeBook.value = existing;
      return;
    }

    openingBookId.value = card.id;
    const toastId = showToast(`Downloading “${card.title}”…`, {
      kind: 'info',
      sticky: true,
    });
    try {
      console.log('[catalog] downloading', { id: card.id, title: card.title });
      const book = await downloadAndAddBook({
        id: card.id,
        title: card.title,
        author: card.author || null,
        epub: card.epub,
      });
      books.value = [...books.value, book];
      void addCover(book);
      activeBook.value = book;
      updateToast(
        toastId,
        `Downloaded “${book.title}” and added it to your library.`,
        { kind: 'success' },
      );
      console.log('[catalog] ✓ opened', { id: book.id, title: book.title });
    } catch (err) {
      console.error('[catalog] ✗ failed to open book', card.id, err);
      const detail = err instanceof Error ? err.message : String(err);
      updateToast(toastId, `Couldn't download “${card.title}”. ${detail}`, {
        kind: 'error',
      });
    } finally {
      openingBookId.value = null;
    }
  };

  let cancelled = false;

  onMounted(() => {
    cancelled = false;
    console.log('[library] mounted');
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);

    // Books imported before covers existed: fill them in one at a time
    const backfillCovers = async (list: Book[]) => {
      const missing = list.filter((b) => !b.cover_path).length;
      console.log('[cover] backfill start, missing covers:', missing);
      for (const book of list) {
        if (cancelled) return;
        if (!book.cover_path) await addCover(book);
      }
      console.log('[cover] backfill done');
    };

    getAllBooks()
      .then((result) => {
        if (cancelled) return;
        console.log('[library] books loaded:', result.length);
        books.value = result;
        void backfillCovers(result);
      })
      .catch((err) => console.error('Failed to load books:', err))
      .finally(() => {
        if (!cancelled) loadingLibrary.value = false;
      });

    void refreshProgress();

    checkForUpdate()
      .then((info) => {
        console.log('[update] check result', info);
        if (!cancelled && info.available) updateInfoRaw.value = info;
      })
      .catch((err) => console.error('Update check failed:', err));

    // Discover feed: show the saved default feed right away and refresh it
    // only when it is old or missing (so hot reloads and restarts don't hit
    // the catalog every time).
    const cache = readFeedCache();
    if (cache && cache.cards.length > 0 && feed.value.length === 0) {
      feed.value = cache.cards;
      discoverNextUrl.value = cache.next ?? null;
    }
    const fresh = !!cache && Date.now() - cache.ts < FEED_CACHE_TTL_MS;
    appliedDiscoverKey = discoverKey();
    const refresh = online.value && !fresh;
    console.log('[feed] startup', {
      cached: cache?.cards.length ?? 0,
      ageMin: cache ? Math.round((Date.now() - cache.ts) / 60000) : null,
      refresh,
    });
    if (refresh) {
      void loadDiscoverPage(
        discoverFeedUrl('', null, discoverSort.value),
        false,
      );
    }
  });

  onBeforeUnmount(() => {
    console.log('[library] unmounting');
    cancelled = true;
    cancelDiscoverSearchTimer();
    discoverRequestId++;
    window.removeEventListener('online', syncOnline);
    window.removeEventListener('offline', syncOnline);
  });

  const importBook = async () => {
    importing.value = true;
    console.log('[import] start');
    try {
      const book = await importAndAddBook();
      if (book) {
        console.log('[import] ✓ added', { id: book.id, title: book.title });
        books.value = [...books.value, book]; // show the book immediately
        void addCover(book); // the cover appears when it's ready
        showToast(`Added “${book.title}” to your library.`, { kind: 'success' });
      } else {
        console.log('[import] cancelled or no book returned');
      }
    } catch (err) {
      console.error('[import] ✗ failed', err);
      showToast(
        "Couldn't import that book. Make sure it's a valid EPUB or PDF.",
        { kind: 'error' },
      );
    } finally {
      importing.value = false;
    }
  };

  const remove = async (id: string) => {
    console.log('[library] removing book', id);
    const book = books.value.find((b) => b.id === id);
    try {
      await removeBook(id);
      books.value = books.value.filter((b) => b.id !== id);
      showToast(
        `Removed ${book ? `“${book.title}”` : 'the book'} from your library.`,
        { kind: 'success' },
      );
    } catch (err) {
      console.error('[library] ✗ failed to remove book', id, err);
      showToast("Couldn't remove that book. Please try again.", {
        kind: 'error',
      });
    }
  };

  const installUpdate = async () => {
    const info = updateInfoRaw.value;
    console.log('[update] install', info?.latestVersion);
    if (!info) return;

    if (info.apkUrl) {
      try {
        await installUpdatePackage(info);
        showToast('Opening the update download in your browser…', {
          kind: 'info',
        });
      } catch (err) {
        console.error('[update] ✗ failed to open download', err);
        showToast("Couldn't open the update download.", { kind: 'error' });
      }
      return;
    }

    if (!info.canInstall) return;

    const formatProgress = (p: UpdateProgress) => {
      if (p.total) {
        return `${Math.round((p.downloaded / p.total) * 100)}%`;
      }
      return `${(p.downloaded / 1024 / 1024).toFixed(1)} MB`;
    };

    const toastId = showToast('Downloading update…', {
      kind: 'info',
      sticky: true,
    });
    try {
      await installUpdatePackage(info, (progress) => {
        updateToast(toastId, `Downloading update… ${formatProgress(progress)}`, {
          kind: 'info',
          sticky: true,
        });
      });
      updateToast(toastId, 'Update installed. Restarting…', { kind: 'success' });
    } catch (err) {
      console.error('[update] ✗ failed to install update', err);
      updateToast(toastId, "Couldn't install the update.", { kind: 'error' });
    }
  };

  const dismissUpdate = () => {
    updateDismissed.value = true;
  };

  const openBook = (book: Book) => {
    console.log('[library] open book', { id: book.id, title: book.title });
    activeBook.value = book;
  };

  const refreshProgress = async () => {
    try {
      const result = await listProgress();
      const percentages: Record<string, number> = {};
      for (const bookId in result) {
        percentages[bookId] = result[bookId].percentage;
      }
      progressById.value = percentages;
    } catch (err) {
      console.error('Failed to refresh progress:', err);
    }
  };

  const closeBook = () => {
    console.log('[library] close book');
    activeBook.value = null;
    // ReaderView flushes the final position while unmounting; wait a moment
    // so the library picks up the freshly saved percentage.
    setTimeout(() => {
      if (!cancelled) void refreshProgress();
    }, 250);
  };

  const visibleBooks = computed(() => {
    const term = query.value.trim().toLowerCase();
    if (!term) return books.value;
    return books.value.filter(
      (b) =>
        b.title.toLowerCase().includes(term) ||
        (b.author ?? '').toLowerCase().includes(term),
    );
  });

  const updateInfo = computed(() =>
    updateDismissed.value ? null : updateInfoRaw.value,
  );

  const canInstallUpdate = computed(
    () => !!updateInfo.value?.canInstall,
  );

  return reactive({
    books,
    visibleBooks,
    activeBook,
    loadingLibrary,
    importing,
    query,
    setQuery: (value: string) => {
      query.value = value;
    },
    tab,
    setTab,
    progressById,
    updateInfo,
    canInstallUpdate,
    importBook,
    removeBook: remove,
    installUpdate,
    dismissUpdate,
    openBook,
    closeBook,
    feed,
    loadMore,
    loadingFeed,
    feedFailed,
    online,
    syncOnline,
    discoverQuery,
    discoverCategory,
    discoverSort,
    discoverCategories: DISCOVER_CATEGORIES,
    discoverCategoryLabel,
    discoverContext,
    discoverCanLoadMore,
    hasDiscoverFilters,
    setDiscoverQuery,
    clearDiscoverQuery,
    setDiscoverCategory,
    setDiscoverSort,
    clearDiscoverFilters,
    openingBookId,
    openDiscoverBook,
  });
}

export type LibraryViewModel = ReturnType<typeof useLibraryViewModel>;