import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  type TemplateRef,
} from '@angular/core';
import { OverlayIconOutletComponent } from '@reelkit/angular';
import { lightboxIconDefaults } from '../lightbox-icons/lightbox-icons';

/**
 * Close button sub-component. Renders the default X button used in the
 * lightbox header. Import and compose in a custom `rkLightboxControls` template.
 *
 * @example
 * ```html
 * <ng-template rkLightboxControls let-ctx>
 *   <rk-close-button (clicked)="ctx.onClose()" />
 * </ng-template>
 * ```
 */
@Component({
  selector: 'rk-close-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayIconOutletComponent],
  template: `
    <button
      [class]="className()"
      (click)="clicked.emit()"
      title="Close (Esc)"
      aria-label="Close gallery"
      type="button"
    >
      <rk-overlay-icon-outlet
        name="close"
        [icon]="icon()"
        [fallback]="defaultIcons.close"
      />
    </button>
  `,
})
export class RkCloseButtonComponent {
  /** Optional additional CSS class. Defaults to `"rk-lightbox-close"`. */
  readonly className = input<string>('rk-lightbox-close');

  /**
   * Template drawn in place of the default icon. Wins over the overlay's
   * `icons.close`.
   */
  readonly icon = input<TemplateRef<void>>();

  /** Emitted when the button is clicked. */
  readonly clicked = output<void>();

  protected readonly defaultIcons = lightboxIconDefaults;
}
