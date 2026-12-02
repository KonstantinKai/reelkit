---
title: Troubleshooting
url: https://reelkit.dev/docs/troubleshooting
section: Meta
order: 1
desc: Fixes for iOS Safari quirks, video playback, fullscreen, keyboard navigation, and auto-sizing issues.
---

# Troubleshooting

Fixes iOS Safari quirks, video playback, fullscreen, keyboard nav.

## iOS Safari

### Viewport doesn't fill screen / bottom black space

Safari collapsible address bar make `100vh` taller than visible. Use `100dvh`:

```css
.slider-container {
  height: 100dvh; /* not 100vh */
}
```

### Horizontal scroll / content overflow

`100vw` include scrollbar width on iOS, push content past edge. Use `100%` + lock horizontal overflow:

```css
html,
body {
  overflow-x: hidden;
}

.slider-container {
  width: 100%; /* not 100vw */
}
```

### Pull-to-refresh / rubber-band bounce

Safari pull-to-refresh + elastic bounce fight vertical swipe. Do **not** put `overscroll-behavior: none` on `html, body` — kills normal page scroll. `ReelPlayerOverlay`, `LightboxOverlay`, `StoriesPlayerOverlay` handle on own containers. Custom layouts, scope it:

```css
.slider-container {
  overscroll-behavior: none;
}
```

**SwipeToClose downward edge case.** Any `SwipeToClose` with `direction="down"` (lightbox, stories player, custom overlays) is preempted by iOS pull-to-refresh — Safari handles the vertical pan at document level before the wrapper sees the touch. Scope `overscroll-behavior-y: contain` on `<html>` only while the overlay is open and restore on close:

```tsx
useEffect(() => {
  if (!isOpen) return;
  const html = document.documentElement;
  const prev = html.style.overscrollBehaviorY;
  html.style.overscrollBehaviorY = 'contain';
  return () => {
    html.style.overscrollBehaviorY = prev;
  };
}, [isOpen]);
```

### Pinch-to-zoom interferes with gestures

Disable zoom, stop pinch + double-tap firing during swipes:

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
/>
```

`viewport-fit=cover` extend layout into Dynamic Island / notch safe area.

### Layout broken after keyboard dismisses

Safari sometimes leave viewport compressed after keyboard closes. Force reset on blur:

```tsx
// React
<input
  onBlur={() => {
    window.scrollTo(0, 0);
    apiRef.current?.adjust();
  }}
/>

// Angular
(blur)="onInputBlur()"

onInputBlur() {
  window.scrollTo(0, 0);
  this.reelApi?.adjust();
}
```

## General

### Slides render at 0×0 size

No `size` prop, slider read container dims via `ResizeObserver`. Container with no CSS height measure 0×0, nothing render. Pass `size` or give container dims:

```css
/* The parent must have a height for auto-sizing to work */
.slider-container {
  width: 100%;
  height: 100dvh;
}
```

## Overlays

### Overlay text uses the browser default font

React + Vue overlays render into `document.body` → inherit only what `<body>` carries. App font on a wrapper (Radix Themes `.radix-themes`) → overlay gets browser default serif. Render overlay inside the wrapper:

```tsx
// React
<LightboxOverlay {...props} portalContainer={() => themeRef.current} />
```

```vue
<!-- Vue -->
<LightboxOverlay
  v-model:is-open="open"
  :items="images"
  teleport-to="#app-theme"
/>
```

Angular overlays render where the template puts them → move overlay inside wrapper. Any binding: set font token to a literal stack instead (a wrapper-scoped var like `var(--default-font-family)` resolves empty on `:root`):

```css
:root {
  --rk-lightbox-font-family: 'Inter', system-ui, sans-serif;
  --rk-reel-font-family: 'Inter', system-ui, sans-serif;
  --rk-stories-font-family: 'Inter', system-ui, sans-serif;
}
```

### Overlay opens on `body` despite `portalContainer`

React: `portalContainer={ref.current}` reads ref during render, still `null` on first pass → falls back to `document.body`. Pass function `() => ref.current`; overlay calls it once ref attached. Vue: `teleportTo` selector looked up on open → element must be in document by then. Angular: no portal target, overlay stays where template puts it.

### Overlay is clipped, mispositioned or under a sticky header after moving it

Overlay uses `position: fixed`. Ancestor with `transform` / `filter` / `contain` → fixed to that ancestor, clipped to its box. Ancestor stacking context (`z-index`, `isolation`, `opacity` < 1) → overlay stays below that context's siblings (sticky header) whatever the z-index token says. Pick a wrapper without these as React `portalContainer`, Vue `teleportTo` or Angular overlay parent. None fits → keep overlay on `body`, set font token.

### Console warns the portal target was not found

React `portalContainer` element or Vue `teleportTo` selector/element not in document when overlay opens → renders into `document.body`, warns once. Check selector matches, element mounted before open and not removed while open. Angular never prints this warning.

## Video

### Video doesn't autoplay

Browsers block unmuted autoplay. ReelKit set `muted` + `playsInline` on every video. Videos start muted; user unmute with sound toggle after tap. Check you not override these in custom slide.

### Video thumbnail / frame capture is blank

Frame capture draw video onto `<canvas>`. Cross-origin video taint canvas, draw silent fail. Your video CDN ! return CORS headers:

```text
Access-Control-Allow-Origin: *
```

ReelKit set `crossOrigin="anonymous"` default. Custom video element, add yourself.

## Fullscreen

### Fullscreen button does nothing on Safari

ReelKit disable Fullscreen API on Safari. iOS Safari restrict fullscreen to `<video>` only. Desktop Safari break `position: fixed` overlays in fullscreen: elements lose stacking context or vanish. `requestFullscreen()` resolve as no-op on Safari.

## Keyboard Navigation

### Arrow keys don't navigate after providing onNavKeyPress

`onNavKeyPress` **replaces** default keyboard nav. ReelKit stop calling `next()` / `prev()`, hands control to you. Call yourself:

```tsx
<Reel
  onNavKeyPress={(increment) => {
    // Your custom logic here
    console.log('Nav key:', increment);
    // You must trigger navigation yourself:
    apiRef.current?.[increment === 1 ? 'next' : 'prev']();
  }}
/>
```

### Escape key doesn't close the overlay

Keyboard controller handle arrow keys only. `ReelPlayerOverlay` + `LightboxOverlay` listen for Escape separately. Build custom overlay, add own Escape handler in `onClose`.
