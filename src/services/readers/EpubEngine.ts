// src/services/readers/EpubEngine.ts
import ePub, { Book, Rendition } from 'epubjs';
import { ReaderEngine, ReaderLocation } from '../../types/reader';
import { readFile } from '@tauri-apps/plugin-fs';

export class EpubEngine implements ReaderEngine {
  private book: Book | null = null;
  private rendition: Rendition | null = null;
  private locationCb: ((loc: ReaderLocation) => void) | null = null;
  private contentClickCb: (() => void) | null = null; // add this
  private scrollTimer: ReturnType<typeof setTimeout> | null = null;
  private scrollTargets: HTMLElement[] = [];
  private onScroll = () => {
    if (this.scrollTimer) clearTimeout(this.scrollTimer);
    this.scrollTimer = setTimeout(() => {
      this.scrollTimer = null;
      this.emitCurrentLocation();
    }, 120);
  };

  private emitCurrentLocation() {
    if (!this.locationCb) return;
    const loc = this.getCurrentLocation();
    if (!loc.cfi && !loc.page) return;
    this.locationCb(loc);
  }

  async load(filePath: string, container: HTMLElement) {
    const bytes = await readFile(filePath);
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    this.book = ePub(buffer);
    this.rendition = this.book.renderTo(container, {
      width: '100%',
      height: '100%',
      flow: 'scrolled-doc',
      allowScriptedContent: true, // adds allow-scripts to the iframe sandbox

    });
        await this.rendition.display();   // line 42, already there

    // add this: no `await`, so the book opens immediately
    const book = this.book;
    const rendition = this.rendition;
    book?.ready
      .then(() => book.locations.generate(1600))
      .then(() => rendition?.reportLocation())
      .catch((err) => console.error('locations.generate failed:', err));

    this.rendition.on('relocated', (location: any) => {
      this.locationCb?.({
        page: location.start.displayed.page,
        cfi: location.start.cfi,
        percentage: location.start.percentage ?? 0,
      });
    });

    // epubjs listens for scroll on its inner container, but in scrolled-doc
    // mode that container has overflow: visible and the actual scrolling
    // happens on our outer container. Listen to both so touch scrolling on
    // Android still reports location changes.
    const managerContainer = (this.rendition as any).manager?.container as
      | HTMLElement
      | undefined;
    for (const el of [container, managerContainer]) {
      if (!el || this.scrollTargets.includes(el)) continue;
      el.addEventListener('scroll', this.onScroll, { passive: true });
      this.scrollTargets.push(el);
    }

    // forward clicks inside the content iframe to the outside world
    this.rendition.on('click', () => {
      this.contentClickCb?.();
    });
  }

  onContentClick(cb: () => void) {
    this.contentClickCb = cb;
  }
// nextPage/prevPage unchanged — rendition.next()/.prev() now advance by chapter, not page

  async goToLocation(loc: Partial<ReaderLocation>) {
    if (loc.cfi) await this.rendition?.display(loc.cfi);
  }

  getCurrentLocation(): ReaderLocation {
    const loc = this.rendition?.currentLocation() as any;
    return {
      page: loc?.start?.displayed?.page ?? 0,
      cfi: loc?.start?.cfi,
      percentage: loc?.start?.percentage ?? 0,
    };
  }
  async setDarkMode(enabled: boolean) {
  if (!this.rendition) return;
  this.rendition.themes.register('dark', {
    body: { background: '#1a1a1a !important', color: '#d4d4d4 !important' },
    'p, div, span, li, h1, h2, h3, h4, h5, h6': { color: '#d4d4d4 !important' },
    a: { color: '#8ab4f8 !important' },
  });
  this.rendition.themes.register('light', {});
  this.rendition.themes.select(enabled ? 'dark' : 'light');
}

  onLocationChange(cb: (loc: ReaderLocation) => void) {
    this.locationCb = cb;
    this.emitCurrentLocation();
  }
  async setZoom(scale: number) {
  this.rendition?.themes.fontSize(`${Math.round(scale * 100)}%`);
}
  async nextPage() {
  await this.rendition?.next();
}

  async prevPage() {
    await this.rendition?.prev();
  }

  async destroy() {
    if (this.scrollTimer) {
      clearTimeout(this.scrollTimer);
      this.scrollTimer = null;
    }
    for (const el of this.scrollTargets) {
      el.removeEventListener('scroll', this.onScroll);
    }
    this.scrollTargets = [];
    this.locationCb = null;
    this.contentClickCb = null;
    this.rendition?.destroy();
    this.book?.destroy();
  }
  

}