import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  NgZone,
  ViewEncapsulation,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  createContentLoadingController,
  createContentPreloader,
  slideTransition,
  fullscreenSignal,
  requestFullscreen,
  exitFullscreen,
  OverlayIconOutletComponent,
  provideOverlayIcons,
  ReelComponent,
  RkReelItemDirective,
  SoundStateService,
  type ContentLoadingController,
  type ContentPreloader,
  type TransitionTransformFn,
  type ReelApi,
} from '@reelkit/angular';
import {
  lightboxIconDefaults,
  type LightboxIcons,
} from '../lightbox-icons/lightbox-icons';
import {
  BodyLockService,
  toAngularSignal,
  captureFocusForReturn,
  createFocusTrap,
  getFocusableElements,
  observeViewportSize,
  getViewportSize,
  isTouchDevice,
  createDisposableList,
  createSlideshowController,
  downloadFile,
  observeDomEvent,
  type SlideshowController,
} from '@reelkit/angular';
import {
  RkLightboxControlsDirective,
  RkLightboxNavigationDirective,
  RkLightboxInfoDirective,
  RkLightboxSlideDirective,
  RkLightboxLoadingDirective,
  RkLightboxErrorDirective,
  type LightboxLoadingContext,
  type LightboxErrorContext,
} from '../template-slots/lightbox-template-slots';
import {
  RkSwipeToCloseDirective,
  type SwipeToCloseDirection,
} from '@reelkit/angular';
import { RkCloseButtonComponent } from '../lightbox-controls/close-button.component';
import { RkCounterComponent } from '../lightbox-controls/counter.component';
import { RkFullscreenButtonComponent } from '../lightbox-controls/fullscreen-button.component';
import { RkSoundButtonComponent } from '../lightbox-controls/sound-button.component';
import { RkPlayPauseButtonComponent } from '../lightbox-controls/play-pause-button.component';
import { RkDownloadButtonComponent } from '../lightbox-controls/download-button.component';
import type {
  LightboxItem,
  ReelProxyProps,
  LightboxControlsContext,
  LightboxNavContext,
  LightboxInfoContext,
  LightboxSlideContext,
} from '../types';

const _kPreloadRange = 2;
const _kDefaultTransitionDuration = 300;
const _kDefaultSwipeDistanceFactor = 0.12;
const _kDefaultWheelDebounceMs = 200;
const _kDefaultAutoAdvanceInterval = 5000;

// What a mouse rests on when it reaches for a control. The overlay itself
// covers the viewport, so holding on any hover would stop every slideshow
// for a mouse user.
const _kHoverHoldSelector = 'button, a, .rk-lightbox-info';

const preloader: ContentPreloader = createContentPreloader({
  maxCacheSize: 1000,
});

/**
 * Moves keyboard focus into `container`. Prefers the first naturally
 * focusable descendant; falls back to the container itself (which carries
 * `tabindex="-1"` in the template).
 */
const focusFirstFocusable = (container: HTMLElement): void => {
  const [first] = getFocusableElements(container);
  (first ?? container).focus();
};

/**
 * Full-screen image lightbox overlay with gesture, keyboard, and wheel navigation.
 *
 * Renders a portal-like fixed overlay using `position: fixed; z-index: 9999`.
 * When `isOpen` is `false`, the overlay is removed from the DOM via `@if`.
 *
 * Customise controls, navigation, info overlay, and individual slides via
 * template slots:
 * - `[rkLightboxControls]` — replace close/counter/fullscreen bar
 * - `[rkLightboxNavigation]` — replace prev/next arrows
 * - `[rkLightboxInfo]` — replace title/description gradient
 * - `[rkLightboxSlide]` — replace slide content (e.g. for video slides)
 *
 * @example
 * ```html
 * <rk-lightbox-overlay
 *   [isOpen]="index !== null"
 *   [items]="images"
 *   [initialIndex]="index ?? 0"
 *   (closed)="index = null"
 * />
 * ```
 */
