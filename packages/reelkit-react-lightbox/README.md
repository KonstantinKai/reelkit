# @reelkit/react-lightbox

<p>
  <a href="https://www.npmjs.com/package/@reelkit/react-lightbox"><img src="https://img.shields.io/npm/v/@reelkit/react-lightbox?color=6366f1&label=npm" alt="npm" /></a>
  <img src="https://img.shields.io/badge/gzip-4.3%20kB-6366f1" alt="Bundle size" />
  <img src="https://img.shields.io/badge/coverage-94%25-brightgreen" alt="Statement coverage" />
  <a href="https://github.com/KonstantinKai/reelkit"><img src="https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social" alt="Star on GitHub" /></a>
</p>

<p>
  <a href="https://react-demo.reelkit.dev/image-preview?utm_source=npm"><img src="https://raw.githubusercontent.com/KonstantinKai/reelkit/main/assets/lightbox.gif" width="240" alt="An image lightbox on a phone: tapping a gallery thumbnail opens it full screen, two sideways swipes page to the third photo, and a swipe up closes it back to the gallery." /></a>
</p>

Image gallery lightbox for React — opens full-screen with swipe navigation, keyboard controls, and transition effects. Everything is replaceable via render props if the defaults don't fit. ~4.3 kB gzip.

**[Live Demo](https://react-demo.reelkit.dev/image-preview?utm_source=npm)**

## Installation

```bash
npm install @reelkit/react-lightbox @reelkit/react
```

## Quick Start

```tsx
import { useState } from 'react';
import { LightboxOverlay, type LightboxItem } from '@reelkit/react-lightbox';
import '@reelkit/react-lightbox/styles.css';

const images: LightboxItem[] = [
  {
    src: 'https://example.com/image1.jpg',
    title: 'Sunset',
    description: 'Beautiful sunset over the ocean',
  },
  {
    src: 'https://example.com/image2.jpg',
    title: 'Mountains',
  },
];

function App() {
  const [index, setIndex] = useState<number | null>(null);

  return (
    <>
      {images.map((img, i) => (
        <img key={i} src={img.src} onClick={() => setIndex(i)} />
      ))}
      <LightboxOverlay
        isOpen={index !== null}
        images={images}
        initialIndex={index ?? 0}
        onClose={() => setIndex(null)}
      />
    </>
  );
}
```

## Features

- Touch gestures — swipe to navigate, swipe up to close
- Keyboard navigation — arrow keys, Escape
- Fullscreen — cross-browser Fullscreen API
- Transitions — tree-shakable `slideTransition`, `flipTransition`, `lightboxFadeTransition`, `lightboxZoomTransition` (import only what you use)
- Image preloading — adjacent images prefetched
- Video slides (opt-in) — tree-shakeable video support via `useVideoSlideRenderer`
- Counter — "1 / 10" indicator
- Info overlay — title and description with gradient
- Render props — `renderControls`, `renderNavigation`, `renderInfo`, `renderSlide`, `renderLoading`, `renderError` to override any part of the UI
- Slideshow (opt-in) — `autoAdvance` plays the gallery on its own: images after they load, videos when they end, paused while the mouse is on a control
- Download (opt-in) — `showDownload` adds a button that saves the active item, from `downloadUrl` when the preview is a resized copy
- Sub-components — `CloseButton`, `Counter`, `FullscreenButton`, `SoundButton`, `PlayPauseButton`, `DownloadButton` for composing custom controls
- Icons — defaults ship with the package; replace any of them by name through `icons`
- Shareable URLs — `LightboxUrlOverlay` opens itself from the address bar

## API Reference

### LightboxOverlay Props

| Prop                    | Type                                         | Default           | Description                                                                               |
| ----------------------- | -------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------- |
| `isOpen`                | `boolean`                                    | required          | Controls lightbox visibility                                                              |
| `images`                | `LightboxItem[]`                             | required          | Array of images to display                                                                |
| `initialIndex`          | `number`                                     | `0`               | Starting image index                                                                      |
| `transitionFn`          | `TransitionTransformFn`                      | `slideTransition` | Slide transition fn (built-in or custom)                                                  |
| `swipeToCloseDirection` | `SwipeToCloseDirection`                      | `'up'`            | Which way a swipe dismisses the lightbox                                                  |
| `ariaLabel`             | `string`                                     | `'Image gallery'` | Accessible label announced when the dialog opens                                          |
| `portalContainer`       | `Element \| (() => Element \| null) \| null` | `document.body`   | Element the lightbox renders into; a function such as `() => ref.current` is read on open |
| `autoAdvance`           | `boolean`                                    | `false`           | Play the gallery as a slideshow                                                           |
| `autoAdvanceInterval`   | `number`                                     | `5000`            | Image time in a slideshow (ms), from load                                                 |
| `showDownload`          | `boolean`                                    | `false`           | Add a download button for the active item                                                 |
| `apiRef`                | `MutableRefObject<ReelApi \| null>`          | -                 | Ref to access Reel API                                                                    |
| `icons`                 | `LightboxIcons`                              | -                 | Icons that replace the defaults by name, rendered as given — see [Icons](#icons)          |

### Icons

Pass `icons` to replace any default icon by name. Each value is rendered as
given, so size it yourself; names left out keep their default.

```tsx
<LightboxOverlay
  isOpen={isOpen}
  images={images}
  onClose={() => setIsOpen(false)}
  icons={{ close: <MyCloseIcon size={24} />, prev: <MyArrowLeft size={32} /> }}
/>
```

Keys (`LightboxIconKey`): `close`, `prev`, `next`, `soundOn`, `soundOff`,
`play`, `pause`, `fullscreenEnter`, `fullscreenExit`, `download`, `error`. An
icon is picked from the component's own icon prop first, then the nearest
overlay's `icons`, then the default; sub-components you render inside
`renderControls` or `renderNavigation` pick up the overlay's `icons` too.

### Render Props

| Prop               | Receives                | Replaces                                                       |
| ------------------ | ----------------------- | -------------------------------------------------------------- |
| `renderSlide`      | `SlideRenderProps`      | The slide itself; `null` falls back to the default image slide |
| `renderControls`   | `ControlsRenderProps`   | Counter, fullscreen, sound, slideshow, download, close         |
| `renderNavigation` | `NavigationRenderProps` | Previous/next arrows                                           |
| `renderInfo`       | `InfoRenderProps`       | Title and description overlay                                  |
| `renderLoading`    | `{ item, activeIndex }` | The loading indicator                                          |
| `renderError`      | `{ item, activeIndex }` | The error indicator                                            |

### Callbacks

| Prop            | Type                      | Description                 |
| --------------- | ------------------------- | --------------------------- |
| `onClose`       | `() => void`              | Called when lightbox closes |
| `onSlideChange` | `(index: number) => void` | Called after slide change   |

### Reel Props (proxied)

| Prop                  | Type      | Default | Description                |
| --------------------- | --------- | ------- | -------------------------- |
| `loop`                | `boolean` | `false` | Enable infinite loop       |
| `enableNavKeys`       | `boolean` | `true`  | Enable keyboard navigation |
| `enableWheel`         | `boolean` | `true`  | Enable mouse wheel         |
| `wheelDebounceMs`     | `number`  | `200`   | Wheel debounce (ms)        |
| `transitionDuration`  | `number`  | `300`   | Animation duration (ms)    |
| `swipeDistanceFactor` | `number`  | `0.12`  | Swipe threshold (0-1)      |

### Types

```ts
interface LightboxItem {
  src: string;
  type?: 'image' | 'video'; // defaults to 'image'
  poster?: string; // thumbnail for video items
  title?: string;
  description?: string;
  width?: number;
  height?: number;
  downloadUrl?: string; // what the download button saves; defaults to src
  downloadName?: string; // file name; defaults to the URL's last segment
}
```

### Render prop fields

| Type                    | Fields                                                                                                                                                                                                          |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ControlsRenderProps`   | `item`, `activeIndex`, `count`, `isFullscreen`, `isAutoAdvancing`, `isDownloading`, `onClose`, `onToggleFullscreen`; `onToggleAutoAdvance?` (only with `autoAdvance`), `onDownload?` (only with `showDownload`) |
| `SlideRenderProps`      | `item`, `index`, `size: [number, number]`, `isActive`, `autoAdvance`, `onReady`, `onWaiting`, `onError`, `onEnded`                                                                                              |
| `NavigationRenderProps` | `item`, `activeIndex`, `count`, `onPrev`, `onNext`                                                                                                                                                              |
| `InfoRenderProps`       | `item`, `index`                                                                                                                                                                                                 |

| Type                                                                                                                                                      | Description                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `LightboxOverlayProps`                                                                                                                                    | Props of `LightboxOverlay`                                                                                                         |
| `LightboxUrlOverlayProps`                                                                                                                                 | Props of `LightboxUrlOverlay` — see [URL-driven lightbox](#url-driven-lightbox)                                                    |
| `ReelProxyProps`                                                                                                                                          | The `Reel` props forwarded: `loop`, `enableNavKeys`, `enableWheel`, `wheelDebounceMs`, `transitionDuration`, `swipeDistanceFactor` |
| `UseVideoSlideRendererResult`                                                                                                                             | What `useVideoSlideRenderer` returns                                                                                               |
| `LightboxIcons`, `LightboxIconKey`                                                                                                                        | The `icons` map (`Partial<Record<LightboxIconKey, ReactNode>>`) and its key names — see [Icons](#icons)                            |
| `CloseButtonProps`, `CounterProps`, `FullscreenButtonProps`, `SoundButtonProps`, `PlayPauseButtonProps`, `DownloadButtonProps`, `LightboxVideoSlideProps` | Sub-component props, below                                                                                                         |

Re-exported from `@reelkit/react`: `slideTransition`, `flipTransition`, and the
types `UrlAdapter`, `UrlCodec`, `UrlLocator`.

## Slideshow and download (opt-in)

```tsx
<LightboxOverlay
  isOpen={index !== null}
  images={images}
  initialIndex={index ?? 0}
  onClose={() => setIndex(null)}
  autoAdvance
  autoAdvanceInterval={4000}
  showDownload
/>
```

`autoAdvance` counts each image's interval from the moment it has loaded,
plays a video once and moves on when it ends, waits while the mouse rests on a
control, during a swipe and while the page is hidden, and stops on the last
slide unless `loop` is set. A play/pause button joins the controls.

`showDownload` adds a button that saves the active item from `downloadUrl` (or
`src`) under `downloadName`. The file is fetched so a cross-origin link still
downloads; when the server sends no CORS headers it opens in a new tab instead.

A custom `renderControls` receives `isAutoAdvancing` and `isDownloading`, plus
`onToggleAutoAdvance` and `onDownload` only when the feature is on. A custom
`renderSlide` receives `autoAdvance` and `onEnded` for its video.

## Video Slides (Opt-in)

Video support is tree-shakeable — image-only usage pays zero extra bundle cost. Import `useVideoSlideRenderer` and wire it into `LightboxOverlay` to enable video slides.

```tsx
import { useState } from 'react';
import {
  LightboxOverlay,
  useVideoSlideRenderer,
  type LightboxItem,
} from '@reelkit/react-lightbox';
import '@reelkit/react-lightbox/styles.css';

const items: LightboxItem[] = [
  { src: '/photo.jpg', title: 'Photo' },
  {
    src: '/clip.mp4',
    type: 'video',
    poster: '/clip-thumb.jpg',
    title: 'Video Clip',
  },
];

function Gallery() {
  const [index, setIndex] = useState<number | null>(null);
  const isOpen = index !== null;
  const { renderSlide, renderControls, SoundProvider } =
    useVideoSlideRenderer(items);

  return (
    <SoundProvider>
      {/* thumbnails… */}
      <LightboxOverlay
        isOpen={isOpen}
        images={items}
        initialIndex={index ?? 0}
        onClose={() => setIndex(null)}
        renderSlide={renderSlide}
        renderControls={renderControls}
      />
    </SoundProvider>
  );
}
```

### useVideoSlideRenderer

```ts
function useVideoSlideRenderer(items: LightboxItem[]): {
  SoundProvider: FC<{ children: ReactNode }>; // wrap the lightbox in it — mute state lives here
  renderSlide: (props: SlideRenderProps) => ReactNode | null; // video items only, null for images
  renderControls: (props: ControlsRenderProps) => ReactNode; // counter, fullscreen, sound, close (+ play/pause, download when on)
  hasVideo: boolean; // at least one item has `type: 'video'`
};
```

The returned type is exported as `UseVideoSlideRendererResult`. Its
`renderControls` shows the sound button while the active slide is a video, and
hides it on image slides. Build your own from the sub-components when you need
a different layout:

```tsx
renderControls={({ onClose, activeIndex, count }) => (
  <>
    <div className="rk-lightbox-controls-left">
      <Counter currentIndex={activeIndex} count={count} />
    </div>
    <CloseButton onClick={onClose} />
  </>
)}
```

### CloseButton

| Prop        | Type            | Description                                           |
| ----------- | --------------- | ----------------------------------------------------- |
| `onClick`   | `() => void`    | Close callback                                        |
| `icon`      | `ReactNode`     | Replaces the X; wins over the overlay's `icons.close` |
| `className` | `string`        | CSS class (default: `rk-lightbox-close`)              |
| `style`     | `CSSProperties` | Inline styles                                         |

### Counter

| Prop           | Type            | Description                                |
| -------------- | --------------- | ------------------------------------------ |
| `currentIndex` | `number`        | Zero-based index of the current slide      |
| `count`        | `number`        | Total number of items                      |
| `className`    | `string`        | CSS class (default: `rk-lightbox-counter`) |
| `style`        | `CSSProperties` | Inline styles                              |

### FullscreenButton

| Prop           | Type            | Description                                                               |
| -------------- | --------------- | ------------------------------------------------------------------------- |
| `isFullscreen` | `boolean`       | Current fullscreen state                                                  |
| `onToggle`     | `() => void`    | Toggle callback                                                           |
| `enterIcon`    | `ReactNode`     | Shown outside fullscreen; wins over the overlay's `icons.fullscreenEnter` |
| `exitIcon`     | `ReactNode`     | Shown in fullscreen; wins over the overlay's `icons.fullscreenExit`       |
| `className`    | `string`        | CSS class (default: `rk-lightbox-btn`)                                    |
| `style`        | `CSSProperties` | Inline styles                                                             |

### SoundButton

| Prop           | Type            | Description                                                      |
| -------------- | --------------- | ---------------------------------------------------------------- |
| `isMuted`      | `boolean`       | Current mute state                                               |
| `onToggle`     | `() => void`    | Toggle callback                                                  |
| `soundOnIcon`  | `ReactNode`     | Shown while sound plays; wins over the overlay's `icons.soundOn` |
| `soundOffIcon` | `ReactNode`     | Shown while muted; wins over the overlay's `icons.soundOff`      |
| `className`    | `string`        | CSS class (default: `rk-lightbox-btn`)                           |
| `style`        | `CSSProperties` | Inline styles                                                    |

### PlayPauseButton

| Prop        | Type            | Description                                                   |
| ----------- | --------------- | ------------------------------------------------------------- |
| `isPlaying` | `boolean`       | Whether the slideshow runs; shows Pause when it does          |
| `onToggle`  | `() => void`    | Toggle callback                                               |
| `playIcon`  | `ReactNode`     | Shown while stopped; wins over the overlay's `icons.play`     |
| `pauseIcon` | `ReactNode`     | Shown while running; wins over the overlay's `icons.pause`    |
| `className` | `string`        | CSS class (default: `rk-lightbox-btn rk-lightbox-play-pause`) |
| `style`     | `CSSProperties` | Inline styles                                                 |

### DownloadButton

| Prop            | Type            | Description                                                           |
| --------------- | --------------- | --------------------------------------------------------------------- |
| `isDownloading` | `boolean`       | Disables the button while a download runs                             |
| `onClick`       | `() => void`    | Download callback                                                     |
| `icon`          | `ReactNode`     | Replaces the download arrow; wins over the overlay's `icons.download` |
| `className`     | `string`        | CSS class (default: `rk-lightbox-btn rk-lightbox-download`)           |
| `style`         | `CSSProperties` | Inline styles                                                         |

### LightboxVideoSlide

The video slide `useVideoSlideRenderer` renders, for a custom `renderSlide`.

| Prop        | Type               | Description                                                   |
| ----------- | ------------------ | ------------------------------------------------------------- |
| `src`       | `string`           | Video URL (required)                                          |
| `isActive`  | `boolean`          | Whether this is the active slide (required)                   |
| `size`      | `[number, number]` | `[width, height]` in pixels (required)                        |
| `slideKey`  | `string`           | Key for remembering playback position (required)              |
| `poster`    | `string`           | Poster shown while the video loads                            |
| `loop`      | `boolean`          | Start over at the end (default: `true`); off to get `onEnded` |
| `onPlaying` | `() => void`       | Playback started                                              |
| `onWaiting` | `() => void`       | Playback stalled                                              |
| `onError`   | `() => void`       | Loading or playback failed                                    |
| `onEnded`   | `() => void`       | A video that does not loop reached its end                    |

## URL-driven lightbox

`LightboxUrlOverlay` takes the same props with these differences — the address
bar owns the open state, so a shared link opens the gallery on the right image:

| Prop           | Type                 | Description                                                                              |
| -------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| `controller`   | `UrlStateController` | Required. From `useOverlayUrlState`; its position opens the lightbox and picks the image |
| `onClose`      | `() => void`         | Optional. Called after the lightbox closes; the URL drives closing, not this             |
| `isOpen`       | —                    | Not accepted                                                                             |
| `initialIndex` | —                    | Ignored; the controller's position supplies it                                           |

```tsx
import { useOverlayUrlState, urlIndexKey } from '@reelkit/react';
import { LightboxUrlOverlay, type LightboxItem } from '@reelkit/react-lightbox';
import { Link } from 'react-router-dom';

function Gallery({ images }: { images: LightboxItem[] }) {
  const photo = useOverlayUrlState({
    param: 'photo',
    ...urlIndexKey(() => images.length),
  });

  // Opening is a link — the overlay reads the URL and opens itself.
  return (
    <>
      {images.map((image, i) => (
        <Link key={image.src} to={`?photo=${i}`}>
          <img src={image.src} />
        </Link>
      ))}
      <LightboxUrlOverlay controller={photo} images={images} />
    </>
  );
}
```

To key the URL by a stable identity instead, so a bookmark survives the gallery
being reordered, swap `urlIndexKey` for `urlStableIdKey({ items: () => images })`
— it needs items that carry an `id` (for example `LightboxItem & { id: string }`).
Without one, pair a codec and locator keyed by `src`:

```tsx
import { useOverlayUrlState, base64UrlCodec } from '@reelkit/react';

const photo = useOverlayUrlState({
  param: 'photo',
  codec: base64UrlCodec,
  locator: {
    locate: (src) => {
      const index = images.findIndex((image) => image.src === src);
      return index === -1 ? null : index;
    },
    identify: (index) => images[index].src,
  },
});
```

Call it inside the component, as in the sample above.

## Keyboard Shortcuts

| Key          | Action                              |
| ------------ | ----------------------------------- |
| `ArrowLeft`  | Previous image                      |
| `ArrowRight` | Next image                          |
| `Escape`     | Close lightbox (or exit fullscreen) |

## CSS Classes

All UI elements use CSS classes prefixed with `rk-lightbox-` that can be overridden:

| Class                          | Description                 |
| ------------------------------ | --------------------------- |
| `.rk-lightbox-overlay`         | Root container              |
| `.rk-lightbox-close`           | Close button                |
| `.rk-lightbox-nav`             | Navigation arrows           |
| `.rk-lightbox-nav-prev`        | Previous arrow              |
| `.rk-lightbox-nav-next`        | Next arrow                  |
| `.rk-lightbox-controls-left`   | Left group of the controls  |
| `.rk-lightbox-counter`         | Image counter               |
| `.rk-lightbox-btn`             | Control buttons             |
| `.rk-lightbox-play-pause`      | Slideshow play/pause button |
| `.rk-lightbox-download`        | Download button             |
| `.rk-lightbox-info`            | Title/description container |
| `.rk-lightbox-title`           | Image title                 |
| `.rk-lightbox-description`     | Image description           |
| `.rk-lightbox-slide`           | Slide container             |
| `.rk-lightbox-img`             | Image element               |
| `.rk-lightbox-video-container` | Video slide wrapper         |
| `.rk-lightbox-video-element`   | Video element               |
| `.rk-lightbox-video-poster`    | Video poster image          |
| `.rk-lightbox-spinner`         | Default loading spinner     |
| `.rk-lightbox-img-error`       | Error state container       |
| `.rk-lightbox-img-error-text`  | Error message text          |
| `.rk-lightbox-swipe-hint`      | Mobile swipe hint chip      |

### Theming via CSS custom properties

Every visual value is exposed as a `--rk-lightbox-*` custom property with a sensible default. Override at `:root` (or any ancestor of `.rk-lightbox-overlay`) to retheme without touching component source — see the [Theming docs](https://reelkit.dev/docs/lightbox#theming) for the full token table.

The lightbox renders into `document.body`, so it misses a font set on a wrapper such as Radix Themes' `.radix-themes`. Pass that wrapper as `portalContainer={() => ref.current}` to render inside it, or set `--rk-lightbox-font-family` to a font stack. That token has no `:root` default: until you set it, the lightbox inherits the font of wherever it renders.

## Documentation

Docs, demos, and customization examples at **[reelkit.dev/docs/lightbox](https://reelkit.dev/docs/lightbox)**.

## Support

If ReelKit saved you some time, a star on GitHub would mean a lot — it's a small thing, but it really helps the project get noticed.

[![Star on GitHub](https://img.shields.io/github/stars/KonstantinKai/reelkit?style=social)](https://github.com/KonstantinKai/reelkit)

## License

[MIT](LICENSE)
