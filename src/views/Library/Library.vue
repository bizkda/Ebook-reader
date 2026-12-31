<script setup lang="ts">
import { computed, ref } from 'vue';
import type {
  useLibraryViewModel,
  DiscoverSort,
} from '../../viewmodels/useLibraryViewModel';
import type { Book } from '../../services/BookService';
import Icon from '../../components/Icon.vue';
import IconButton from '../../components/IconButton.vue';
import Button from '../../components/Button.vue';
import ConfirmDialog from '../../components/ConfirmDialog.vue';
import { CloseIcon } from '../../components/icons';
import BookCard from './BookCard.vue';
import DiscoverCard from './DiscoverCard.vue';
type LibraryViewModel = ReturnType<typeof useLibraryViewModel>;
const props = defineProps<{ library: LibraryViewModel }>();
const term = computed(() => props.library.query.trim());

const pendingRemove = ref<Book | null>(null);

function askRemoveBook(id: string) {
  pendingRemove.value =
    props.library.books.find((book) => book.id === id) ?? null;
}
function cancelRemove() {
  pendingRemove.value = null;
}
async function confirmRemove() {
  const book = pendingRemove.value;
  if (!book) return;
  pendingRemove.value = null;
  await props.library.removeBook(book.id);
}

const emptyHint = computed(() => {
  if (props.library.importing) {
    return 'Adding your book… its cover will appear in a moment.';
  }
  if (!props.library.online) {
    return "You're offline, but you can still import books from your device.";
  }
  return 'Free classics from Project Gutenberg are one tap away.';
});
const feedButtonLabel = computed(() => {
  if (props.library.loadingFeed) return 'Loading…';
  if (props.library.feedFailed) return 'Retry';
  return 'Load more';
});
function onQueryInput(event: Event) {
  props.library.setQuery((event.target as HTMLInputElement).value);
}
function onDiscoverQueryInput(event: Event) {
  props.library.setDiscoverQuery((event.target as HTMLInputElement).value);
}
function onDiscoverSortChange(event: Event) {
  props.library.setDiscoverSort(
    (event.target as HTMLSelectElement).value as DiscoverSort,
  );
}
function onTabKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
event.preventDefault();
const next = props.library.tab === 'library' ? 'discover' : 'library';
  props.library.setTab(next);
