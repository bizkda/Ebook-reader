<script setup lang="ts">
import { useToasts } from '../hooks/useToasts';
import IconButton from './IconButton.vue';
import { CloseIcon } from './icons';

const { toasts, dismiss } = useToasts();
</script>

<template>
  <div class="toast-host" aria-live="polite">
    <TransitionGroup name="toast-pop">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="app-toast"
        :class="`app-toast--${toast.kind}`"
        :role="toast.kind === 'error' ? 'alert' : 'status'"
      >
        <span
          v-if="toast.sticky"
          class="app-toast-spinner"
          aria-hidden="true"
        />
        <span v-else class="app-toast-dot" aria-hidden="true" />
        <span class="app-toast-message">{{ toast.message }}</span>
        <IconButton
          size="sm"
          class="app-toast-close"
          aria-label="Dismiss message"
          @click="dismiss(toast.id)"
        >
          <CloseIcon />
        </IconButton>
      </div>
    </TransitionGroup>
  </div>
</template>

<style>
.toast-host {
  position: fixed;
  left: 50%;
  bottom: max(20px, env(safe-area-inset-bottom));
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: min(420px, calc(100vw - 32px));
  transform: translateX(-50%);
  pointer-events: none;
}
@media (min-width: 768px) {
  .toast-host { bottom: max(24px, env(safe-area-inset-bottom)); }
}
.app-toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid rgba(26, 26, 26, 0.08);
  border-left: 3px solid var(--color-primary);
  box-shadow: 0 14px 36px rgba(26, 26, 26, 0.18);
  padding: 12px 12px 12px 16px;
  font-size: 13px;
  line-height: 1.4;
  color: var(--color-fg);
}
@media (min-width: 768px) {
  .app-toast { font-size: 14px; }
}
.app-toast--success { border-left-color: var(--color-success); }
.app-toast--error { border-left-color: var(--color-error); }
.app-toast-message {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.app-toast-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: var(--color-primary);
}
.app-toast--success .app-toast-dot { background: var(--color-success); }
.app-toast--error .app-toast-dot { background: var(--color-error); }
.app-toast-spinner {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  border: 2px solid rgba(26, 26, 26, 0.14);
  border-top-color: var(--color-primary);
  animation: app-toast-spin 700ms linear infinite;
}
@keyframes app-toast-spin {
  to { transform: rotate(360deg); }
}
.app-toast-close {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
}
.toast-pop-enter-active,
.toast-pop-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.toast-pop-enter-from,
.toast-pop-leave-to {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}
.toast-pop-move {
  transition: transform 200ms ease;
}
</style>
