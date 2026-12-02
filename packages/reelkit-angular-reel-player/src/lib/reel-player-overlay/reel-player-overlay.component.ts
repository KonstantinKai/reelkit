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
  untracked,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  reelPlayerIconDefaults,
  type ReelPlayerIcons,
} from '../reel-player-icons/reel-player-icons';
import {
  noop,
  clamp,
  captureFrame,
  playVideo,
  captureFocusForReturn,
  createFocusTrap,
  BodyLockService,
  OverlayIconOutletComponent,
  provideOverlayIcons,
  ReelComponent,
  RkReelItemDirective,
  toAngularSignal,
  createContentLoadingController,
  createContentPreloader,
  type ReelApi,
  type ContentLoadingController,
  type ContentPreloader,
  observeDomEvent,
  observeViewportSize,
  getViewportSize,
  fitAspectRatio,
  SoundStateService,
} from '@reelkit/angular';
import { TimelineStateService } from '../timeline-state/timeline-state.service';
import { RkTimelineBarComponent } from '../timeline-bar/timeline-bar.component';
import { RkMediaSlideComponent } from '../media-slide/media-slide.component';
import { shared as sharedVideo } from '../video-slide/video-slide.component';
import { RkSlideOverlayComponent } from '../slide-overlay/slide-overlay.component';
import { RkCloseButtonComponent } from '../player-controls/close-button.component';
import { RkSoundButtonComponent } from '../player-controls/sound-button.component';
import {
  RkPlayerSlideDirective,
  RkPlayerSlideOverlayDirective,
  RkPlayerControlsDirective,
  RkPlayerTimelineDirective,
  RkPlayerNavigationDirective,
  RkPlayerNestedSlideDirective,
  RkPlayerNestedNavigationDirective,
  RkPlayerLoadingDirective,
  RkPlayerErrorDirective,
  type PlayerLoadingContext,
  type PlayerErrorContext,
} from '../template-slots/player-template-slots';
import type {
  BaseContentItem,
  ContentItem,
  MediaType,
  PlayerControlsContext,
  PlayerNavigationContext,
  PlayerNestedNavigationContext,
  PlayerNestedSlideContext,
  PlayerSlideContext,
  PlayerSlideOverlayContext,
  PlayerSoundState,
  PlayerTimelineContext,
  PlayerTimelineState,
  TimelineMode,
} from '../types';

const _kDefaultTimelineMinDurationSeconds = 30;

/**
 * Full-screen, Instagram/TikTok-style vertical reel player overlay.
 *
 * Renders a portal-like overlay containing a virtualized vertical `rk-reel`
 * slider with media playback, gesture/keyboard/wheel navigation, and optional
 * sound controls. Supports full customization via `@ContentChild` template
 * slots for overlays, slides, controls, and navigation.
 *
 * Locks body scroll while open. Closes on Escape key.
 * Provides `SoundStateService` at the component level.
 *
 * @example
 * ```html
 * <rk-reel-player-overlay
 *   [isOpen]="isOpen"
 *   [content]="items"
 *   (closed)="isOpen = false"
 * />
 * ```
 */
