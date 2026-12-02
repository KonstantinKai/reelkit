---
title: React API Reference
url: https://reelkit.dev/docs/react/api
section: React
order: 2
desc: Complete reference for @reelkit/react components, props, methods, callbacks, ReelIndicator, Observe, AnimatedObserve, hooks, accessibility, and utilities.
---

# React API Reference

Reference for `@reelkit/react` components, props, methods.

## Reel Props

Type: `ReelProps`

| Prop                  | Type                                          | Default                 | Description                                                                                                        |
| --------------------- | --------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `count`               | `number`                                      | required                | Total items                                                                                                        |
| `size`                | `[number, number]`                            | -                       | Width/height. Omit = auto-measure via ResizeObserver                                                               |
| `itemBuilder`         | `(index, indexInRange, size) => ReactElement` | required                | Render each slide                                                                                                  |
| `direction`           | `'vertical' \| 'horizontal'`                  | `'vertical'`            | Scroll direction                                                                                                   |
| `initialIndex`        | `number`                                      | `0`                     | Start index                                                                                                        |
| `loop`                | `boolean`                                     | `false`                 | Infinite loop                                                                                                      |
| `enableWheel`         | `boolean`                                     | `false`                 | Mouse wheel nav                                                                                                    |
| `wheelDebounceMs`     | `number`                                      | `200`                   | Wheel debounce ms                                                                                                  |
| `enableNavKeys`       | `boolean`                                     | `true`                  | Keyboard nav                                                                                                       |
| `onNavKeyPress`       | `(increment: -1 \| 1) => void`                | -                       | Custom arrow key handler. Replaces default prev/next.                                                              |
| `transition`          | `TransitionTransformFn`                       | `slideTransition`       | Transition fn. Built-in: `slideTransition`, `fadeTransition`, `flipTransition`, `cubeTransition`, `zoomTransition` |
| `transitionDuration`  | `number`                                      | `300`                   | Animation ms                                                                                                       |
| `enableGestures`      | `boolean`                                     | `true`                  | Touch/mouse drag                                                                                                   |
| `swipeDistanceFactor` | `number`                                      | `0.12`                  | Swipe threshold (0-1)                                                                                              |
| `rangeExtractor`      | `(index, count) => number[]`                  | `defaultRangeExtractor` | Pick rendered indexes                                                                                              |
| `keyExtractor`        | `(index: number) => string`                   | -                       | Key fn for React reconciliation (useful w/ loop)                                                                   |
| `apiRef`              | `RefObject<ReelApi>`                          | -                       | Ref to API methods                                                                                                 |
| `className`           | `string`                                      | -                       | Container CSS class                                                                                                |
| `style`               | `CSSProperties`                               | -                       | Container inline styles                                                                                            |
| `ariaLabel`           | `string`                                      | -                       | Screen reader label for carousel region                                                                            |

## Callbacks

| Prop                  | Type                                       | Description               |
| --------------------- | ------------------------------------------ | ------------------------- |
| `afterChange`         | `(index, indexInRange) => void`            | Fires after slide change  |
| `beforeChange`        | `(index, nextIndex, indexInRange) => void` | Fires before slide change |
| `onSlideDragStart`    | `(index) => void`                          | Drag start                |
| `onSlideDragEnd`      | `(index) => void`                          | Drag end                  |
| `onSlideDragCanceled` | `(index) => void`                          | Drag canceled             |

## ReelApi Methods

Access via `apiRef`:

```typescript
const apiRef = useRef<ReelApi>(null);

// Navigation
apiRef.current?.next();
apiRef.current?.prev();
apiRef.current?.goTo(5); // instant
apiRef.current?.goTo(5, true); // animated

// Lifecycle
apiRef.current?.adjust(); // recalculate positions
apiRef.current?.observe(); // start observing keyboard
apiRef.current?.unobserve(); // stop observing keyboard
```

| Method                  | Type                            | Description            |
| ----------------------- | ------------------------------- | ---------------------- |
| `next()`                | `() => void`                    | Next slide             |
| `prev()`                | `() => void`                    | Prev slide             |
| `goTo(index, animate?)` | `(number, boolean?) => Promise` | Go to slide            |
| `adjust()`              | `() => void`                    | Recalc positions       |
| `observe()`             | `() => void`                    | Start keyboard observe |
| `unobserve()`           | `() => void`                    | Stop keyboard observe  |

## ReelIndicator Props