@Component({
  selector: 'rk-lightbox-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '(document:keydown)': 'onKeydown($event)' },
  providers: [provideOverlayIcons(() => RkLightboxOverlayComponent)],
  imports: [
    NgTemplateOutlet,
    OverlayIconOutletComponent,
    ReelComponent,
    RkReelItemDirective,
    RkSwipeToCloseDirective,
    RkCloseButtonComponent,
    RkCounterComponent,
    RkFullscreenButtonComponent,
    RkSoundButtonComponent,
    RkPlayPauseButtonComponent,
    RkDownloadButtonComponent,
  ],
  template: `
    @if (isOpen()) {
      <div
        #container
        class="rk-lightbox-overlay"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="ariaLabel()"
        tabindex="-1"
      >
        @if (items().length === 0) {
          <div class="rk-lightbox-empty" role="status" aria-live="polite">
            No items to display
          </div>
        }

        @if (items().length > 0 && showControls()) {
          <div class="rk-lightbox-top-shade"></div>
          @if (controlsTpl()) {
            <ng-container
              [ngTemplateOutlet]="controlsTpl()!"
              [ngTemplateOutletInjector]="slotInjector"
              [ngTemplateOutletContext]="controlsContext()"
            />
          } @else {
            <div class="rk-lightbox-controls-left">
              <rk-counter
                [currentIndex]="currentIndex()"
                [count]="items().length"
              />
              <rk-fullscreen-button
                [isFullscreen]="isFullscreen()"
                (toggled)="handleToggleFullscreen()"
              />
              @if (
                isVideoSlide() && hasSharedSoundState && !soundState.disabled()
              ) {
                <rk-sound-button
                  [muted]="soundState.muted()"
                  (toggled)="soundState.toggle()"
                />
              }
              @if (autoAdvance()) {
                <rk-play-pause-button
                  [playing]="isAutoAdvancing()"
                  (toggled)="handleToggleAutoAdvance()"
                />
              }
              @if (showDownload()) {
                <rk-download-button
                  [downloading]="isDownloading()"
                  (pressed)="handleDownload()"
                />
              }
            </div>
            <rk-close-button (clicked)="handleClose()" />
          }
        }

        @if (isError()) {
          @if (errorTpl()) {
            <ng-container
              [ngTemplateOutlet]="errorTpl()!"
              [ngTemplateOutletContext]="{
                $implicit: currentIndex(),
                item: currentItem(),
              }"
            />
          } @else {
            <div
              class="rk-lightbox-img-error"
              role="img"
              aria-label="Content unavailable"
            >
              <rk-overlay-icon-outlet
                name="error"
                [fallback]="defaultIcons.error"
              />
              <span class="rk-lightbox-img-error-text"
                >Content unavailable</span
              >
            </div>
          }
        } @else if (isLoading()) {
          @if (loadingTpl()) {
            <ng-container
              [ngTemplateOutlet]="loadingTpl()!"
              [ngTemplateOutletContext]="{
                $implicit: currentIndex(),
                item: currentItem(),
              }"
            />
          } @else {
            <div class="rk-lightbox-spinner"></div>
          }
        }

        @if (items().length > 0) {
          <div
            [rkSwipeToClose]="isMobile()"
            [rkSwipeToCloseDirection]="swipeToCloseDirection()"
            (dismissed)="handleClose()"
          >
            <rk-reel
              [count]="items().length"
              [size]="size()"
              direction="horizontal"
              [initialIndex]="safeInitialIndex()"
              [loop]="loop() ?? false"
              [enableNavKeys]="enableNavKeys() ?? true"
              [enableWheel]="enableWheel() ?? true"
              [wheelDebounceMs]="wheelDebounceMs() ?? 200"
              [transitionDuration]="transitionDuration() ?? 300"
              [swipeDistanceFactor]="swipeDistanceFactor() ?? 0.12"
              [transition]="resolvedTransitionFn()"
              (apiReady)="onApiReady($event)"
              (afterChange)="onAfterChange($event)"
              (slideDragStart)="handleDragStart()"
              (slideDragEnd)="handleDragEnd()"
              (slideDragCanceled)="handleDragEnd()"
            >
              <ng-template rkReelItem let-idx let-itemSize="size">
                @let item = items()[idx];
                @if (item) {
                  <div
                    class="rk-lightbox-slide"
                    [style.width.px]="itemSize[0]"
                    [style.height.px]="itemSize[1]"
                    role="group"
                    aria-roledescription="slide"
                    [attr.aria-label]="slideAriaLabel(idx)"
                  >
                    @if (slideTpl()) {
                      <ng-container
                        [ngTemplateOutlet]="slideTpl()!"
                        [ngTemplateOutletContext]="slideContext(idx)"
                      />
                    } @else if (!imageErrorIndexes().has(idx)) {
                      <img
                        [src]="item.src"
                        [alt]="item.title || 'Image ' + (idx + 1)"
                        class="rk-lightbox-img"
                        [class.rk-loaded]="imageLoadedIndexes().has(idx)"
                        draggable="false"
                        loading="lazy"
                        (load)="onImageLoad(idx)"
                        (error)="onImageError(idx)"
                      />
                    }
                  </div>
                }
              </ng-template>
            </rk-reel>
          </div>

          @if (showNavigation()) {
            @if (navigationTpl()) {
              <ng-container
                [ngTemplateOutlet]="navigationTpl()!"
                [ngTemplateOutletInjector]="slotInjector"
                [ngTemplateOutletContext]="navContext()"
              />
            } @else if (!isMobile() && items().length > 1) {
              @if (currentIndex() > 0) {
                <button
                  class="rk-lightbox-nav rk-lightbox-nav-prev"
                  (click)="handlePrev()"
                  title="Previous"
                  aria-label="Previous"
                  type="button"
                >
                  <rk-overlay-icon-outlet
                    name="prev"
                    [fallback]="defaultIcons.prev"
                  />
                </button>
              }
              @if (currentIndex() < items().length - 1) {
                <button
                  class="rk-lightbox-nav rk-lightbox-nav-next"
                  (click)="handleNext()"
                  title="Next"
                  aria-label="Next"
                  type="button"
                >
                  <rk-overlay-icon-outlet
                    name="next"
                    [fallback]="defaultIcons.next"
                  />
                </button>
              }
            }
          }

          @if (showInfo()) {
            @if (infoTpl()) {
              <ng-container
                [ngTemplateOutlet]="infoTpl()!"
                [ngTemplateOutletContext]="infoContext()"
              />
            } @else if (currentItem().title || currentItem().description) {
              <div class="rk-lightbox-info">
                @if (currentItem().title) {
                  <h3 class="rk-lightbox-title">{{ currentItem().title }}</h3>
                }
                @if (currentItem().description) {
                  <p class="rk-lightbox-description">
                    {{ currentItem().description }}
                  </p>
                }
              </div>
            }
          }

          @if (isMobile()) {
            <div class="rk-lightbox-swipe-hint">Swipe up to close</div>
          }
        }
      </div>
    }
  `,
})
export class RkLightboxOverlayComponent {
  private readonly _bodyLock = inject(BodyLockService);
  private readonly _ngZone = inject(NgZone);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _injector = inject(Injector);

