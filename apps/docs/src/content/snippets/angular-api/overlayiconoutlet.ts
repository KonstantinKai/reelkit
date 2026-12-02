import { Component, input, output, type TemplateRef } from '@angular/core';
import {
  OverlayIconOutletComponent,
  provideOverlayIcons,
  kIconX,
  type OverlayIconDefaults,
} from '@reelkit/angular';

type MyIconKey = 'close';

const defaultIcons: OverlayIconDefaults<MyIconKey> = {
  close: { glyph: kIconX, size: 24 },
};

@Component({
  selector: 'my-close-button',
  imports: [OverlayIconOutletComponent],
  template: `
    <button aria-label="Close" (click)="closed.emit()">
      <rk-overlay-icon-outlet
        name="close"
        [icon]="icon()"
        [fallback]="defaultIcons.close"
      />
    </button>
  `,
})
export class MyCloseButtonComponent {
  readonly icon = input<TemplateRef<void>>();
  readonly closed = output<void>();
  protected readonly defaultIcons = defaultIcons;
}

@Component({
  selector: 'my-overlay',
  imports: [MyCloseButtonComponent],
  providers: [provideOverlayIcons(() => MyOverlayComponent)],
  template: `
    <div role="dialog" aria-modal="true">
      <my-close-button (closed)="closed.emit()" />
    </div>
  `,
})
export class MyOverlayComponent {
  readonly icons = input<Partial<Record<MyIconKey, TemplateRef<void>>>>();
  readonly closed = output<void>();
}
