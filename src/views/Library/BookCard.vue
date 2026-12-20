<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';
import { convertFileSrc } from '@tauri-apps/api/core';
import type { Book } from '../../services/BookService';
import IconButton from '../../components/IconButton.vue';
import { CloseIcon } from '../../components/icons';

const props = withDefaults(
  defineProps<{
    book: Book;
    /** 0–1, or undefined if the book hasn't been opened yet */
    progress?: number;
    /** position in the list, used to stagger the entrance */
    index?: number;
  }>(),
  { progress: 0, index: 0 },
);

const emit = defineEmits<{
  open: [book: Book];
  remove: [id: string];
}>();

const clamped = computed(() => Math.min(1, Math.max(0, props.progress)));
const pct = computed(() => Math.round(clamped.value * 100));
const pagesRead = computed(() =>
  props.book.total_pages
    ? Math.round(clamped.value * props.book.total_pages)
    : null,
);
const stagger = computed(
  () =>
    ({
      '--stagger-delay': `${Math.min(props.index, 6) * 60}ms`,
    }) as CSSProperties,
);
const progressStyle = computed(
  () =>
    ({
      '--book-progress': `${pct.value}%`,
    }) as CSSProperties,
);
const coverSrc = computed(() =>
  props.book.cover_path ? convertFileSrc(props.book.cover_path) : null,
);
</script>

<template>
  <article class="book-card" :style="stagger">
    <button
      type="button"
      class="book-card-main"
      @click="emit('open', props.book)"
    >
      <img
        v-if="coverSrc"
        :src="coverSrc"
        alt=""
        aria-hidden="true"
        class="book-cover-image"
      />
      <span v-else aria-hidden="true" class="book-cover-fallback">
        <span class="book-cover-initial">
          {{ props.book.title.charAt(0).toUpperCase() }}
        </span>
      </span>

      <span class="book-card-info">
        <span class="book-card-title">{{ props.book.title }}</span>
        <span v-if="props.book.author" class="book-card-author">
          {{ props.book.author }}
        </span>

        <span class="book-card-progress-row">
          <span
            role="progressbar"
            :aria-label="`Progress for ${props.book.title}`"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="pct"
            class="book-progress-track"
          >
            <span class="book-progress-fill" :style="progressStyle" />
          </span>
          <span class="book-progress-pct">{{ pct }}%</span>
          <span v-if="pagesRead !== null" class="book-progress-pages">
            {{ pagesRead }} / {{ props.book.total_pages }} pages
          </span>
        </span>
      </span>
    </button>

    <IconButton
      size="sm"
      class="book-remove-button"
      :aria-label="`Remove ${props.book.title}`"
      @click="emit('remove', props.book.id)"
    >
      <CloseIcon />
    </IconButton>
  </article>
</template>

<style>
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
</style>