  protected readonly defaultIcons = lightboxIconDefaults;

  protected readonly loadingCtrl: ContentLoadingController =
    createContentLoadingController(true, 0);

  protected readonly isLoading = toAngularSignal(
    this.loadingCtrl.isLoading,
    this._destroyRef,
  );

  protected readonly isError = toAngularSignal(
    this.loadingCtrl.isError,
    this._destroyRef,
  );

  protected readonly isFullscreen = toAngularSignal(
    fullscreenSignal,
    this._destroyRef,
  );

  /**
   * Sound state the consumer provided above this overlay, if any. A video
   * slide is rendered from the consumer's own `rkLightboxSlide` template, so
   * its injector is theirs, not this component's — an instance provided here
   * would be invisible to the slide, and the button would move nothing. One
   * provided above both is what lets the two meet.
   */
  private readonly _providedSoundState = inject(SoundStateService, {
    optional: true,
  });

  protected readonly soundState =
    this._providedSoundState ?? new SoundStateService();

  /** Whether a toggle can reach the video, and so whether to offer one. */
  protected readonly hasSharedSoundState = this._providedSoundState !== null;

  protected readonly controlsSlot = contentChild(RkLightboxControlsDirective);
  protected readonly navigationSlot = contentChild(
    RkLightboxNavigationDirective,
  );
  protected readonly infoSlot = contentChild(RkLightboxInfoDirective);
  protected readonly slideSlot = contentChild(RkLightboxSlideDirective);
  protected readonly loadingSlot = contentChild(RkLightboxLoadingDirective);
  protected readonly errorSlot = contentChild(RkLightboxErrorDirective);

