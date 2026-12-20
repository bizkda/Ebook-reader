// src/viewmodels/useBookmarkViewModel.ts
import {
  ref,
  reactive,
  watch,
  toValue,
  type MaybeRefOrGetter,
} from 'vue';
import {
  Bookmark,
  getBookmarks,
  addBookmark as addBookmarkRecord,
  removeBookmark,
} from '../services/BookmarkService';

type NewBookmark = Omit<Bookmark, 'id' | 'book_id' | 'created_at' | 'updated_at'>;

export function useBookmarkViewModel(bookId: MaybeRefOrGetter<string | null>) {
  const bookmarks = ref<Bookmark[]>([]);
  const loadingBookmarks = ref(false);
  let requestId = 0;

  watch(
    () => toValue(bookId),
    (id) => {
      const request = ++requestId;
      if (!id) {
        bookmarks.value = [];
        loadingBookmarks.value = false;
        return;
      }

      loadingBookmarks.value = true;

      getBookmarks(id)
        .then((result) => {
          if (request === requestId) bookmarks.value = result;
        })
        .catch((err) =>
          console.error('Failed to load bookmarks:', { book_id: id }, err),
        )
        .finally(() => {
          if (request === requestId) loadingBookmarks.value = false;
        });
    },
    { immediate: true },
  );

  const add = async (input: NewBookmark) => {
    const id = toValue(bookId);
    if (!id) return;
    const created = await addBookmarkRecord({ book_id: id, ...input });
    bookmarks.value = [...bookmarks.value, created];
  };

  const remove = async (id: Bookmark['id']) => {
    await removeBookmark(id);
    bookmarks.value = bookmarks.value.filter((b) => b.id !== id);
  };

  const isBookmarked = (page: number) =>
    bookmarks.value.some((b) => b.page === page);

  return reactive({
    bookmarks,
    loadingBookmarks,
    addBookmark: add,
    removeBookmark: remove,
    isBookmarked,
  });
}
