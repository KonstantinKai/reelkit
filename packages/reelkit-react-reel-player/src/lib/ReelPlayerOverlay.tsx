/* eslint-disable react-hooks/exhaustive-deps */
import React, { type ReactNode, useState, useRef, useEffect } from 'react';
import {
  noop,
  createSignal,
  createContentLoadingController,
  createContentPreloader,
  createDisposableList,
  reaction,
  observeDomEvent,
  observeViewportSize,
  getViewportSize,
  fitAspectRatio,
  captureFocusForReturn,
  createFocusTrap,
  captureFrame,
  playVideo,
  useSoundState,
  useBodyLock,
  Reel,
  Observe,
  SoundProvider,
  type ReelApi,
  type ReelProps,
  type UrlStateController,
  type TwoAxisPosition,
  OverlayPortal,
  type PortalContainer,
} from '@reelkit/react';
import type {
  BaseContentItem,
  ContentItem,
  ControlsRenderProps,
  NavigationRenderProps,
  NestedSlideRenderProps,
  SlideRenderProps,
  TimelineMode,
  TimelineRenderProps,
} from './types';
import MediaSlide from './MediaSlide';
import PlayerControls from './PlayerControls';
import SlideOverlay from './SlideOverlay';
import { shared as sharedVideo } from './VideoSlide';
import { TimelineProvider, useTimelineState } from './TimelineState';
import {
  ReelPlayerIcon,
  ReelPlayerIconsContext,
  type ReelPlayerIcons,
} from './icons';
import TimelineBar from './TimelineBar';
import './ReelPlayerOverlay.css';

/**
 * Subset of {@link ReelProps} that are forwarded to the underlying `Reel`
 * component. These control the slider's transition, gesture, and
 * navigation behavior.
 */
export type ReelProxyProps = Pick<
  ReelProps,
  | 'transitionDuration'
  | 'swipeDistanceFactor'
  | 'loop'
  | 'enableNavKeys'
  | 'enableWheel'
  | 'wheelDebounceMs'
>;

/**
 * Everything the player renders with, minus whatever decides it is open. Both
 * {@link ReelPlayerOverlay} and {@link ReelPlayerUrlOverlay} build on this;
 * they differ only in where the open state lives.
 *
 * Generic over `T`: pass any type extending {@link BaseContentItem} to use
 * custom data. Defaults to {@link ContentItem} for backward compatibility.
 *
 * @typeParam T - Content item type. Must have `id` and `media` fields at minimum.
 */
export interface ReelPlayerOverlayBaseProps<
  T extends BaseContentItem = ContentItem,
