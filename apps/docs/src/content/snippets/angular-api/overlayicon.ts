import { Component, output } from '@angular/core';
import { OverlayIconComponent, kIconX } from '@reelkit/angular';

@Component({
  selector: 'app-close-button',
  imports: [OverlayIconComponent],
  template: `
    <button aria-label="Close" (click)="closed.emit()">
      <rk-overlay-icon [glyph]="glyph" [size]="24" />
    </button>
  `,
})
export class CloseButtonComponent {
  protected readonly glyph = kIconX;
  readonly closed = output<void>();
}
