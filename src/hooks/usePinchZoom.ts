import { watch, onBeforeUnmount, type Ref } from 'vue';

export function usePinchZoom(
  elRef: Ref<HTMLElement | null>,
  getZoom: () => number,
  setZoom: (z: number) => void,
  min: number,
  max: number,
) {
  let cleanup: (() => void) | null = null;

  const attach = (el: HTMLElement) => {
    let startDist = 0;
    let startZoom = 1;
    let raf = 0;

    const clamp = (z: number) => Math.min(max, Math.max(min, z));
    const dist = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = getZoom();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !startDist) return;
      e.preventDefault(); // stop the browser's own page zoom
      const next = clamp(startZoom * (dist(e.touches) / startDist));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setZoom(next));
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) startDist = 0;
    };

    // trackpad pinch on desktop (browsers send it as ctrl + wheel)
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom(clamp(getZoom() * Math.exp(-e.deltaY * 0.01)));
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  };

  const detach = () => {
    cleanup?.();
    cleanup = null;
  };

  watch(
    elRef,
    (el) => {
      detach();
      if (el) cleanup = attach(el);
    },
    { immediate: true, flush: 'post' },
  );

  onBeforeUnmount(detach);
}