@Component({
  selector: 'rk-reel-player-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    SoundStateService,
    TimelineStateService,
    provideOverlayIcons(() => RkReelPlayerOverlayComponent),
  ],
  imports: [
    NgTemplateOutlet,
    OverlayIconOutletComponent,
    ReelComponent,
    RkReelItemDirective,
    RkMediaSlideComponent,
    RkSlideOverlayComponent,
    RkCloseButtonComponent,
    RkSoundButtonComponent,
    RkTimelineBarComponent,
  ],
  template: `
    @if (isOpen()) {
      <div
        #overlayEl
        class="rk-reel-overlay"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="ariaLabel()"
        tabindex="-1"
      >
        <div
          class="rk-reel-container"
          [style.width.px]="size()[0] || null"
          [style.height.px]="size()[1] || null"
        >
          <rk-reel
            [count]="content().length"
            [size]="size()"
            direction="vertical"
            [loop]="loop()"
            [enableNavKeys]="enableNavKeys()"
            [enableWheel]="enableWheel()"
            [wheelDebounceMs]="wheelDebounceMs()"
            [transitionDuration]="transitionDuration()"
            [swipeDistanceFactor]="swipeDistanceFactor()"
            [initialIndex]="initialIndex()"
            (apiReady)="onApiReady($event)"
            (beforeChange)="onBeforeChange()"
            (afterChange)="onAfterChange($event)"
            (slideDragStart)="onSlideDragStart()"
            (slideDragEnd)="onSlideDragEnd()"
            (slideDragCanceled)="onSlideDragCanceled()"
          >
            <ng-template rkReelItem let-index let-itemSize="size">
              @let item = content()[index];
              @let isActive = activeIndex() === index;

              <div
                class="rk-reel-slide-wrapper"
                role="group"
                aria-roledescription="slide"
                [attr.aria-label]="
                  'Slide ' + (index + 1) + ' of ' + content().length
                "
                [style.width.px]="itemSize[0]"
                [style.height.px]="itemSize[1]"
              >
                @if (slideTpl()) {
                  <ng-container
                    [ngTemplateOutlet]="slideTpl()!"
                    [ngTemplateOutletContext]="{
                      $implicit: item,
                      index: index,
                      size: itemSize,
                      isActive: isActive,
                      slideKey: item.id,
                      onReady: getOnReady(index),
                      onWaiting: getOnWaiting(index),
                      onError: getOnError(index),
                    }"
                  />
                } @else {
                  <rk-media-slide
                    [content]="item"
                    [isActive]="isActive"
                    [width]="itemSize[0]"
                    [height]="itemSize[1]"
                    [enableWheel]="enableWheel()"
                    [initialInnerIndex]="
                      index === initialIndex() ? initialInnerIndex() : undefined
                    "
                    [onReady]="getOnReady(index)"
                    [onWaiting]="getOnWaiting(index)"
                    [onError]="getOnError(index)"
                    [nestedSlideTemplate]="nestedSlideTpl() ?? null"
                    [nestedNavTemplate]="nestedNavTpl() ?? null"
                    (videoRef)="isActive && onVideoRef($event)"
                    (innerMediaType)="isActive && onInnerMediaType($event)"
                    (innerActiveIndexChange)="
                      isActive && reportInnerIndex(index, $event)
                    "
                    (innerApiReady)="onInnerApiReady($event)"
                  />

                  @if (slideOverlayTpl()) {
                    <ng-container
                      [ngTemplateOutlet]="slideOverlayTpl()!"
                      [ngTemplateOutletInjector]="slotInjector"
                      [ngTemplateOutletContext]="{
                        $implicit: item,
                        index: index,
                        isActive: isActive,
                      }"
                    />
                  } @else {
                    @let asContent = asContentItem(item);
                    <rk-slide-overlay
                      [author]="asContent?.author"
                      [description]="asContent?.description"
                      [likes]="asContent?.likes"
                    />
                  }
                }
              </div>
            </ng-template>
          </rk-reel>

          @if (isError()) {
            @if (errorTpl()) {
              <ng-container
                [ngTemplateOutlet]="errorTpl()!"
                [ngTemplateOutletContext]="{
                  $implicit: activeIndex(),
                  item: content()[activeIndex()],
                  innerActiveIndex: null,
                }"
              />
            } @else {
              <div
                class="rk-reel-media-error"
                role="img"
                aria-label="Content unavailable"
              >
                <rk-overlay-icon-outlet
                  name="error"
                  [fallback]="defaultIcons.error"
                />
                <span class="rk-reel-media-error-text"
                  >Content unavailable</span
                >
              </div>
            }
          } @else if (isLoading()) {
            @if (loadingTpl()) {
              <ng-container
                [ngTemplateOutlet]="loadingTpl()!"
                [ngTemplateOutletContext]="{
                  $implicit: activeIndex(),
                  item: content()[activeIndex()],
                  innerActiveIndex: null,
                }"
              />
            } @else {
              <div class="rk-reel-loader"></div>
            }
          }

          @if (controlsTpl()) {
            <ng-container
              [ngTemplateOutlet]="controlsTpl()!"
              [ngTemplateOutletInjector]="slotInjector"
              [ngTemplateOutletContext]="{
                $implicit: closeFn,
                item: content()[activeIndex()],
                activeIndex: activeIndex(),
                content: content(),
                soundState: soundStateFacade,
                onClose: closeFn,
              }"
            />
          } @else {
            <rk-close-button (clicked)="close()" />
            @if (activeSlideHasVideo()) {
              <rk-sound-button [isDisabled]="isSoundDisabled()" />
            }
          }

          @if (shouldRenderTimeline()) {
            @if (timelineTpl()) {
              <ng-container
                [ngTemplateOutlet]="timelineTpl()!"
                [ngTemplateOutletContext]="{
                  $implicit: content()[activeIndex()],
                  activeIndex: activeIndex(),
                  timelineState: timelineStateFacade,
                }"
              />
            } @else {
              <rk-timeline-bar />
            }
          }
        </div>

        @if (navigationTpl()) {
          <ng-container
            [ngTemplateOutlet]="navigationTpl()!"
            [ngTemplateOutletInjector]="slotInjector"
            [ngTemplateOutletContext]="{
              $implicit: onPrevFn,
              item: content()[activeIndex()],
              activeIndex: activeIndex(),
              count: content().length,
              onPrev: onPrevFn,
              onNext: onNextFn,
            }"
          />
        } @else {
          <div class="rk-reel-nav-arrows">
            <button
              class="rk-reel-button rk-reel-nav-btn"
              (click)="onPrev()"
              aria-label="Previous slide"
              [disabled]="!loop() && activeIndex() === 0"
              [attr.aria-disabled]="!loop() && activeIndex() === 0"
            >
              <rk-overlay-icon-outlet
                name="prev"
                [fallback]="defaultIcons.prev"
              />
            </button>
            <button
              class="rk-reel-button rk-reel-nav-btn"
              (click)="onNext()"
              aria-label="Next slide"
              [disabled]="!loop() && activeIndex() === content().length - 1"
              [attr.aria-disabled]="
                !loop() && activeIndex() === content().length - 1
              "
            >
              <rk-overlay-icon-outlet
                name="next"
                [fallback]="defaultIcons.next"
              />
            </button>
          </div>
        }
      </div>
    }
  `,
})
export class RkReelPlayerOverlayComponent<
  T extends BaseContentItem = ContentItem,
