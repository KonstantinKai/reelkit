# @reelkit/vue-stories-player

<p>
  <a href="https://www.npmjs.com/package/@reelkit/vue-stories-player"><img src="https://img.shields.io/npm/v/@reelkit/vue-stories-player?color=6366f1&label=npm" alt="npm" /></a>
  <img src="https://img.shields.io/badge/gzip-8.2%20kB-6366f1" alt="Bundle size" />
  <img src="https://img.shields.io/badge/coverage-90%25-brightgreen" alt="Statement coverage" />
  <a href="https://github.com/KonstantinKai/reelkit"><img src="https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social" alt="Star on GitHub" /></a>
</p>

<p>
  <a href="https://vue-demo.reelkit.dev/stories-player?utm_source=npm"><img src="https://raw.githubusercontent.com/KonstantinKai/reelkit/main/assets/stories.gif" width="240" alt="An Instagram-style stories player on a phone: tapping a user's ring opens their stories, a tap moves to the next story, a swipe turns a cube to the next user, a double-tap likes the story with a heart, and closing returns to the rings." /></a>
</p>

Instagram-style stories player for Vue 3. Full-screen overlay with tap-to-advance navigation, 3D cube transition between users, auto-advance timer, segmented progress bar, and double-tap heart animation. ~8.2 kB gzip.

