import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  inject,
  input,
  type TemplateRef,
} from '@angular/core';
import {
  OverlayIconOutletComponent,
  SoundStateService,
} from '@reelkit/angular';
import { reelPlayerIconDefaults } from '../reel-player-icons/reel-player-icons';

/**
 * Reusable mute/unmute toggle button rendered as an absolutely-positioned
 * circular icon in the bottom-right corner of the player.
 *
 * Must be rendered inside a component that provides `SoundStateService`
 * (automatically provided by `RkReelPlayerOverlayComponent`). Hidden
 * automatically when `SoundStateService.disabled` is `true`.
 *
 * Relies on shared styles from `@reelkit/angular-reel-player/styles.css`
 * for the `.rk-reel-button` + `.rk-reel-sound-btn` classes.
 *
 * @example
 * ```html
 * <rk-sound-button />
 * ```
 */
@Component({
  selector: 'rk-sound-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [OverlayIconOutletComponent],
  template: `
    @if (!soundState.disabled()) {
      <button
        class="rk-reel-button rk-reel-sound-btn"
        (click)="onToggle()"
        [attr.aria-label]="soundState.muted() ? 'Unmute' : 'Mute'"
        [attr.aria-disabled]="isDisabled()"
      >
        @if (soundState.muted()) {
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
    }
  `,
})
export class RkSoundButtonComponent {
  /**
   * When true, the button appears dimmed and click events are ignored.
   * Useful when the active slide contains an image instead of a video.
   */
  readonly isDisabled = input<boolean>(false);

  /**
   * Template drawn while sound is on. Wins over the overlay's
   * `icons.soundOn`.
   */
  readonly soundOnIcon = input<TemplateRef<void>>();

  /**
   * Template drawn while muted. Wins over the overlay's `icons.soundOff`.
   */
  readonly soundOffIcon = input<TemplateRef<void>>();

  protected readonly soundState = inject(SoundStateService);

  protected readonly defaultIcons = reelPlayerIconDefaults;

  protected onToggle(): void {
    if (!this.isDisabled()) {
      this.soundState.toggle();
    }
  }
}
