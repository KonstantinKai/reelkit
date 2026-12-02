import { TestBed } from '@angular/core/testing';
import { kIconVolume2, kIconX } from '@reelkit/core';
import { OverlayIconComponent } from './overlay-icon.component';

const renderIcon = (inputs: Record<string, unknown>) => {
  const fixture = TestBed.createComponent(OverlayIconComponent);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
};

describe('OverlayIconComponent', () => {
  it('draws one path per glyph entry at the given size', () => {
    const host = renderIcon({ glyph: kIconVolume2, size: 20 });
    const svg = host.querySelector('svg')!;

    expect(svg.getAttribute('width')).toBe('20');
    expect(svg.getAttribute('height')).toBe('20');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(
      Array.from(svg.querySelectorAll('path')).map((p) => p.getAttribute('d')),
    ).toEqual([...kIconVolume2]);
  });

  it('strokes with the current colour and stays out of the accessibility tree', () => {
    const svg = renderIcon({ glyph: kIconX, size: 24 }).querySelector('svg')!;

    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    expect(svg.getAttribute('stroke-width')).toBe('2');
    expect(svg.getAttribute('stroke-linecap')).toBe('round');
    expect(svg.getAttribute('stroke-linejoin')).toBe('round');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('focusable')).toBe('false');
  });

  it('takes a custom stroke width', () => {
    const svg = renderIcon({
      glyph: kIconX,
      size: 48,
      strokeWidth: 1.5,
    }).querySelector('svg')!;

    expect(svg.getAttribute('stroke-width')).toBe('1.5');
  });

  it('lays its host out as contents, so a flex button centres the svg', () => {
    const host = renderIcon({ glyph: kIconX, size: 24 });

    expect(host.style.display).toBe('contents');
  });
});
