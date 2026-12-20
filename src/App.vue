<script setup lang="ts">
import ReaderView from './views/Reader/ReaderView.vue';
import Library from './views/Library/Library.vue';
import { useLibraryViewModel } from './viewmodels/useLibraryViewModel';

const library = useLibraryViewModel();
</script>

<template>
  <ReaderView
    v-if="library.activeBook"
    :book="library.activeBook"
    @close="library.closeBook"
  />
  <Library v-else :library="library" />
</template>