> extends ReelProxyProps {
  /**
   * Aspect ratio (width / height) for the player container on desktop.
   * On mobile (viewport 768px wide and narrower), the player always uses the
   * full viewport. A zero, negative or non-finite ratio falls back to 9/16.
   *
   * @default 0.5625 (9/16)
   * @example
   * ```tsx
   * // Standard 9/16 (default)
   * <ReelPlayerOverlay aspectRatio={9 / 16} ... />
   *
   * // Wider 3/4
   * <ReelPlayerOverlay aspectRatio={3 / 4} ... />
   * ```
   */
  aspectRatio?: number;

  /**
   * Accessible label for the dialog region. Announced by screen readers
   * when the overlay opens.
   *
   * @default 'Video player'
   */
  ariaLabel?: string;

  /**
   * Element the player renders into. Put it inside your themed root and the
   * player inherits that root's font and theme variables. Pass a function,
   * such as `() => wrapperRef.current`, to read a ref when the player opens;
   * a ref read during render is still `null` on the first render. An element
   * that is not in the document falls back to `document.body` with a console
   * warning.
   *
   * @default document.body
   */
  portalContainer?: PortalContainer;

  /** Array of content items to display as vertical slides. */
  content: T[];

  /** Zero-based index of the initially visible slide. Defaults to `0`. */
  initialIndex?: number;

  /**
   * Inner media index to open at, for the initially visible slide only. Lets a
   * two-axis URL deep-link into a specific image of a multi-media post. Ignored
   * once the player is open and the user navigates. Defaults to `0`.
   */
  initialInnerIndex?: number;

  /**
   * Whether the built-in playback timeline bar renders over the active video.
   *
   * @default 'auto'
   */
  timeline?: TimelineMode;

  /**
   * Minimum video duration (seconds) for `timeline='auto'` to render the
   * built-in bar. Short looping clips below this threshold are suppressed.
   *
   * @default 30
   */
  timelineMinDurationSeconds?: number;

  /**
   * Ref to access the Reel API
   */
  apiRef?: React.MutableRefObject<ReelApi | null>;

  /**
   * Icons that replace the defaults, by name (`close`, `prev`, `next`,
   * `nestedPrev`, `nestedNext`, `soundOn`, `soundOff`, `like`, `error`). Each
   * is rendered as given, so size it yourself; names left out keep their
   * default. Control components you render in `renderControls`,
   * `renderNavigation` or `renderSlideOverlay` pick them up too.
   *
   * @example
   * ```tsx
   * <ReelPlayerOverlay icons={{ close: <MyCloseIcon size={24} /> }} … />
   * ```
   */
  icons?: ReelPlayerIcons;

  /**
   * Callback fired after slide change
   */
  onSlideChange?: (index: number) => void;

  /**
   * Fired when the active post's inner media index changes — on inner
   * navigation within a multi-media post, and on outer activation, reporting
   * the activated post's current inner index (0 for a single-media post).
   */
  onInnerSlideChange?: (outerIndex: number, innerIndex: number) => void;

  /**
   * Custom overlay on top of each slide. Replaces default SlideOverlay.
   * Return `null` to hide the overlay entirely.
   */
  renderSlideOverlay?: (item: T, index: number, isActive: boolean) => ReactNode;

  /**
   * Custom full slide renderer. Receives all props needed to render
   * `VideoSlide`, `ImageSlide`, or `NestedSlider` (multi-media) with
   * proper playback and drag coordination.
   *
   * Return `null` to fall back to the default MediaSlide + overlay.
   * Use `props.defaultContent` to wrap the default rendering with your
   * own additions.
   */
  renderSlide?: (props: SlideRenderProps<T>) => ReactNode | null;

  /**
   * Custom controls. Replaces default PlayerControls.
   */
  renderControls?: (props: ControlsRenderProps<T>) => ReactNode;

  /**
   * Custom playback timeline bar. Invoked only when the gating rules would
   * render the default bar. Return `null` to hide it for that slide.
   *
   * Use `props.defaultContent` to wrap the built-in {@link TimelineBar}, or
   * return a fully custom element driven by `props.timelineState` signals.
   */
  renderTimeline?: (props: TimelineRenderProps<T>) => ReactNode;

  /**
   * Custom navigation arrows. Replaces default ChevronUp/Down.
   */
  renderNavigation?: (props: NavigationRenderProps) => ReactNode;

  /**
   * Custom navigation for the nested horizontal slider (multi-media posts).
   * Replaces default ChevronLeft/Right arrows inside nested slides.
   */
  renderNestedNavigation?: (props: NavigationRenderProps) => ReactNode;

  /**
   * Custom slide renderer for nested horizontal slider items (multi-media posts).
   * Use `props.defaultContent` to wrap the default ImageSlide/VideoSlide with your own styles.
   */
  renderNestedSlide?: (props: NestedSlideRenderProps) => ReactNode;

  /** Custom loading indicator. Replaces default wave loader. */
  renderLoading?: (props: { item: T; activeIndex: number }) => ReactNode;

  /** Custom error indicator. Replaces default error icon. */
  renderError?: (props: { item: T; activeIndex: number }) => ReactNode;
}

/**
 * Controlled mode: the surrounding component owns whether the player is open,
 * and closes it from its own state.
 */
