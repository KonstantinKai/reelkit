import {
  Teleport,
  defineComponent,
  h,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  watch,
  type ComponentPublicInstance,
  type ExtractPropTypes,
  type PropType,
  type VNode,
} from 'vue';
import {
  Observe,
  Reel,
  SwipeToClose,
  captureFocusForReturn,
  createContentLoadingController,
  createContentPreloader,
  createDisposableList,
  createFocusTrap,
  createSlideshowController,
  downloadFile,
  hasRenderedNodes,
  observeDomEvent,
  observeViewportSize,
  getViewportSize,
  isTouchDevice,
  slideTransition,
  toVueRef,
  useBodyLock,
  useFullscreen,
  type ReelExpose,
  type SlideshowController,
  type SwipeToCloseDirection,
  type TransitionTransformFn,
  type UrlStateController,
  useTeleportTarget,
  type TeleportTarget,
} from '@reelkit/vue';
import type {
  ControlsSlotScope,
  ErrorSlotScope,
  InfoSlotScope,
  LightboxItem,
  LoadingSlotScope,
  NavigationSlotScope,
  SlideSlotScope,
} from './types';
import { ImageSlide } from './ImageSlide';
import { LightboxControls } from './LightboxControls';
import { LightboxNavigation } from './LightboxNavigation';
import { iconsProp, provideLightboxIcons, useLightboxIcon } from './icons';
import './styles.css';

/**
 * Imperative API of `<LightboxOverlay>` and `<LightboxUrlOverlay>`: handed out
 * by the `api-ready` event and exposed on the component's template ref. The
 * slider exists only while the overlay is open, so every slider method is a
 * no-op while it is closed; `close` always works.
 */
export interface LightboxApi {
  /**
   * Moves to the next slide, animated. Stays on the last slide unless `loop`
   * is on.
   */
  next: () => void;

  /**
   * Moves to the previous slide, animated. Stays on the first slide unless
   * `loop` is on.
   */
  prev: () => void;

  /**
   * Jumps to a slide.
   *
   * @param index - Zero-based slide index, clamped to the items.
   * @param animate - Animate the move. Default: `false`.
   * @returns Resolves when the move has finished; at once while closed.
   */
  goTo: (index: number, animate?: boolean) => Promise<void>;

  /**
   * Recomputes the slide position after a layout change the overlay did not
   * see itself.
   */
  adjust: () => void;

  /**
   * Starts listening for gesture, keyboard and wheel input again after
   * `unobserve`.
   */
  observe: () => void;

  /**
   * Stops listening for gesture, keyboard and wheel input; the slides stay
   * where they are.
   */
  unobserve: () => void;

  /** Closes the lightbox, the same as the close button or Escape. */
  close: () => void;

  /**
   * Starts the slideshow, continuing the active slide where it stopped. Does
   * nothing without `auto-advance`.
   */
  play: () => void;

  /**
   * Stops the slideshow; the active slide keeps its progress. Does nothing
   * without `auto-advance`.
   */
  pause: () => void;
}

/**
 * Number of neighbours to preload on each side of the active slide.
 * Matches the React + Angular implementations.
 */
const _kPreloadRange = 2;

const _kDefaultAutoAdvanceInterval = 5000;

// What a mouse rests on when it reaches for a control. The overlay itself
// covers the viewport, so holding on any hover would stop every slideshow
// for a mouse user.
const _kHoverHoldSelector = 'button, a, .rk-lightbox-info';

const preloader = createContentPreloader({ maxCacheSize: 1000 });

/**
 * Shared prop definitions reused by both public wrappers — `LightboxOverlay`
 * adds `isOpen`, `LightboxUrlOverlay` adds `controller` — and by the inner
 * content component.
 *
 * @internal
 */
