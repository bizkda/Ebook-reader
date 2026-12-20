<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ size?: 'sm' | 'md' }>(), {
  size: 'md',
});

const classes = computed(() => `btn btn--${props.size}`);
</script>

<template>
  <button type="button" :class="classes">
    <slot />
  </button>
</template>
