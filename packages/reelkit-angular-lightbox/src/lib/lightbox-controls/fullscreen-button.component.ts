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
 * Fullscreen toggle sub-component. Renders an enter or exit fullscreen icon
 * based on the current fullscreen state.
 *
 * @example
 * ```html
 * <ng-template rkLightboxControls let-ctx>
 *   <rk-fullscreen-button
 *     [isFullscreen]="ctx.isFullscreen"
 *     (toggled)="ctx.onToggleFullscreen()"
 *   />
 * </ng-template>
 * ```
 */
@Component({
  selector: 'rk-fullscreen-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayIconOutletComponent],
  template: `
    <button
      class="rk-lightbox-btn"
      (click)="toggled.emit()"
      [title]="isFullscreen() ? 'Exit Fullscreen' : 'Enter Fullscreen'"
      [attr.aria-label]="
        isFullscreen() ? 'Exit Fullscreen' : 'Enter Fullscreen'
      "
      type="button"
    >
      @if (isFullscreen()) {
        <rk-overlay-icon-outlet
          name="fullscreenExit"
          [icon]="exitIcon()"
          [fallback]="defaultIcons.fullscreenExit"
        />
      } @else {
        <rk-overlay-icon-outlet
          name="fullscreenEnter"
          [icon]="enterIcon()"
          [fallback]="defaultIcons.fullscreenEnter"
        />
      }
    </button>
  `,
})
export class RkFullscreenButtonComponent {
  /** Whether the lightbox is currently in fullscreen mode. */
  readonly isFullscreen = input.required<boolean>();

  /**
   * Template drawn while not fullscreen. Wins over the overlay's
   * `icons.fullscreenEnter`.
   */
  readonly enterIcon = input<TemplateRef<void>>();

  /**
   * Template drawn while fullscreen. Wins over the overlay's
   * `icons.fullscreenExit`.
   */
  readonly exitIcon = input<TemplateRef<void>>();

  /** Emitted when the button is clicked to toggle fullscreen. */
  readonly toggled = output<void>();

  protected readonly defaultIcons = lightboxIconDefaults;
}
