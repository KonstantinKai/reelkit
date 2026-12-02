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
 * Sound/mute toggle sub-component. Renders a speaker (unmuted) or a crossed
 * speaker (muted) icon. Compose in a custom `rkLightboxControls` template when
 * using video slides.
 *
 * @example
 * ```html
 * <ng-template rkLightboxControls let-ctx>
 *   <rk-sound-button [muted]="isMuted" (toggled)="onToggleMute()" />
 * </ng-template>
 * ```
 */
@Component({
  selector: 'rk-sound-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayIconOutletComponent],
  template: `
    <button
      class="rk-lightbox-btn"
      (click)="toggled.emit()"
      [title]="muted() ? 'Unmute' : 'Mute'"
      [attr.aria-label]="muted() ? 'Unmute' : 'Mute'"
      type="button"
    >
      @if (muted()) {
        <rk-overlay-icon-outlet
          name="soundOff"
          [icon]="soundOffIcon()"
          [fallback]="defaultIcons.soundOff"
        />
      } @else {
        <rk-overlay-icon-outlet
          name="soundOn"
          [icon]="soundOnIcon()"
          [fallback]="defaultIcons.soundOn"
        />
      }
    </button>
  `,
})
export class RkSoundButtonComponent {
  /** Whether audio is currently muted. */
  readonly muted = input.required<boolean>();

  /**
   * Template drawn while sound is on. Wins over the overlay's
   * `icons.soundOn`.
   */
  readonly soundOnIcon = input<TemplateRef<void>>();

  /**
   * Template drawn while muted. Wins over the overlay's `icons.soundOff`.
   */
  readonly soundOffIcon = input<TemplateRef<void>>();

  /** Emitted when the button is clicked to toggle the muted state. */
  readonly toggled = output<void>();

  protected readonly defaultIcons = lightboxIconDefaults;
}
