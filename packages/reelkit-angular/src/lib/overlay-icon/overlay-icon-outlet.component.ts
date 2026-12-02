import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  computed,
  forwardRef,
  inject,
  input,
  type Provider,
  type Signal,
  type TemplateRef,
  type Type,
} from '@angular/core';
import { OverlayIconComponent } from './overlay-icon.component';

/** Glyph, size and stroke width an icon falls back to. */
export interface OverlayIconDefault {
  readonly glyph: readonly string[];
  readonly size: number;
  readonly strokeWidth?: number;
}

/** Default icon for each icon name of an overlay. */
export type OverlayIconDefaults<K extends string> = Record<
  K,
  OverlayIconDefault
>;

/**
 * What an overlay registered with {@link provideOverlayIcons} must expose:
 * its `icons` input, a map of icon name to `ng-template`.
 */
export interface OverlayIconsSource {
  readonly icons: Signal<
    Partial<Record<string, TemplateRef<void>>> | undefined
  >;
}

const RK_OVERLAY_ICONS = new InjectionToken<OverlayIconsSource>(
  'RK_OVERLAY_ICONS',
);

/**
 * Registers an overlay component as the source of icon overrides for
 * everything rendered inside it, so each `rk-overlay-icon-outlet` below it
 * reads the overlay's `icons` input. Put it in the overlay's `providers`;
 * the getter lets the component name itself in its own decorator.
 *
 * @param overlay - Getter returning the overlay component class. A getter,
 * not the class, because the class is not defined yet while its own
 * decorator runs.
 * @returns A provider for the overlay's `providers` array.
 *
 * @example
 * ```ts
 * @Component({
 *   selector: 'my-overlay',
 *   providers: [provideOverlayIcons(() => MyOverlayComponent)],
 *   …
 * })
 * export class MyOverlayComponent {
 *   readonly icons = input<Partial<Record<'close', TemplateRef<void>>>>();
 * }
 * ```
 */
export const provideOverlayIcons = (
  overlay: () => Type<OverlayIconsSource>,
): Provider => ({
  provide: RK_OVERLAY_ICONS,
  useExisting: forwardRef(overlay),
});

/**
 * Draws one overlay icon: `icon` when given, else the nearest overlay's
 * `icons` entry for `name` (see {@link provideOverlayIcons}), else
 * `fallback` through `rk-overlay-icon`. The lightbox and the players draw
 * every button icon with it.
 *
 * The host is laid out as `display: contents`, so the icon is what a flex
 * button centres.
 *
 * @example
 * ```html
 * <button aria-label="Close" (click)="close()">
 *   <rk-overlay-icon-outlet
 *     name="close"
 *     [icon]="closeIcon()"
 *     [fallback]="{ glyph: closeGlyph, size: 24 }"
 *   />
 * </button>
 * ```
 */
@Component({
  selector: 'rk-overlay-icon-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, OverlayIconComponent],
  host: { style: 'display: contents' },
  template: `
    @if (template(); as tpl) {
      <ng-container [ngTemplateOutlet]="tpl" />
    } @else {
      <rk-overlay-icon
        [glyph]="fallback().glyph"
        [size]="fallback().size"
        [strokeWidth]="fallback().strokeWidth ?? 2"
      />
    }
  `,
})
export class OverlayIconOutletComponent {
  private readonly _overlay = inject(RK_OVERLAY_ICONS, { optional: true });

  /** Icon name looked up in the nearest overlay's `icons`. */
  readonly name = input.required<string>();

  /** Template passed to the component itself; wins over the overlay's. */
  readonly icon = input<TemplateRef<void> | undefined>(undefined);

  /** Default drawn when neither `icon` nor the overlay gives one. */
  readonly fallback = input.required<OverlayIconDefault>();

  protected readonly template = computed(
    () => this.icon() ?? this._overlay?.icons()?.[this.name()],
  );
}
