import { Component, signal } from '@angular/core';
import {
  RkReelPlayerOverlayComponent,
  type ContentItem,
} from '@reelkit/angular-reel-player';
import { MyIconComponent } from './my-icon.component';

@Component({
  selector: 'app-reel-feed',
  standalone: true,
  imports: [RkReelPlayerOverlayComponent, MyIconComponent],
  template: `
    <!-- Rendered as given: size the icon here -->
    <ng-template #closeIcon><my-icon name="close" [size]="24" /></ng-template>
    <ng-template #likeIcon><my-icon name="star" [size]="16" /></ng-template>

    <rk-reel-player-overlay
      [isOpen]="isOpen()"
      [content]="items"
      [icons]="{ close: closeIcon, like: likeIcon }"
      (closed)="isOpen.set(false)"
    />
  `,
})
export class ReelFeedComponent {
  isOpen = signal(false);
  items: ContentItem[] = [];
}
