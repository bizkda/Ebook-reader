<script setup lang="ts">
import { ref, computed } from 'vue';
import type { CSSProperties } from 'vue';
import type { Bookmark } from '../../services/BookmarkService';
import { useBookmarkViewModel } from '../../viewmodels/useBookmarkViewModel';
import Icon from '../../components/Icon.vue';
import IconButton from '../../components/IconButton.vue';
import Button from '../../components/Button.vue';

const props = defineProps<{
  bookId: string;
  currentPage?: number;
  currentCfi?: string;
}>();

const emit = defineEmits<{
  select: [bookmark: Bookmark];
  close: [];
}>();

const vm = useBookmarkViewModel(() => props.bookId);

const page = ref<number | null>(props.currentPage ?? null);
const label = ref('');
const note = ref('');
const query = ref('');
const saving = ref(false);

async function handleAdd() {
  if (page.value === null) return;
  saving.value = true;
  try {
    await vm.addBookmark({
      page: page.value,
      // only attach the CFI if the page is the one the reader is on
      cfi: page.value === props.currentPage ? (props.currentCfi ?? null) : null,
      label: label.value.trim() || null,
      note: note.value.trim() || null,
    });
    label.value = '';
    note.value = '';
  } catch (err) {
    console.error('Failed to add bookmark:', err);
  } finally {
    saving.value = false;
  }
}

function onPageInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  page.value = value ? Number(value) : null;
}

const visible = computed(() => {
  const term = query.value.trim().toLowerCase();
  const sorted = [...vm.bookmarks].sort(
    (a, b) => (a.page ?? 0) - (b.page ?? 0),
  );
  if (!term) return sorted;
  return sorted.filter(
    (b) =>
      (b.label ?? '').toLowerCase().includes(term) ||
      (b.note ?? '').toLowerCase().includes(term) ||
      String(b.page).includes(term),
  );
});

function staggerStyle(i: number): CSSProperties {
  return {
    '--stagger-delay': `${Math.min(i, 6) * 60}ms`,
  } as CSSProperties;
}
</script>

<template>
  <div class="bookmarks-panel">
    <!-- Masthead -->
    <header class="bookmarks-header">
      <h1 class="bookmarks-title">Bookmarks</h1>
      <IconButton aria-label="Close bookmarks" @click="emit('close')">
        <Icon>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </Icon>
      </IconButton>
    </header>

    <!-- Search well -->
    <label class="bookmarks-search">
      <Icon>
        <path d="m21 21-4.34-4.34" />
        <circle cx="11" cy="11" r="8" />
      </Icon>
      <input
        v-model="query"
        type="search"
        placeholder="Search bookmarks"
        aria-label="Search bookmarks"
        class="bookmarks-search-input"
      />
    </label>

    <!-- Add strip -->
    <section class="bookmark-form">
      <div class="bookmark-form-row">
        <div>
          <div class="bookmark-form-title">Save this spot</div>
          <p class="bookmark-form-hint">
            Add a label or note, if you like
          </p>
        </div>
        <label class="bookmark-page-field">
          Page
          <input
            type="number"
            min="1"
            :value="page ?? ''"
            class="bookmark-page-input"
            @input="onPageInput"
          />
        </label>
      </div>

      <input
        v-model="label"
        type="text"
        placeholder="Label"
        class="bookmark-input"
      />
      <textarea
        v-model="note"
        placeholder="Note"
        rows="2"
        class="bookmark-note"
      />

      <Button :disabled="page === null || saving" @click="handleAdd">
        <Icon>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </Icon>
        {{ saving ? 'Saving…' : 'Add bookmark' }}
      </Button>
    </section>

    <!-- Dateline -->
    <div class="bookmarks-dateline">
      <span class="bookmarks-count">
        {{ vm.bookmarks.length }} saved
      </span>
    </div>

    <!-- Front page -->
    <section class="bookmarks-list">
      <h2 class="bookmarks-list-title">Saved pages</h2>

      <p v-if="vm.loadingBookmarks" class="bookmarks-message">Loading…</p>
      <p v-else-if="visible.length === 0" class="bookmarks-message">
        {{ vm.bookmarks.length === 0 ? 'Nothing saved yet.' : 'No matches.' }}
      </p>
      <template v-else>
        <div
          v-for="(bookmark, i) in visible"
          :key="bookmark.id"
          class="bookmark-item"
          :style="staggerStyle(i)"
        >
          <button
            class="bookmark-select"
            @click="emit('select', bookmark)"
          >
            <span class="bookmark-page-badge">
              {{ bookmark.page }}
            </span>
            <span class="bookmark-body">
              <span class="bookmark-label">
                {{ bookmark.label ?? `Page ${bookmark.page}` }}
              </span>
              <span class="bookmark-note-text">
                {{ bookmark.note ?? `Page ${bookmark.page}` }}
              </span>
            </span>
          </button>
          <IconButton
            size="sm"
            aria-label="Delete bookmark"
            @click="vm.removeBookmark(bookmark.id)"
          >
            <Icon>
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </Icon>
          </IconButton>
        </div>
      </template>
    </section>
  </div>
</template>

<style>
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
</style>
