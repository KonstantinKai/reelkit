import { Component, signal } from '@angular/core';
import {
  RkStoriesOverlayComponent,
  type StoriesGroup,
} from '@reelkit/angular-stories-player';
import { MyIconComponent } from './my-icon.component';

@Component({
  selector: 'app-feed',
  standalone: true,
  imports: [RkStoriesOverlayComponent, MyIconComponent],
  template: `
    <!-- Rendered as given: size the icon here -->
    <ng-template #closeIcon><my-icon name="close" [size]="24" /></ng-template>
    <ng-template #prevIcon><my-icon name="arrow-left" [size]="28" /></ng-template>
    <ng-template #nextIcon><my-icon name="arrow-right" [size]="28" /></ng-template>

    <rk-stories-overlay
      [isOpen]="isOpen()"
      [groups]="groups"
      [icons]="{ close: closeIcon, prev: prevIcon, next: nextIcon }"
      (closed)="isOpen.set(false)"
    />
  `,
})
export class FeedComponent {
  protected readonly isOpen = signal(false);
  protected readonly groups: StoriesGroup[] = [];
}