  /**
   * Slot templates supplied as values rather than projected content.
   *
   * `<rk-lightbox-url-overlay>` wraps this component, so a consumer's
   * `<ng-template rkLightboxControls>` is its content, not ours — and a
   * `contentChild` query does not reach across a wrapper's `<ng-content>`.
   * The wrapper therefore runs the queries itself and hands each `TemplateRef`
   * down here.
   *
   * Unset for ordinary controlled usage, where the query below still answers.
   */
  readonly controlsTemplate = input<TemplateRef<LightboxControlsContext>>();
  readonly navigationTemplate = input<TemplateRef<LightboxNavContext>>();
  readonly infoTemplate = input<TemplateRef<LightboxInfoContext>>();
  readonly slideTemplate = input<TemplateRef<LightboxSlideContext>>();
  readonly loadingTemplate = input<TemplateRef<LightboxLoadingContext>>();
  readonly errorTemplate = input<TemplateRef<LightboxErrorContext>>();

  // Forwarded value wins; the projected query is the fallback.
  protected readonly controlsTpl = computed(
    () => this.controlsTemplate() ?? this.controlsSlot()?.templateRef,
  );
  protected readonly navigationTpl = computed(
    () => this.navigationTemplate() ?? this.navigationSlot()?.templateRef,
  );
  protected readonly infoTpl = computed(
    () => this.infoTemplate() ?? this.infoSlot()?.templateRef,
  );
  protected readonly slideTpl = computed(
    () => this.slideTemplate() ?? this.slideSlot()?.templateRef,
  );
  protected readonly loadingTpl = computed(
    () => this.loadingTemplate() ?? this.loadingSlot()?.templateRef,
  );
  protected readonly errorTpl = computed(
    () => this.errorTemplate() ?? this.errorSlot()?.templateRef,
  );

  private readonly _containerRef =
    viewChild<ElementRef<HTMLDivElement>>('container');

  /** When `true`, the lightbox is rendered and body scroll is locked. */
  readonly isOpen = input.required<boolean>();

  readonly items = input.required<LightboxItem[]>();

  /** Zero-based index of the initially visible item. @default 0 */
  readonly initialIndex = input<number>(0);

  /**
   * Slide transition function. Defaults to `slideTransition` from
   * `@reelkit/angular`. Import additional built-ins from
   * `@reelkit/angular-lightbox` (`lightboxFadeTransition`,
   * `lightboxZoomTransition`) or `@reelkit/angular` (`flipTransition`).
   */
  readonly transitionFn = input<TransitionTransformFn | undefined>(undefined);

  readonly showInfo = input<boolean>(true);

  readonly showControls = input<boolean>(true);

  readonly showNavigation = input<boolean>(true);

  /** Duration of slide transition animations in ms. @default 300 */
  readonly transitionDuration = input<ReelProxyProps['transitionDuration']>(
    _kDefaultTransitionDuration,
  );

  /** Minimum swipe distance fraction to trigger a slide change. @default 0.12 */
  readonly swipeDistanceFactor = input<ReelProxyProps['swipeDistanceFactor']>(
    _kDefaultSwipeDistanceFactor,
  );