Type: `ReelIndicatorProps`

| Prop            | Type                         | Default                   | Description                                                                       |
| --------------- | ---------------------------- | ------------------------- | --------------------------------------------------------------------------------- |
| `count`         | `number`                     | auto                      | Total items. Auto-wired from parent Reel when nested; pass explicitly standalone  |
| `active`        | `number`                     | auto                      | Active index. Auto-wired from parent Reel when nested; pass explicitly standalone |
| `direction`     | `'vertical' \| 'horizontal'` | `'vertical'`              | Orientation                                                                       |
| `radius`        | `number`                     | `3`                       | Dot size px                                                                       |
| `visible`       | `number`                     | `5`                       | Max normal-sized dots                                                             |
| `gap`           | `number`                     | `4`                       | Dot gap px                                                                        |
| `activeColor`   | `string`                     | `'#fff'`                  | Active dot color                                                                  |
| `inactiveColor` | `string`                     | `'rgba(255,255,255,0.5)'` | Inactive dot color                                                                |
| `edgeScale`     | `number`                     | `0.5`                     | Scale for overflow edge dots                                                      |
| `onDotClick`    | `(index: number) => void`    | -                         | Dot click callback                                                                |
| `className`     | `string`                     | -                         | CSS class                                                                         |
| `style`         | `CSSProperties`              | -                         | Inline styles                                                                     |

## Observer Components

### Observe

Bridges core signals to React render. No parent re-render. Only children fn re-runs on signal change.

```tsx
import { Observe } from '@reelkit/react';

<Observe signals={[controller.state.index]}>
  {() => <span>Current: {controller.state.index.value}</span>}
</Observe>;
```

| Prop       | Type                         | Default  | Description                                                                                                                                                                                   |
| ---------- | ---------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `signals`  | `Subscribable[]`             | required | Signals to subscribe to. Any of them notifying re-runs the children fn — and only that fn, never the parent. A different signal on a later render is followed in place of the one it replaced |
| `children` | `() => ReactElement \| null` | required | Render fn, re-executed on each change. Read signal values inside it; a value read outside is captured once and goes stale.                                                                    |

### AnimatedObserve

Subscribes to animated value signals. Smooth interpolate via `requestAnimationFrame`.

```tsx
import { AnimatedObserve } from '@reelkit/react';

<AnimatedObserve signal={controller.state.axisValue}>
  {(value) => <div style={{ transform: `translateY(${value}px)` }} />}
</AnimatedObserve>;
```

| Prop       | Type                              | Default  | Description                                                                                                                     |
| ---------- | --------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `signal`   | `Signal<AnimatedValue>`           | required | Signal emitting `{ value, duration, done? }`. A `duration` above 0 interpolates from the current value; 0 jumps straight there. |
| `children` | `(value: number) => ReactElement` | required | Render fn receiving the interpolated value for the current frame, committed synchronously so the DOM keeps up.                  |

## SwipeToClose

`<SwipeToClose>` wraps children in container following a vertical swipe; calls `onClose` once swipe passes threshold — dismiss gesture of lightbox + stories player, for own custom overlay. Props type `SwipeToCloseProps`; `SwipeToCloseDirection` = `'up' | 'down'`.

| Prop        | Type                    | Default  | Description                                               |
| ----------- | ----------------------- | -------- | --------------------------------------------------------- |
| `direction` | `SwipeToCloseDirection` | required | `'up'` = lightbox dismiss, `'down'` = stories dismiss     |
| `onClose`   | `() => void`            | required | Called after swipe passes threshold + exit animation ends |
| `enabled`   | `boolean`               | `true`   | Turn gesture off without unmounting                       |
| `threshold` | `number`                | `0.2`    | Fraction of viewport height the swipe must cover          |
| `className` | `string`                | -        | Class on outer `<div>`                                    |
| `children`  | `ReactNode`             | required | Content moving with the swipe                             |

## SoundProvider

`<SoundProvider>` creates one `SoundController` (muted at first), hands it to children via `useSoundState`. Overlays render one; add own only around a custom player whose controls share mute state.

## OverlayPortal

`<OverlayPortal>` portals a custom overlay like the ReelKit overlays do: into `document.body`, or into a themed wrapper so the overlay inherits its font + theme vars. Unlike bare `createPortal`: takes a function reading a ref, and mounts children only once the container is known, so their mount effects see the final place. Props typed `OverlayPortalProps`.