const lightboxSharedProps = {
  /** Items to display as horizontal slides. */
  items: {
    type: Array as PropType<LightboxItem[]>,
    required: true as const,
  },
  /**
   * Accessible label for the dialog region.
   *
   * @default 'Image gallery'
   */
  ariaLabel: { type: String, default: 'Image gallery' },
  /**
   * Where the lightbox teleports to: a CSS selector or an element. Point it
   * inside your themed root and the lightbox inherits that root's font and
   * theme variables. A selector is looked up when the lightbox opens; one
   * that matches nothing, or an element that is not in the document, falls
   * back to `body` with a console warning.
   *
   * @default 'body'
   */
  teleportTo: {
    type: [String, Object] as PropType<TeleportTarget>,
    default: 'body',
  },
  /**
   * Zero-based index of the initially visible item.
   *
   * @default 0
   */
  initialIndex: { type: Number, default: 0 },
  /**
   * Slide transition function. Defaults to `slideTransition` from
   * `@reelkit/vue`. Import additional built-ins from
   * `@reelkit/vue-lightbox` (`lightboxFadeTransition`,
   * `lightboxZoomTransition`) or `@reelkit/vue` (`flipTransition`).
   */
  transitionFn: {
    type: Function as PropType<TransitionTransformFn>,
    default: undefined,
  },
  /**
   * Slide transition duration in milliseconds.
   *
   * @default 300
   */
  transitionDuration: { type: Number, default: 300 },
  /**
   * Fraction of container primary size a swipe must exceed to trigger a
   * slide change.
   *
   * @default 0.12
   */
  swipeDistanceFactor: { type: Number, default: 0.12 },
  /**
   * Direction of the swipe-to-close gesture on mobile.
   *
   * @default 'up'
   */
  swipeToCloseDirection: {
    type: String as PropType<SwipeToCloseDirection>,
    default: 'up' as SwipeToCloseDirection,
  },
  /**
   * Enable infinite loop navigation.
   *
   * @default false
   */
  loop: { type: Boolean, default: false },
  /**
   * Enable keyboard arrow-key navigation.
   *
   * @default true
   */
  enableNavKeys: { type: Boolean, default: true },
  /**
   * Enable mouse wheel navigation.
   *
   * @default true
   */
  enableWheel: { type: Boolean, default: true },
  /**
   * Debounce duration for wheel events in ms.
   *
   * @default 200
   */
  wheelDebounceMs: { type: Number, default: 200 },
  /**
   * Render the built-in title/description info overlay.
   *
   * @default true
   */
  showInfo: { type: Boolean, default: true },
  /**
   * Render the built-in controls bar.
   *
   * @default true
   */
  showControls: { type: Boolean, default: true },
  /**
   * Render the built-in prev/next navigation arrows on desktop.
   *
   * @default true
   */
  showNavigation: { type: Boolean, default: true },
  /**
   * Play the gallery as a slideshow when it opens. An image stays for
   * `auto-advance-interval` once it has loaded; a video plays once and then
   * moves on. The slideshow waits while the mouse is over a control, during
   * a swipe and while the page is hidden, stops on the last slide unless
   * `loop` is set, and adds a play/pause button to the default controls.
   *
   * @default false
   */
  autoAdvance: { type: Boolean, default: false },
  /**
   * How long each image stays on screen during a slideshow, in milliseconds.
   *
   * @default 5000
   */
  autoAdvanceInterval: { type: Number, default: _kDefaultAutoAdvanceInterval },
  /**
   * Add a download button to the default controls. It saves the active item
   * from its `downloadUrl` (or `src`) under its `downloadName`; when the file
   * cannot be fetched, as with a cross-origin server that sends no CORS
   * headers, it opens in a new tab instead.
   *
   * @default false
   */
  showDownload: { type: Boolean, default: false },

  /**
   * Icon components that replace the defaults, by name (`close`, `prev`,
   * `next`, `soundOn`, `soundOff`, `play`, `pause`, `fullscreenEnter`,
   * `fullscreenExit`, `download`, `error`). Each is rendered without props,
   * so size it yourself; names left out keep their default. Control
   * components you render in the `controls` or `navigation` slots pick them
   * up too.
   *
   * @example
   * ```vue
   * <LightboxOverlay :icons="{ close: MyCloseIcon }" … />
   * ```
   */
  icons: iconsProp,
} as const;

const lightboxOverlayProps = {
  ...lightboxSharedProps,
  /**
   * Controls overlay visibility. Two-way bindable via `v-model:is-open`.
   */
  isOpen: { type: Boolean, required: true as const },
} as const;

export type LightboxOverlayProps = ExtractPropTypes<
  typeof lightboxOverlayProps
>;

/**
 * Inner content. Rendered only when the outer wrapper's `isOpen` is true,
 * so mount/unmount doubles as the open/close lifecycle.
 *
 * @internal
 */