  /** Whether the slider wraps from last slide back to first. @default false */
  readonly loop = input<ReelProxyProps['loop']>(false);

  /** Enable keyboard arrow key navigation. @default true */
  readonly enableNavKeys = input<ReelProxyProps['enableNavKeys']>(true);

  /** Enable mouse wheel navigation. @default true */
  readonly enableWheel = input<ReelProxyProps['enableWheel']>(true);

  /** Debounce duration for wheel events in ms. @default 200 */
  readonly wheelDebounceMs = input<ReelProxyProps['wheelDebounceMs']>(
    _kDefaultWheelDebounceMs,
  );

  /** Direction of the swipe-to-close gesture on mobile. @default 'up' */
  readonly swipeToCloseDirection = input<SwipeToCloseDirection>('up');

  /**
   * Play the gallery as a slideshow when it opens. An image stays for
   * `autoAdvanceInterval` once it has loaded; a video plays once and then
   * moves on. The slideshow waits while the mouse is over a control, during
   * a swipe and while the page is hidden, stops on the last slide unless
   * `loop` is set, and adds a play/pause button to the default controls.
   *
   * @default false
   */
  readonly autoAdvance = input<boolean>(false);

  /**
   * How long each image stays on screen during a slideshow, in milliseconds.
   *
   * @default 5000
   */
  readonly autoAdvanceInterval = input<number>(_kDefaultAutoAdvanceInterval);

  /**
   * Add a download button to the default controls. It saves the active item
   * from its `downloadUrl` (or `src`) under its `downloadName`; when the file
   * cannot be fetched, as with a cross-origin server that sends no CORS
   * headers, it opens in a new tab instead.
   *
   * @default false
   */
  readonly showDownload = input<boolean>(false);

  /**
   * Accessible label for the dialog, announced by screen readers when the
   * overlay opens. Override when the gallery has a more specific name.
   * @default 'Image gallery'
   */
  readonly ariaLabel = input<string>('Image gallery');

  /**
   * Templates that replace the default icons, by name (`close`, `prev`,
   * `next`, `soundOn`, `soundOff`, `play`, `pause`, `fullscreenEnter`,
   * `fullscreenExit`, `download`, `error`). Each is rendered without context,
   * so size the icon inside it yourself; names left out keep their default.
   * Control components in a custom `rkLightboxControls` or
   * `rkLightboxNavigation` template pick them up too.
   *
   * @example
   * ```html
   * <ng-template #closeIcon><my-icon name="close" /></ng-template>
   * <rk-lightbox-overlay [icons]="{ close: closeIcon }" … />
   * ```
   */
  readonly icons = input<LightboxIcons>();

  readonly closed = output<void>();

  readonly slideChange = output<number>();

  /**
   * `initialIndex` clamped to `[0, items.length - 1]`.
   * Guards against callers passing an out-of-bounds value (e.g. when the
   * items array shrinks between renders).
   */
  protected readonly safeInitialIndex = computed(() => {
    const idx = this.initialIndex();
    const len = this.items().length;
    if (len === 0) return 0;
    return Math.max(0, Math.min(idx, len - 1));
  });

  /**
   * Zero-based index of the currently visible slide.
   * Automatically resets to `safeInitialIndex` whenever the lightbox opens so
   * that re-opening always starts at the requested position.
   * Can still be updated imperatively by the slider's `onAfterChange` callback.
   */
  protected readonly currentIndex = linkedSignal(() =>
    this.isOpen() ? this.safeInitialIndex() : 0,
  );

  protected readonly size = signal<[number, number]>(getViewportSize());

  protected readonly isMobile = signal(isTouchDevice());

  protected readonly currentItem = computed(
    () => this.items()[this.currentIndex()],
  );

  /**
   * Set of slide indices whose images have completed loading.
   * Drives the shimmer-to-image crossfade in the template.
   * Cleared whenever the overlay closes so state is fresh on re-open.
   */
  protected readonly imageLoadedIndexes = signal<Set<number>>(new Set());

