import { mount, enableAutoUnmount } from '@vue/test-utils';
import { describe, it, expect, afterEach } from 'vitest';
import { kIconVolume2, kIconX } from '@reelkit/core';
import { OverlayIcon } from './OverlayIcon';

enableAutoUnmount(afterEach);

describe('OverlayIcon', () => {
  it('draws one path per glyph entry at the given size', () => {
    const svg = mount(OverlayIcon, {
      props: { glyph: kIconVolume2, size: 20 },
    }).element as SVGElement;

    expect(svg.getAttribute('width')).toBe('20');
    expect(svg.getAttribute('height')).toBe('20');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(
      Array.from(svg.querySelectorAll('path')).map((p) => p.getAttribute('d')),
    ).toEqual([...kIconVolume2]);
  });

  it('strokes with the current colour and stays out of the accessibility tree', () => {
    const svg = mount(OverlayIcon, { props: { glyph: kIconX, size: 24 } })
      .element as SVGElement;

    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    expect(svg.getAttribute('stroke-width')).toBe('2');
    expect(svg.getAttribute('stroke-linecap')).toBe('round');
    expect(svg.getAttribute('stroke-linejoin')).toBe('round');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('focusable')).toBe('false');
  });

  it('takes a custom stroke width', () => {
    const svg = mount(OverlayIcon, {
      props: { glyph: kIconX, size: 48, strokeWidth: 1.5 },
    }).element as SVGElement;

    expect(svg.getAttribute('stroke-width')).toBe('1.5');
  });
});