const LightboxContent = defineComponent({
  name: 'RkLightboxContent',
  inheritAttrs: false,
  props: lightboxSharedProps,
  emits: {
    close: () => true,
    slideChange: (_: number) => true,
    apiReady: (_: LightboxApi) => true,
  },
  setup(props, { emit, slots, expose }) {
    const containerRef = shallowRef<HTMLDivElement | null>(null);
    const sliderRef = shallowRef<ReelExpose | null>(null);

    provideLightboxIcons(() => props.icons);
    const icon = useLightboxIcon();

    const size = shallowRef<[number, number]>(getViewportSize());
    const isMobile = ref(isTouchDevice());
    const activeIndex = ref(props.initialIndex);

    const loadingCtrl = createContentLoadingController(
      true,
      props.initialIndex,
    );

    useBodyLock(true);

    const fs = useFullscreen({ elementRef: containerRef });

    const handleClose = () => emit('close');

    const handleToggleFullscreen = () => fs.toggle().catch(() => undefined);

    const handlePrev = () => sliderRef.value?.prev();
    const handleNext = () => sliderRef.value?.next();

    // Swapped whole while `auto-advance` turns on and off, never mutated.
    const slideshow = shallowRef<SlideshowController | null>(null);
    const isAutoAdvancing = ref(false);
    const isDownloading = ref(false);

    const slideKind = (index: number) =>
      props.items[index]?.type === 'video' ? 'video' : 'image';

    const handleToggleAutoAdvance = () => slideshow.value?.toggle();

    const handleDownload = async () => {
      if (isDownloading.value) return;
      const item = props.items[activeIndex.value];
      if (!item) return;
      isDownloading.value = true;
      try {
        await downloadFile(item.downloadUrl ?? item.src, item.downloadName);
      } finally {
        isDownloading.value = false;
      }
    };

    const handleDragStart = () => slideshow.value?.hold('drag');
    const handleDragEnd = () => slideshow.value?.release('drag');

    const slideshowDisposables = createDisposableList();

    const stopSlideshow = slideshowDisposables.dispose;

    const startSlideshow = () => {
      stopSlideshow();
      const controller = createSlideshowController({
        interval: props.autoAdvanceInterval,
        onAdvance: () => {
          const count = props.items.length;
          if (count <= 1 || (!props.loop && activeIndex.value >= count - 1)) {
            controller.pause();
            return;
          }
          sliderRef.value?.next();
        },
      });

      controller.setSlide(slideKind(activeIndex.value));
      if (!loadingCtrl.isLoading.value) controller.ready();

      slideshowDisposables.push(
        controller.isPlaying.observe(() => {
          isAutoAdvancing.value = controller.isPlaying.value;
        }),
        loadingCtrl.isLoading.observe(() => {
          if (!loadingCtrl.isLoading.value) controller.ready();
        }),
      );

      const el = containerRef.value;
      if (el) {
        slideshowDisposables.push(
          observeDomEvent(el, 'pointerover', (e) => {
            if (e.pointerType !== 'mouse') return;
            if ((e.target as Element).closest(_kHoverHoldSelector)) {
              controller.hold('hover');
            } else {
              controller.release('hover');
            }
          }),
          observeDomEvent(el, 'pointerleave', () =>
            controller.release('hover'),
          ),
        );
      }

      slideshowDisposables.push(controller.dispose, () => {
        slideshow.value = null;
        isAutoAdvancing.value = false;
      });

      slideshow.value = controller;
      controller.play();
    };

    const handleAfterChange = (index: number) => {
      slideshow.value?.setSlide(slideKind(index));
      loadingCtrl.setActiveIndex(index);
      const src = props.items[index]?.src;
      if (src && preloader.isErrored(src)) {
        loadingCtrl.onError(index);
      } else if (src && preloader.isLoaded(src)) {
        loadingCtrl.onReady(index);
      }
      activeIndex.value = index;
      emit('slideChange', index);
    };

    const preloadNeighbors = () => {
      const items = props.items;
      const idx = activeIndex.value;
      const start = Math.max(0, idx - _kPreloadRange);
      const end = Math.min(items.length - 1, idx + _kPreloadRange);
      for (let i = start; i <= end; i++) {
        if (i === idx) continue;
        const item = items[i];
        if (!item) continue;
        if (item.type === 'video') {
          if (item.poster) preloader.preload(item.poster, 'image');
        } else {
          preloader.preload(item.src, 'image');
        }
      }
    };

    const disposables = createDisposableList();

    onMounted(() => {
      disposables.push(captureFocusForReturn());
      const el = containerRef.value;
      if (el) {
        el.focus({ preventScroll: true });
        disposables.push(createFocusTrap(el));
      }

      disposables.push(
        observeViewportSize((next) => {
          size.value = next;
          isMobile.value = isTouchDevice();
        }),
        observeDomEvent(window, 'keydown', (e) => {
          const event = e as KeyboardEvent;
          if (event.key !== 'Escape') return;
          if (fs.isFullscreen.value) {
            fs.exit().catch(() => undefined);
          } else {
            handleClose();
          }
        }),
      );

      const initialSrc = props.items[activeIndex.value]?.src;
      if (initialSrc) {
        disposables.push(
          preloader.onLoaded(initialSrc, () =>
            loadingCtrl.onReady(activeIndex.value),
          ),
        );
      }

      if (props.autoAdvance) startSlideshow();
    });

    watch(
      () => props.autoAdvance,
      (on) => {
        if (on) startSlideshow();
        else stopSlideshow();
      },
    );

    watch(
      () => props.autoAdvanceInterval,
      (interval) => slideshow.value?.setInterval(interval),
    );

    watch([activeIndex, () => props.items], preloadNeighbors, {
      immediate: true,
    });

    watch(
      () => size.value,
      () => sliderRef.value?.adjust(),
    );

    onUnmounted(() => {
      stopSlideshow();
      disposables.dispose();
    });

    const makeApi = (): LightboxApi => ({
      next: () => sliderRef.value?.next(),
      prev: () => sliderRef.value?.prev(),
      goTo: (index: number, animate?: boolean) =>
        sliderRef.value?.goTo(index, animate) ?? Promise.resolve(),
      adjust: () => sliderRef.value?.adjust(),
      observe: () => sliderRef.value?.observe(),
      unobserve: () => sliderRef.value?.unobserve(),
      close: handleClose,
      play: () => slideshow.value?.play(),
      pause: () => slideshow.value?.pause(),
    });

    watch(
      sliderRef,
      (api) => {
        if (api) emit('apiReady', makeApi());
      },
      { flush: 'post' },
    );

    expose(makeApi());

    const renderSlideContent = (
      index: number,
      itemSize: [number, number],
    ): VNode | VNode[] => {
      const item = props.items[index];
      const isActive = index === activeIndex.value;
      const onReady = () => loadingCtrl.onReady(index);
      const onWaiting = () => loadingCtrl.onWaiting(index);
      const onError = () => {
        preloader.markErrored(item.src);
        loadingCtrl.onError(index);
      };
      const onEnded = () => {
        if (index === activeIndex.value) slideshow.value?.ended();
      };

      const slideSlot = slots['slide'];
      if (slideSlot) {
        const scope: SlideSlotScope = {
          item,
          index,
          size: itemSize,
          isActive,
          autoAdvance: props.autoAdvance,
          onReady,
          onWaiting,
          onError,
          onEnded,
        };
        const nodes = slideSlot(scope);
        if (hasRenderedNodes(nodes as VNode[] | null | undefined)) {
          return nodes as VNode[];
        }
      }

      return h(ImageSlide, {
        src: item.src,
        alt: item.title || `Image ${index + 1}`,
        isActive,
        onReady: () => {
          preloader.markLoaded(item.src);
          onReady();
        },
        onLoadError: onError,
      });
    };

    const renderControlsLayer = (): VNode | VNode[] | null => {
      if (!props.showControls) return null;
      const idx = activeIndex.value;
      const items = props.items;
      const item = items[idx];
      if (!item) return null;

      const onToggleAutoAdvance = props.autoAdvance
        ? handleToggleAutoAdvance
        : undefined;
      const onDownload = props.showDownload ? handleDownload : undefined;
      const scope: ControlsSlotScope = {
        item,
        activeIndex: idx,
        count: items.length,
        isFullscreen: fs.isFullscreen.value,
        isAutoAdvancing: isAutoAdvancing.value,
        isDownloading: isDownloading.value,
        onClose: handleClose,
        onToggleFullscreen: handleToggleFullscreen,
        onToggleAutoAdvance,
        onDownload,
      };
      const slot = slots['controls'];
      if (slot) {
        const nodes = slot(scope);
        if (hasRenderedNodes(nodes as VNode[] | null | undefined)) {
          return nodes as VNode[];
        }
      }
      return h(LightboxControls, {
        currentIndex: idx,
        count: items.length,
        isFullscreen: fs.isFullscreen.value,
        isAutoAdvancing: isAutoAdvancing.value,
        isDownloading: isDownloading.value,
        onClose: handleClose,
        onToggleFullscreen: handleToggleFullscreen,
        onToggleAutoAdvance,
        onDownload,
      });
    };

    const renderNavigationLayer = (): VNode | VNode[] | null => {
      if (!props.showNavigation) return null;
      const items = props.items;
      const idx = activeIndex.value;
      const item = items[idx];
      if (!item) return null;
      if (isMobile.value) return null;
      if (items.length <= 1) return null;

      const scope: NavigationSlotScope = {
        item,
        activeIndex: idx,
        count: items.length,
        onPrev: handlePrev,
        onNext: handleNext,
      };
      const slot = slots['navigation'];
      if (slot) {
        const nodes = slot(scope);
        if (hasRenderedNodes(nodes as VNode[] | null | undefined)) {
          return nodes as VNode[];
        }
      }
      return h(LightboxNavigation, {
        activeIndex: idx,
        count: items.length,
        loop: props.loop,
        onPrev: handlePrev,
        onNext: handleNext,
      });
    };

    const renderInfoLayer = (): VNode | VNode[] | null => {
      if (!props.showInfo) return null;
      const idx = activeIndex.value;
      const item = props.items[idx];
      if (!item) return null;

      const scope: InfoSlotScope = { item, index: idx };
      const slot = slots['info'];
      if (slot) {
        const nodes = slot(scope);
        if (hasRenderedNodes(nodes as VNode[] | null | undefined)) {
          return nodes as VNode[];
        }
      }
      if (!item.title && !item.description) return null;
      return h('div', { class: 'rk-lightbox-info' }, [
        item.title
          ? h('h2', { class: 'rk-lightbox-info-title' }, item.title)
          : null,
        item.description
          ? h('p', { class: 'rk-lightbox-info-description' }, item.description)
          : null,
      ]);
    };

    const renderLoadingError = (): VNode | VNode[] | null => {
      const idx = activeIndex.value;
      const item = props.items[idx];
      if (!item) return null;

      if (loadingCtrl.isError.value) {
        const scope: ErrorSlotScope = { item, activeIndex: idx };
        const slot = slots['error'];
        if (slot) {
          const nodes = slot(scope);
          if (hasRenderedNodes(nodes as VNode[] | null | undefined)) {
            return nodes as VNode[];
          }
        }
        return h(
          'div',
          {
            class: 'rk-lightbox-error',
            role: 'img',
            'aria-label': 'Content unavailable',
          },
          [
            icon('error', props.icons?.error),
            h(
              'span',
              { class: 'rk-lightbox-error-text' },
              'Content unavailable',
            ),
          ],
        );
      }

      if (loadingCtrl.isLoading.value) {
        const scope: LoadingSlotScope = { item, activeIndex: idx };
        const slot = slots['loading'];
        if (slot) {
          const nodes = slot(scope);
          if (hasRenderedNodes(nodes as VNode[] | null | undefined)) {
            return nodes as VNode[];
          }
        }
        return h('div', { class: 'rk-lightbox-spinner' });
      }

      return null;
    };

    return () => {
      const items = props.items;
      const [width, height] = size.value;
      if (width <= 0 || height <= 0) return null;

      const transitionFn = props.transitionFn ?? slideTransition;

      return h(
        'div',
        {
          ref: (el: unknown) => {
            containerRef.value = (el as HTMLDivElement | null) ?? null;
          },
          class: 'rk-lightbox-overlay',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': props.ariaLabel,
          tabindex: -1,
        },
        [
          h(
            SwipeToClose,
            {
              direction: props.swipeToCloseDirection,
              enabled: isMobile.value,
              onClose: handleClose,
            },
            {
              default: () =>
                h(
                  Reel,
                  {
                    count: items.length,
                    size: [width, height],
                    direction: 'horizontal',
                    loop: props.loop,
                    enableNavKeys: props.enableNavKeys,
                    enableWheel: props.enableWheel,
                    wheelDebounceMs: props.wheelDebounceMs,
                    transitionDuration: props.transitionDuration,
                    swipeDistanceFactor: props.swipeDistanceFactor,
                    initialIndex: props.initialIndex,
                    transition: transitionFn,
                    ref: (el: unknown) => {
                      sliderRef.value = (el as ReelExpose | null) ?? null;
                    },
                    onAfterChange: handleAfterChange,
                    onSlideDragStart: handleDragStart,
                    onSlideDragEnd: handleDragEnd,
                    onSlideDragCanceled: handleDragEnd,
                  },
                  {
                    item: ({
                      index,
                      size: itemSize,
                    }: {
                      index: number;
                      indexInRange: number;
                      size: [number, number];
                    }) =>
                      h(
                        'div',
                        {
                          class: 'rk-lightbox-slide',
                          role: 'group',
                          'aria-roledescription': 'slide',
                          'aria-label': `Image ${index + 1} of ${items.length}`,
                          style: {
                            width: `${itemSize[0]}px`,
                            height: `${itemSize[1]}px`,
                          },
                        },
                        renderSlideContent(index, itemSize),
                      ),
                  },
                ),
            },
          ),
          h('div', { class: 'rk-lightbox-top-shade' }),
          // Fullscreen, loading and error change while the gallery stays put,
          // and this render draws the Reel. Read here, each one redraws every
          // slide with it; read inside an Observe, only the layer underneath
          // is drawn again. The regions stay functions: calling one here would
          // read the signals in this scope and change nothing.
          h(
            Observe,
            { signals: [fs.isFullscreen] },
            { default: renderControlsLayer },
          ),
          renderNavigationLayer(),
          renderInfoLayer(),
          h(
            Observe,
            { signals: [loadingCtrl.isLoading, loadingCtrl.isError] },
            { default: renderLoadingError },
          ),
        ],
      );
    };
  },
});

