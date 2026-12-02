import { Component } from '@angular/core';
import {
  RkLightboxOverlayComponent,
  type LightboxItem,
} from '@reelkit/angular-lightbox';
import { MyIconComponent } from './my-icon.component';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [RkLightboxOverlayComponent, MyIconComponent],
  template: `
    <!-- Rendered as given: size the icon here -->
    <ng-template #closeIcon><my-icon name="close" [size]="24" /></ng-template>
    <ng-template #prevIcon><my-icon name="arrow-left" [size]="32" /></ng-template>
    <ng-template #nextIcon><my-icon name="arrow-right" [size]="32" /></ng-template>

    <rk-lightbox-overlay
      [isOpen]="isOpen"
      [items]="images"
      [icons]="{ close: closeIcon, prev: prevIcon, next: nextIcon }"
      (closed)="isOpen = false"
    />
  `,
})
export class GalleryComponent {
  isOpen = false;
  images: LightboxItem[] = [{ src: '/photo-1.jpg' }, { src: '/photo-2.jpg' }];
}
