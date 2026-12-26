// src/types/reader.ts
export interface ReaderLocation {
  page: number;
  cfi?: string;        // epub only
  percentage: number;
}

export interface ReaderEngine {
  load(filePath: string, container: HTMLElement): Promise<void>;
  goToLocation(loc: Partial<ReaderLocation>): Promise<void>;
  getCurrentLocation(): ReaderLocation;
  onLocationChange(cb: (loc: ReaderLocation) => void): void;
  onZoomChange?(cb: (scale: number) => void): void;
  getZoom?(): number;
  fitToWindow?(): Promise<void>;
  setZoom(scale: number): Promise<void>;
  setDarkMode(enabled: boolean): Promise<void>;
  onContentClick?(cb: () => void): void;
  nextPage(): Promise<void>;
  prevPage(): Promise<void>;
  destroy(): Promise<void>;
}