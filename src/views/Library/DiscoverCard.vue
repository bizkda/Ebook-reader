<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CSSProperties } from 'vue';
import type { Card } from '../../viewmodels/useLibraryViewModel';

const props = withDefaults(
  defineProps<{
    card: Card;
    /** position in the list, used to stagger the entrance */
    index?: number;
    /** true while this book is being downloaded */
    busy?: boolean;
  }>(),
  { index: 0, busy: false },
);

const emit = defineEmits<{
  open: [card: Card];
}>();

const coverFailed = ref(false);

const stagger = computed(
  () =>
    ({
      '--stagger-delay': `${Math.min(props.index, 6) * 60}ms`,
    }) as CSSProperties,
);
</script>

<template>
  <button
    type="button"
    class="book-card discover-card"
    :style="stagger"
    :disabled="props.busy"
    :aria-label="`${props.card.title} by ${props.card.author}`"
    @click="emit('open', props.card)"
  >
    <span class="book-card-main">
      <img
        v-if="props.card.cover && !coverFailed"
        :src="props.card.cover"
        alt=""
        aria-hidden="true"
        loading="lazy"
        class="book-cover-image"
        @error="coverFailed = true"
      />
      <span v-else aria-hidden="true" class="book-cover-fallback">
        <span class="book-cover-initial">
          {{ props.card.title.charAt(0).toUpperCase() }}
        </span>
      </span>

      <span class="book-card-info">
        <span class="book-card-title">{{ props.card.title }}</span>
        <span v-if="props.busy" class="book-card-author">Downloading…</span>
        <span v-else-if="props.card.author" class="book-card-author">
          {{ props.card.author }}
        </span>
      </span>
    </span>
  </button>
</template>

<style>
.discover-card {
  width: 100%;
  appearance: none;
  border: 0;
  text-align: left;
}
.discover-card .book-card-main {
  width: 100%;
}
.discover-card:focus-visible {
  outline: 2px solid #5b3fe4;
  outline-offset: 2px;
}
.discover-card:disabled {
  opacity: 0.65;
}
</style>
