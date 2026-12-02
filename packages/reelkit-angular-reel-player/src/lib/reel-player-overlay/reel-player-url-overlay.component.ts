import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  contentChild,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import type { TwoAxisPosition, UrlStateController } from '@reelkit/angular';
import { RkReelPlayerOverlayComponent } from './reel-player-overlay.component';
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
} from '../template-slots/player-template-slots';
import type { BaseContentItem, ContentItem, TimelineMode } from '../types';
import type { ReelPlayerIcons } from '../reel-player-icons/reel-player-icons';

/**
 * Full-screen reel player whose open state lives in the URL.
 *
 * Same player as {@link RkReelPlayerOverlayComponent}; the difference is who
 * decides it is open. Here that is a `UrlStateController` built with
 * `createOverlayUrlState`, so the visible slide has an address: it can be
 * linked to, shared, opened in a new tab, and closed with the back button.
 *
 * Opening pushes one history entry and every slide after replaces it, so
 * paging a feed costs nothing and a single back step always leaves. The URL
 * depth follows the controller's key: a one-axis `urlIndexKey` addresses the
 * vertical post only (`?reel=3`), a two-axis `urlIndexTwoAxisKey` also carries
 * the inner media index of a multi-media post (`?reel=3.2`). Pick one key per
 * app — the two wire shapes are deliberately distinct and do not cross-decode.
 * The overlay discriminates the mode at runtime from the position shape.
 *
 * @example
 * ```ts
 * protected readonly reel = createOverlayUrlState({
 *   param: 'reel',
 *   ...urlIndexKey(() => this.content().length),
 * });
 * ```
 * ```html
 * <a [routerLink]="[]" [queryParams]="{ reel: 0 }">Open</a>
 * <rk-reel-player-url-overlay [controller]="reel" [content]="content()" />
 * ```
 */
@Component({
  selector: 'rk-reel-player-url-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [RkReelPlayerOverlayComponent],
  template: `
    <rk-reel-player-overlay
      [isOpen]="position() !== null"
      [initialIndex]="outerIndex()"
      [initialInnerIndex]="initialInner()"
      [content]="content()"
      [ariaLabel]="ariaLabel()"
      [icons]="icons()"
      [aspectRatio]="aspectRatio()"
      [transitionDuration]="transitionDuration()"
      [swipeDistanceFactor]="swipeDistanceFactor()"
      [loop]="loop()"
      [enableNavKeys]="enableNavKeys()"
      [enableWheel]="enableWheel()"
      [wheelDebounceMs]="wheelDebounceMs()"
      [timeline]="timeline()"
      [timelineMinDurationSeconds]="timelineMinDurationSeconds()"
      [slideTemplate]="slideSlot()?.templateRef"
      [slideOverlayTemplate]="slideOverlaySlot()?.templateRef"
      [controlsTemplate]="controlsSlot()?.templateRef"
      [timelineTemplate]="timelineSlot()?.templateRef"
      [navigationTemplate]="navigationSlot()?.templateRef"
      [nestedSlideTemplate]="nestedSlideSlot()?.templateRef"
      [nestedNavTemplate]="nestedNavSlot()?.templateRef"
      [loadingTemplate]="loadingSlot()?.templateRef"
      [errorTemplate]="errorSlot()?.templateRef"
      (closed)="handleClosed()"
      (slideChange)="handleSlideChange($event)"
      (innerSlideChange)="handleInnerSlideChange($event)"
    />
    <!-- Declares the projection outlet so the slot directives are instantiated
         and the queries below have something to match. Every slot is an
         <ng-template>, so nothing renders here. -->
    <ng-content />
  `,
})
export class RkReelPlayerUrlOverlayComponent<
  T extends BaseContentItem = ContentItem,
> {
  /**
   * Controller from `createOverlayUrlState`. Its `position` decides whether the
   * player is open and which slide it shows; this component writes back through
   * it on slide change and on close.
   *
   * Pick the URL depth by which key the controller was built with. A one-axis
   * `urlIndexKey` gives a `number` position (`?reel=3`, the vertical post
   * only); a two-axis `urlIndexTwoAxisKey` gives a `{ outer, inner }` position
   * (`?reel=3.2`, the post plus the inner media index). The overlay
   * discriminates the mode at runtime from the position shape — no mode input.
   */
  readonly controller = input.required<
    UrlStateController<number> | UrlStateController<TwoAxisPosition>
  >();

  readonly content = input.required<T[]>();

  readonly ariaLabel = input<string>('Video player');

  /** Templates that replace the default icons; see the controlled overlay. */
  readonly icons = input<ReelPlayerIcons>();
  readonly aspectRatio = input<number | undefined>(undefined);
  readonly transitionDuration = input<number>(300);
  readonly swipeDistanceFactor = input<number>(0.12);
  readonly loop = input<boolean>(false);
  readonly enableNavKeys = input<boolean>(true);
  readonly enableWheel = input<boolean>(true);
  readonly wheelDebounceMs = input<number>(200);
  readonly timeline = input<TimelineMode>('auto');
  readonly timelineMinDurationSeconds = input<number>(30);

  /** Emitted after the player closes. The URL drives closing, not this. */
  readonly closed = output<void>();

  readonly slideChange = output<number>();

  /**
   * The slot queries run here, not on the inner component.
   *
   * A `contentChild` query does not reach through a wrapper's `<ng-content>`,
   * so projecting the consumer's templates inward would leave every slot
   * unmatched. Reading them here — where the content is direct — and passing
   * each `TemplateRef` down as an input is what makes the wrapper viable.
   */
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

  protected readonly position = signal<number | TwoAxisPosition | null>(null);

  // Runtime discrimination: a number is one-axis (post only); an object is
  // two-axis (post + inner media index).
  protected readonly isTwoAxis = computed(() => {
    const value = this.position();
    return value !== null && typeof value !== 'number';
  });
  protected readonly outerIndex = computed(() => {
    const value = this.position();
    if (value === null) return 0;
    return typeof value === 'number' ? value : value.outer;
  });
  protected readonly initialInner = computed(() => {
    const value = this.position();
    return value !== null && typeof value !== 'number'
      ? value.inner
      : undefined;
  });

  constructor() {
    // The controller arrives as an input, so it cannot be read in a field
    // initialiser. An effect defers until it is bound, and re-subscribes if a
    // different controller is ever passed — its cleanup drops the old
    // subscription, so nothing keeps writing from a controller we let go of.
    // A union of two typed controllers cannot read `position.value` as one
    // signal, so view it as one controller over the merged position; the
    // template discriminates the actual shape at runtime.
    effect((onCleanup) => {
      const controller = this.controller() as UrlStateController<
        number | TwoAxisPosition
      >;
      const sync = () => this.position.set(controller.position.value);

      sync();
      onCleanup(controller.position.observe(sync));
    });
  }

  private write(next: number | TwoAxisPosition | null): void {
    (this.controller() as UrlStateController<number | TwoAxisPosition>).set(
      next,
    );
  }

  protected handleClosed(): void {
    this.write(null);
    this.closed.emit();
  }

  protected handleSlideChange(index: number): void {
    // One-axis writes the post index on outer nav. Two-axis leaves the write to
    // innerSlideChange, which fires on activation with the post's live inner
    // index — writing here would name inner 0 before that correction lands.
    if (!this.isTwoAxis()) this.write(index);
    this.slideChange.emit(index);
  }

  protected handleInnerSlideChange(next: {
    outer: number;
    inner: number;
  }): void {
    if (this.isTwoAxis()) this.write(next);
  }
}
