# @reelkit/core

<p>
  <a href="https://www.npmjs.com/package/@reelkit/core"><img src="https://img.shields.io/npm/v/@reelkit/core?color=6366f1&label=npm" alt="npm" /></a>
  <img src="https://img.shields.io/badge/gzip-12.0%20kB-6366f1" alt="Bundle size" />
  <img src="https://img.shields.io/badge/coverage-94%25-brightgreen" alt="Statement coverage" />
  <a href="https://github.com/KonstantinKai/reelkit"><img src="https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social" alt="Star on GitHub" /></a>
</p>

<p>
  <a href="https://react-demo.reelkit.dev/?utm_source=npm"><img src="https://raw.githubusercontent.com/KonstantinKai/reelkit/main/assets/slider.gif" width="240" alt="A bare vertical slider of 10,000 items on a phone: two swipes up move the counter from 1 to 3, a swipe sideways pages the slider nested in item 3, typing 5000 and tapping Go jumps straight to item 5,000, and a jump back returns to item 1." /></a>
</p>

The engine behind ReelKit — handles slider logic, gesture recognition, and transitions without depending on any UI framework. Ships its own signal-based reactive system so you don't need RxJS or similar.

## Installation

```bash
npm install @reelkit/core
```

## Quick Start

```ts
import { createSliderController } from '@reelkit/core';

const slider = createSliderController({
  count: 100,
  direction: 'vertical',
});

// Observers take no arguments; read the signal inside
slider.state.index.observe(() => {
  console.log('Slide changed:', slider.state.index.value);
});

// Instant jump: the index is 5 as soon as this returns
slider.goTo(5);
console.log(slider.state.index.value); // 5
```

`next()`, `prev()` and `goTo(index, true)` animate, and settle only when a
renderer drives `state.axisValue` to its target — the framework bindings do
that for you. Until it settles, further navigation calls are ignored.

## Features

- Renders only 3 slides at a time (virtualized), handles 10,000+ items
- Zero dependencies, ~12.0 kB gzip
- Factory functions over classes — `createSliderController`, `createGestureController`, `createKeyboardController`, `createWheelController`
- Built-in `Signal`, `ComputedSignal`, and `reaction` primitives for reactive state
- Touch gestures with momentum and configurable thresholds — tap, double-tap and long press on the same recognizer
- Keyboard navigation with throttling, wheel navigation with debouncing
- Autoplay — `createTimerController` (a frame-driven timer with progress as a signal) and `createSlideshowController` on top of it
- Infinite loop mode
- Optional ResizeObserver-based auto-sizing
- Transitions — `slideTransition`, `fadeTransition`, `flipTransition`, `cubeTransition`, `zoomTransition`; only the one you import ships
- URL state — `createUrlStateController` with index, stable-id and two-axis keys, so a link reopens a slide
- Viewed state — `createViewedStateController` over local, session or memory storage, with expiry and a cap
- Media — content preloading, a shared `<video>` element for iOS sound continuity, sound and playback-timeline controllers, and `playVideo`, which starts playback with a promise you can always `.catch`, even where `play()` returns nothing (older Safari, jsdom)
- Fullscreen, body-scroll lock, focus trap and focus return for overlays
- Overlay icons — the path data of the default lightbox and player icons as tree-shakable `kIcon*` exports (`kIconX`, `kIconChevronUp`, `kIconVolume2`, …), drawn by each binding's `OverlayIcon`
- Strict TypeScript throughout

## Documentation

Guide at **[reelkit.dev/docs/core/guide](https://reelkit.dev/docs/core/guide)**, full API reference at **[reelkit.dev/docs/core/api](https://reelkit.dev/docs/core/api)**.

## Support

If ReelKit saved you some time, a star on GitHub would mean a lot — it's a small thing, but it really helps the project get noticed.

[![Star on GitHub](https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social)](https://github.com/KonstantinKai/reelkit)

## License

[MIT](LICENSE)
