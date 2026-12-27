<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { useReaderViewModel } from '../../viewmodels/useReaderViewModel';
import type { Book } from '../../services/BookService';
import { usePinchZoom } from '../../hooks/usePinchZoom';
import IconButton from '../../components/IconButton.vue';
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
import BookmarkView from '../Bookmarks/BookmarkView.vue';
import type { Bookmark } from '../../services/BookmarkService';

const props = defineProps<{
  book: Book;
}>();

const emit = defineEmits<{
  close: [];
}>();

const contentEl = ref<HTMLElement | null>(null);
const vm = useReaderViewModel(props.book, contentEl);

const showBookmarks = ref(false);
const ZOOM_STEP = 0.1;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 5;

const controlsVisible = ref(true);
const zoomDraft = ref<string | null>(null);
const viewerRef = ref<HTMLElement | null>(null);

usePinchZoom(viewerRef, () => vm.zoom, vm.setZoom, MIN_ZOOM, MAX_ZOOM);

watch(
  () => vm.contentClickTick,
  () => {
    controlsVisible.value = !controlsVisible.value;
  },
);

const toggleControls = () => {
  controlsVisible.value = !controlsVisible.value;
};

const commitZoom = () => {
  if (zoomDraft.value === null) return;
  const draft = zoomDraft.value;
  const value = Number(draft);
  if (!Number.isNaN(value) && draft.trim() !== '') {
    vm.setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value / 100)));
  }
  zoomDraft.value = null;
};

function onZoomInput(event: Event) {
  zoomDraft.value = (event.target as HTMLInputElement).value;
}

function onZoomKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    commitZoom();
    (event.target as HTMLInputElement).blur();
  }
}

function onTemperatureInput(event: Event) {
  vm.setTemperature(Number((event.target as HTMLInputElement).value));
}

function onBookmarkSelect(bookmark: Bookmark) {
  void vm.goToBookmark(bookmark);
  showBookmarks.value = false;
}

const controlsClass = computed(() =>
  controlsVisible.value ? 'is-visible' : 'is-hidden',
);

const warmthStyle = computed(
  () =>
    ({
      '--warmth-opacity': (vm.temperature / 100) * 0.4,
    }) as CSSProperties,
);

const stop = () => {};
</script>