**[Live Demo](https://vue-demo.reelkit.dev/stories-player?utm_source=npm)**

## Installation

```bash
npm install @reelkit/vue-stories-player @reelkit/vue
```

Requires Vue 3.3 or later.

## Quick Start

```vue
<script setup lang="ts">
import { ref } from 'vue';
import {
  StoriesOverlay,
  StoriesRingList,
  type StoriesGroup,
} from '@reelkit/vue-stories-player';
import '@reelkit/vue-stories-player/styles.css';

const groups: StoriesGroup[] = [
  {
    author: { id: 'u1', name: 'Alice', avatar: '/alice.jpg' },
    stories: [
      { id: 's1', mediaType: 'image', src: '/story1.jpg' },
      {
        id: 's2',
        mediaType: 'video',
        src: '/story2.mp4',
        poster: '/poster.jpg',
      },
    ],
  },
  {
    author: { id: 'u2', name: 'Bob', avatar: '/bob.jpg' },
    stories: [{ id: 's3', mediaType: 'image', src: '/story3.jpg' }],
  },
];

const isOpen = ref(false);
const groupIndex = ref(0);

const openGroup = (index: number) => {
  groupIndex.value = index;
  isOpen.value = true;
};
</script>

<template>
  <StoriesRingList :groups="groups" @select="openGroup" />
  <StoriesOverlay
    v-model:is-open="isOpen"
    :groups="groups"
    :initial-group-index="groupIndex"
  />
</template>
```

## Features

- Tap left/right to navigate stories within a group
- Swipe left/right with 3D cube transition between users
- Auto-advance timer with segmented progress bar
- Tap-and-hold to pause (auto-hides UI)
- Double-tap heart animation
- Video stories with autoplay and sound toggle
- Swipe down to close
- Keyboard navigation (Arrow keys, Escape)
- Story ring list with viewed/unviewed gradient
- Sliding window progress bar for 50+ stories
- Scoped slots for header, footer, slides and more
- Desktop navigation arrows
- Built-in icons, no icon library needed — replace any of them by name through `icons`
- Optional Instagram-style desktop carousel of neighbouring groups
- URL-driven overlay: a shareable link per story, back button closes

## API Reference

### StoriesOverlay Props

| Prop                      | Type                           | Default          | Description                                                                                            |
| ------------------------- | ------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------ |
| `isOpen`                  | `boolean`                      | required         | Controls overlay visibility; bind with `v-model:is-open`                                               |
| `groups`                  | `StoriesGroup[]`               | required         | Story groups to display                                                                                |
| `ariaLabel`               | `string`                       | `Stories player` | Accessible label of the dialog                                                                         |
| `teleportTo`              | `string \| HTMLElement`        | `'body'`         | Selector or element the player teleports to, looked up on open                                         |
| `initialGroupIndex`       | `number`                       | `0`              | Starting group index                                                                                   |
| `initialStoryIndex`       | `number`                       | resumed or `0`   | Starting story index; wins over any resume                                                             |
| `groupTransition`         | `TransitionTransformFn`        | cube             | Transition between groups                                                                              |
| `defaultImageDuration`    | `number`                       | `5000`           | Image auto-advance duration (ms)                                                                       |
| `tapZoneSplit`            | `number`                       | `0.3`            | Left zone ratio (0-1)                                                                                  |
| `hideUiOnPause`           | `boolean`                      | `true`           | Hide the progress bar and header while paused by a long press                                          |
| `enableKeyboard`          | `boolean`                      | `true`           | Enable keyboard navigation                                                                             |
| `innerTransitionDuration` | `number`                       | `200`            | Story crossfade duration (ms)                                                                          |
| `minSegmentWidth`         | `number`                       | `8`              | Min progress segment width (px)                                                                        |
| `desktopLayout`           | `'single' \| 'carousel'`       | `'single'`       | `'carousel'`: neighbouring groups as preview cards beside the story on desktop                         |
| `chromePlacement`         | `'overlay' \| 'group'`         | `'overlay'`      | `'group'`: each group carries its own progress bar and header, turning with it like Instagram          |
| `viewed`                  | `StoriesViewedStateController` | —                | From `createStoriesViewedStateController()`: resume, recording and muted card rings for watched groups |
| `resumeStoryIndex`        | `(groupIndex) => number`       | —                | Where an unvisited group opens; wins over `viewed`                                                     |
| `icons`                   | `StoriesIcons`                 | —                | Icon components that replace the defaults by name                                                      |

### Icons

The default icons ship with the package. Pass `icons` to replace any of them
by name: `close`, `prev`, `next`, `soundOn`, `soundOff`, `play`, `pause`,
`error`. Each value is a Vue component rendered without props, so size it
yourself; a name left out keeps its default.

```vue
<script setup lang="ts">
import type { StoriesIcons } from '@reelkit/vue-stories-player';
import CloseIcon from './CloseIcon.vue';

const icons: StoriesIcons = { close: CloseIcon };
</script>

<template>
  <StoriesOverlay v-model:is-open="open" :groups="groups" :icons="icons" />
</template>
```

A `StoryHeader` you render yourself takes its own `icons` (`close`, `soundOn`,
`soundOff`, `play`, `pause`), which win over the overlay's; one inside the
`#header` slot inherits the overlay's `icons`.

### Events

| Event            | Payload                  | Description                                  |
| ---------------- | ------------------------ | -------------------------------------------- |
| `close`          | —                        | The viewer closed the player                 |
| `update:is-open` | `boolean`                | Emitted on close — enables `v-model:is-open` |
| `story-change`   | `groupIndex, storyIndex` | After story navigation                       |
| `group-change`   | `groupIndex`             | After group switch                           |
| `story-viewed`   | `groupIndex, storyIndex` | When a story is shown                        |
| `story-complete` | `groupIndex, storyIndex` | When a story's timer runs out                |
| `double-tap`     | `groupIndex, storyIndex` | On double-tap (heart)                        |
| `pause`          | —                        | On tap-and-hold or the pause button          |
| `resume`         | —                        | On release or the play button                |
| `api-ready`      | `StoriesApi`             | Emitted with the imperative API              |

The same `StoriesApi` (`nextStory`, `prevStory`, `nextGroup`, `prevGroup`, `goToGroup`, `pause`, `resume`) is available through a template ref.

### Scoped Slots

| Slot           | Scope type              | Scope                                                                                                                                 |
| -------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `header`       | `HeaderSlotScope`       | `author, story, storyIndex, isPaused, isMuted, isVideo, groupIndex, isActive, onToggleSound, onTogglePause, onClose`                  |
| `footer`       | `FooterSlotScope`       | `author, story, storyIndex`                                                                                                           |
| `slide`        | `SlideSlotScope`        | `story, index, groupIndex, isActive, size, activeGroupIndex, activeStoryIndex, onDurationReady, onReady, onWaiting, onError, onEnded` |
| `navigation`   | `NavigationSlotScope`   | `onPrevStory, onNextStory, onPrevGroup, onNextGroup`                                                                                  |
| `progressBar`  | `ProgressBarSlotScope`  | `totalStories, activeIndex, progress, group, groupIndex, isActive`                                                                    |
| `loading`      | `LoadingSlotScope`      | `story, storyIndex, groupIndex`                                                                                                       |
| `error`        | `ErrorSlotScope`        | `story, storyIndex, groupIndex`                                                                                                       |
| `groupPreview` | `GroupPreviewSlotScope` | `group, groupIndex, story, offset, viewedCount, onOpen`                                                                               |

A slot that renders nothing falls back to the default.

### StoriesUrlOverlay

Takes every `StoriesOverlay` prop except `isOpen`, `initialGroupIndex` and `initialStoryIndex`, plus a `controller`. The `?story=<group>.<story>` parameter opens the player, every story change updates it, and one back step closes.

| Prop         | Type                                  | Default  | Description                                                                                                        |
| ------------ | ------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `controller` | `UrlStateController<TwoAxisPosition>` | required | From `useOverlayUrlState` spread with `urlIndexTwoAxisKey(...)`; `outer` is the group, `inner` the story within it |

It emits every `StoriesOverlay` event except `update:is-open` — the URL owns
the open state, so there is no `v-model:is-open`. `close` is emitted after the
parameter is cleared.

### StoriesRingList Props

| Prop       | Type                           | Default  | Description                                                          |
| ---------- | ------------------------------ | -------- | -------------------------------------------------------------------- |
| `groups`   | `StoriesGroup[]`               | required | Story groups                                                         |
| `viewed`   | `StoriesViewedStateController` | -        | Rings follow it by themselves; the same controller the overlay takes |
| `ringSize` | `number`                       | `64`     | Ring diameter (px)                                                   |

Emits `select` with the group index when a ring is tapped.

### Sub-components

For building your own ring list, header or slides inside the slots. Each with
props exports its props type as `<Name>Props`.

| Component           | Props                                                                                                                                                                                                                  | Description                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `StoriesRing`       | `author: AuthorInfo`, `totalStories`, `viewedCount` (required), `size` (default `68`), `gradientColors: string[]`, `viewedColor`                                                                                       | One avatar ring; emits `click`. Watched groups draw a muted ring       |
| `CanvasProgressBar` | `totalStories`, `activeIndex: Signal<number>`, `progress: Signal<number>` (required), `gap` (default `2`), `barHeight` (default `2`), `minSegmentWidth` (default `8`), `bgColor`, `fillColor`, `live` (default `true`) | Segmented canvas progress bar with a sliding window for long groups    |
| `StoryHeader`       | `author` and `onClose` (required), `createdAt: string \| Date`, `isPaused`, `isMuted`, `isVideo`, `isLoading`, `isError` (all default `false`), `visible` (default `true`), `onTogglePause`, `onToggleSound`, `icons`  | Default header: avatar, name, relative time, pause, sound and close    |
| `HeartAnimation`    | -                                                                                                                                                                                                                      | Double-tap heart; emits `complete` when the animation ends             |
| `ImageStorySlide`   | `src` (required), `aspectRatio`, `onLoad`, `onError`                                                                                                                                                                   | Cover-fit image story                                                  |
| `VideoStorySlide`   | `src`, `groupIndex`, `storyIndex`, `activeGroupIndex: Signal<number>`, `activeStoryIndex: Signal<number>` (required), `poster`, `onDurationReady`, `onPlaying`, `onWaiting`, `onEnded`, `onError`                      | Video story on the shared `<video>` element, playing only while active |

`useAttachViewedState(() => viewed)` reads the viewed store and follows other
tabs while the calling component is mounted. `StoriesOverlay` and
`StoriesRingList` call it themselves; call it in the page that owns the
controller when the overlay mounts only once it opens
(`<StoriesOverlay v-if="open" …>`).

### Types

`StoriesOverlay` and `StoriesUrlOverlay` are generic over the story shape:
extend `StoryItem` with your own fields and the type is inferred from `groups`,
so passing anything else is a type error. Vue does not carry that type into a
scoped slot, so annotate a slot binding with its exported scope type, for
example `#header="{ story }: HeaderSlotScope<MyStory>"`.

```ts
interface StoryItem {
  id: string;
  mediaType: 'image' | 'video';
  src: string;
  poster?: string;
  duration?: number;
  createdAt?: string | Date;
  /** Media aspect ratio (width / height). */
  aspectRatio?: number;
}

interface AuthorInfo {
  id: string;
  name: string;
  avatar: string;
  verified?: boolean;
}

interface StoriesGroup<T extends StoryItem = StoryItem> {
  author: AuthorInfo;
  stories: T[];
}

type MediaType = 'image' | 'video';
type DesktopLayout = 'single' | 'carousel';
type ChromePlacement = 'overlay' | 'group';
type StoriesIconKey =
  | 'close'
  | 'prev'
  | 'next'
  | 'soundOn'
  | 'soundOff'
  | 'play'
  | 'pause'
  | 'error';
type StoriesIcons = Partial<Record<StoriesIconKey, Component>>;
```

The slot-scope types are listed under [Scoped Slots](#scoped-slots). Also
exported: `StoriesApi`, `StoriesOverlayProps<T>` and `StoriesUrlOverlayProps<T>`.

## Keyboard Shortcuts

| Key          | Action                                                                         |
| ------------ | ------------------------------------------------------------------------------ |
| `ArrowLeft`  | Previous story; on a group's first story, the previous group where it was left |
| `ArrowRight` | Next story; past a group's last story, the next group (the last group closes)  |
| `Escape`     | Close overlay                                                                  |

## Styling

Class names (`.rk-stories-*`) and theme tokens (`--rk-stories-*`) are the same as in `@reelkit/react-stories-player`, so one theme fits both. Override the tokens at `:root` (or any ancestor of `.rk-stories-overlay`) — see the [Theming docs](https://reelkit.dev/docs/vue-stories-player?framework=vue#theming) for the full token table.

The player teleports to `body`, so it misses a font set on a wrapper such as Radix Themes' `.radix-themes`. Point `teleport-to` at that wrapper, with a selector or an element, to render inside it, or set `--rk-stories-font-family` to a font stack. That token has no `:root` default: until you set it, the player inherits the font of wherever it renders.

Story rings take their colours from `--rk-stories-ring-active-gradient` (stories left to watch) and `--rk-stories-ring-viewed-color` (everything seen). The defaults suit a dark page; on a light one, set them on `.rk-stories-ring-list` rather than `:root`, so the rings of the player's own carousel keep theirs.

## Documentation

Docs, demos, and customization examples at **[reelkit.dev/docs/vue-stories-player](https://reelkit.dev/docs/vue-stories-player?framework=vue)**.

## Support

If ReelKit saved you some time, a star on GitHub would mean a lot.

[![Star on GitHub](https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social)](https://github.com/KonstantinKai/reelkit)

## License

[MIT](LICENSE)
