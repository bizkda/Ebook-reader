import { ref } from 'vue';

export type ToastKind = 'info' | 'success' | 'error';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
  /** true while work is in progress: the toast stays until it is updated or dismissed */
  sticky: boolean;
}

const toasts = ref<Toast[]>([]);
const timers = new Map<number, ReturnType<typeof setTimeout>>();
let nextId = 1;

function clearTimer(id: number) {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
}

function remove(id: number) {
  clearTimer(id);
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function scheduleDismiss(toast: Toast) {
  clearTimer(toast.id);
  if (toast.sticky) return;
  const delay = toast.kind === 'error' ? 6000 : 4000;
  timers.set(
    toast.id,
    setTimeout(() => remove(toast.id), delay),
  );
}

export function useToasts() {
  const show = (
    message: string,
    options: { kind?: ToastKind; sticky?: boolean } = {},
  ): number => {
    const toast: Toast = {
      id: nextId++,
      message,
      kind: options.kind ?? 'info',
      sticky: options.sticky ?? false,
    };
    toasts.value = [...toasts.value, toast];
    scheduleDismiss(toast);
    return toast.id;
  };

  /** Replace the text of an existing toast (e.g. progress -> done). */
  const update = (
    id: number,
    message: string,
    options: { kind?: ToastKind; sticky?: boolean } = {},
  ) => {
    const existing = toasts.value.find((toast) => toast.id === id);
    if (!existing) {
      show(message, options);
      return;
    }
    const next: Toast = {
      ...existing,
      message,
      kind: options.kind ?? existing.kind,
      sticky: options.sticky ?? false,
    };
    toasts.value = toasts.value.map((toast) => (toast.id === id ? next : toast));
    scheduleDismiss(next);
  };

  return { toasts, show, update, dismiss: remove };
}
