import { act, version } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noop } from '@reelkit/core';
import { Reel, type ReelApi } from '../lib/Reel';

const itemBuilder = (i: number) => <div key={i}>Slide {i}</div>;

describe('Reel under React 19', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('runs on React 19, not on the workspace React 18', () => {
    expect(version.startsWith('19.')).toBe(true);
  });

  it('marks inactive slides inert without a boolean attribute warning', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(noop);
    try {
      act(() => {
        root.render(
          <Reel count={3} size={[400, 600]} itemBuilder={itemBuilder} />,
        );
      });

      expect(
        container.querySelector('[data-index="0"]')?.hasAttribute('inert'),
      ).toBe(false);
      expect(
        container.querySelector('[data-index="1"]')?.getAttribute('inert'),
      ).toBe('');
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('marks inactive slides inert in server-rendered markup', () => {
    const html = renderToString(
      <Reel count={3} size={[400, 600]} itemBuilder={itemBuilder} />,
    );
    const doc = new DOMParser().parseFromString(html, 'text/html');

    expect(doc.querySelector('[data-index="0"]')?.hasAttribute('inert')).toBe(
      false,
    );
    expect(doc.querySelector('[data-index="1"]')?.getAttribute('inert')).toBe(
      '',
    );
  });

  it('moves inert to the previous slide when the index changes', async () => {
    let api: ReelApi | null = null;
    act(() => {
      root.render(
        <Reel
          count={3}
          size={[400, 600]}
          apiRef={(ref: ReelApi) => {
            api = ref;
          }}
          itemBuilder={itemBuilder}
        />,
      );
    });

    await act(() => api!.goTo(1, false));

    expect(
      container.querySelector('[data-index="0"]')?.getAttribute('inert'),
    ).toBe('');
    expect(
      container.querySelector('[data-index="1"]')?.hasAttribute('inert'),
    ).toBe(false);
  });
});
