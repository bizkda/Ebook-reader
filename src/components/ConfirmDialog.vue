<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    /** style the confirm button as a destructive action */
    danger?: boolean;
  }>(),
  {
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    danger: false,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const cancelButton = ref<HTMLButtonElement | null>(null);

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    emit('cancel');
  }
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      window.addEventListener('keydown', onKeydown);
      await nextTick();
      cancelButton.value?.focus();
    } else {
      window.removeEventListener('keydown', onKeydown);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <Transition name="confirm-pop">
      <div
        v-if="props.open"
        class="confirm-backdrop"
        @click.self="emit('cancel')"
      >
        <div
          class="confirm-dialog"
          role="alertdialog"
          aria-modal="true"
          :aria-label="props.title"
        >
          <h2 class="confirm-title">{{ props.title }}</h2>
          <p class="confirm-message">{{ props.message }}</p>
          <div class="confirm-actions">
            <button
              ref="cancelButton"
              type="button"
              class="confirm-button confirm-button--cancel"
              @click="emit('cancel')"
            >
              {{ props.cancelLabel }}
            </button>
            <button
              type="button"
              class="confirm-button"
              :class="
                props.danger
                  ? 'confirm-button--danger'
                  : 'confirm-button--primary'
              "
              @click="emit('confirm')"
            >
              {{ props.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style>
.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 110;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(26, 26, 26, 0.42);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}
.confirm-dialog {
  width: min(400px, 100%);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: 0 20px 50px rgba(26, 26, 26, 0.24);
  padding: 24px;
  color: var(--color-fg);
}
.confirm-title {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 24px;
  line-height: 1.15;
  letter-spacing: -0.01em;
}
.confirm-message {
  margin-top: 8px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-fg-muted);
  overflow-wrap: anywhere;
}
.confirm-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}
.confirm-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 500;
  transition:
    opacity var(--gesso-duration-fast) ease,
    transform var(--gesso-duration-fast) ease;
}
.confirm-button:hover { opacity: 0.88; }
.confirm-button:active { transform: translateY(1px) scale(0.98); }
.confirm-button:focus-visible {
  outline: 2px solid var(--color-fg);
  outline-offset: 2px;
}
.confirm-button--cancel {
  background: var(--color-surface-recessed);
  color: var(--color-fg);
}
.confirm-button--primary {
  background: #f3c9a0;
  color: #000000;
}
.confirm-button--danger {
  background: var(--color-error);
  color: #ffffff;
}
.confirm-pop-enter-active,
.confirm-pop-leave-active {
  transition: opacity 160ms ease;
}
.confirm-pop-enter-active .confirm-dialog,
.confirm-pop-leave-active .confirm-dialog {
  transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.confirm-pop-enter-from,
.confirm-pop-leave-to {
  opacity: 0;
}
.confirm-pop-enter-from .confirm-dialog,
.confirm-pop-leave-to .confirm-dialog {
  transform: translateY(12px) scale(0.97);
}
</style>
