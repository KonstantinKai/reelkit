import {
  Component,
  computed,
  input,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { kIconChevronLeft, kIconX } from '@reelkit/core';
import {
  OverlayIconOutletComponent,
  provideOverlayIcons,
} from './overlay-icon-outlet.component';

@Component({
  selector: 'rk-test-overlay',
  imports: [OverlayIconOutletComponent],
  providers: [provideOverlayIcons(() => TestOverlayComponent)],
  template: `
    <ng-template #mine><i data-mine></i></ng-template>
    <ng-template #own><b data-own></b></ng-template>
    <rk-overlay-icon-outlet
      name="close"
      [icon]="useOwn() ? own : undefined"
      [fallback]="closeDefault"
    />
    <rk-overlay-icon-outlet name="prev" [fallback]="prevDefault" />
  `,
})
class TestOverlayComponent {
  readonly useOwn = input(false);
  readonly override = input(true);
  private readonly _mine = viewChild.required<TemplateRef<void>>('mine');

  readonly icons = computed(() =>
    this.override() ? { close: this._mine() } : undefined,
  );

  protected readonly closeDefault = { glyph: kIconX, size: 24 };
  protected readonly prevDefault = {
    glyph: kIconChevronLeft,
    size: 32,
    strokeWidth: 1.5,
  };
}

const render = (inputs: Record<string, unknown> = {}) => {
  const fixture = TestBed.createComponent(TestOverlayComponent);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
};

describe('OverlayIconOutletComponent', () => {
  it('draws the fallback glyph at its size and stroke width when nothing overrides it', () => {
    const host = render({ override: false });
    const svgs = host.querySelectorAll('svg');

    expect(svgs).toHaveLength(2);
    expect(svgs[1].getAttribute('width')).toBe('32');
    expect(svgs[1].getAttribute('stroke-width')).toBe('1.5');
    expect(
      Array.from(svgs[1].querySelectorAll('path')).map((p) =>
        p.getAttribute('d'),
      ),
    ).toEqual([...kIconChevronLeft]);
  });

  it('uses the nearest overlay entry for that name and keeps the others default', () => {
    const host = render();

    expect(host.querySelector('[data-mine]')).not.toBeNull();
    expect(host.querySelectorAll('svg')).toHaveLength(1);
  });

  it('lets the template passed to the outlet win over the overlay entry', () => {
    const host = render({ useOwn: true });

    expect(host.querySelector('[data-own]')).not.toBeNull();
    expect(host.querySelector('[data-mine]')).toBeNull();
  });

  it('draws the fallback outside any overlay', () => {
    const fixture = TestBed.createComponent(OverlayIconOutletComponent);
    fixture.componentRef.setInput('name', 'close');
    fixture.componentRef.setInput('fallback', { glyph: kIconX, size: 16 });
    fixture.detectChanges();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('width')).toBe('16');
  });

  it('lays its host out as display: contents', () => {
    const fixture = TestBed.createComponent(OverlayIconOutletComponent);
    fixture.componentRef.setInput('name', 'close');
    fixture.componentRef.setInput('fallback', { glyph: kIconX, size: 16 });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).style.display).toBe(
      'contents',
    );
  });
});