/**
 * Full-screen image and video gallery lightbox overlay for Vue 3.
 *
 * Renders a `<Teleport>` to `teleportTo` (`body` by default) containing a
 * horizontal slider with keyboard navigation, fullscreen support, and
 * optional video slides.
 * Supports full customization via scoped slots: `slide`, `controls`,
 * `navigation`, `info`, `loading`, `error`.
 *
 * Locks body scroll while open. Closes on `Escape` (exits fullscreen
 * first when active) or on the close button. Two-way bindable via
 * `v-model:is-open`.
 */
export const LightboxOverlay = defineComponent({
  name: 'LightboxOverlay',
  inheritAttrs: false,
  props: lightboxOverlayProps,
  emits: {
    close: () => true,
    slideChange: (_: number) => true,
    apiReady: (_: LightboxApi) => true,
    // Emitted alongside `close` so consumers can drive the overlay via
    // `v-model:is-open="..."`. The legacy `:is-open` + `@close` API
    // continues to work.
    'update:isOpen': (_: boolean) => true,
  },
  setup(props, { emit, slots, expose }) {
    const innerApi = shallowRef<LightboxApi | null>(null);
    const content = shallowRef<ComponentPublicInstance | null>(null);
    const resolveTarget = useTeleportTarget(
      () => props.teleportTo,
      () => content.value?.$el,
    );

    const requestClose = () => {
      emit('close');
      emit('update:isOpen', false);
    };

    expose({
      next: () => innerApi.value?.next(),
      prev: () => innerApi.value?.prev(),
      goTo: (index: number, animate?: boolean) =>
        innerApi.value?.goTo(index, animate) ?? Promise.resolve(),
      adjust: () => innerApi.value?.adjust(),
      observe: () => innerApi.value?.observe(),
      unobserve: () => innerApi.value?.unobserve(),
      close: requestClose,
      play: () => innerApi.value?.play(),
      pause: () => innerApi.value?.pause(),
    } satisfies LightboxApi);

    return () => {
      if (!props.isOpen) {
        innerApi.value = null;
        return null;
      }
      const to = resolveTarget();
      if (to === null) return null;
      return h(Teleport, { to }, [
        h(
          LightboxContent,
          {
            ref: content,
            items: props.items,
            ariaLabel: props.ariaLabel,
            initialIndex: props.initialIndex,
            transitionFn: props.transitionFn,
            transitionDuration: props.transitionDuration,
            swipeDistanceFactor: props.swipeDistanceFactor,
            swipeToCloseDirection: props.swipeToCloseDirection,
            loop: props.loop,
            enableNavKeys: props.enableNavKeys,
            enableWheel: props.enableWheel,
            wheelDebounceMs: props.wheelDebounceMs,
            showInfo: props.showInfo,
            showControls: props.showControls,
            showNavigation: props.showNavigation,
            autoAdvance: props.autoAdvance,
            autoAdvanceInterval: props.autoAdvanceInterval,
            showDownload: props.showDownload,
            icons: props.icons,
            onClose: requestClose,
            onSlideChange: (i: number) => emit('slideChange', i),
            onApiReady: (api: LightboxApi) => {
              innerApi.value = api;
              emit('apiReady', api);
            },
          },
          slots,
        ),
      ]);
    };
  },
});

