# @reelkit/angular

<p>
  <a href="https://www.npmjs.com/package/@reelkit/angular"><img src="https://img.shields.io/npm/v/@reelkit/angular?color=6366f1&label=npm" alt="npm" /></a>
  <img src="https://img.shields.io/badge/gzip-16.7%20kB-6366f1" alt="Bundle size" />
  <img src="https://img.shields.io/badge/coverage-93%25-brightgreen" alt="Statement coverage" />
  <a href="https://github.com/KonstantinKai/reelkit"><img src="https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social" alt="Star on GitHub" /></a>
</p>

<p>
  <a href="https://angular-demo.reelkit.dev/?utm_source=npm"><img src="https://raw.githubusercontent.com/KonstantinKai/reelkit/main/assets/slider.gif" width="240" alt="A bare vertical slider of 10,000 items on a phone: two swipes up move the counter from 1 to 3, a swipe sideways pages the slider nested in item 3, typing 5000 and tapping Go jumps straight to item 5,000, and a jump back returns to item 1." /></a>
</p>

Angular bindings for `@reelkit/core`. Add a `<rk-reel>` component with a count and a template — it handles virtualization, gestures, and keyboard/wheel input. ~16.7 kB gzip.

**[Live Demo](https://angular-demo.reelkit.dev/?utm_source=npm)** · **[Open in StackBlitz](https://stackblitz.com/github/KonstantinKai/reelkit-angular-starter)**

## Installation

```bash
npm install @reelkit/angular
```

## Quick Start

```typescript
import { Component } from '@angular/core';
import {
  ReelComponent,
  ReelIndicatorComponent,
  RkReelItemDirective,
} from '@reelkit/angular';

@Component({
  standalone: true,
  imports: [ReelComponent, ReelIndicatorComponent, RkReelItemDirective],
  template: `
    <rk-reel
      [count]="items.length"
      style="width: 100%; height: 100dvh"
      direction="vertical"
      [enableWheel]="true"
    >
      <ng-template rkReelItem let-i let-size="size">
        <div
          [style.width.px]="size[0]"
          [style.height.px]="size[1]"
          [style.background]="items[i].color"
          style="display:flex;align-items:center;justify-content:center;color:#fff"
        >
          {{ items[i].title }}
        </div>
      </ng-template>
      <rk-reel-indicator direction="vertical" />
    </rk-reel>
  `,
})
export class AppComponent {
  items = [
    { title: 'Slide 1', color: '#6366f1' },
    { title: 'Slide 2', color: '#8b5cf6' },
    { title: 'Slide 3', color: '#ec4899' },
  ];
}
```

## Features

- `<rk-reel>` — virtualized slider, keeps only 3 slides in the DOM
- `<rk-reel-indicator>` — dot indicators that auto-connect to the parent via context
- `rkReelItem` structural directive for slide templates
- Measures its own size via ResizeObserver — no explicit dimensions needed
- Swipe with momentum and snap, keyboard arrows, mouse wheel
- Loop mode for infinite circular scrolling
- Tree-shakeable transitions (slide, cube, fade, flip, zoom)
- `RkSwipeToCloseDirective` (`rkSwipeToClose`) for swipe-dismissed overlays
- `<rk-overlay-icon>` (`OverlayIconComponent`) draws the default overlay icons for custom slides and controls
- `<rk-overlay-icon-outlet>` and `provideOverlayIcons` give a custom overlay the same `icons` overrides the lightbox and the players take
- `createOverlayUrlState` keeps the open overlay and its slide in the URL, so a link reopens the view
- `toAngularSignal` / `animatedSignalBridge` bridge core signals into Angular signals
- `BodyLockService` for scroll locking while an overlay is open
- `SoundStateService` for muted state on an overlay that plays media
- `ChangeDetectionStrategy.OnPush` by default
- Typed with TypeScript

## API

### rk-reel Inputs

| Input                 | Type                                                        | Default                 | Description                                                                                                            |
| --------------------- | ----------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `count`               | `number`                                                    | required                | Number of slides                                                                                                       |
| `direction`           | `'horizontal' \| 'vertical'`                                | `'vertical'`            | Slide direction                                                                                                        |
| `size`                | `[number, number]`                                          | -                       | Explicit [width, height]; measured with `ResizeObserver` when omitted                                                  |
| `initialIndex`        | `number`                                                    | `0`                     | Starting slide index                                                                                                   |
| `loop`                | `boolean`                                                   | `false`                 | Enable infinite loop; with `count` 2, pass `createDefaultKeyExtractorForLoop(count)` as `keyExtractor`                 |
| `swipeDistanceFactor` | `number`                                                    | `0.12`                  | Swipe threshold (0-1)                                                                                                  |
| `transitionDuration`  | `number`                                                    | `300`                   | Animation duration in ms                                                                                               |
| `enableNavKeys`       | `boolean`                                                   | `true`                  | Enable keyboard navigation                                                                                             |
| `enableWheel`         | `boolean`                                                   | `false`                 | Enable mouse wheel navigation                                                                                          |
| `wheelDebounceMs`     | `number`                                                    | `200`                   | Wheel debounce duration                                                                                                |
| `rangeExtractor`      | `RangeExtractor`                                            | `defaultRangeExtractor` | Picks which indexes are rendered                                                                                       |
| `keyExtractor`        | `(index: number, indexInRange: number) => string \| number` | `(index) => index`      | Track key for each rendered slide                                                                                      |
| `transition`          | `TransitionTransformFn`                                     | `slideTransition`       | Slide transform: `slideTransition`, `cubeTransition`, `fadeTransition`, `flipTransition`, `zoomTransition` or your own |
| `enableGestures`      | `boolean`                                                   | `true`                  | Enable touch and mouse drag                                                                                            |
| `interceptNavKeys`    | `boolean`                                                   | `false`                 | Emit `navKeyPressed` for arrow keys instead of moving a slide; read once, when the slider is built                     |
| `className`           | `string`                                                    | `''`                    | CSS class on the root container                                                                                        |
| `ariaLabel`           | `string`                                                    | -                       | Accessible label for the carousel region                                                                               |

### rk-reel Outputs

| Output              | Type                                                         | Description                                     |
| ------------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| `afterChange`       | `{ index: number; indexInRange: number }`                    | Fired after slide change                        |
| `beforeChange`      | `{ index: number; nextIndex: number; indexInRange: number }` | Fired before slide change                       |
| `apiReady`          | `ReelApi`                                                    | Emits the imperative API                        |
| `slideDragStart`    | `number`                                                     | Drag gesture started                            |
| `slideDragEnd`      | `number`                                                     | Drag gesture ended                              |
| `slideDragCanceled` | `number`                                                     | Drag gesture canceled (snap-back)               |
| `tapped`            | `GestureCommonEvent`                                         | Tap that did not turn into a drag               |
| `doubleTapped`      | `GestureCommonEvent`                                         | Second tap inside the double-tap window         |
| `longPressStarted`  | `GestureCommonEvent`                                         | Press held past the long-press threshold        |
| `longPressEnded`    | `GestureEvent`                                               | That press released                             |
| `navKeyPressed`     | `-1 \| 1`                                                    | Arrow key, only while `interceptNavKeys` is set |

### ReelApi

| Member      | Type                                                  | Description                                           |
| ----------- | ----------------------------------------------------- | ----------------------------------------------------- |
| `next`      | `() => void`                                          | Go to the next slide                                  |
| `prev`      | `() => void`                                          | Go to the previous slide                              |
| `goTo`      | `(index: number, animate?: boolean) => Promise<void>` | Go to a slide, animated when `animate` is `true`      |
| `adjust`    | `() => void`                                          | Recalculate positions after a resize or layout change |
| `observe`   | `() => void`                                          | Start listening to gesture, keyboard, wheel           |
| `unobserve` | `() => void`                                          | Stop listening to gesture, keyboard, wheel            |

### rkReelItem Template Context

| Variable       | Type               | Description                           |
| -------------- | ------------------ | ------------------------------------- |
| `$implicit`    | `number`           | Absolute slide index (0 to count - 1) |
| `indexInRange` | `number`           | Position in visible window (0, 1, 2)  |
| `size`         | `[number, number]` | Container [width, height]             |

### ReelIndicator Inputs

| Input           | Type                         | Default                      | Description                                      |
| --------------- | ---------------------------- | ---------------------------- | ------------------------------------------------ |
| `count`         | `number`                     | parent reel                  | Number of dots; required outside a `rk-reel`     |
| `active`        | `number`                     | parent reel                  | Active dot index; required outside a `rk-reel`   |
| `direction`     | `'horizontal' \| 'vertical'` | `'vertical'`                 | Axis the dots are laid out on                    |
| `radius`        | `number`                     | `3`                          | Dot radius in pixels                             |
| `visible`       | `number`                     | `5`                          | Full-size dots at once; the rest scale down      |
| `gap`           | `number`                     | `4`                          | Gap between dots in pixels                       |
| `activeColor`   | `string`                     | `'#fff'`                     | Color of the active dot                          |
| `inactiveColor` | `string`                     | `'rgba(255, 255, 255, 0.5)'` | Color of the inactive dots                       |
| `edgeScale`     | `number`                     | `0.5`                        | Scale applied to dots outside the visible window |
| `className`     | `string`                     | `''`                         | CSS class on the indicator container             |
| `tablistLabel`  | `string`                     | `'Slide navigation'`         | Accessible name of the `tablist` container       |

### ReelIndicator Outputs

| Output     | Type     | Description                                                    |
| ---------- | -------- | -------------------------------------------------------------- |
| `dotClick` | `number` | Index of the clicked dot; inside a `rk-reel` it also navigates |

### RkSwipeToCloseDirective

Attribute directive (`[rkSwipeToClose]`) that adds a touch swipe-to-dismiss gesture to its host: the host follows the drag and fades, and is dismissed past 20% of the viewport height.

| Member                    | Kind   | Type             | Default | Description                                              |
| ------------------------- | ------ | ---------------- | ------- | -------------------------------------------------------- |
| `rkSwipeToClose`          | input  | `boolean`        | `false` | Turns the gesture on                                     |
| `rkSwipeToCloseDirection` | input  | `'up' \| 'down'` | `'up'`  | Swipe direction that dismisses (`SwipeToCloseDirection`) |
| `dismissed`               | output | `void`           | -       | The swipe passed the threshold                           |

### OverlayIconComponent

`<rk-overlay-icon>` draws one of the default overlay icons as an inline `<svg>` coloured by `currentColor`. The host is `display: contents`, so the `<svg>` is the flex item of the surrounding button; give that button its own `aria-label`.

| Input         | Type                | Default  | Description                                                                      |
| ------------- | ------------------- | -------- | -------------------------------------------------------------------------------- |
| `glyph`       | `readonly string[]` | required | Path data on a 24×24 view box: a re-exported `kIcon*` glyph or your own `d` list |
| `size`        | `number`            | required | Width and height, in pixels                                                      |
| `strokeWidth` | `number`            | `2`      | Stroke width on the 24×24 view box                                               |

```html
<button aria-label="Close" (click)="close()">
  <rk-overlay-icon [glyph]="closeGlyph" [size]="24" />
</button>
```

### OverlayIconOutletComponent

`<rk-overlay-icon-outlet>` draws one icon with the override rules of the
lightbox and the players: the `icon` template, else the nearest overlay's
`icons` entry for `name`, else `fallback`. An overlay registers itself with
`provideOverlayIcons(() => TheOverlayComponent)` in its `providers`; it must
have an `icons` input (`OverlayIconsSource`). `OverlayIconDefaults<K>` types a
table of fallbacks, one `OverlayIconDefault` per name.

| Input      | Type                             | Default     | Description                                               |
| ---------- | -------------------------------- | ----------- | --------------------------------------------------------- |
| `name`     | `string`                         | required    | Icon name looked up in the nearest overlay's `icons`      |
| `icon`     | `TemplateRef<void> \| undefined` | `undefined` | Template passed to the component; wins over the overlay's |
| `fallback` | `OverlayIconDefault`             | required    | Glyph, size and stroke width drawn when nothing overrides |

```html
<rk-overlay-icon-outlet
  name="close"
  [icon]="closeIcon()"
  [fallback]="defaultIcons.close"
/>
```

### Services

| Service             | Provided      | Members                                                                                                                                               |
| ------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BodyLockService`   | `root`        | `lock()`, `unlock()`, `locked`; reference-counted through core's `sharedBodyLock`, so nested overlays release the body only once the last one unlocks |
| `SoundStateService` | per component | `muted` and `disabled` (Angular signals), `controller` (core `SoundController`), `toggle()`, `setDisabled(value)`, `reset()`                          |

## Documentation

Guide at **[reelkit.dev/docs/angular/guide](https://reelkit.dev/docs/angular/guide?framework=angular)**, full API reference at **[reelkit.dev/docs/angular/api](https://reelkit.dev/docs/angular/api?framework=angular)**.

## Support

If ReelKit saved you some time, a star on GitHub would mean a lot — it's a small thing, but it really helps the project get noticed.

[![Star on GitHub](https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social)](https://github.com/KonstantinKai/reelkit)

## License

[MIT](LICENSE)
