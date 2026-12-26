import { h, type VNode } from 'vue';
import Icon from './Icon.vue';

function fromPaths(...ds: string[]): () => VNode {
  return () =>
    h(Icon, null, {
      default: () => ds.map((d) => h('path', { d })),
    });
}

export const CloseIcon = fromPaths('M18 6 6 18', 'm6 6 12 12');

export const ArrowLeftIcon = fromPaths('m12 19-7-7 7-7', 'M19 12H5');

export const ChevronLeftIcon = fromPaths('m15 18-6-6 6-6');

export const ChevronRightIcon = fromPaths('m9 18 6-6-6-6');

export const MinusIcon = fromPaths('M5 12h14');

export const PlusIcon = fromPaths('M5 12h14', 'M12 5v14');

export const FitPageIcon = fromPaths(
  'M8 3H5a2 2 0 0 0-2 2v3',
  'M21 8V5a2 2 0 0 0-2-2h-3',
  'M3 16v3a2 2 0 0 0 2 2h3',
  'M16 21h3a2 2 0 0 0 2-2v-3',
);

export const SunIcon = () =>
  h(Icon, null, {
    default: () => [
      h('circle', { cx: 12, cy: 12, r: 4 }),
      h('path', { d: 'M12 2v2' }),
      h('path', { d: 'M12 20v2' }),
      h('path', { d: 'm4.93 4.93 1.41 1.41' }),
      h('path', { d: 'm17.66 17.66 1.41 1.41' }),
      h('path', { d: 'M2 12h2' }),
      h('path', { d: 'M20 12h2' }),
      h('path', { d: 'm6.34 17.66-1.41 1.41' }),
      h('path', { d: 'm19.07 4.93-1.41 1.41' }),
    ],
  });

export const MoonIcon = fromPaths('M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z');

export const BookmarkIcon = fromPaths(
  'm19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
);

export const ThermometerIcon = fromPaths(
  'M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z',
);
