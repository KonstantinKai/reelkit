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
 * Slideshow play/pause toggle. The default controls show it when
 * `autoAdvance` is on; in a custom `rkLightboxControls` template, render it
 * when `onToggleAutoAdvance` is present.
 *
 * @example
 * ```html
 * <ng-template rkLightboxControls let-ctx>
 *   @if (ctx.onToggleAutoAdvance) {
 *     <rk-play-pause-button
 *       [playing]="ctx.isAutoAdvancing"
 *       (toggled)="ctx.onToggleAutoAdvance()"
 *     />
 *   }
 * </ng-template>
 * ```
 */
@Component({
  selector: 'rk-play-pause-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayIconOutletComponent],
  template: `
    <button
      class="rk-lightbox-btn rk-lightbox-play-pause"
      (click)="toggled.emit()"
      [title]="playing() ? 'Pause slideshow' : 'Play slideshow'"
      [attr.aria-label]="playing() ? 'Pause slideshow' : 'Play slideshow'"
      [attr.aria-pressed]="playing()"
      type="button"
    >
      @if (playing()) {
        <rk-overlay-icon-outlet
          name="pause"
          [icon]="pauseIcon()"
          [fallback]="defaultIcons.pause"
        />
      } @else {
        <rk-overlay-icon-outlet
          name="play"
          [icon]="playIcon()"
          [fallback]="defaultIcons.play"
        />
      }
    </button>
  `,
})
export class RkPlayPauseButtonComponent {
  /** Whether the slideshow is running. Shows Pause when it is, Play when not. */
  readonly playing = input.required<boolean>();

  /**
   * Template drawn while the slideshow is stopped. Wins over the overlay's
   * `icons.play`.
   */
  readonly playIcon = input<TemplateRef<void>>();

  /**
   * Template drawn while the slideshow runs. Wins over the overlay's
   * `icons.pause`.
   */
  readonly pauseIcon = input<TemplateRef<void>>();

  /** Emitted when the button is clicked to switch the slideshow. */
  readonly toggled = output<void>();

  protected readonly defaultIcons = lightboxIconDefaults;
}
