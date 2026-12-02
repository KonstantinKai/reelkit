/**
 * @module @reelkit/react
 *
 * React bindings for the ReelKit slider library.
 *
 * The main component is {@link Reel}: a virtualized, gesture-driven
 * slider that renders only the visible slides to the DOM. It wraps
 * `@reelkit/core`'s `createSliderController` and bridges its
 * signal-based state into React via {@link Observe}.
 *
 * Also provides {@link ReelIndicator} (dot/bar pagination) and the
 * {@link useBodyLock} hook for scroll-locking overlays.
 *
 * Core utilities (signals, math helpers, etc.) are re-exported for
 * convenience so consumers don't need a direct `@reelkit/core`
 * dependency.
 *
 * @example
 * ```tsx
 * import { useState } from 'react';
 * import { Reel, ReelIndicator } from '@reelkit/react';
 *
 * function App() {
 *   return (
 *     <Reel
 *       count={100}
 *       style={{ width: '100%', height: '100dvh' }}
 *       direction="vertical"
 *       enableWheel
 *       itemBuilder={(index, _inRange, size) => (
 *         <div style={{ width: size[0], height: size[1] }}>
 *           Slide {index + 1}
 *         </div>
 *       )}
 *     >
 *       <ReelIndicator />
 *     </Reel>
 *   );
 * }
 * ```
 */

export {
  createSignal,
  createComputed,
  reaction,
  createDeferred,
  first,
  last,
  generate,
  abs,
  isNegative,
  clamp,
  lerp,
  extractRange,
  observeDomEvent,
  observeElementSize,
  getViewportSize,
  observeViewportSize,
  isMobileWidth,
  fitAspectRatio,
  isTouchDevice,
  downloadFile,
  createTimerController,
  type TimerController,
  type TimerControllerConfig,
  createSlideshowController,
  type SlideshowController,
  type SlideshowControllerConfig,
  type SlideshowSlideKind,
  createDisposableList,
  type DisposableList,
  noop,
  captureFrame,
  createSharedVideo,
  playVideo,
  syncVideoObjectFit,
  kIconChevronDown,
  kIconChevronLeft,
  kIconChevronRight,
  kIconChevronUp,
  kIconDownload,
  kIconHeart,
  kIconImageOff,
  kIconMaximize,
  kIconMinimize,
  kIconPause,
  kIconPlay,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
  createGestureController,
  type Signal,
  type ComputedSignal,
  type Subscribable,
  type Listener,
  type Dispose,
  type Deferred,
  type SharedVideoConfig,
  type SharedVideoInstance,
  type GestureController,
  type GestureControllerEvents,
  type GestureCommonEvent,
  type GestureEvent,
  observeMediaLoading,
  type MediaLoadingCallbacks,
  createSoundController,
  syncMutedToVideo,
  type SoundController,
  createTimelineController,
  type TimelineController,
  type TimelineControllerConfig,
  type BufferedRange,
  createContentLoadingController,
  type ContentLoadingController,
  createContentPreloader,
  type ContentPreloader,
  type ContentPreloaderConfig,
  getSlideProgress,
  slideTransition,
  flipTransition,
  cubeTransition,
  fadeTransition,
  zoomTransition,
  type TransitionTransformFn,
  type SlideTransformStyle,
  fullscreenSignal,
  requestFullscreen,
  exitFullscreen,
  createBodyLock,
  type BodyLock,
  captureFocusForReturn,
  createFocusTrap,
  getFocusableElements,
} from '@reelkit/core';

export {
  Reel,
  defaultRangeExtractor,
  createDefaultKeyExtractorForLoop,
  type ReelProps,
  type ReelApi,
} from './lib/Reel';

export { ReelIndicator, type ReelIndicatorProps } from './lib/ReelIndicator';

export { Observe, AnimatedObserve, type AnimatedValue } from './lib/Observe';

export {
  useOverlayUrlState,
  type OverlayUrlStateOptions,
} from './lib/useOverlayUrlState';
export {
  createUrlStateController,
  createHistoryAdapter,
  indexCodec,
  createIndexLocator,
  urlIndexKey,
  urlIndexTwoAxisKey,
  createStableIdCodec,
  base64UrlCodec,
  createStableIdLocator,
  urlStableIdKey,
  urlStableIdTwoAxisKey,
  type UrlAdapter,
  type UrlChange,
  type UrlCodec,
  type UrlLocator,
  type UrlKey,
  type UrlStateController,
  type UrlStateOptions,
  type TwoAxisPosition,
  type TwoAxisIdentity,
  type UrlIndexTwoAxisKeyOptions,
  type Identified,
  type UrlStableIdKeyOptions,
  type UrlStableIdTwoAxisKeyOptions,
  type UrlStableIdTwoAxisIdInnerOptions,
  createViewedStateController,
  twoAxisViewedTracking,
  createLocalStorageAdapter,
  createSessionStorageAdapter,
  createMemoryStorageAdapter,
  type ViewedStateController,
  type ViewedStateOptions,
  type StorageAdapter,
} from '@reelkit/core';

export {
  ReelContext,
  useReelContext,
  type ReelContextValue,
} from './lib/ReelContext';

export {
  SwipeToClose,
  type SwipeToCloseProps,
  type SwipeToCloseDirection,
} from './lib/SwipeToClose';

export { SoundProvider, useSoundState } from './lib/SoundState';

export { OverlayIcon, type OverlayIconProps } from './lib/OverlayIcon';
export {
  createOverlayIcons,
  type OverlayIconDefaults,
  type OverlayIconSet,
} from './lib/createOverlayIcons';

export { useBodyLock } from './lib/useBodyLock';
export {
  OverlayPortal,
  type OverlayPortalProps,
  type PortalContainer,
} from './lib/OverlayPortal';
export {
  useFullscreen,
  type UseFullscreenProps,
  type UseFullscreenResult,
} from './lib/useFullscreen';
