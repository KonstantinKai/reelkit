---
title: Reel Player
url: https://reelkit.dev/docs/reel-player
section: React
order: 3
desc: Full-screen TikTok/Reels-style video reel player overlay for React. ContentItem schema, props, callbacks, slot renderers, keyboard shortcuts, theming tokens, and CSS classes.
---

# Reel Player

Full-screen TikTok/Reels-style video reel player overlay for React. Vertical reel of mixed image/video content. Shared video instance, lazy preload, configurable slot renderers, accessible focus management, full theming via CSS custom properties.

## Install

```bash
npm install @reelkit/react-reel-player
```

```ts
import {
  ReelPlayerOverlay,
  type ContentItem,
} from '@reelkit/react-reel-player';
import '@reelkit/react-reel-player/styles.css';
```

## Quick Start

```tsx
import { useState } from 'react';
import {
  ReelPlayerOverlay,
  type ContentItem,
} from '@reelkit/react-reel-player';
import '@reelkit/react-reel-player/styles.css';

const content: ContentItem[] = [
  {
    id: '1',
    media: [
      {
        id: 'v1',
        type: 'video',
        src: '/videos/v1.mp4',
        poster: '/posters/v1.jpg',
        aspectRatio: 16 / 9,
      },
    ],
    author: { name: 'Alex', avatar: '/avatars/a1.jpg' },
    likes: 1234,
    description: 'Sunset vibes',
  },
  // ...
];

export default function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [initialIndex, setInitialIndex] = useState(0);

  return (
    <>
      {content.map((item, i) => (
        <button
          key={item.id}
          onClick={() => {
            setInitialIndex(i);
            setIsOpen(true);
          }}
        >
          <img src={item.media[0].poster ?? item.media[0].src} />
        </button>
      ))}

      <ReelPlayerOverlay
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        content={content}
        initialIndex={initialIndex}
      />
    </>
  );
}
```

## ContentItem Schema

```ts
interface MediaItem {
  id: string;
  type: 'image' | 'video';
  src: string;
  poster?: string; // video only
  aspectRatio?: number; // declared aspect; auto-corrected on metadata load
}

interface ContentItem {
  id: string;
  media: MediaItem[]; // 1+; 2+ enables nested horizontal slider
  author?: { name: string; avatar?: string };
  likes?: number;
  description?: string;
}
```

- `MediaType` — `'image' | 'video'`, the `type` of a `MediaItem`.
- `BaseContentItem` — minimum item shape (`id`, `media`). Extend it for custom data; the overlay is generic over any `T extends BaseContentItem` (defaults to `ContentItem`).

## URL State (shareable links, back button)

Live demo: https://react-demo.reelkit.dev/reel-player-url

`ReelPlayerUrlOverlay` is a separate component whose open state lives in the URL. Build a controller with `useOverlayUrlState` from `@reelkit/react` and pass it as `controller`: the player opens itself when the param names a slide and closes when it goes away. **Opening is a link** — the href is the open action, no click handler.

