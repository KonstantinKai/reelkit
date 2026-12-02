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
 * Download button for the active item. The default controls show it when
 * `showDownload` is on; in a custom `rkLightboxControls` template, render it
 * when `onDownload` is present.
 *
 * @example
 * ```html
 * <ng-template rkLightboxControls let-ctx>
 *   @if (ctx.onDownload) {
 *     <rk-download-button
 *       [downloading]="ctx.isDownloading"
 *       (pressed)="ctx.onDownload()"
 *     />
 *   }
 * </ng-template>
 * ```
 */
@Component({
  selector: 'rk-download-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayIconOutletComponent],
  template: `
    <button
      class="rk-lightbox-btn rk-lightbox-download"
      (click)="pressed.emit()"
      title="Download"
      aria-label="Download"
      [disabled]="downloading()"
      [attr.aria-busy]="downloading()"
      type="button"
    >
      <rk-overlay-icon-outlet
        name="download"
        [icon]="icon()"
        [fallback]="defaultIcons.download"
      />
    </button>
  `,
})
export class RkDownloadButtonComponent {
  /** Whether a download is in progress. The button is disabled meanwhile. */
  readonly downloading = input.required<boolean>();

  /**
   * Template drawn in place of the default icon. Wins over the overlay's
   * `icons.download`.
   */
  readonly icon = input<TemplateRef<void>>();

  /** Emitted when the button is clicked to download the active item. */
  readonly pressed = output<void>();

  protected readonly defaultIcons = lightboxIconDefaults;
}
