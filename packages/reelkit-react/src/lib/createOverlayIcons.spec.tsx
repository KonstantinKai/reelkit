import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { kIconChevronLeft, kIconX } from '@reelkit/core';
import { createOverlayIcons } from './createOverlayIcons';

type Key = 'close' | 'prev';

const { IconsContext, Icon } = createOverlayIcons<Key>({
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronLeft, size: 32, strokeWidth: 1.5 },
});

const pathsOf = (svg: Element) =>
  Array.from(svg.querySelectorAll('path')).map((p) => p.getAttribute('d'));

describe('createOverlayIcons', () => {
  it('draws the default glyph at its default size and stroke width', () => {
    const { container } = render(<Icon name="prev" />);
    const svg = container.querySelector('svg')!;
    expect(pathsOf(svg)).toEqual([...kIconChevronLeft]);
    expect(svg.getAttribute('width')).toBe('32');
    expect(svg.getAttribute('stroke-width')).toBe('1.5');
  });

  it('uses the nearest overlay entry for that name and keeps the others default', () => {
    const { container } = render(
      <IconsContext.Provider value={{ close: <i data-testid="mine" /> }}>
        <Icon name="close" />
        <Icon name="prev" />
      </IconsContext.Provider>,
    );
    expect(container.querySelector('[data-testid="mine"]')).not.toBeNull();
    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });

  it('lets the icon passed to the component win over the overlay entry', () => {
    const { container } = render(
      <IconsContext.Provider value={{ close: <i data-testid="overlay" /> }}>
        <Icon name="close" icon={<b data-testid="own" />} />
      </IconsContext.Provider>,
    );
    expect(container.querySelector('[data-testid="own"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="overlay"]')).toBeNull();
  });

  it('keeps two overlays apart: each Icon reads only its own context', () => {
    const other = createOverlayIcons<'close'>({
      close: { glyph: kIconX, size: 16 },
    });
    const { container } = render(
      <IconsContext.Provider value={{ close: <i data-testid="first" /> }}>
        <other.Icon name="close" />
      </IconsContext.Provider>,
    );
    expect(container.querySelector('[data-testid="first"]')).toBeNull();
    expect(container.querySelector('svg')!.getAttribute('width')).toBe('16');
  });
});