const container = (event.currentTarget as HTMLElement).parentElement;
  container
    ?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)
    ?.focus();
}
</script>
<template>
  <main class="library-screen">
    <div class="library-content">
      <!-- Header -->
      <header class="lib-head">
        <div class="lib-title-wrap">
          <h1 class="lib-title">Library</h1>
          <div class="lib-meta">
            {{
              props.library.books.length === 1
                ? '1 book'
                : `${props.library.books.length} books`
            }}
          </div>
        </div>
      </header>
      <!-- Tabs -->
      <div class="library-tabs" role="tablist" aria-label="Library sections">
        <button
          type="button"
          role="tab"
          id="library-tab-shelf"
          data-tab="library"
          class="library-tab"
          :class="{ 'library-tab--active': props.library.tab === 'library' }"
          :aria-selected="props.library.tab === 'library'"
          aria-controls="library-panel-shelf"
          @click="props.library.setTab('library')"
          @keydown="onTabKeydown"
        >
          My books
          <span class="library-tab-count">{{ props.library.books.length }}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="library-tab-discover"
          data-tab="discover"
          class="library-tab"
          :class="{ 'library-tab--active': props.library.tab === 'discover' }"
          :aria-selected="props.library.tab === 'discover'"
          aria-controls="library-panel-discover"
          @click="props.library.setTab('discover')"
          @keydown="onTabKeydown"
        >
          Discover
          <span class="library-tab-count">Gutenberg</span>
        </button>
      </div>
      <!-- My books -->
      <div
        v-if="props.library.tab === 'library'"
        id="library-panel-shelf"
        role="tabpanel"
        aria-labelledby="library-tab-shelf"
        class="library-panel"
      >
        <!-- Search + import -->
        <section class="search-row" aria-label="Search and import">
          <div class="search-well">
            <Icon class="search-icon">
              <path d="m21 21l-4.34-4.34" />
              <circle cx="11" cy="11" r="8" />
            </Icon>
            <input
              type="search"
              :value="props.library.query"
              placeholder="Search titles & authors"
              aria-label="Search library"
              @input="onQueryInput"
            />
          </div>
          <IconButton
            :disabled="props.library.importing"
            aria-label="Import books"
            @click="props.library.importBook"
          >
            <Icon :size="22">
              <path d="M12 3v12m-4-4l4 4l4-4" />
              <path
                d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"
              />
            </Icon>
          </IconButton>
        </section>
        <!-- Shelf -->
        <p v-if="props.library.loadingLibrary" class="library-message">
          Loading library…
        </p>
        <div v-else-if="props.library.books.length === 0" class="empty-shelf">
        <span class="empty-shelf-icon">📖</span>
        <h2 class="empty-shelf-title">Your shelf is waiting for its first book</h2>
        <p class="empty-shelf-text">
          Import an EPUB or PDF from your device, or pick a free classic from
          Project Gutenberg. Your books, covers and reading progress are all kept
          right here.
        </p>

        <ol class="empty-shelf-steps">
          <li><strong>Add</strong> a book from your files or discover one online</li>
          <li><strong>Open</strong> it and read in the built-in reader</li>
          <li><strong>Come back</strong> any time and continue where you stopped</li>
        </ol>

        <div class="empty-shelf-actions">
          <Button
            :disabled="props.library.importing"
            @click="props.library.importBook"
          >
            {{ props.library.importing ? 'Importing…' : 'Add a book' }}
          </Button>

          <Button
            :disabled="!props.library.online"
            @click="props.library.setTab('discover')"
          >
            Discover free books
          </Button>
        </div>

        <p class="empty-shelf-hint" role="status" aria-live="polite">
          {{ emptyHint }}
        </p>
      </div>
        <template v-else>
          <p
            v-if="term && props.library.visibleBooks.length === 0"
            class="library-message"
          >
            Nothing matches “{{ props.library.query }}”.
          </p>
          <template v-else>
            <section class="book-grid" aria-label="Your books">
              <BookCard
                v-for="(book, i) in props.library.visibleBooks"
                :key="book.id"
                :book="book"
                :progress="props.library.progressById[book.id]"
                :index="i"
                @open="props.library.openBook"
                @remove="askRemoveBook"
              />
            </section>
            <!-- Import row -->
            <button
              class="import-row"
              :disabled="props.library.importing"
              @click="props.library.importBook"
            >
              <span class="book-cover book-cover--dashed" aria-hidden="true">
                <Icon class="import-icon">
                  <path d="M5 12h14m-7-7v14" />
                </Icon>
              </span>
              <span class="book-text">
                <span class="book-title">
                  {{ props.library.importing ? 'Importing…' : 'Import a book' }}
                </span>
                <span class="book-meta">
                  EPUB or PDF · added to this shelf
                </span>
              </span>
            </button>
          </template>
        </template>
      </div>
      <!-- Discover -->
      <div
        v-else
        id="library-panel-discover"
        role="tabpanel"
        aria-labelledby="library-tab-discover"
        class="library-panel"
      >
        <section class="discover-section" aria-label="Discover free books">
          <div class="discover-heading">
            <h2>Free books from Project Gutenberg</h2>
            <p>Tap a cover to download it and start reading.</p>
          </div>
          <template v-if="props.library.online">
            <section
              class="discover-controls"
              aria-label="Search and filter Gutenberg books"
            >
              <div class="search-well discover-search">
                <Icon class="search-icon">
                  <path d="m21 21l-4.34-4.34" />
                  <circle cx="11" cy="11" r="8" />
                </Icon>
                <input
                  type="search"
                  :value="props.library.discoverQuery"
                  placeholder="Search title, author, or subject"
                  aria-label="Search Gutenberg books"
                  @input="onDiscoverQueryInput"
                />
                <button
                  v-if="props.library.discoverQuery"
                  type="button"
                  class="search-clear"
                  aria-label="Clear search"
                  @click="props.library.clearDiscoverQuery"
                >
                  <CloseIcon />
                </button>
              </div>
              <div class="discover-filters">
                <div
                  class="filter-chips"
                  role="group"
                  aria-label="Filter by category"
                >
                  <button
                    type="button"
                    class="filter-chip"
                    :class="{
                      'filter-chip--active':
                        props.library.discoverCategory === null,
                    }"
                    :aria-pressed="props.library.discoverCategory === null"
                    @click="props.library.setDiscoverCategory(null)"
                  >
                    All books
                  </button>
                  <button
                    v-for="category in props.library.discoverCategories"
                    :key="category.id"
                    type="button"
                    class="filter-chip"
                    :class="{
                      'filter-chip--active':
                        props.library.discoverCategory === category.id,
                    }"
                    :aria-pressed="
                      props.library.discoverCategory === category.id
                    "
                    @click="props.library.setDiscoverCategory(category.id)"
                  >
                    {{ category.label }}
                  </button>
                </div>
                <label class="sort-control">
                  <span class="sort-label">Sort</span>
                  <select
                    :value="props.library.discoverSort"
                    aria-label="Sort Gutenberg books"
                    @change="onDiscoverSortChange"
                  >
                    <option value="downloads">Most popular</option>
                    <option value="release_date">Newest</option>
                    <option value="title">Title A–Z</option>
                    <option value="random">Random</option>
                  </select>
                </label>
              </div>
              <div class="discover-status-row">
                <p class="discover-context" role="status">
                  {{ props.library.discoverContext }}
                </p>
                <button
                  v-if="props.library.hasDiscoverFilters"
                  type="button"
                  class="link-button"
                  @click="props.library.clearDiscoverFilters"
                >
                  Clear filters
                </button>
              </div>
            </section>
            <p
              v-if="
                props.library.loadingFeed && props.library.feed.length === 0
              "
              class="library-message"
            >
              Loading books…
            </p>
            <div v-if="props.library.feed.length > 0" class="book-grid">
              <DiscoverCard
                v-for="(c, i) in props.library.feed"
                :key="c.id"
                :card="c"
                :index="i"
                :busy="props.library.openingBookId === c.id"
                @open="props.library.openDiscoverBook"
              />
            </div>
            <div
              v-else-if="!props.library.loadingFeed && !props.library.feedFailed"
              class="discover-empty"
            >
              <h3 class="discover-empty-title">No books found</h3>
              <p class="discover-empty-text">
                Try a different search term or category.
              </p>
              <Button
                v-if="props.library.hasDiscoverFilters"
                size="sm"
                @click="props.library.clearDiscoverFilters"
              >
                Clear filters
              </Button>
            </div>
            <p v-if="props.library.feedFailed" class="library-message">
              {{
                props.library.feed.length > 0
                  ? "Couldn't load the next page. Check your connection and try again."
                  : "Couldn't reach the free-book catalog. Check your connection and try again."
              }}
            </p>
            <Button
              v-if="props.library.discoverCanLoadMore"
              :disabled="props.library.loadingFeed"
              @click="props.library.loadMore"
            >
              {{ feedButtonLabel }}
            </Button>
          </template>
          <p v-else class="library-message">
            Offline. Connect to discover free books.
          </p>
        </section>
      </div>
    </div>

    <Transition name="update-pop">
      <aside
        v-if="props.library.updateInfo"
        class="update-toast"
        role="status"
        aria-live="polite"
      >
        <div class="update-toast-body">
          <span class="update-toast-title">Update available</span>
          <span class="update-toast-text">
            Version
            <strong>{{ props.library.updateInfo.latestVersion }}</strong>
            is available (you have
            {{ props.library.updateInfo.currentVersion }}).
            <template v-if="props.library.updateInfo.manualUpdateHint">
              {{ props.library.updateInfo.manualUpdateHint }}
            </template>
          </span>
        </div>
        <div class="update-toast-actions">
          <Button
            v-if="props.library.canInstallUpdate"
            size="sm"
            @click="props.library.installUpdate"
          >
            Update
          </Button>
          <IconButton
            size="sm"
            aria-label="Dismiss update notice"
            @click="props.library.dismissUpdate"
          >
            <CloseIcon />
          </IconButton>
        </div>
      </aside>
    </Transition>

    <ConfirmDialog
      :open="pendingRemove !== null"
      title="Remove this book?"
      :message="
        pendingRemove
          ? `Remove “${pendingRemove.title}” from your library? This only removes it from your shelf, not your files.`
          : ''
      "
      confirm-label="Remove"
      cancel-label="Keep book"
      danger
      @confirm="confirmRemove"
      @cancel="cancelRemove"
    />
  </main>