export interface ReelPlayerControlledProps {
  /** When `true`, the overlay is rendered and body scroll is locked. */
  isOpen: boolean;

  /** Callback to close the overlay. Triggered by close button or Escape key. */
  onClose: () => void;
}

/**
 * URL-driven mode: the address bar owns whether the player is open. A
 * {@link UrlStateController} — built in consumer code with `useOverlayUrlState`
 * — carries the open state, so the same controller can be read and driven from
 * elsewhere. The overlay opens itself when the controller's position names a
 * slide and closes when it clears.
 */
export interface ReelPlayerUrlControlledProps {
  /**
   * URL-state controller from `useOverlayUrlState`. Its `position` drives whether
   * the overlay is open and which slide it shows; the overlay writes back
   * through it on slide change and close.
   *
   * Pick the URL depth by which key the controller was built with. A one-axis
   * `urlIndexKey` gives a `number` position (`?reel=3`, the vertical post only); a
   * two-axis `urlIndexTwoAxisKey` gives a `{ outer, inner }` position (`?reel=3.2`,
   * the post plus the inner media index of a multi-media carousel). The overlay
   * discriminates the mode at runtime from the position shape — no mode prop.
   */
  controller: UrlStateController<number> | UrlStateController<TwoAxisPosition>;

  /** Called after the player closes. The URL drives closing, not this. */
  onClose?: () => void;
}

/**
 * Props for the controlled {@link ReelPlayerOverlay}. Open state is a boolean
 * the caller owns. For URL-driven open state, use {@link ReelPlayerUrlOverlay}
 * instead — a separate component, so there is no mutually-exclusive prop to
 * police.
 *
 * @typeParam T - Content item type. Must have `id` and `media` fields at minimum.
 */
export type ReelPlayerOverlayProps<T extends BaseContentItem = ContentItem> =
  ReelPlayerOverlayBaseProps<T> & ReelPlayerControlledProps;

/**
 * Props for {@link ReelPlayerUrlOverlay}. Open state lives in the URL, carried
 * by a {@link UrlStateController} the consumer builds with `useOverlayUrlState`.
 *
 * @typeParam T - Content item type. Must have `id` and `media` fields at minimum.
 */
export type ReelPlayerUrlOverlayProps<T extends BaseContentItem = ContentItem> =
  ReelPlayerOverlayBaseProps<T> & ReelPlayerUrlControlledProps;

/** Props the player content actually consumes once it is open. */
type ReelPlayerContentProps<T extends BaseContentItem = ContentItem> =
  ReelPlayerOverlayBaseProps<T> & { onClose: () => void };

const _kPreloadRange = 2;
const _kDefaultTimelineMinDurationSeconds = 30;

const preloader = createContentPreloader({ maxCacheSize: 1000 });

/**
 * Inner content of the player overlay. Renders the `Reel` slider, controls,
 * navigation arrows, and manages video/sound/resize lifecycle.
 *
 * Must be rendered inside a {@link SoundProvider}.
 * @internal
 */
