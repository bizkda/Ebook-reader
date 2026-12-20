<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    size?: 'sm' | 'md';
    variant?: 'surface' | 'reader';
  }>(),
  { size: 'md', variant: 'surface' },
);

const classes = computed(
  () =>
    `icon-button icon-button--${props.variant} icon-button--${props.size}`,
);
</script>

<template>
  <button type="button" :class="classes">
    <slot />
  </button>
</template>
