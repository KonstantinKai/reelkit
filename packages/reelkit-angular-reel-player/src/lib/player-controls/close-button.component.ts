import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  input,
  output,
  type TemplateRef,
} from '@angular/core';
import { OverlayIconOutletComponent } from '@reelkit/angular';
import { reelPlayerIconDefaults } from '../reel-player-icons/reel-player-icons';

/**
 * Reusable close button rendered as an absolutely-positioned circular icon
 * in the top-right corner of the player.
 *
 * Relies on shared styles from `@reelkit/angular-reel-player/styles.css`
 * for the `.rk-reel-button` + `.rk-reel-close-btn` classes.
 *
 * @example
 * ```html
 * <rk-close-button (clicked)="onClose()" />
 * ```
 */
@Component({
  selector: 'rk-close-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [OverlayIconOutletComponent],
  template: `
    <button
      class="rk-reel-button rk-reel-close-btn"
      (click)="clicked.emit()"
      aria-label="Close player"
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
  /**
   * Template drawn in place of the default icon. Wins over the overlay's
   * `icons.close`.
   */
  readonly icon = input<TemplateRef<void>>();

  readonly clicked = output<void>();

  protected readonly defaultIcons = reelPlayerIconDefaults;
}