| Prop        | Type              | Default         | Description                                                                                                                                                        |
| ----------- | ----------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `container` | `PortalContainer` | `document.body` | `Element \| (() => Element \| null) \| null`. Function form (`() => ref.current`) read once ref attached; detached element → `document.body` + one console warning |
| `children`  | `ReactNode`       | required        | The overlay                                                                                                                                                        |

```tsx
<OverlayPortal container={() => themeRef.current}>
  <div role="dialog" aria-modal="true">
    …
  </div>
</OverlayPortal>
```

## OverlayIcon

`<OverlayIcon>` draws a default overlay icon as inline `<svg>` coloured by `currentColor`, same as the lightbox + players' buttons. Use in custom slides / controls to match their look. Decorative (`aria-hidden`): label the surrounding button. Props typed `OverlayIconProps`.

| Prop          | Type                | Default  | Description                                                                                                 |
| ------------- | ------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `glyph`       | `readonly string[]` | required | Path data on a 24×24 view box: a re-exported `kIcon*` glyph (`kIconX`, `kIconChevronUp`, …) or own `d` list |
| `size`        | `number`            | required | Width + height, px                                                                                          |
| `strokeWidth` | `number`            | `2`      | Stroke width on the 24×24 view box                                                                          |

```tsx
import { OverlayIcon, kIconX } from '@reelkit/react';

<button aria-label="Close" onClick={onClose}>
  <OverlayIcon glyph={kIconX} size={24} />
</button>;
```

## createOverlayIcons

