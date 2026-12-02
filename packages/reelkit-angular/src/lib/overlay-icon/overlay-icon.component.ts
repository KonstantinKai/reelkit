import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Draws one of the default overlay icons as an inline `<svg>` that takes its
 * colour from `currentColor`. The overlay packages use it for their buttons;
 * a custom overlay can use it to match their look.
 *
 * The host element is laid out as `display: contents`, so the `<svg>` is what
 * a flex button centres. The icon is decorative (`aria-hidden`), so give the
 * surrounding button its own `aria-label`.
 *
 * @example
 * ```ts
 * import { OverlayIconComponent, kIconX } from '@reelkit/angular';
 *
 * @Component({
 *   imports: [OverlayIconComponent],
 *   template: `
 *     <button aria-label="Close" (click)="close()">
 *       <rk-overlay-icon [glyph]="closeGlyph" [size]="24" />
 *     </button>
 *   `,
 * })
 * export class MyControls {
 *   protected readonly closeGlyph = kIconX;
 * }
 * ```
 */
@Component({
  selector: 'rk-overlay-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @for (d of glyph(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
})
export class OverlayIconComponent {
  /**
   * Path data of the glyph to draw: one of the `kIcon*` exports, or any list
   * of `d` strings drawn on a 24 by 24 view box.
   */
  readonly glyph = input.required<readonly string[]>();

  /** Width and height of the icon, in pixels. */
  readonly size = input.required<number>();

  /**
   * Stroke width on the 24 by 24 view box.
   *
   * @default 2
   */
  readonly strokeWidth = input<number>(2);
}