<template>
  <div class="reader-screen">
    <!-- Full-bleed reader surface, always full window -->
    <div
      ref="viewerRef"
      class="reader-viewer"
      @click="toggleControls"
    >
      <Transition name="reader-loading-fade">
        <div
          v-if="vm.loading"
          class="reader-loading"
          role="status"
          aria-live="polite"
        >
          <span class="reader-loading-spinner" aria-hidden="true" />
          <span class="reader-loading-title">
            Opening “{{ props.book.title }}”…
          </span>
          <span class="reader-loading-hint">
            Loading the book and finding your place.
          </span>
        </div>
      </Transition>
      <div
        v-if="!vm.loading && vm.error"
        class="reader-loading reader-loading--error"
        role="alert"
      >
        <span class="reader-loading-title">Couldn't open this book</span>
        <span class="reader-loading-hint">{{ vm.error }}</span>
        <button
          type="button"
          class="reader-loading-back"
          @click="emit('close')"
        >
          Back to library
        </button>
      </div>
      <div ref="contentEl" class="reader-content" />
      <div class="reader-warmth-overlay" :style="warmthStyle" />
    </div>

    <!-- Top bar — floating, transparent, fades in/out -->
    <div class="reader-topbar" :class="controlsClass">
      <div class="reader-topbar-left">
        <IconButton
          variant="reader"
          class="reader-back-desktop"
          aria-label="Back to library"
          @click="emit('close')"
        >
          <ArrowLeftIcon />
        </IconButton>
        <div class="reader-title-group">
          <span class="reader-book-title">{{ props.book.title }}</span>
          <span class="reader-page-label">page {{ vm.currentPage }}</span>
        </div>
      </div>

      <div class="reader-topbar-right">
        <div class="reader-desktop-controls">
          <label class="reader-warmth-desktop">
            <ThermometerIcon />
            <input
              type="range"
              min="0"
              max="100"
              :value="vm.temperature"
              aria-label="Warmth"
              class="reader-range-desktop"
              @input="onTemperatureInput"
            />
          </label>
        </div>

        <IconButton
          variant="reader"
          class="reader-back-mobile"
          aria-label="Back to library"
          @click="emit('close')"
        >
          <ArrowLeftIcon />
        </IconButton>
        <IconButton
          variant="reader"
          aria-label="Toggle dark mode"
          @click="vm.setDarkMode(!vm.darkMode)"
        >
          <SunIcon v-if="vm.darkMode" />
          <MoonIcon v-else />
        </IconButton>
        <IconButton
          variant="reader"
          aria-label="Bookmarks"
          @click="showBookmarks = !showBookmarks"
        >
          <BookmarkIcon />
        </IconButton>
      </div>
    </div>

    <!-- Desktop page-turn rails — floating over the page -->
    <IconButton
      variant="reader"
      class="reader-rail reader-rail--prev"
      :class="controlsClass"
      :aria-label="vm.isPdf ? 'Prev page' : 'Prev chapter'"
      @click.stop="vm.prevPage()"
    >
      <ChevronLeftIcon />
    </IconButton>
    <IconButton
      variant="reader"
      class="reader-rail reader-rail--next"
      :class="controlsClass"
      :aria-label="vm.isPdf ? 'Next page' : 'Next chapter'"
      @click.stop="vm.nextPage()"
    >
      <ChevronRightIcon />
    </IconButton>

    <!-- Bottom chrome — floating, transparent, fades in/out -->
    <div class="reader-bottombar" :class="controlsClass">
      <div class="reader-tools">
        <IconButton
          variant="reader"
          class="reader-tools-mobile"
          :aria-label="vm.isPdf ? 'Prev page' : 'Prev chapter'"
          @click="vm.prevPage()"
        >
          <ChevronLeftIcon />
        </IconButton>
        <IconButton
          variant="reader"
          aria-label="Zoom out"
          @click="vm.setZoom(Math.max(MIN_ZOOM, vm.zoom - ZOOM_STEP))"
        >
          <MinusIcon />
        </IconButton>

        <input
          type="number"
          :min="MIN_ZOOM * 100"
          :max="MAX_ZOOM * 100"
          :value="zoomDraft ?? Math.round(vm.zoom * 100)"
          aria-label="Zoom percentage"
          class="reader-zoom-input"
          @input="onZoomInput"
          @blur="commitZoom"
          @keydown="onZoomKeydown"
        />

        <IconButton
          variant="reader"
          aria-label="Zoom in"
          @click="vm.setZoom(Math.min(MAX_ZOOM, vm.zoom + ZOOM_STEP))"
        >
          <PlusIcon />
        </IconButton>

        <IconButton
          variant="reader"
          class="reader-tools-mobile"
          :aria-label="vm.isPdf ? 'Next page' : 'Next chapter'"
          @click="vm.nextPage()"
        >
          <ChevronRightIcon />
        </IconButton>
      </div>

      <!-- Phone-only warmth slider -->
      <label class="reader-warmth-mobile">
        <ThermometerIcon />
        <input
          type="range"
          min="0"
          max="100"
          :value="vm.temperature"
          aria-label="Warmth"
          class="reader-range-mobile"
          @input="onTemperatureInput"
        />
      </label>
    </div>

    <!-- Bookmarks panel — direct child of the root so it sizes against the screen -->
    <template v-if="showBookmarks">
      <div
        class="bookmarks-backdrop"
        @click="showBookmarks = false"
      />
      <aside
        class="bookmarks-drawer"
        @click.stop="stop"
      >
        <BookmarkView
          :book-id="props.book.id"
          :current-page="vm.currentPage"
          :current-cfi="vm.currentCfi"
          @close="showBookmarks = false"
          @select="onBookmarkSelect"
        />
      </aside>
    </template>
  </div>
</template>

<style>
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
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 32px;
  text-align: center;
  background-color: var(--color-canvas);
  background-image: radial-gradient(
    rgba(26, 26, 26, 0.045) 1px,
    transparent 1px
  );
  background-size: 24px 24px;
  color: var(--color-fg-muted);
}
.reader-loading-spinner {
  width: 32px;
  height: 32px;
  margin-bottom: 6px;
  border-radius: 9999px;
  border: 3px solid rgba(26, 26, 26, 0.12);
  border-top-color: var(--color-primary);
  animation: reader-loading-spin 750ms linear infinite;
}
@keyframes reader-loading-spin {
  to { transform: rotate(360deg); }
}
.reader-loading-title {
  max-width: 420px;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 24px;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--color-fg);
  overflow-wrap: anywhere;
}
.reader-loading-hint {
  max-width: 360px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-fg-muted);
  overflow-wrap: anywhere;
}
.reader-loading-back {
  margin-top: 10px;
  border-radius: 9999px;
  background: var(--color-surface-recessed);
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-fg);
  transition:
    opacity var(--gesso-duration-fast) ease,
    transform var(--gesso-duration-fast) ease;
}
.reader-loading-back:hover { opacity: 0.88; }
.reader-loading-back:active { transform: translateY(1px) scale(0.98); }
.reader-loading-back:focus-visible {
  outline: 2px solid var(--color-fg);
  outline-offset: 2px;
}
.reader-loading-fade-enter-active,
.reader-loading-fade-leave-active {
  transition: opacity 220ms ease;
}
.reader-loading-fade-enter-from,
.reader-loading-fade-leave-to {
  opacity: 0;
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
  z-index: 10;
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
  color: black;
}
.reader-page-label {
  font-family: var(--font-display);
  font-size: 17px;
  line-height: 22px;
  letter-spacing: -0.01em;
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
</style>