function ReelPlayerContent<T extends BaseContentItem = ContentItem>(
  props: ReelPlayerContentProps<T>,
) {
  const { initialIndex = 0, apiRef } = props;

  const propsRef = useRef(props);
  propsRef.current = props;

  const internalSliderRef = useRef<ReelApi>(null);
  const sliderRef = apiRef ?? internalSliderRef;
  const innerSliderRef = useRef<ReelApi>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoPausedOnDragRef = useRef(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const soundState = useSoundState();
  const timelineState = useTimelineState();

  const [
    {
      sizeSignal,
      loadingCtrl,
      indexSignal,
      innerMediaTypeSignal,
      getSize,
      handleBeforeChange,
      handleAfterChange,
      handleSlideDragStart,
      handleSlideDragEnd,
      handleSlideDragCanceled,
      handlePrev,
      handleNext,
      itemBuilder,
    },
  ] = useState(() => {
    const getSize = (): [number, number] =>
      fitAspectRatio(getViewportSize(), propsRef.current.aspectRatio);

    const sizeSignal = createSignal<[number, number]>(getSize());
    const loadingCtrl = createContentLoadingController(true, initialIndex);
    const indexSignal = createSignal(initialIndex);
    const innerMediaTypeSignal = createSignal<'image' | 'video' | null>(null);

    const hasVideoContent = (index: number): boolean => {
      const item = propsRef.current.content[index];
      return item?.media.some((m) => m.type === 'video') ?? false;
    };

    const handleVideoRef = (ref: HTMLVideoElement | null) => {
      videoRef.current = ref;
    };

    const handleActiveMediaTypeChange = (type: 'image' | 'video') => {
      innerMediaTypeSignal.value = type;
    };

    const handleInnerIndexChange = (innerIndex: number) => {
      propsRef.current.onInnerSlideChange?.(indexSignal.value, innerIndex);
    };

    const overlayNode = (item: T, index: number, isActive: boolean) => {
      const { renderSlideOverlay } = propsRef.current;
      if (renderSlideOverlay) {
        return renderSlideOverlay(item, index, isActive);
      }
      const record = item as Record<string, unknown>;
      const author =
        'author' in item
          ? (record['author'] as { name: string; avatar: string } | undefined)
          : undefined;
      const description =
        'description' in item
          ? (record['description'] as string | undefined)
          : undefined;
      const likes =
        'likes' in item ? (record['likes'] as number | undefined) : undefined;
      return (
        <SlideOverlay author={author} description={description} likes={likes} />
      );
    };

    return {
      sizeSignal,
      loadingCtrl,
      indexSignal,
      innerMediaTypeSignal,
      getSize,
      handleVideoRef,
      handleActiveMediaTypeChange,
      handleBeforeChange: () => {
        soundState.disabled.value = true;
        if (videoRef.current) {
          videoRef.current.pause();
          const key = videoRef.current.dataset['slideKey'];
          const frame = captureFrame(videoRef.current);
          if (key && frame) {
            sharedVideo.capturedFrames.set(key, frame);
          }
        }
      },
      handleAfterChange: (index: number) => {
        loadingCtrl.setActiveIndex(index);
        const src = propsRef.current.content[index]?.media[0]?.src;
        if (src && preloader.isErrored(src)) {
          loadingCtrl.onError(index);
        } else if (src && preloader.isLoaded(src)) {
          loadingCtrl.onReady(index);
        }
        innerMediaTypeSignal.value = null;
        if (hasVideoContent(index)) {
          soundState.disabled.value = false;
        }
        indexSignal.value = index;
        propsRef.current.onSlideChange?.(index);
        // A single-media post has no nested slider to report an inner index on
        // activation, so report 0 here; a multi-media post's nested slider
        // reports its own live inner index when it becomes active.
        const media = propsRef.current.content[index]?.media;
        if (!media || media.length <= 1) {
          propsRef.current.onInnerSlideChange?.(index, 0);
        }
      },
      handleSlideDragStart: () => {
        innerSliderRef.current?.unobserve();
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
          videoPausedOnDragRef.current = true;
        }
      },
      handleSlideDragEnd: () => {
        innerSliderRef.current?.observe();
      },
      handleSlideDragCanceled: () => {
        if (videoPausedOnDragRef.current && videoRef.current) {
          playVideo(videoRef.current).catch(noop);
        }
        videoPausedOnDragRef.current = false;
      },
      handlePrev: () => {
        sliderRef.current?.prev();
      },
      handleNext: () => {
        sliderRef.current?.next();
      },
      itemBuilder: (
        index: number,
        _indexInRange: number,
        itemSize: [number, number],
      ) => {
        const {
          content: items,
          renderSlide: render,
          renderNestedNavigation: nestedNav,
          renderNestedSlide: nestedSlide,
          enableWheel: wheel = true,
        } = propsRef.current;
        const item = items[index] as T;
        const isActive = index === indexSignal.value;
        const onReady = () => {
          loadingCtrl.onReady(index);
          const src = item.media[0]?.src;
          if (src) preloader.markLoaded(src);
        };
        const onWaiting = () => loadingCtrl.onWaiting(index);
        const onError = () => {
          const src = item.media[0]?.src;
          if (src) preloader.markErrored(src);
          loadingCtrl.onError(index);
        };

        const defaultContent = (
          <>
            <MediaSlide
              content={item}
              isActive={isActive}
              size={itemSize}
              innerSliderRef={innerSliderRef}
              enableWheel={wheel}
              initialInnerIndex={
                index === initialIndex
                  ? propsRef.current.initialInnerIndex
                  : undefined
              }
              onVideoRef={isActive ? handleVideoRef : undefined}
              onReady={onReady}
              onWaiting={onWaiting}
              onError={onError}
              onActiveMediaTypeChange={
                isActive ? handleActiveMediaTypeChange : undefined
              }
              onInnerIndexChange={isActive ? handleInnerIndexChange : undefined}
              renderNestedNavigation={nestedNav}
              renderNestedSlide={nestedSlide}
            />
            {overlayNode(item, index, isActive)}
          </>
        );

        if (render) {
          const custom = render({
            item,
            index,
            size: itemSize,
            isActive,
            slideKey: item.id,
            onVideoRef: isActive ? handleVideoRef : undefined,
            innerSliderRef,
            onActiveMediaTypeChange: isActive
              ? handleActiveMediaTypeChange
              : undefined,
            renderNestedNavigation: nestedNav,
            enableWheel: wheel,
            defaultContent,
            onReady,
            onWaiting,
            onError,
          });
          if (custom !== null) {
            return (
              <div
                className="rk-reel-slide-wrapper"
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${index + 1} of ${items.length}`}
                style={{
                  width: itemSize[0],
                  height: itemSize[1],
                  position: 'relative',
                }}
              >
                {custom}
              </div>
            );
          }
        }

        return (
          <div
            className="rk-reel-slide-wrapper"
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${index + 1} of ${items.length}`}
            style={{
              width: itemSize[0],
              height: itemSize[1],
              position: 'relative',
            }}
          >
            {defaultContent}
          </div>
        );
      },
    };
  });

  useBodyLock(true);

  useEffect(() => {
    const disposables = createDisposableList();

    disposables.push(captureFocusForReturn());
    const overlayEl = overlayRef.current;
    if (overlayEl) {
      overlayEl.focus({ preventScroll: true });
      disposables.push(createFocusTrap(overlayEl));
    }

    const preloadNeighbors = () => {
      const items = propsRef.current.content;
      const idx = indexSignal.value;
      const start = idx - _kPreloadRange < 0 ? 0 : idx - _kPreloadRange;
      const end =
        idx + _kPreloadRange > items.length - 1
          ? items.length - 1
          : idx + _kPreloadRange;
      for (let i = start; i <= end; i++) {
        if (i === idx) continue;
        for (const m of items[i].media) {
          if (m.type === 'video') {
            if (m.poster) preloader.preload(m.poster, 'image');
          } else {
            preloader.preload(m.src, 'image');
          }
        }
      }
    };

    disposables.push(
      observeViewportSize(() => {
        sizeSignal.value = getSize();
        sliderRef.current?.adjust();
      }),
      observeDomEvent(window, 'keydown', (e) => {
        if (e.key === 'Escape') {
          propsRef.current.onClose();
        }
      }),
      reaction(() => [indexSignal], preloadNeighbors),
    );

    preloadNeighbors();

    const initialIdx = indexSignal.value;
    const initialSrc = propsRef.current.content[initialIdx]?.media[0]?.src;
    if (initialSrc) {
      disposables.push(
        preloader.onLoaded(initialSrc, () => loadingCtrl.onReady(initialIdx)),
      );
    }

    return disposables.dispose;
  }, []);

  // The size is otherwise only recomputed on a window resize, so a new ratio
  // would wait for the user to resize before taking effect.
  useEffect(() => {
    const next = getSize();
    const current = sizeSignal.value;
    if (next[0] === current[0] && next[1] === current[1]) return;
    sizeSignal.value = next;
    sliderRef.current?.adjust();
  }, [props.aspectRatio]);

  return (
    <ReelPlayerIconsContext.Provider value={props.icons}>
      <div
        ref={overlayRef}
        className="rk-reel-overlay"
        role="dialog"
        aria-modal="true"
        aria-label={props.ariaLabel ?? 'Video player'}
        tabIndex={-1}
      >
        <div className="rk-reel-container">
          <Observe signals={[sizeSignal]}>
            {() => {
              const {
                content: items,
                loop: loopProp = false,
                enableNavKeys: navKeys = true,
                enableWheel: wheel = true,
                wheelDebounceMs: wheelMs,
                transitionDuration: duration,
                swipeDistanceFactor: swipeFactor,
                initialIndex: startIndex = 0,
              } = propsRef.current;
              return (
                <Reel
                  count={items.length}
                  size={sizeSignal.value}
                  direction="vertical"
                  loop={loopProp}
                  enableNavKeys={navKeys}
                  enableWheel={wheel}
                  wheelDebounceMs={wheelMs}
                  transitionDuration={duration}
                  swipeDistanceFactor={swipeFactor}
                  initialIndex={startIndex}
                  apiRef={sliderRef}
                  beforeChange={handleBeforeChange}
                  afterChange={handleAfterChange}
                  onSlideDragStart={handleSlideDragStart}
                  onSlideDragEnd={handleSlideDragEnd}
                  onSlideDragCanceled={handleSlideDragCanceled}
                  itemBuilder={itemBuilder}
                />
              );
            }}
          </Observe>

          <Observe
            signals={[loadingCtrl.isLoading, loadingCtrl.isError, indexSignal]}
          >
            {() => {
              const idx = indexSignal.value;
              const {
                renderLoading,
                renderError,
                content: items,
              } = propsRef.current;
              const currentItem = items[idx] as T;

              if (loadingCtrl.isError.value) {
                return renderError ? (
                  <>{renderError({ item: currentItem, activeIndex: idx })}</>
                ) : (
                  <div
                    className="rk-reel-media-error"
                    role="img"
                    aria-label="Content unavailable"
                  >
                    <ReelPlayerIcon name="error" />
                    <span className="rk-reel-media-error-text">
                      Content unavailable
                    </span>
                  </div>
                );
              }
              if (loadingCtrl.isLoading.value) {
                return renderLoading ? (
                  <>{renderLoading({ item: currentItem, activeIndex: idx })}</>
                ) : (
                  <div className="rk-reel-loader" />
                );
              }
              return null;
            }}
          </Observe>

          <Observe signals={[indexSignal, innerMediaTypeSignal]}>
            {() => {
              const activeIndex = indexSignal.value;
              const innerType = innerMediaTypeSignal.value;
              const { renderControls, onClose, content } = propsRef.current;
              const hasVideo =
                content[activeIndex]?.media.some((m) => m.type === 'video') ??
                false;
              const multiMedia = content[activeIndex]?.media.length > 1;
              const soundDisabled = multiMedia && innerType === 'image';

              if (renderControls) {
                return (
                  <>
                    {renderControls({
                      item: content[activeIndex] as T,
                      onClose,
                      soundState,
                      activeIndex,
                      content,
                    })}
                  </>
                );
              }
              return (
                <PlayerControls
                  onClose={onClose}
                  showSound={hasVideo}
                  soundDisabled={soundDisabled}
                />
              );
            }}
          </Observe>

          <Observe
            signals={[
              indexSignal,
              innerMediaTypeSignal,
              timelineState.duration,
            ]}
          >
            {() => {
              const idx = indexSignal.value;
              const item = propsRef.current.content[idx];
              const mode: TimelineMode = propsRef.current.timeline ?? 'auto';
              const minDuration =
                propsRef.current.timelineMinDurationSeconds ??
                _kDefaultTimelineMinDurationSeconds;
              if (!item) return null;
              if (mode === 'never') return null;

              const anyVideo = item.media.some((m) => m.type === 'video');
              const isSingle = item.media.length === 1;
              const activeMediaIsVideo = isSingle
                ? item.media[0]?.type === 'video'
                : innerMediaTypeSignal.value === 'video';

              if (mode === 'always') {
                if (!anyVideo) return null;
              } else {
                if (!activeMediaIsVideo) return null;
                if (timelineState.duration.value < minDuration) return null;
              }

              const defaultContent = <TimelineBar />;

              const renderTl = propsRef.current.renderTimeline;
              if (renderTl) {
                return (
                  <>
                    {renderTl({
                      item: item as T,
                      activeIndex: idx,
                      timelineState,
                      defaultContent,
                    })}
                  </>
                );
              }
              return defaultContent;
            }}
          </Observe>
        </div>

        <Observe signals={[indexSignal]}>
          {() => {
            const idx = indexSignal.value;
            const { renderNavigation: renderNav, content: items } =
              propsRef.current;

            if (renderNav) {
              return (
                <>
                  {renderNav({
                    item: items[idx],
                    onPrev: handlePrev,
                    onNext: handleNext,
                    activeIndex: idx,
                    count: items.length,
                  })}
                </>
              );
            }
            return (
              <div className="rk-reel-nav-arrows">
                <button
                  onClick={handlePrev}
                  className="rk-reel-button rk-reel-nav-button"
                  aria-label="Previous"
                >
                  <ReelPlayerIcon name="prev" />
                </button>
                <button
                  onClick={handleNext}
                  className="rk-reel-button rk-reel-nav-button"
                  aria-label="Next"
                >
                  <ReelPlayerIcon name="next" />
                </button>
              </div>
            );
          }}
        </Observe>
      </div>
    </ReelPlayerIconsContext.Provider>
  );
}

/**
 * Context {@link ReelPlayerContent} cannot run without: `useTimelineState` and
 * `useSoundState` both throw outside their provider.
 *
 * It lives here, in one place, because both overlays mount the content and
 * neither should have to remember the stack. A provider added to only one of
 * them would fail in whichever mode the author was not testing.
 *
 * @internal
 */
const ReelPlayerProviders = ({ children }: { children: ReactNode }) => (
  <SoundProvider>
    <TimelineProvider>{children}</TimelineProvider>
  </SoundProvider>
);

/**
 * Full-screen, Instagram/TikTok-style vertical reel player overlay.
 *
 * Renders a portal containing a virtualized vertical slider with media
 * playback, gesture/keyboard/wheel navigation, and optional sound controls.
 * Supports full customization via render props for overlays, slides,
 * controls, and navigation.
 *
 * Wraps content in a {@link SoundProvider} for shared mute/unmute state.
 * Locks body scroll while open. Closes on Escape key.
 *
 * @typeParam T - Content item type. Defaults to {@link ContentItem}.
 *
 * @example Basic usage with default ContentItem
 * ```tsx
 * <ReelPlayerOverlay
 *   isOpen={isOpen}
 *   onClose={() => setOpen(false)}
 *   content={items}
 * />
 * ```
 *
 * @example Custom data type
 * ```tsx
 * interface MyItem extends BaseContentItem {
 *   title: string;
 * }
 *
 * <ReelPlayerOverlay<MyItem>
 *   isOpen={isOpen}
 *   onClose={close}
 *   content={myItems}
 *   renderSlideOverlay={() => null}
 * />
 * ```
 *
 * @example Custom controls with sub-components
 * ```tsx
 * <ReelPlayerOverlay
 *   isOpen={isOpen}
 *   onClose={close}
 *   content={items}
 *   renderControls={({ onClose }) => (
 *     <>
 *       <CloseButton onClick={onClose} />
 *       <SoundButton />
 *     </>
 *   )}
 * />
 * ```
 */
export function ReelPlayerOverlay<T extends BaseContentItem = ContentItem>(
  props: ReelPlayerOverlayProps<T>,
): React.ReactElement | null {
  if (!props.isOpen) return null;

  return (
    <ReelPlayerProviders>
      <OverlayPortal container={props.portalContainer}>
        <ReelPlayerContent {...props} />
      </OverlayPortal>
    </ReelPlayerProviders>
  );
}

/**
 * Full-screen reel player whose open state lives in the URL.
 *
 * Same player as {@link ReelPlayerOverlay}; the difference is who decides it is
 * open. Here that is a {@link UrlStateController} built in consumer code with
 * `useOverlayUrlState`, so the visible slide has an address: it can be linked
 * to, shared, opened in a new tab, and closed with the back button.
 *
 * Paging through the feed costs no history entries — opening pushes one, every
 * slide after replaces it — so a single back step always leaves the player.
 *
 * @typeParam T - Content item type. Defaults to {@link ContentItem}.
 *
 * @example
 * ```tsx
 * import { useOverlayUrlState, urlIndexKey } from '@reelkit/react';
 * import { ReelPlayerUrlOverlay } from '@reelkit/react-reel-player';
 *
 * function Feed({ content }) {
 *   const reel = useOverlayUrlState({
 *     param: 'reel',
 *     ...urlIndexKey(() => content.length),
 *   });
 *
 *   return (
 *     <>
 *       <a href="?reel=0">Watch</a>
 *       <ReelPlayerUrlOverlay controller={reel} content={content} />
 *     </>
 *   );
 * }
 * ```
 */
export function ReelPlayerUrlOverlay<T extends BaseContentItem = ContentItem>(
  props: ReelPlayerUrlOverlayProps<T>,
): React.ReactElement | null {
  const { controller, onClose, ...base } = props;
  const latest = useRef({ base, onClose });
  latest.current = { base, onClose };

  // The controller's position shape is the single source of truth for its
  // mode, so narrow the union's set() once here. TS collapses a union of
  // controllers' set() parameters to their intersection (`string | null`), so a
  // direct set(number) or set({ outer, inner }) is a type error; both branches
  // write through the same underlying controller, only the argument shape
  // differs. set(null) needs no cast — null is in the intersection.
  const write = controller.set as (
    next: number | TwoAxisPosition | null,
  ) => void;

  return (
    <Observe signals={[controller.position]}>
      {() => {
        const position = controller.position.value;
        if (position === null) return null;

        // Runtime discrimination: a number is one-axis (post only); an object
        // is two-axis (post + inner media index).
        const twoAxis = typeof position !== 'number';
        const outerIndex = twoAxis ? position.outer : position;
        const initialInner = twoAxis ? position.inner : undefined;

        return (
          <ReelPlayerProviders>
            <OverlayPortal container={base.portalContainer}>
              <ReelPlayerContent<T>
                {...(base as ReelPlayerOverlayBaseProps<T>)}
                initialIndex={outerIndex}
                initialInnerIndex={initialInner}
                onClose={() => {
                  controller.set(null);
                  latest.current.onClose?.();
                }}
                onSlideChange={(index) => {
                  // One-axis writes the post index on outer nav. Two-axis
                  // leaves the write to onInnerSlideChange, which fires on
                  // activation with the post's live inner index — writing
                  // here would name inner 0 before that correction lands.
                  if (!twoAxis) write(index);
                  latest.current.base.onSlideChange?.(index);
                }}
                onInnerSlideChange={(outer, inner) => {
                  if (twoAxis) write({ outer, inner });
                  latest.current.base.onInnerSlideChange?.(outer, inner);
                }}
              />
            </OverlayPortal>
          </ReelPlayerProviders>
        );
      }}
    </Observe>
  );
}