> **Built-in keys.** Spread `urlIndexKey` (by position) or `urlStableIdKey` (by a stable `id`) into the controller — both re-exported from `@reelkit/react`. See the [URL State guide](/docs/core/guide#url-state) and [Core API](/docs/core/api#url-state).

```tsx
import {
  useOverlayUrlState,
  urlIndexKey,
  urlStableIdKey,
} from '@reelkit/react';
import { ReelPlayerUrlOverlay } from '@reelkit/react-reel-player';
import { Link } from 'react-router-dom';

const reel = useOverlayUrlState({
  param: 'reel',
  ...urlIndexKey(() => content.length),
});

// Opening is a link — the overlay reads the URL and opens itself.
{
  content.map((item, i) => (
    <Link key={item.id} to={`?reel=${i}`}>
      <img src={getThumbnail(item)} />
    </Link>
  ));
}

<ReelPlayerUrlOverlay controller={reel} content={content} />;
```

Full `useOverlayUrlState` options (`param`, `adapter`, `codec`, `locator`): see the [React API reference](/docs/react/api#useoverlayurlstate).

- Opening pushes **one** history entry. Swiping the feed **replaces** it — N swipes add 0 entries, so one back step always leaves the player. Back closes; it does not step slides.
- **Back closes only when opened from within the app** (the link pushed an entry). A shared link opened directly in a fresh tab has no history behind it, so browser-back leaves the site — close with the ✕ button or Escape to remove the parameter in place and stay.
- Deep link `?reel=3` opens the player at that slide on load. Closing a link that arrived with the page removes the param in place rather than navigating off-site.
- A param naming no slide (stale bookmark, hand-edited) is dropped from the URL instead of leaving the address bar asserting a slide that cannot open.
- By default the param addresses the **vertical** post only (`?reel=3`). Opt into a two-axis key to also carry the inner media index of a multi-media carousel — see below.

### One key or two — pick your URL depth

The same `ReelPlayerUrlOverlay` drives either shape; it discriminates at runtime from the controller's position, so there is no mode prop. Choose the key when you build the controller:

| Key                     | Wire        | Carries                                               |
| ----------------------- | ----------- | ----------------------------------------------------- |
| `urlIndexKey(…)`        | `?reel=3`   | The vertical post only.                               |
| `urlIndexTwoAxisKey(…)` | `?reel=3.2` | The post **and** the inner media index of a carousel. |

The two wires are deliberately distinct — a two-axis key is strictly dotted (`3.0`, never a bare `3`), so a bare one-axis link does not cross-decode. Switching an app between keys invalidates any previously shared links. Pick one shape and keep it.

```tsx
import { useOverlayUrlState, urlIndexTwoAxisKey } from '@reelkit/react';

const reel = useOverlayUrlState({
  param: 'reel',
  ...urlIndexTwoAxisKey({
    outerCount: () => content.length,
    innerCounts: () => content.map((post) => post.media.length),
  }),
});

// A link now names both axes: post 3, inner media 2.
<Link to="?reel=3.2">…</Link>;
<ReelPlayerUrlOverlay controller={reel} content={content} />;
```

**Routed app — pass an adapter.** Writing `history.pushState` behind a router leaves its location stale and its next navigation drops the param:

```tsx
import { useReactRouterUrlAdapter } from '@reelkit/react/react-router-url-adapter';

const adapter = useReactRouterUrlAdapter(); // { read, subscribe, push, replace, getState, goBack }
const reel = useOverlayUrlState({
  param: 'reel',
  adapter,
  ...urlIndexKey(() => content.length),
});

<ReelPlayerUrlOverlay controller={reel} content={content} />;
```

**Stable links.** The index is positional — a bookmarked `?reel=3` opens a different post once the feed is reordered, which for a feed is the normal case rather than the exception. `urlStableIdKey` keys by each post's stable `id`, scanning the live feed — one call covers the common case:

```tsx
const reel = useOverlayUrlState({
  param: 'reel',
  ...urlStableIdKey({ items: () => content }),
});

<ReelPlayerUrlOverlay controller={reel} content={content} />;
```

Pass `hashCodec: base64UrlCodec` to base64url-encode the id in the URL — reversible obfuscation, not a cryptographic hash.

Key by a different field (a `slug`), or page an infinite feed with `locateAsync`, and build the `codec`/`locator` yourself. Two separate jobs: `codec` spells the identity into the URL (wire), `locator` finds where that identity sits (lookup).

```tsx
const reel = useOverlayUrlState({
  param: 'reel',
  codec: { decode: (raw) => raw, encode: (id) => id },
  locator: {
    locate: (id) => content.findIndex((x) => x.id === id),
    identify: (index) => content[index].id,
  },
});

<ReelPlayerUrlOverlay controller={reel} content={content} />;
```

**Infinite feeds.** `locate` is synchronous, so it can only answer for posts already loaded — a shared link to post 400 of a feed that has loaded 20 comes up empty. `locateAsync` is the fallback, called only when `locate` misses: load the pages you need, then return the index the identity turned out to have.

> **Shortcut.** Keying by the item's `id`? Skip the hand-rolled codec and locator — pass `locateAsync` straight to `urlStableIdKey({ items, locateAsync })` (it fetches on a miss, then returns the index). The fuller version below is for keying by another field, or for full control.

```tsx
const reel = useOverlayUrlState({
  param: 'reel',
  codec: { decode: (raw) => raw, encode: (id) => id },
  locator: {
    locate: (id) => content.findIndex((x) => x.id === id),
    identify: (index) => content[index].id,
    locateAsync: async (id) => {
      const loaded = await loadById(id); // or loadUntil(id) — fetch just that one, or page up to it
      if (!loaded) return null; // exhausted — link names no post
      setContent(loaded); // commit — the overlay renders from this state
      return loaded.findIndex((x) => x.id === id); // wherever it landed
    },
  },
});

<ReelPlayerUrlOverlay controller={reel} content={content} />;
```

While `locateAsync` is pending the player stays closed and the param is left alone — the deep link survives the fetch. `null` or a rejection drops the param. An answer that arrives after the URL moved on, after a close, or after unmount is discarded, so a slow fetch cannot open a slide nobody asked for.

Nothing is rendered while pending; the page already owns that loading state, so render your own skeleton. There is no timeout — the player cannot know how long the feed is, so settle with `null` when pagination is exhausted or the overlay stays closed indefinitely.

## Icons

Default icons ship with the package (no icon library needed). Replace any by name via `icons`; names left out keep default. Or swap whole controls via `renderControls` / `renderNavigation`.

```tsx
import {
  ReelPlayerOverlay,
  CloseButton,
  SoundButton,
} from '@reelkit/react-reel-player';
import { Cross, Heart, Speaker, SpeakerOff } from './my-icons';

// Rendered as given: size each icon yourself
<ReelPlayerOverlay
  isOpen={isOpen}
  onClose={handleClose}
  content={content}
  icons={{
    close: <Cross size={24} />,
    like: <Heart size={16} />,
    soundOn: <Speaker size={22} />,
    soundOff: <SpeakerOff size={22} />,
  }}
/>;

// Buttons in renderControls pick up the overlay's `icons`;
// a button's own icon prop wins over them
<ReelPlayerOverlay
  isOpen={isOpen}
  onClose={handleClose}
  content={content}
  icons={{ soundOn: <Speaker size={22} />, soundOff: <SpeakerOff size={22} /> }}
  renderControls={({ onClose }) => (
    <>
      <CloseButton onClick={onClose} icon={<Cross size={28} />} />
      <SoundButton />
    </>
  )}
/>;
```

```ts
type ReelPlayerIconKey =
  | 'close'
  | 'prev' // vertical feed arrows
  | 'next'
  | 'nestedPrev' // arrows of a multi-media post
  | 'nestedNext'
  | 'soundOn'
  | 'soundOff'
  | 'like'
  | 'error';

type ReelPlayerIcons = Partial<Record<ReelPlayerIconKey, ReactNode>>;
```

- Precedence: component's own icon prop → nearest overlay's `icons` entry → default.
- Sub-components inside `renderControls` / `renderNavigation` / `renderSlideOverlay` pick up the overlay's `icons` through context.
- Each value rendered as given → consumer sizes it.

| Component      | Icon props                    | Overlay keys overridden |
| -------------- | ----------------------------- | ----------------------- |
| `CloseButton`  | `icon`                        | `close`                 |
| `SoundButton`  | `soundOnIcon`, `soundOffIcon` | `soundOn`, `soundOff`   |
| `SlideOverlay` | `likeIcon`                    | `like`                  |

## ReelPlayerOverlay Props

Type: `ReelPlayerOverlayProps<T>` = `ReelPlayerOverlayBaseProps<T>` (visual/behavior props both overlays share) & `ReelPlayerControlledProps` (`isOpen`, `onClose`). Use the base type for a wrapper rendering either overlay.

| Prop                         | Type                                                     | Default          | Description                                                                                                                                                                                                              |
| ---------------------------- | -------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `isOpen`                     | `boolean`                                                | required         | Control overlay visibility                                                                                                                                                                                               |
| `content`                    | `T[]`                                                    | required         | Content items array (generic, defaults to `ContentItem`)                                                                                                                                                                 |
| `icons`                      | `ReelPlayerIcons`                                        | -                | Replace default icons by name; rendered as given, size them yourself (see Icons)                                                                                                                                         |
| `initialIndex`               | `number`                                                 | `0`              | Start slide index                                                                                                                                                                                                        |
| `initialInnerIndex`          | `number`                                                 | `0`              | Inner media index to open at, for the initially visible post only — lets a two-axis URL deep-link into a specific image of a multi-media post. Ignored once the user navigates.                                          |
| `apiRef`                     | `MutableRefObject<ReelApi>`                              | -                | Ref to Reel API                                                                                                                                                                                                          |
| `ariaLabel`                  | `string`                                                 | `'Video player'` | Dialog region label; screen reader announce on overlay open                                                                                                                                                              |
| `portalContainer`            | `Element \| (() => Element \| null) \| null`             | `document.body`  | Element the player renders into. Function form (`() => ref.current`) read on open; unusable target → `document.body` + one console warning                                                                               |
| `aspectRatio`                | `number`                                                 | `9/16 (0.5625)`  | Width/height ratio, desktop player container. ≤768px wide = full viewport. Zero/negative/non-finite → 9/16.                                                                                                              |
| `timeline`                   | `'auto' \| 'always' \| 'never'`                          | `'auto'`         | Built-in timeline bar gating. `'auto'` = render only videos longer than `timelineMinDurationSeconds`. `'always'` = whenever active slide video. `'never'` = disable built-in (use `renderTimeline` for custom).          |
| `timelineMinDurationSeconds` | `number`                                                 | `30`             | Min video duration (s) for `timeline='auto'` render. Short loops below threshold suppressed.                                                                                                                             |
| `renderControls`             | `(props: ControlsRenderProps) => ReactNode`              | -                | Custom controls. Replace default close + sound.                                                                                                                                                                          |
| `renderError`                | `(props: { item: T; activeIndex: number }) => ReactNode` | -                | Custom error indicator. Replace default error icon.                                                                                                                                                                      |
| `renderLoading`              | `(props: { item: T; activeIndex: number }) => ReactNode` | -                | Custom loading indicator. Replace default wave loader.                                                                                                                                                                   |
| `renderNavigation`           | `(props: NavigationRenderProps) => ReactNode`            | -                | Custom nav. Replace default vertical arrows.                                                                                                                                                                             |
| `renderNestedNavigation`     | `(props: NavigationRenderProps) => ReactNode`            | -                | Custom nav for nested horizontal slider (multi-media posts). Replace default left/right arrows.                                                                                                                          |
| `renderNestedSlide`          | `(props: NestedSlideRenderProps) => ReactNode`           | -                | Custom slide renderer for nested horizontal slider items. Use `props.defaultContent` to wrap/embed default ImageSlide/VideoSlide. Unlike `renderSlide`, null not fallback.                                               |
| `renderSlide`                | `(props: SlideRenderProps) => ReactNode \| null`         | -                | Custom slide rendering. Return null = fallback default. Use `props.defaultContent` to wrap/embed default.                                                                                                                |
| `renderSlideOverlay`         | `(item, index, isActive) => ReactNode`                   | -                | Custom overlay per slide. Replace default SlideOverlay. Return null = hide.                                                                                                                                              |
| `renderTimeline`             | `(props: TimelineRenderProps) => ReactNode`              | -                | Custom timeline bar. Invoked only when gating rules render default bar (same auto/always/never + `timelineMinDurationSeconds` logic). Use `props.defaultContent` to wrap built-in `<TimelineBar />`. Return null = hide. |

`timeline` type: `TimelineMode` (`'auto' | 'always' | 'never'`). Inside the overlay, `useTimelineState()` returns the `TimelineController` from the nearest `TimelineProvider` (throws outside one); `useTimelineStateOptional()` returns `null` there instead, for components that may render outside the player.

### Reel-Forwarded Props

Pass through to `<Reel>`. Type: `ReelProxyProps` — subset of Reel props the overlay forwards; type a wrapper that forwards them.

| Prop                  | Type      | Default | Description              |
| --------------------- | --------- | ------- | ------------------------ |
| `enableNavKeys`       | `boolean` | `true`  | Keyboard nav             |
| `enableWheel`         | `boolean` | `true`  | Mouse wheel nav          |
| `loop`                | `boolean` | `false` | Infinite loop            |
| `swipeDistanceFactor` | `number`  | `0.12`  | Swipe threshold (0-1)    |
| `transitionDuration`  | `number`  | `300`   | Transition duration (ms) |
| `wheelDebounceMs`     | `number`  | `200`   | Wheel debounce (ms)      |

## ReelPlayerUrlOverlay Props

Type: `ReelPlayerUrlOverlayProps<T>`

Takes every visual/behavior prop above except `isOpen`, replaced by a `controller` (= `ReelPlayerOverlayBaseProps<T>` & `ReelPlayerUrlControlledProps`). `initialIndex` is ignored — the controller's position picks the slide, so a value passed alongside it is overwritten on every open.

| Prop         | Type                 | Default  | Description                                                                                                                                                             |
| ------------ | -------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `controller` | `UrlStateController` | required | Controller from `useOverlayUrlState`. Its `position` decides whether the overlay is open and which slide; the overlay writes back through it on slide change and close. |

## Callbacks

| Prop                 | Type                                               | Description                                                                                                                                                         |
| -------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onClose`            | `() => void`                                       | Called on close. Required on `ReelPlayerOverlay` (you own the open state); optional on `ReelPlayerUrlOverlay`, where the URL drives closing.                        |
| `onSlideChange`      | `(index: number) => void`                          | Fire after slide change                                                                                                                                             |
| `onInnerSlideChange` | `(outerIndex: number, innerIndex: number) => void` | Fire when the active post's inner media index changes — on inner navigation and on outer activation (the activated post's current inner index, 0 for single-media). |

## Sub-Components

Reusable building blocks exported for composition in custom render props.

| Component          | Description                                                                                                                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CloseButton`      | Standalone close button with default reel-player styling. Use inside `renderControls`. `icon?` replaces the X, wins over overlay `icons.close`.                                                                                                                                       |
| `SoundButton`      | Standalone sound toggle. Must be inside a `SoundProvider` (automatically provided by `ReelPlayerOverlay`). `soundOnIcon?` / `soundOffIcon?` win over overlay `icons.soundOn` / `icons.soundOff`.                                                                                      |
| `TimelineProvider` | Supplies the timeline state that `TimelineBar` reads. Mounted automatically inside `ReelPlayerOverlay`; mount it yourself to render a `TimelineBar` standalone.                                                                                                                       |
| `TimelineBar`      | Default playback scrub bar. Reads the nearest `TimelineProvider` and renders track, buffered ranges, progress fill, and scrub pill. Theme via `--rk-reel-timeline-*`, or replace via `renderTimeline`.                                                                                |
| `SlideOverlay`     | Default gradient overlay showing author, description, and likes. Rendered automatically when content has the required fields. Use `renderSlideOverlay` to replace or hide it. `SlideOverlayProps`: `author?`, `description?`, `likes?`, `likeIcon?` (wins over overlay `icons.like`). |
| `ImageSlide`       | Default image slide; embed it from a custom `renderSlide`. `ImageSlideProps`: `src`, `size`, `className?`, `style?`, `imgClassName?`.                                                                                                                                                 |
| `VideoSlide`       | Default video slide on the shared `<video>` element; embed it from a custom `renderSlide`. `VideoSlideProps`: `src`, `poster?`, `aspectRatio`, `size`, `isActive`, `isInnerActive?`, `slideKey`, `className?`, `style?`, `onVideoRef?`, `onReady?`, `onWaiting?`, `onError?`.         |

```ts
interface CloseButtonProps {
  onClick: () => void;
  icon?: ReactNode; // wins over the overlay's icons.close
  className?: string;
  style?: React.CSSProperties;
}

interface SoundButtonProps {
  disabled?: boolean;
  soundOnIcon?: ReactNode; // wins over the overlay's icons.soundOn
  soundOffIcon?: ReactNode; // wins over the overlay's icons.soundOff
  className?: string;
  style?: React.CSSProperties;
}

interface TimelineBarProps {
  className?: string;
  style?: React.CSSProperties;
}
```

```tsx
import { CloseButton, SoundButton } from '@reelkit/react-reel-player';

<CloseButton onClick={onClose} />
<SoundButton />
```

## CSS Theming Tokens

All CSS custom properties on `:root` — app-level overrides stick. Set on higher selector to scope per-instance.

### Overlay

| Token                   | Default   | Controls                        |
| ----------------------- | --------- | ------------------------------- |
| `--rk-reel-overlay-bg`  | `#000`    | Backdrop color                  |
| `--rk-reel-overlay-z`   | `1000`    | Overlay z-index                 |
| `--rk-reel-font-family` | `inherit` | Player font; no `:root` default |

### Buttons (close, sound, nav arrows)

| Token                              | Default                    | Controls                   |
| ---------------------------------- | -------------------------- | -------------------------- |
| `--rk-reel-button-bg`              | `rgba(0, 0, 0, 0.5)`       | Default circular button bg |
| `--rk-reel-button-bg-hover`        | `rgba(255, 255, 255, 0.1)` | Nav arrow bg (base hover)  |
| `--rk-reel-button-bg-hover-strong` | `rgba(255, 255, 255, 0.2)` | Nav arrow hover bg         |
| `--rk-reel-button-fg`              | `#fff`                     | Button icon color          |
| `--rk-reel-button-size`            | `44px`                     | Button width/height        |
| `--rk-reel-button-radius`          | `50%`                      | Button border-radius       |

### UI layout

| Token                    | Default | Controls                           |
| ------------------------ | ------- | ---------------------------------- |
| `--rk-reel-ui-z`         | `10`    | Close/sound/nav z-index            |
| `--rk-reel-edge-padding` | `16px`  | Edge inset, close/sound/nav arrows |
| `--rk-reel-nav-gap`      | `8px`   | Spacing between stacked nav arrows |
| `--rk-reel-transition`   | `0.2s`  | Hover transition duration          |

### Loader & Error

| Token                       | Default                     | Controls                   |
| --------------------------- | --------------------------- | -------------------------- |
| `--rk-reel-loader-color`    | `rgba(255, 255, 255, 0.12)` | Wave loader gradient color |
| `--rk-reel-loader-duration` | `1.8s`                      | Wave loader duration       |
| `--rk-reel-error-fg`        | `rgba(255, 255, 255, 0.4)`  | Error icon + text color    |
| `--rk-reel-error-text-size` | `13px`                      | Error message font size    |

### Slide caption overlay

| Token                                       | Default                                         | Controls               |
| ------------------------------------------- | ----------------------------------------------- | ---------------------- |
| `--rk-reel-slide-overlay-bg`                | `linear-gradient(transparent, rgba(0,0,0,0.7))` | Caption scrim gradient |
| `--rk-reel-slide-overlay-padding`           | `48px 16px 16px`                                | Caption inner padding  |
| `--rk-reel-slide-overlay-name-color`        | `#fff`                                          | Author name color      |
| `--rk-reel-slide-overlay-description-color` | `rgba(255, 255, 255, 0.9)`                      | Description text color |
| `--rk-reel-slide-overlay-likes-color`       | `rgba(255, 255, 255, 0.8)`                      | Likes row text color   |

### Video & nested slider

| Token                              | Default                    | Controls                      |
| ---------------------------------- | -------------------------- | ----------------------------- |
| `--rk-reel-video-bg`               | `#000`                     | Letterbox bg behind `<video>` |
| `--rk-reel-nested-button-bg`       | `rgba(0, 0, 0, 0.5)`       | Nested arrow bg               |
| `--rk-reel-nested-button-bg-hover` | `rgba(255, 255, 255, 0.2)` | Nested arrow hover bg         |
| `--rk-reel-nested-button-size`     | `36px`                     | Nested arrow size             |
| `--rk-reel-nested-edge-padding`    | `12px`                     | Nested arrow edge inset       |

### Playback timeline bar

| Token                                     | Default                     | Controls                                  |
| ----------------------------------------- | --------------------------- | ----------------------------------------- |
| `--rk-reel-timeline-track`                | `rgba(255, 255, 255, 0.22)` | Track bg (unplayed region)                |
| `--rk-reel-timeline-buffered`             | `rgba(255, 255, 255, 0.4)`  | Buffered segments color                   |
| `--rk-reel-timeline-fill`                 | `#fff`                      | Played-progress fill color                |
| `--rk-reel-timeline-cursor`               | `#fff`                      | Scrub-handle pill color                   |
| `--rk-reel-timeline-height`               | `3px`                       | Track height at rest                      |
| `--rk-reel-timeline-height-active`        | `6px`                       | Track height on hover/focus/scrub         |
| `--rk-reel-timeline-cursor-width`         | `10px`                      | Scrub-pill width at rest                  |
| `--rk-reel-timeline-cursor-width-active`  | `14px`                      | Scrub-pill width while scrubbing          |
| `--rk-reel-timeline-cursor-height`        | `24px`                      | Scrub-pill height at rest                 |
| `--rk-reel-timeline-cursor-height-active` | `32px`                      | Scrub-pill height while scrubbing         |
| `--rk-reel-timeline-hitbox`               | `16px`                      | Extra pointer hit-area above track        |
| `--rk-reel-timeline-transition`           | `0.15s ease-out`            | Track + pill grow/shrink animation        |
| `--rk-reel-timeline-z`                    | `11`                        | Timeline z-index (above default UI layer) |

### Fonts and themed roots

Player portals to `document.body` → inherits only what `<body>` carries. App font/theme vars on a wrapper (Radix Themes `.radix-themes`) → player text falls back to browser default. Fix: `portalContainer={() => themeRef.current}` renders inside the wrapper. Wrapper must not have `transform` / `filter` / `contain` (fixed positioning becomes relative to it); wrapper stacking context (`z-index`, `isolation`, `opacity` < 1) caps `--rk-reel-overlay-z`. Alternative: keep on body, set `--rk-reel-font-family` to a literal font stack — a wrapper-scoped var like `var(--default-font-family)` resolves empty at `:root`.

## CSS Classes

### Overlay

- `.rk-reel-overlay` — fixed full-screen backdrop
- `.rk-reel-container` — player container
- `.rk-reel-loader` — wave loading animation overlay
- `.rk-reel-media-error` — error state overlay (centered icon + text)
- `.rk-reel-media-error-text` — error message text

### Controls

- `.rk-reel-button` — shared circular icon button (close, sound, nav arrows)
- `.rk-reel-close-btn` — close button
- `.rk-reel-sound-btn` — sound toggle button

### Navigation

- `.rk-reel-nav-arrows` — desktop-only arrow container (hidden at ≤768px wide)
- `.rk-reel-nav-button` — individual prev/next nav arrow

### Slide

- `.rk-reel-slide-wrapper` — wrap media + overlay

### SlideOverlay

- `.rk-reel-slide-overlay` — gradient overlay container
- `.rk-reel-slide-overlay-author` — author row (avatar + name)
- `.rk-reel-slide-overlay-avatar`, `-name`, `-description`, `-likes`

### VideoSlide

- `.rk-reel-video-container` — video wrapper
- `.rk-reel-video-element` — the `<video>` element
- `.rk-reel-video-poster` — poster image (fades out on play)
- `.rk-reel-video-poster.rk-visible` — state modifier, video paused/loading

### NestedSlider (multi-media posts)

- `.rk-reel-nested-indicator` — dot pagination
- `.rk-reel-nested-nav` — horizontal carousel arrows (hidden at ≤768px wide)
- `.rk-reel-nested-nav-next`, `.rk-reel-nested-nav-prev`

### TimelineBar

- `.rk-reel-timeline` — scrub-bar wrapper. Reuse on custom `renderTimeline` roots to inherit flush-bottom positioning, safe-area padding, touch-device slide-overlay clearance.
- `.rk-reel-timeline-track` — track (unplayed region)
- `.rk-reel-timeline-buffered` — buffered segments layer
- `.rk-reel-timeline-fill` — played-progress fill
- `.rk-reel-timeline-cursor` — scrub-handle pill (floats above track)

## Keyboard Shortcuts

| Key          | Action                     |
| ------------ | -------------------------- |
| `ArrowUp`    | Prev slide                 |
| `ArrowDown`  | Next slide                 |
| `ArrowLeft`  | Prev media (nested slider) |
| `ArrowRight` | Next media (nested slider) |
| `Escape`     | Close player               |

## Custom Slot Examples

### renderControls

```tsx
<ReelPlayerOverlay
  {...props}
  renderControls={({ isMuted, toggleSound, close }) => (
    <>
      <button onClick={close} aria-label="Close">
        ×
      </button>
      <button onClick={toggleSound}>{isMuted ? '🔇' : '🔊'}</button>
    </>
  )}
/>
```

### renderTimeline

```tsx
<ReelPlayerOverlay
  {...props}
  renderTimeline={({ defaultContent, timelineState }) => (
    <div className="rk-reel-timeline my-custom-wrapper">{defaultContent}</div>
  )}
/>
```

### Generic ContentItem

```tsx
type MyItem = ContentItem & { tags: string[] };

<ReelPlayerOverlay<MyItem>
  content={items}
  renderSlideOverlay={(item) => <Tags items={item.tags} />}
/>;
```