`createOverlayIcons(defaults)` builds an overlay's icon overrides; the lightbox + players are built on it, custom overlays get the same `icons` prop. `defaults` (`OverlayIconDefaults<K>`): icon name → `OverlayIcon` props drawn when nothing overrides. Returns `OverlayIconSet<K>`: `IconsContext` (provide the overlay's `icons` around its content) + `Icon` (`{ name: K; icon?: ReactNode }`; draws own `icon` → nearest overlay's entry for `name` → default). Overrides render as given (caller sizes them). Call once at module level.

```tsx
import { createOverlayIcons, kIconX } from '@reelkit/react';

const { IconsContext, Icon } = createOverlayIcons<'close'>({
  close: { glyph: kIconX, size: 24 },
});

<IconsContext.Provider value={icons}>
  <button aria-label="Close" onClick={onClose}>
    <Icon name="close" />
  </button>
</IconsContext.Provider>;
```

## Hooks

### useBodyLock

Locks body scroll. Compensates scrollbar width shift.

```typescript
import { useBodyLock } from '@reelkit/react';

// Lock body scroll when overlay is open
useBodyLock(isOpen);
```

### useOverlayUrlState

Type: `OverlayUrlStateOptions`

Builds a URL-state controller for an overlay, which you hand to a `*UrlOverlay` as its `controller` prop.

Walkthrough + examples: [URL State in the React guide](/docs/react/guide#url-state).

| Option    | Type                                                                                        | Default     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `param`   | `string`                                                                                    | required    | Query parameter carrying the active slide, e.g. `photo`. Read on the first render and fixed for the life of the component — remount (give it a `key`) to change it.                                                                                                                                                                                                                                                                                                                                                              |
| `adapter` | `UrlAdapter`                                                                                | History API | Navigation system to read/write through. Pass a router-backed adapter in a routed app so the router's location does not go stale. Read on the first render and fixed for the life of the component — remount to change it.                                                                                                                                                                                                                                                                                                       |
| `codec`   | `{ decode(raw) => Id \| null; encode(id) => string }`                                       | required    | Wire format: param text ↔ a stable identity. Travels with `locator` as a matched pair sharing the same `Id` — spread `...urlIndexKey(() => images.length)` for the default `?photo=3` index gallery, or supply your own (base64, slug) so a bookmark survives reordering. Read live: the latest render's codec handles the next decode or encode.                                                                                                                                                                               |
| `locator` | `{ locate(id) => number \| null; locateAsync?(id) => Promise<...>; identify(index) => id }` | required    | Maps the identity to a position and owns its own validity: `locate` (sync), `locateAsync` (async fallback for a paginated gallery), `identify` (writes). For a plain index gallery spread `...urlIndexKey(() => images.length)` — it supplies this locator plus the matching codec and bounds `?photo=3` against the live count so a stale `?photo=99` heals out of the URL. Read live: the latest render's locator answers the next lookup, and adding or removing `locateAsync` between renders takes effect on the next miss. |

### useReactRouterUrlAdapter

A `UrlAdapter` backed by React Router. Pass it as the `adapter` option of `useOverlayUrlState` in a routed app so the router stays the single source of navigation truth — writing `history.pushState` behind the router leaves its location stale and its next navigation drops the parameter. Writes touch the query only, so the pathname and hash ride along untouched. Every change reports whether the router pushed on the same page, replaced, or stepped through history, so a gallery opened from a `<Link>` closes with one back step.

Ships from its own subpath, so an app without a router never pulls `react-router-dom` in. `react-router-dom` is an optional peer dependency.

```tsx
import { useReactRouterUrlAdapter } from '@reelkit/react/react-router-url-adapter';

const adapter = useReactRouterUrlAdapter();
const photo = useOverlayUrlState({
  param: 'photo',
  adapter,
  ...urlIndexKey(() => images.length),
});
```

### useReelContext

`useReelContext()` → `ReelContextValue` of nearest parent `<Reel>`, or `null` outside one. `<ReelIndicator>` uses it to connect itself; use in own controls rendered as `<Reel>` children. `ReelContext` = context object behind it — provide own value only in tests or custom wrappers.

| Property | Type                                                  | Description                                    |
| -------- | ----------------------------------------------------- | ---------------------------------------------- |
| `index`  | `Signal<number>`                                      | Active slide index; read `.value` in `Observe` |
| `count`  | `Signal<number>`                                      | Total slide count                              |
| `goTo`   | `(index: number, animate?: boolean) => Promise<void>` | Move to a slide, animated or not               |

### useSoundState

`useSoundState()` → `SoundController` from nearest `<SoundProvider>`; throws outside one. Reel player, lightbox, stories player wrap content in a provider → custom controls passed via render props can read / toggle mute.

### useFullscreen

`useFullscreen({ ref })` drives Fullscreen API for element in `ref`; exits on unmount. Argument `UseFullscreenProps`, returns `UseFullscreenResult` tuple: `[0]` `Signal<boolean>` fullscreen state (read in `Observe`), `[1]` request (leaves other fullscreen element first), `[2]` exit, `[3]` toggle — each `() => Promise<void>`.

## Accessibility

`<Reel>` renders `role="region"` + `aria-roledescription="carousel"`. Set `ariaLabel` for screen reader name. Polite live region announces "Slide N of M" on change, no re-render. Inactive slides get `inert` — focus + AT skip them.

`<ReelIndicator>` renders `role="tablist"` w/ roving tabindex on dots. Arrow keys move focus, Enter/Space activates slide.

Custom modal around `<Reel>`? `captureFocusForReturn`, `createFocusTrap`, `getFocusableElements` re-exported from `@reelkit/react` for focus return + trap.

## Utilities

### createDefaultKeyExtractorForLoop

Key extractor handling duplicate indexes when `loop` on.

```tsx
import { createDefaultKeyExtractorForLoop } from '@reelkit/react';

<Reel
  count={items.length}
  size={size}
  loop
  keyExtractor={createDefaultKeyExtractorForLoop(items.length)}
  itemBuilder={...}
/>
```

### Size detection

`observeElementSize`, `getViewportSize`, `observeViewportSize`, `isMobileWidth`, `fitAspectRatio`, `isTouchDevice` re-exported from `@reelkit/react` — custom overlay sizes itself like reelkit ones. See core API Size Detection.

### Autoplay and download

`createTimerController`, `createSlideshowController`, `downloadFile` re-exported from `@reelkit/react`: timer behind stories players, slideshow behind lightbox `autoAdvance`, helper behind its download button. See core API Autoplay + Download.

### Video playback

`playVideo(video)` re-exported from `@reelkit/react` for custom video slides. `video.play().catch(...)` throws in older Safari + jsdom (`play()` returns nothing); `playVideo` always returns a promise, sync throw → rejection, so `.catch` is safe everywhere. See core API Video Utilities.

### Overlay icons

`kIcon*` glyphs (`kIconX`, `kIconChevronLeft`, `kIconChevronRight`, `kIconChevronUp`, `kIconChevronDown`, `kIconVolume2`, `kIconVolumeX`, `kIconPlay`, `kIconPause`, `kIconMaximize`, `kIconMinimize`, `kIconDownload`, `kIconHeart`, `kIconImageOff`) re-exported from `@reelkit/react` for `OverlayIcon`. See core API Overlay Icons.