</template>
<style>
.library-screen {
min-height: 100vh;
width: 100%;
background-color: var(--color-canvas);
background-image:
    linear-gradient(rgba(247, 244, 239, 0.25), rgba(247, 244, 239, 0.25)),
    url("../../assets/cover.jpg");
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
.update-toast {
  position: fixed;
  right: 16px;
  bottom: max(16px, env(safe-area-inset-bottom));
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: min(380px, calc(100vw - 32px));
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-primary);
  box-shadow: 0 14px 36px rgba(26, 26, 26, 0.18);
  padding: 14px 14px 14px 16px;
  font-size: 13px;
}
@media (min-width: 768px) {
  .update-toast {
    right: 24px;
    bottom: max(24px, env(safe-area-inset-bottom));
    font-size: 14px;
  }
}
.update-toast-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.update-toast-title {
  font-weight: 600;
  color: var(--color-fg);
}
.update-toast-text {
  line-height: 1.4;
  color: var(--color-fg-muted);
}
.update-toast-text strong {
  font-weight: 600;
  color: var(--color-fg);
}
.update-toast-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
}
.update-pop-enter-active,
.update-pop-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.update-pop-enter-from,
.update-pop-leave-to {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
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
.library-tabs {
display: inline-flex;
align-self: flex-start;
gap: 4px;
padding: 4px;
border-radius: 9999px;
background: rgba(255, 255, 255, 0.75);
backdrop-filter: blur(8px);
box-shadow: 0 2px 10px rgba(26, 26, 26, 0.06);
}
.library-tab {
display: inline-flex;
align-items: center;
gap: 8px;
padding: 10px 18px;
border-radius: 9999px;
font-size: 14px;
font-weight: 500;
color: var(--color-fg-muted);
transition:
    background-color var(--gesso-duration-fast) ease,
    color var(--gesso-duration-fast) ease;
}
@media (min-width: 768px) {
  .library-tab {
padding: 10px 22px;
font-size: 15px;
  }
}
.library-tab:hover { color: var(--color-fg); }
.library-tab:focus-visible {
outline: 2px solid var(--color-fg);
outline-offset: 2px;
}
.library-tab--active {
background: var(--color-surface);
color: var(--color-fg);
box-shadow: 0 1px 4px rgba(26, 26, 26, 0.12);
}
.library-tab-count {
display: inline-flex;
align-items: center;
justify-content: center;
min-width: 22px;
padding: 1px 7px;
border-radius: 9999px;
background: rgba(26, 26, 26, 0.07);
font-size: 12px;
font-weight: 500;
line-height: 18px;
color: var(--color-fg-muted);
}
.library-tab--active .library-tab-count {
background: var(--color-primary);
color: var(--color-on-accent);
}
.library-panel {
display: flex;
flex-direction: column;
gap: 24px;
}
@media (min-width: 768px) {
  .library-panel { gap: 32px; }
}
.discover-section {
display: flex;
flex-direction: column;
gap: 16px;
}
.discover-section > .btn {
align-self: flex-start;
}
.discover-heading {
display: flex;
flex-direction: column;
gap: 4px;
}
.discover-heading h2 {
font-family: var(--font-display);
font-weight: 400;
font-size: 24px;
line-height: 1.15;
letter-spacing: -0.01em;
}
@media (min-width: 768px) {
  .discover-heading h2 { font-size: 30px; }
}
.discover-heading p {
font-size: 13px;
color: var(--color-fg-muted);
}
@media (min-width: 768px) {
  .discover-heading p { font-size: 15px; }
}
.discover-controls {
display: flex;
flex-direction: column;
gap: 12px;
}
.discover-search {
padding: 10px 12px 10px 16px;
border: 1px solid rgba(26, 26, 26, 0.05);
box-shadow: 0 2px 10px rgba(26, 26, 26, 0.06);
}
.discover-search input::-webkit-search-cancel-button {
appearance: none;
display: none;
}
.search-clear {
display: inline-flex;
flex-shrink: 0;
align-items: center;
justify-content: center;
width: 32px;
height: 32px;
border-radius: 9999px;
color: var(--color-fg-muted);
transition:
    background-color var(--gesso-duration-fast) ease,
    color var(--gesso-duration-fast) ease;
}
.search-clear:hover {
background: rgba(26, 26, 26, 0.06);
color: var(--color-fg);
}
.search-clear:focus-visible {
outline: 2px solid var(--color-fg);
outline-offset: 2px;
}
.discover-filters {
display: flex;
flex-direction: column;
gap: 10px;
}
.filter-chips {
display: flex;
gap: 8px;
min-width: 0;
overflow-x: auto;
padding: 2px;
scrollbar-width: none;
-webkit-overflow-scrolling: touch;
}
.filter-chips::-webkit-scrollbar { display: none; }
.filter-chip {
flex-shrink: 0;
appearance: none;
border: 1px solid rgba(26, 26, 26, 0.06);
border-radius: 9999px;
background: rgba(255, 255, 255, 0.78);
padding: 8px 14px;
font: inherit;
font-size: 13px;
font-weight: 500;
line-height: 18px;
color: var(--color-fg-muted);
white-space: nowrap;
transition:
    background-color var(--gesso-duration-fast) ease,
    border-color var(--gesso-duration-fast) ease,
    color var(--gesso-duration-fast) ease;
}
.filter-chip:hover {
background: var(--color-surface);
color: var(--color-fg);
}
.filter-chip:focus-visible {
outline: 2px solid var(--color-fg);
outline-offset: 2px;
}
.filter-chip--active,
.filter-chip--active:hover {
background: var(--color-fg);
border-color: var(--color-fg);
color: var(--color-surface);
}
.sort-control {
display: inline-flex;
flex-shrink: 0;
align-items: center;
align-self: flex-start;
gap: 8px;
}
.sort-label {
font-size: 13px;
color: var(--color-fg-muted);
}
.sort-control select {
appearance: none;
border: 1px solid rgba(26, 26, 26, 0.08);
border-radius: 9999px;
background-color: rgba(255, 255, 255, 0.9);
background-image: url("data:image/svg+xml,%3Csvg xmlns='http\://www\.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236e655e' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
background-repeat: no-repeat;
background-position: right 11px center;
background-size: 12px;
padding: 8px 32px 8px 12px;
font: inherit;
font-size: 13px;
font-weight: 500;
line-height: 18px;
color: var(--color-fg);
cursor: pointer;
}
.sort-control select:hover { background-color: var(--color-surface); }
.sort-control select:focus-visible {
outline: 2px solid var(--color-fg);
outline-offset: 2px;
}
@media (min-width: 768px) {
  .discover-filters {
flex-direction: row;
align-items: flex-start;
gap: 12px;
  }
  .filter-chips {
flex: 1;
flex-wrap: wrap;
overflow-x: visible;
  }
  .sort-control {
align-self: auto;
padding-top: 2px;
  }
}
.discover-status-row {
display: flex;
align-items: center;
justify-content: space-between;
gap: 12px;
padding: 0 4px;
}
.discover-context {
font-size: 13px;
color: var(--color-fg-muted);
}
.link-button {
flex-shrink: 0;
padding: 2px 0;
font: inherit;
font-size: 13px;
font-weight: 500;
color: var(--color-accent-text);
text-decoration: underline;
text-underline-offset: 2px;
}
.link-button:hover { text-decoration-thickness: 2px; }
.link-button:focus-visible {
outline: 2px solid var(--color-fg);
outline-offset: 2px;
border-radius: 4px;
}
.discover-empty {
display: flex;
flex-direction: column;
align-items: center;
gap: 10px;
border-radius: var(--radius-sm);
background: var(--color-surface);
padding: 40px 20px;
text-align: center;
}
@media (min-width: 768px) {
  .discover-empty {
gap: 12px;
border-radius: var(--radius-md);
padding: 56px 24px;
  }
}
.discover-empty-title {
font-family: var(--font-display);
font-size: 20px;
font-weight: 400;
line-height: 1.2;
}
@media (min-width: 768px) {
  .discover-empty-title { font-size: 26px; }
}
.discover-empty-text {
font-size: 13px;
color: var(--color-fg-muted);
}
@media (min-width: 768px) {
  .discover-empty-text { font-size: 15px; }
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
padding: 30px 0;
text-align: left;

width: 100%;

}
.import-row .book-title { opacity: 0.8; }
.import-icon { color: var(--color-fg-muted); }

.empty-shelf-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 420px;
  padding: 0;
  text-align: left;
  font-size: 13px;
  color: var(--color-fg);
  counter-reset: step;
}
.empty-shelf-steps li {
  display: flex;
  align-items: baseline;
  gap: 10px;
  counter-increment: step;
}
.empty-shelf-steps li::before {
  content: counter(step);
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  background: var(--color-surface-recessed);
  color: var(--color-accent-text);
  font-size: 12px;
  font-weight: 500;
  line-height: 22px;
  text-align: center;
}
@media (min-width: 768px) {
  .empty-shelf-steps { font-size: 15px; }
}

.empty-shelf-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.empty-shelf-hint {
  font-size: 13px;
  color: var(--color-fg-muted);
}

</style>