  /**
   * Set of slide indices whose images have failed to load.
   * Drives the broken-image fallback state in the template.
   * Cleared whenever the overlay closes so state is fresh on re-open.
   */
  protected readonly imageErrorIndexes = signal<Set<number>>(new Set());

  protected readonly isVideoSlide = computed(() => {
    const item = this.currentItem();
    return item?.type === 'video';
  });

  protected readonly resolvedTransitionFn = computed<TransitionTransformFn>(
    () => this.transitionFn() ?? slideTransition,
  );

  /**
   * Hands the overlay's injector, and with it `icons`, to the controls and
   * navigation templates so the control components inside them inherit it.
   */
  protected readonly slotInjector = this._injector;

  /** Whether the slideshow is running. */
  protected readonly isAutoAdvancing = signal(false);

  /** Whether the active item is being downloaded. */
  protected readonly isDownloading = signal(false);

  private _slideshow: SlideshowController | null = null;
  private readonly _slideshowDisposables = createDisposableList();
  private _reelApi: ReelApi | null = null;
  private _preloaderDispose: (() => void) | null = null;
  private _restoreFocus: (() => void) | null = null;
  private _releaseFocusTrap: (() => void) | null = null;
  private _stopObservingResize: (() => void) | null = null;

  constructor() {
    this._ngZone.runOutsideAngular(() => {
      this._stopObservingResize = observeViewportSize(this._handleResize);
    });
    this._destroyRef.onDestroy(() => {
      this._stopSlideshow();
      this._stopObservingResize?.();
      this._bodyLock.unlock();
    });

    effect(() => {
      if (this.isOpen()) {
        this.onOverlayOpened();
      } else {
        this.onOverlayClosed();
      }
    });

    effect(() => {
      const shouldRun = this.isOpen() && this.autoAdvance();
      untracked(() => {
        if (shouldRun) this._startSlideshow();
        else this._stopSlideshow();
      });
    });

    effect(() => {
      const interval = this.autoAdvanceInterval();
      untracked(() => this._withSlideshow((s) => s.setInterval(interval)));
    });

    effect(() => {
      this.preloadAdjacentSlides(this.currentIndex(), this.items());
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.isOpen()) return;

    if (event.key === 'Escape') {
      this.handleClose();
    }
  }

  /**
   * Closes the lightbox. If the browser is currently in fullscreen mode,
   * fullscreen is exited first so the page is never left in a fullscreen
   * state after the overlay is dismissed (whether via close button, swipe,
   * Escape key, or a custom controls slot).
   */
  protected handleClose(): void {
    if (fullscreenSignal.value) {
      exitFullscreen();
    }
    this.soundState.controller.muted.value = true;
    this.closed.emit();
  }

  protected onImageLoad(index: number): void {
    const src = this.items()[index]?.src;
    if (src) preloader.markLoaded(src);
    this.loadingCtrl.onReady(index);
    this.imageLoadedIndexes.update((prev) => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }

  protected onImageError(index: number): void {
    const src = this.items()[index]?.src;
    if (src) preloader.markErrored(src);
    this.loadingCtrl.onError(index);
    this.imageErrorIndexes.update((prev) => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }

  protected handlePrev(): void {
    this._reelApi?.prev();
  }

  protected handleNext(): void {
    this._reelApi?.next();
  }

  protected onApiReady(api: ReelApi): void {
    this._reelApi = api;
  }

  protected handleToggleAutoAdvance(): void {
    this._withSlideshow((s) => s.toggle());
  }

  protected handleDragStart(): void {
    this._withSlideshow((s) => s.hold('drag'));
  }

  protected handleDragEnd(): void {
    this._withSlideshow((s) => s.release('drag'));
  }

  protected async handleDownload(): Promise<void> {
    if (this.isDownloading()) return;
    const item = this.currentItem();
    if (!item) return;
    this.isDownloading.set(true);
    try {
      await downloadFile(item.downloadUrl ?? item.src, item.downloadName);
    } finally {
      this.isDownloading.set(false);
    }
  }

  protected onAfterChange(event: { index: number }): void {
    const index = event.index;
    this._withSlideshow((s) => s.setSlide(this._slideKind(index)));
    this.loadingCtrl.setActiveIndex(index);
    const src = this.items()[index]?.src;
    if (src && preloader.isErrored(src)) {
      this.loadingCtrl.onError(index);
    } else if (src && preloader.isLoaded(src)) {
      this.loadingCtrl.onReady(index);
    }
    this.currentIndex.set(index);
    this.slideChange.emit(index);
  }

  protected handleToggleFullscreen(): void {
    if (fullscreenSignal.value) {
      exitFullscreen();
    } else {
      const container = this._containerRef();
      if (container) {
        requestFullscreen(container.nativeElement);
      }
    }
  }

  /**
   * Template outlet context for the `rkLightboxControls` slot.
   * Recomputed only when `currentIndex`, `items`, or `isFullscreen` changes —
   * not on every change-detection cycle as a plain method would be.
   */
  protected readonly controlsContext = computed<LightboxControlsContext>(
    () => ({
      $implicit: undefined as void,
      item: this.currentItem(),
      activeIndex: this.currentIndex(),
      count: this.items().length,
      isFullscreen: this.isFullscreen(),
      isAutoAdvancing: this.isAutoAdvancing(),
      isDownloading: this.isDownloading(),
      onClose: () => this.handleClose(),
      onToggleFullscreen: () => this.handleToggleFullscreen(),
      onToggleAutoAdvance: this.autoAdvance()
        ? () => this.handleToggleAutoAdvance()
        : undefined,
      onDownload: this.showDownload() ? () => this.handleDownload() : undefined,
    }),
  );

  protected readonly navContext = computed<LightboxNavContext>(() => ({
    $implicit: undefined as void,
    item: this.currentItem(),
    activeIndex: this.currentIndex(),
    count: this.items().length,
    onPrev: () => this.handlePrev(),
    onNext: () => this.handleNext(),
  }));

  /**
   * Template outlet context for the `rkLightboxInfo` slot.
   * Recomputed only when the current item or index changes.
   */
  protected readonly infoContext = computed<LightboxInfoContext>(() => ({
    $implicit: this.currentItem() ?? ({} as LightboxItem),
    index: this.currentIndex(),
  }));

  /**
   * Slide context for the `rkLightboxSlide` slot. Takes an index parameter
   * so it cannot be a parameterless `computed()`. Reads pre-computed signals
   * (`size`, `currentIndex`) to keep per-call work minimal.
   */
  protected slideContext(index: number): LightboxSlideContext {
    return {
      $implicit: this.items()[index] as LightboxItem,
      index,
      size: this.size(),
      isActive: index === this.currentIndex(),
      autoAdvance: this.autoAdvance(),
      onReady: () => {
        this.loadingCtrl.onReady(index);
        const src = this.items()[index]?.src;
        if (src) preloader.markLoaded(src);
      },
      onWaiting: () => this.loadingCtrl.onWaiting(index),
      onError: () => {
        const src = this.items()[index]?.src;
        if (src) preloader.markErrored(src);
        this.loadingCtrl.onError(index);
      },
      onEnded: () => {
        if (index === this.currentIndex())
          this._withSlideshow((s) => s.ended());
      },
    };
  }

  /**
   * Returns the accessible label for a slide: uses the item's title if
   * present, otherwise falls back to "Image X of Y".
   */
  protected slideAriaLabel(index: number): string {
    const item = this.items()[index];
    const position = `${index + 1} of ${this.items().length}`;
    return item?.title ? `${item.title}, ${position}` : `Image ${position}`;
  }

  private _slideKind(index: number): 'image' | 'video' {
    return this.items()[index]?.type === 'video' ? 'video' : 'image';
  }

  /**
   * Runs an action on the slideshow outside Angular. The slideshow ticks on
   * animation frames, and a frame scheduled inside the zone would run change
   * detection on every one of them.
   */
  private _withSlideshow(action: (slideshow: SlideshowController) => void) {
    const slideshow = this._slideshow;
    if (slideshow) this._ngZone.runOutsideAngular(() => action(slideshow));
  }

  private _startSlideshow(): void {
    this._stopSlideshow();

    const controller = createSlideshowController({
      interval: this.autoAdvanceInterval(),
      onAdvance: () => {
        const count = this.items().length;
        if (count <= 1 || (!this.loop() && this.currentIndex() >= count - 1)) {
          controller.pause();
          return;
        }
        this._ngZone.run(() => this._reelApi?.next());
      },
    });
    this._slideshow = controller;

    this._slideshowDisposables.push(
      controller.isPlaying.observe(() =>
        this._ngZone.run(() =>
          this.isAutoAdvancing.set(controller.isPlaying.value),
        ),
      ),
      this.loadingCtrl.isLoading.observe(() => {
        if (!this.loadingCtrl.isLoading.value) {
          this._withSlideshow((s) => s.ready());
        }
      }),
      controller.dispose,
      () => {
        this._slideshow = null;
        this.isAutoAdvancing.set(false);
      },
    );

    this._withSlideshow((s) => {
      s.setSlide(this._slideKind(this.currentIndex()));
      if (!this.loadingCtrl.isLoading.value) s.ready();
      s.play();
    });

    afterNextRender(
      () => {
        const container = this._containerRef()?.nativeElement;
        if (!container || this._slideshow !== controller) return;
        this._ngZone.runOutsideAngular(() => {
          this._slideshowDisposables.push(
            observeDomEvent(container, 'pointerover', (e) => {
              if (e.pointerType !== 'mouse') return;
              if ((e.target as Element).closest(_kHoverHoldSelector)) {
                controller.hold('hover');
              } else {
                controller.release('hover');
              }
            }),
            observeDomEvent(container, 'pointerleave', () =>
              controller.release('hover'),
            ),
          );
        });
      },
      { injector: this._injector },
    );
  }

  private _stopSlideshow(): void {
    this._slideshowDisposables.dispose();
  }

  private readonly _handleResize = (size: [number, number]): void => {
    this._ngZone.run(() => {
      this.size.set(size);
      this.isMobile.set(isTouchDevice());
      this._reelApi?.adjust();
    });
  };

  private onOverlayOpened(): void {
    this._bodyLock.lock();
    this._restoreFocus = captureFocusForReturn();

    const initialIdx = this.safeInitialIndex();
    this.loadingCtrl.setActiveIndex(initialIdx);

    const initialSrc = this.items()[initialIdx]?.src;
    if (initialSrc && preloader.isErrored(initialSrc)) {
      this.loadingCtrl.onError(initialIdx);
    } else if (initialSrc && preloader.isLoaded(initialSrc)) {
      this.loadingCtrl.onReady(initialIdx);
    } else if (initialSrc) {
      this._preloaderDispose = preloader.onLoaded(initialSrc, () =>
        this.loadingCtrl.onReady(initialIdx),
      );
    }

    afterNextRender(
      () => {
        const container = untracked(() => this._containerRef())?.nativeElement;
        if (container) {
          focusFirstFocusable(container);
          this._releaseFocusTrap = createFocusTrap(container);
        }
      },
      { injector: this._injector },
    );
  }

  private onOverlayClosed(): void {
    this._bodyLock.unlock();
    this._reelApi = null;
    this.imageLoadedIndexes.set(new Set());
    this.imageErrorIndexes.set(new Set());
    this.soundState.controller.muted.value = true;
    if (this._preloaderDispose) {
      this._preloaderDispose();
      this._preloaderDispose = null;
    }
    if (fullscreenSignal.value) {
      exitFullscreen();
    }
    this._releaseFocusTrap?.();
    this._releaseFocusTrap = null;
    this._restoreFocus?.();
    this._restoreFocus = null;
  }

  private preloadAdjacentSlides(
    idx: number,
    items: readonly LightboxItem[],
  ): void {
    if (!this.isOpen()) return;
    preloader.preloadRange(items, idx, _kPreloadRange);
  }
}
