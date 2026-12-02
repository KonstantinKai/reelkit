/**
 * @module @reelkit/react-lightbox
 *
 * Full-screen image gallery lightbox for React, built on top of
 * `@reelkit/core` and `@reelkit/react`.
 *
 * The primary entry point is {@link LightboxOverlay}. It renders a
 * portal-based overlay with swipe, keyboard, and wheel navigation,
 * fullscreen support, and image preloading.
 *
 * For customisation, use the `renderControls`, `renderNavigation`,
 * `renderInfo`, and `renderSlide` render props. Reusable
 * sub-components ({@link CloseButton}, {@link Counter},
 * {@link FullscreenButton}) can be composed inside `renderControls`.
 *
 * @example Controlled mode — the component owns whether the lightbox is open.
 * ```tsx
 * import { LightboxOverlay, type LightboxItem } from '@reelkit/react-lightbox';
 * import '@reelkit/react-lightbox/styles.css';
 *
 * const images: LightboxItem[] = [
 *   { src: '/photo-1.jpg', title: 'Sunset' },
 *   { src: '/photo-2.jpg', title: 'Mountains' },
 * ];
 *
 * function Gallery() {
 *   const [index, setIndex] = useState<number | null>(null);
 *   return (
 *     <>
 *       {images.map((img, i) => (
 *         <img key={i} src={img.src} onClick={() => setIndex(i)} />
 *       ))}
 *       <LightboxOverlay
 *         isOpen={index !== null}
 *         images={images}
 *         initialIndex={index ?? 0}
 *         onClose={() => setIndex(null)}
 *       />
 *     </>
 *   );
 * }
 * ```
 *
 * @example URL-driven mode — the address bar owns the open state, so links are
 * shareable and the back button closes the gallery when it was opened from
 * within the app. Build the controller with `useOverlayUrlState` and pass it as
 * `controller`; open with a link, since the href is the open action.
 * ```tsx
 * import { LightboxUrlOverlay, type LightboxItem } from '@reelkit/react-lightbox';
 * import { useOverlayUrlState, urlIndexKey } from '@reelkit/react';
 * import { Link } from 'react-router-dom';
 * import '@reelkit/react-lightbox/styles.css';
 *
 * function Gallery({ images }: { images: LightboxItem[] }) {
 *   const photo = useOverlayUrlState({
 *     param: 'photo',
 *     ...urlIndexKey(() => images.length),
 *   });
 *   return (
 *     <>
 *       {images.map((img, i) => (
 *         <Link key={img.src} to={`?photo=${i}`}>
 *           <img src={img.src} />
 *         </Link>
 *       ))}
 *       <LightboxUrlOverlay controller={photo} images={images} />
 *     </>
 *   );
 * }
 * ```
 *
 * @example Stable links — key the URL by a per-image identity instead of its
 * position, so a shared link opens the same image after the gallery is
 * reordered. `codec` spells the identity into the URL; `locator` finds where it
 * now sits.
 * ```tsx
 * import { LightboxUrlOverlay, type LightboxItem } from '@reelkit/react-lightbox';
 * import { useOverlayUrlState, base64UrlCodec } from '@reelkit/react';
 * import '@reelkit/react-lightbox/styles.css';
 *
 * function Gallery({ images }: { images: LightboxItem[] }) {
 *   const photo = useOverlayUrlState({
 *     param: 'photo',
 *     codec: base64UrlCodec,
 *     locator: {
 *       locate: (src) => {
 *         const index = images.findIndex((image) => image.src === src);
 *         return index === -1 ? null : index;
 *       },
 *       identify: (index) => images[index].src,
 *     },
 *   });
 *   return <LightboxUrlOverlay controller={photo} images={images} />;
 * }
 * ```
 */

export { LightboxOverlay, LightboxUrlOverlay } from './lib/LightboxOverlay';

export { slideTransition, flipTransition } from '@reelkit/react';
export type { UrlAdapter, UrlCodec, UrlLocator } from '@reelkit/react';
export { lightboxFadeTransition } from './lib/lightboxFadeTransition';
export { lightboxZoomTransition } from './lib/lightboxZoomTransition';
export type {
  LightboxOverlayProps,
  LightboxUrlOverlayProps,
  ReelProxyProps,
} from './lib/LightboxOverlay';

export type { LightboxIconKey, LightboxIcons } from './lib/icons';

export type {
  LightboxItem,
  ControlsRenderProps,
  SlideRenderProps,
  NavigationRenderProps,
  InfoRenderProps,
} from './lib/types';

export {
  CloseButton,
  Counter,
  FullscreenButton,
  SoundButton,
  PlayPauseButton,
  DownloadButton,
} from './lib/LightboxControls';
export type {
  CloseButtonProps,
  CounterProps,
  FullscreenButtonProps,
  SoundButtonProps,
  PlayPauseButtonProps,
  DownloadButtonProps,
} from './lib/LightboxControls';

export { default as LightboxVideoSlide } from './lib/LightboxVideoSlide';
export type { LightboxVideoSlideProps } from './lib/LightboxVideoSlide';
export { useVideoSlideRenderer } from './lib/useVideoSlideRenderer';
export type { UseVideoSlideRendererResult } from './lib/useVideoSlideRenderer';