const lightboxUrlOverlayProps = {
  ...lightboxSharedProps,
  /**
   * URL-state controller from `useOverlayUrlState`. Its `index` drives whether
   * the overlay is open and which slide it shows; the overlay writes back
   * through it on slide change and close.
   */
  controller: {
    type: Object as PropType<UrlStateController>,
    required: true as const,
  },
} as const;

export type LightboxUrlOverlayProps = ExtractPropTypes<
  typeof lightboxUrlOverlayProps
>;

/**
 * Lightbox whose open state lives in the URL. Build the controller with
 * `useOverlayUrlState` and pass it as `controller`: the address bar owns the
 * gallery, so it opens when the controller's index names a slide, closes when it
 * clears — links are shareable and the back button closes when it was opened
 * from within the app. A shared link opened directly in a fresh tab has no
 * history behind it, so browser-back leaves the site; the close button or Escape
 * removes the parameter in place and stays.
 *
 * The controlled `<LightboxOverlay>` and this url-driven overlay are separate
 * components on purpose: each carries exactly one open-state driver, so there
 * is no mutually-exclusive prop to police.
 */
export const LightboxUrlOverlay = defineComponent({
  name: 'LightboxUrlOverlay',
  inheritAttrs: false,
  props: lightboxUrlOverlayProps,
  emits: {
    close: () => true,
    slideChange: (_: number) => true,
    apiReady: (_: LightboxApi) => true,
  },
  setup(props, { emit, slots, expose }) {
    const innerApi = shallowRef<LightboxApi | null>(null);

    const openIndex = toVueRef(props.controller.position);
    const content = shallowRef<ComponentPublicInstance | null>(null);
    const resolveTarget = useTeleportTarget(
      () => props.teleportTo,
      () => content.value?.$el,
    );

    const requestClose = () => {
      props.controller.set(null);
      emit('close');
    };

    expose({
      next: () => innerApi.value?.next(),
      prev: () => innerApi.value?.prev(),
      goTo: (index: number, animate?: boolean) =>
        innerApi.value?.goTo(index, animate) ?? Promise.resolve(),
      adjust: () => innerApi.value?.adjust(),
      observe: () => innerApi.value?.observe(),
      unobserve: () => innerApi.value?.unobserve(),
      close: requestClose,
      play: () => innerApi.value?.play(),
      pause: () => innerApi.value?.pause(),
    } satisfies LightboxApi);

    return () => {
      if (openIndex.value === null) {
        innerApi.value = null;
        return null;
      }
      const to = resolveTarget();
      if (to === null) return null;
      return h(Teleport, { to }, [
        h(
          LightboxContent,
          {
            ref: content,
            items: props.items,
            ariaLabel: props.ariaLabel,
            initialIndex: openIndex.value,
            transitionFn: props.transitionFn,
            transitionDuration: props.transitionDuration,
            swipeDistanceFactor: props.swipeDistanceFactor,
            swipeToCloseDirection: props.swipeToCloseDirection,
            loop: props.loop,
            enableNavKeys: props.enableNavKeys,
            enableWheel: props.enableWheel,
            wheelDebounceMs: props.wheelDebounceMs,
            showInfo: props.showInfo,
            showControls: props.showControls,
            showNavigation: props.showNavigation,
            autoAdvance: props.autoAdvance,
            autoAdvanceInterval: props.autoAdvanceInterval,
            showDownload: props.showDownload,
            icons: props.icons,
            onClose: requestClose,
            onSlideChange: (i: number) => {
              props.controller.set(i);
              emit('slideChange', i);
            },
            onApiReady: (api: LightboxApi) => {
              innerApi.value = api;
              emit('apiReady', api);
            },
          },
          slots,
        ),
      ]);
    };
  },
});