> {
  readonly isOpen = input.required<boolean>();
  readonly content = input.required<T[]>();
  readonly initialIndex = input<number>(0);

  /**
   * Inner media index to open at, for the initially visible slide only. Lets a
   * two-axis URL deep-link into a specific image of a multi-media post. Ignored
   * once the player is open and the user navigates.
   */
  readonly initialInnerIndex = input<number | undefined>(undefined);

  /** Accessible label for the dialog. Defaults to "Video player". */
  readonly ariaLabel = input<string>('Video player');

  /**
   * Templates that replace the default icons, by name (`close`, `prev`,
   * `next`, `nestedPrev`, `nestedNext`, `soundOn`, `soundOff`, `like`,
   * `error`). Each is rendered without context, so size the icon inside it
   * yourself; names left out keep their default. Control components in a
   * custom controls, navigation or slide overlay template pick them up too.
   *
   * @example
   * ```html
   * <ng-template #closeIcon><my-icon name="close" /></ng-template>
   * <rk-reel-player-overlay [icons]="{ close: closeIcon }" … />
   * ```
   */
  readonly icons = input<ReelPlayerIcons>();

  /**
   * Aspect ratio (width / height) for the player container on desktop.
   * Defaults to 9/16. On mobile (768px wide and narrower), the player uses the
   * full viewport. A zero, negative or non-finite ratio falls back to 9/16.
   */
  readonly aspectRatio = input<number | undefined>(undefined);

  readonly transitionDuration = input<number>(300);
  readonly swipeDistanceFactor = input<number>(0.12);
  readonly loop = input<boolean>(false);
  readonly enableNavKeys = input<boolean>(true);
  readonly enableWheel = input<boolean>(true);
  readonly wheelDebounceMs = input<number>(200);

  /**
   * Whether the built-in playback timeline bar renders over the active video.
   *
   * @default 'auto'
   */
  readonly timeline = input<TimelineMode>('auto');

  /**
   * Minimum video duration (seconds) for `timeline='auto'` to render the
   * built-in bar. Short looping clips below this threshold are suppressed.
   *
   * @default 30
   */
  readonly timelineMinDurationSeconds = input<number>(
    _kDefaultTimelineMinDurationSeconds,
  );

  readonly closed = output<void>();
  readonly slideChange = output<number>();
  /**
   * Fires when the active post's inner media index changes — on inner
   * navigation within a multi-media post, and on outer activation, reporting
   * the activated post's current inner index (0 for a single-media post).
   */
  readonly innerSlideChange = output<{ outer: number; inner: number }>();
  readonly apiReady = output<ReelApi>();

  // Projected slot directives. A `contentChild` query does not reach through
  // the url overlay's `<ng-content>`, so `RkReelPlayerUrlOverlayComponent`
  // reads these itself and forwards each `templateRef` as the matching input
  // below. The resolved `*Tpl` computed prefers the input, else this query.
  protected readonly defaultIcons = reelPlayerIconDefaults;

  protected readonly slideSlot = contentChild(RkPlayerSlideDirective<T>);
  protected readonly slideOverlaySlot = contentChild(
    RkPlayerSlideOverlayDirective<T>,
  );
  protected readonly controlsSlot = contentChild(RkPlayerControlsDirective<T>);
  protected readonly timelineSlot = contentChild(RkPlayerTimelineDirective<T>);
  protected readonly navigationSlot = contentChild(RkPlayerNavigationDirective);
  protected readonly nestedSlideSlot = contentChild(
    RkPlayerNestedSlideDirective,
  );
  protected readonly nestedNavSlot = contentChild(
    RkPlayerNestedNavigationDirective,
  );
  protected readonly loadingSlot = contentChild(RkPlayerLoadingDirective);
  protected readonly errorSlot = contentChild(RkPlayerErrorDirective);

  // Template inputs the url overlay forwards. Absent in normal projected use,
  // where the queries above supply the templates.
  readonly slideTemplate = input<TemplateRef<PlayerSlideContext<T>>>();
  readonly slideOverlayTemplate =
    input<TemplateRef<PlayerSlideOverlayContext<T>>>();
  readonly controlsTemplate = input<TemplateRef<PlayerControlsContext<T>>>();
  readonly timelineTemplate = input<TemplateRef<PlayerTimelineContext<T>>>();
  readonly navigationTemplate = input<TemplateRef<PlayerNavigationContext>>();
  readonly nestedSlideTemplate = input<TemplateRef<PlayerNestedSlideContext>>();
  readonly nestedNavTemplate =
    input<TemplateRef<PlayerNestedNavigationContext>>();
  readonly loadingTemplate = input<TemplateRef<PlayerLoadingContext>>();
  readonly errorTemplate = input<TemplateRef<PlayerErrorContext>>();

  // Input wins, else the projected directive's templateRef.
  protected readonly slideTpl = computed(
    () => this.slideTemplate() ?? this.slideSlot()?.templateRef,
  );
  protected readonly slideOverlayTpl = computed(
    () => this.slideOverlayTemplate() ?? this.slideOverlaySlot()?.templateRef,
  );
  protected readonly controlsTpl = computed(
    () => this.controlsTemplate() ?? this.controlsSlot()?.templateRef,
  );
  protected readonly timelineTpl = computed(
    () => this.timelineTemplate() ?? this.timelineSlot()?.templateRef,
  );
  protected readonly navigationTpl = computed(
    () => this.navigationTemplate() ?? this.navigationSlot()?.templateRef,
  );
  protected readonly nestedSlideTpl = computed(
    () => this.nestedSlideTemplate() ?? this.nestedSlideSlot()?.templateRef,
  );
  protected readonly nestedNavTpl = computed(
    () => this.nestedNavTemplate() ?? this.nestedNavSlot()?.templateRef,
  );
  protected readonly loadingTpl = computed(
    () => this.loadingTemplate() ?? this.loadingSlot()?.templateRef,
  );
  protected readonly errorTpl = computed(
    () => this.errorTemplate() ?? this.errorSlot()?.templateRef,
  );

  private readonly _activeIndex = linkedSignal(() =>
    this.isOpen() ? this.initialIndex() : 0,
  );
  readonly activeIndex = this._activeIndex.asReadonly();

  private readonly _innerActiveMediaType = signal<MediaType | null>(null);

  private _reelApi: ReelApi | null = null;
  private _innerApi: ReelApi | null = null;
  private _videoEl: HTMLVideoElement | null = null;
  private _videoPausedOnDrag = false;

  /**
   * Hands the overlay's injector, and with it `icons`, to the slide overlay,
   * controls and navigation templates so the control components inside them
   * inherit it.
   */
  protected readonly slotInjector = inject(Injector);

  /**
   * Stable arrow-function references passed into template context objects.
   * Using bound methods (`.bind(this)`) in template expressions creates a new
   * function instance on every change-detection cycle, defeating OnPush.
   */
  readonly closeFn = (): void => this.close();
  readonly onPrevFn = (): void => this.onPrev();
  readonly onNextFn = (): void => this.onNext();

  /**
   * A stable, template-safe facade over `SoundStateService` that satisfies
   * the `PlayerSoundState` interface. Passed into the `rkPlayerControls`
   * template context so custom control templates can read and toggle mute
   * state without requiring a direct `SoundStateService` injection.
   *
   * Arrow functions are used so `this` is always bound correctly when the
   * template calls `soundState.toggle()`.
   */
  readonly soundStateFacade: PlayerSoundState = {
    muted: () => this._soundState.muted(),
    disabled: () => this._soundState.disabled(),
    toggle: () => this._soundState.toggle(),
  };

  /**
   * Template-safe facade over `TimelineStateService`. Arrow functions bind
   * `this` correctly when consumers read signals from the `rkPlayerControls`
   * template context.
   */
  readonly timelineStateFacade: PlayerTimelineState = {
    duration: () => this._timelineState.duration(),
    currentTime: () => this._timelineState.currentTime(),
    progress: () => this._timelineState.progress(),
    bufferedRanges: () => this._timelineState.bufferedRanges(),
    isScrubbing: () => this._timelineState.isScrubbing(),
    seek: (seconds) => this._timelineState.seek(seconds),
    bindInteractions: (target) =>
      this._timelineState.controller.bindInteractions(target),
  };

  protected readonly isSoundDisabled = computed(() => {
    const idx = this.activeIndex();
    return (
      (this.content()[idx]?.media.length ?? 0) > 1 &&
      this._innerActiveMediaType() === 'image'
    );
  });

  /**
   * Whether the active slide contains at least one video track. Derived as a
   * `computed()` so the template never triggers impure method calls on each
   * change-detection cycle.
   */
  protected readonly activeSlideHasVideo = computed(
    () =>
      this.content()[this.activeIndex()]?.media.some(
        (m) => m.type === 'video',
      ) ?? false,
  );

  /**
   * Decides whether the built-in timeline bar renders for the active slide.
   * Reacts to the `timeline` mode, the active slide's media shape, and the
   * controller's live duration signal.
   */
  protected readonly shouldRenderTimeline = computed(() => {
    const mode = this.timeline();
    if (mode === 'never') return false;
    const item = this.content()[this.activeIndex()];
    if (!item) return false;
    const anyVideo = item.media.some((m) => m.type === 'video');
    if (mode === 'always') return anyVideo;
    const isSingle = item.media.length === 1;
    const activeMediaIsVideo = isSingle
      ? item.media[0]?.type === 'video'
      : this._innerActiveMediaType() === 'video';
    if (!activeMediaIsVideo) return false;
    return this._timelineState.duration() >= this.timelineMinDurationSeconds();
  });

  private readonly _preloader: ContentPreloader = createContentPreloader({
    maxCacheSize: 1000,
  });
  private readonly _loadingCtrl: ContentLoadingController =
    createContentLoadingController(true, 0);

  private readonly _sizeSignal = signal<[number, number]>([0, 0]);
  readonly size = this._sizeSignal.asReadonly();

  private readonly _overlayEl =
    viewChild<ElementRef<HTMLDivElement>>('overlayEl');

  private readonly _bodyLock = inject(BodyLockService);
  private readonly _soundState = inject(SoundStateService);
  private readonly _timelineState = inject(TimelineStateService);
  private readonly _zone = inject(NgZone);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _document = inject(DOCUMENT);
  private readonly _injector = inject(Injector);

  protected readonly isLoading = toAngularSignal(
    this._loadingCtrl.isLoading,
    this._destroyRef,
  );

  protected readonly isError = toAngularSignal(
    this._loadingCtrl.isError,
    this._destroyRef,
  );

  private _preloaderDispose: (() => void) | null = null;
  private _restoreFocus: (() => void) | null = null;
  private _releaseFocusTrap: (() => void) | null = null;

  constructor() {
    this._sizeSignal.set(this._getSize());
    this._listenToEscape();
    this._listenToResize();

    this._destroyRef.onDestroy(() => {
      this._bodyLock.unlock();
      this._releaseFocusTrap?.();
      this._restoreFocus?.();
    });

    effect(() => {
      this._preloadNeighbors(this.activeIndex(), this.content());
    });

    effect(() => {
      if (this.isOpen()) {
        this._bodyLock.lock();
        this._setupInitialPreload();
        this._restoreFocus = captureFocusForReturn();
        // Defer focus + trap activation until after the next render cycle
        // so the overlay element created by @if(isOpen()) is in the DOM.
        // afterNextRender fires after Angular has flushed the view,
        // avoiding the race condition that Promise.resolve().then() has:
        // microtasks can fire before Angular's change detection flushes
        // the @if branch.
        afterNextRender(
          () => {
            const el = untracked(() => this._overlayEl())?.nativeElement;
            if (el) {
              el.focus();
              this._releaseFocusTrap = createFocusTrap(el);
            }
          },
          { injector: this._injector },
        );
      } else {
        this._bodyLock.unlock();
        if (this._preloaderDispose) {
          this._preloaderDispose();
          this._preloaderDispose = null;
        }
        this._releaseFocusTrap?.();
        this._releaseFocusTrap = null;
        this._restoreFocus?.();
        this._restoreFocus = null;
      }
    });
  }

  close(): void {
    this._soundState.reset();
    this.closed.emit();
  }

  onPrev(): void {
    this._reelApi?.prev();
  }

  onNext(): void {
    this._reelApi?.next();
  }

  onApiReady(api: ReelApi): void {
    this._reelApi = api;
    this.apiReady.emit(api);
  }

  onBeforeChange(): void {
    this._soundState.setDisabled(true);

    if (this._videoEl) {
      this._videoEl.pause();
      const key = this._videoEl.dataset['slideKey'];
      const frame = captureFrame(this._videoEl);
      if (key && frame) {
        sharedVideo.capturedFrames.set(key, frame);
      }
    }
  }

  onAfterChange(event: { index: number }): void {
    const index = event.index;
    this._loadingCtrl.setActiveIndex(index);

    const src = this.content()[index]?.media[0]?.src;
    if (src && this._preloader.isErrored(src)) {
      this._loadingCtrl.onError(index);
    } else if (src && this._preloader.isLoaded(src)) {
      this._loadingCtrl.onReady(index);
    }

    this._activeIndex.set(index);
    this._innerActiveMediaType.set(null);
    this._soundState.setDisabled(false);

    this.slideChange.emit(index);
    // A single-media post has no nested slider to report an inner index on
    // activation, so report 0 here; a multi-media post's nested slider reports
    // its own live inner index when it becomes active.
    const media = this.content()[index]?.media;
    if (!media || media.length <= 1) {
      this.innerSlideChange.emit({ outer: index, inner: 0 });
    }
  }

  protected reportInnerIndex(outer: number, inner: number): void {
    this.innerSlideChange.emit({ outer, inner });
  }

  getOnReady(index: number): () => void {
    return () => {
      this._loadingCtrl.onReady(index);
      const src = this.content()[index]?.media[0]?.src;
      if (src) this._preloader.markLoaded(src);
    };
  }

  getOnWaiting(index: number): () => void {
    return () => this._loadingCtrl.onWaiting(index);
  }

  getOnError(index: number): () => void {
    return () => {
      const src = this.content()[index]?.media[0]?.src;
      if (src) this._preloader.markErrored(src);
      this._loadingCtrl.onError(index);
    };
  }

  onVideoRef(ref: HTMLVideoElement | null): void {
    this._videoEl = ref;
  }

  onInnerMediaType(type: MediaType): void {
    this._innerActiveMediaType.set(type);
  }

  onInnerApiReady(api: ReelApi): void {
    this._innerApi = api;
  }

  onSlideDragStart(): void {
    this._innerApi?.unobserve();

    if (this._videoEl && !this._videoEl.paused) {
      this._videoEl.pause();
      this._videoPausedOnDrag = true;
    }
  }

  onSlideDragEnd(): void {
    this._innerApi?.observe();
    // A committed drag will be followed by onAfterChange, not onSlideDragCanceled.
    // Clear the flag here so a stale true cannot trigger a spurious play() call
    // if the event sequence is ever emitted out of expected order.
    this._videoPausedOnDrag = false;
  }

  onSlideDragCanceled(): void {
    if (this._videoPausedOnDrag && this._videoEl) {
      this._zone.runOutsideAngular(() => {
        playVideo(this._videoEl!).catch(noop);
      });
    }
    this._videoPausedOnDrag = false;
  }

  /**
   * Attempts to cast a BaseContentItem to ContentItem for the default overlay.
   * Returns undefined if the item lacks the expected fields.
   */
  protected asContentItem(item: T): ContentItem | undefined {
    const record = item as Record<string, unknown>;
    if ('author' in record || 'description' in record || 'likes' in record) {
      return item as unknown as ContentItem;
    }
    return undefined;
  }

  private _getSize(): [number, number] {
    return fitAspectRatio(getViewportSize(), this.aspectRatio());
  }

  /** Applies a new size and realigns the slider, skipping an unchanged one. */
  private _applySize(next: [number, number]): void {
    const [width, height] = this._sizeSignal();
    if (next[0] === width && next[1] === height) return;
    this._sizeSignal.set(next);
    this._reelApi?.adjust();
  }

  private _listenToEscape(): void {
    this._destroyRef.onDestroy(
      observeDomEvent(this._document, 'keydown', this._onKeyDown),
    );
  }

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.isOpen()) {
      this.close();
    }
  };

  private _listenToResize(): void {
    this._zone.runOutsideAngular(() => {
      this._destroyRef.onDestroy(observeViewportSize(this._onResize));
    });

    // The size is otherwise only recomputed on a window resize, so a new
    // ratio would wait for the user to resize before taking effect.
    effect(() => {
      const next = fitAspectRatio(getViewportSize(), this.aspectRatio());
      untracked(() => this._applySize(next));
    });
  }

  private readonly _onResize = (): void => {
    this._zone.run(() => {
      this._sizeSignal.set(this._getSize());
      this._reelApi?.adjust();
    });
  };

  private _setupInitialPreload(): void {
    const idx = this.initialIndex();
    this._loadingCtrl.setActiveIndex(idx);

    const src = this.content()[idx]?.media[0]?.src;
    if (src && this._preloader.isErrored(src)) {
      this._loadingCtrl.onError(idx);
    } else if (src && this._preloader.isLoaded(src)) {
      this._loadingCtrl.onReady(idx);
    } else if (src) {
      this._preloaderDispose = this._preloader.onLoaded(src, () =>
        this._loadingCtrl.onReady(idx),
      );
    }
  }

  private _preloadNeighbors(idx: number, items: readonly T[]): void {
    if (!this.isOpen() || items.length === 0) return;

    const range = 2;
    const start = clamp(idx - range, 0, items.length - 1);
    const end = clamp(idx + range, 0, items.length - 1);

    for (let i = start; i <= end; i++) {
      if (i === idx) continue;
      for (const m of items[i].media) {
        if (m.type === 'video') {
          if (m.poster) this._preloader.preload(m.poster, 'image');
        } else {
          this._preloader.preload(m.src, 'image');
        }
      }
    }
  }
}
