// src/viewmodels/useReaderViewModel.ts
import { ref, computed, reactive, watch, onBeforeUnmount, type Ref } from 'vue';
import { PdfEngine } from '../services/readers/PdfEngine';
import { EpubEngine } from '../services/readers/EpubEngine';
import { ReaderEngine, ReaderLocation } from '../types/reader';
import { Book } from '../services/BookService';
import { getProgress, updateProgress } from '../services/ProgressService';

export function useReaderViewModel(
  book: Book,
  container: Ref<HTMLElement | null>,
) {
  let engine: ReaderEngine | null = null;
  let runId = 0;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingLocation: ReaderLocation | null = null;

  const writeProgress = (loc: ReaderLocation) => {
    void updateProgress({
      book_id: book.id,
      current_page: loc.page,
      current_cfi: loc.cfi ?? null,
      percentage: loc.percentage,
    }).catch((err) => console.error('Failed to save progress', err));
  };

  const scheduleSave = (loc: ReaderLocation) => {
    pendingLocation = loc;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = undefined;
      const pending = pendingLocation;
      pendingLocation = null;
      if (pending) writeProgress(pending);
    }, 400);
  };

  const saveNow = () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = undefined;
    }
    let loc: ReaderLocation | null = pendingLocation;
    pendingLocation = null;
    if (!loc) {
      try {
        loc = engine?.getCurrentLocation() ?? location.value;
      } catch {
        loc = location.value;
      }
    }
    if (loc && (loc.cfi || loc.page || loc.percentage > 0)) {
      writeProgress(loc);
    }
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') saveNow();
  };
  const onPageHide = () => saveNow();
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);

  const location = ref<ReaderLocation | null>(null);
  const loading = ref(true);
  const error = ref<string | null>(null);
  const contentClickTick = ref(0);
  const zoom = ref(0.8);
  const fitMode = ref(false);
  const darkMode = ref(false);
  const temperature = ref(0);

  async function init(node: HTMLElement, id: number) {
    const nextEngine: ReaderEngine =
      book.format === 'pdf' ? new PdfEngine() : new EpubEngine();
    error.value = null;
    fitMode.value = false;
    nextEngine.onZoomChange?.((scale) => {
      if (id !== runId) return;
      zoom.value = scale;
    });

    try {
      const saved = await getProgress(book.id);
      if (id !== runId) return;

      await nextEngine.load(book.file_path, node);
      if (id !== runId) {
        await nextEngine.destroy();
        return;
      }

      engine = nextEngine;
      zoom.value = nextEngine.getZoom?.() ?? zoom.value;
      if (book.format === 'pdf') fitMode.value = true;
      nextEngine.onContentClick?.(() => {
        contentClickTick.value += 1;
      });
      if (saved) {
        await nextEngine.goToLocation({
          page: saved.current_page,
          cfi: saved.current_cfi ?? undefined,
        });
        if (id !== runId) return;
      }

      nextEngine.onLocationChange((loc) => {
        if (id !== runId) return;
        location.value = loc;
        scheduleSave(loc);
      });

      loading.value = false;
    } catch (err) {
      if (id !== runId) return;
      console.error('[reader] failed to open book', err);
      error.value = err instanceof Error ? err.message : String(err);
      loading.value = false;
      void nextEngine.destroy();
    }
  }

  watch(
    container,
    (node) => {
      runId += 1;
      const id = runId;
      if (engine) {
        void engine.destroy();
        engine = null;
      }
      location.value = null;
      loading.value = true;
      if (node) void init(node, id);
    },
    { immediate: true, flush: 'post' },
  );

  onBeforeUnmount(() => {
    saveNow();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', onPageHide);
    runId += 1;
    void engine?.destroy();
    engine = null;
  });

  const setZoom = (scale: number) => {
    fitMode.value = false;
    void engine?.setZoom(scale);
    zoom.value = scale;
  };

  const fitToWindow = () => {
    if (!engine?.fitToWindow) return;
    fitMode.value = true;
    void engine.fitToWindow();
  };

  const nextPage = () => {
    void engine?.nextPage();
  };

  const prevPage = () => {
    void engine?.prevPage();
  };

  const setDarkMode = (enabled: boolean) => {
    void engine?.setDarkMode(enabled);
    darkMode.value = enabled;
  };

  const setTemperature = (value: number) => {
    temperature.value = value;
  };

  const goToBookmark = (target: { page?: number | null; cfi?: string | null }) =>
    engine?.goToLocation({
      page: target.page ?? undefined,
      cfi: target.cfi ?? undefined,
    });

  return reactive({
    location,
    loading,
    error,
    zoom,
    setZoom,
    fitMode,
    fitToWindow,
    nextPage,
    prevPage,
    darkMode,
    setDarkMode,
    temperature,
    setTemperature,
    contentClickTick,
    isPdf: book.format === 'pdf',
    isEpub: book.format === 'epub',
    currentPage: computed(() => location.value?.page ?? 1),
    currentCfi: computed(() => location.value?.cfi),
    goToBookmark,
  });
}

export type ReaderViewModel = ReturnType<typeof useReaderViewModel>;
