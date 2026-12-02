import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { kIconVolume2, kIconX } from '@reelkit/core';
import { OverlayIcon } from './OverlayIcon';

describe('OverlayIcon', () => {
  it('draws one path per glyph entry at the given size', () => {
    const { container } = render(
      <OverlayIcon glyph={kIconVolume2} size={20} />,
    );
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('width')).toBe('20');
    expect(svg.getAttribute('height')).toBe('20');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    const paths = Array.from(svg.querySelectorAll('path')).map((p) =>
      p.getAttribute('d'),
    );
    expect(paths).toEqual([...kIconVolume2]);
  });

  it('strokes with the current colour and stays out of the accessibility tree', () => {
    const { container } = render(<OverlayIcon glyph={kIconX} size={24} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    expect(svg.getAttribute('stroke-width')).toBe('2');
    expect(svg.getAttribute('stroke-linecap')).toBe('round');
    expect(svg.getAttribute('stroke-linejoin')).toBe('round');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('focusable')).toBe('false');
  });

  it('takes a custom stroke width', () => {
    const { container } = render(
      <OverlayIcon glyph={kIconX} size={48} strokeWidth={1.5} />,
    );
    expect(container.querySelector('svg')!.getAttribute('stroke-width')).toBe(
      '1.5',
    );
  });
});
