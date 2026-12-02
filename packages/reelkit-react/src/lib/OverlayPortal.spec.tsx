import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OverlayPortal, type PortalContainer } from './OverlayPortal';

const Overlay = ({ container }: { container?: PortalContainer }) => (
  <OverlayPortal container={container}>
    <div data-testid="overlay" />
  </OverlayPortal>
);

describe('OverlayPortal', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let host: HTMLElement | undefined;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
  });

  afterEach(() => {
    warn.mockRestore();
    host?.remove();
    host = undefined;
  });

  it('renders into document.body by default', () => {
    render(<Overlay />);

    expect(screen.getByTestId('overlay').parentElement).toBe(document.body);
  });

  it('renders into the given element', () => {
    host = document.createElement('div');
    document.body.appendChild(host);

    render(<Overlay container={host} />);

    expect(screen.getByTestId('overlay').parentElement).toBe(host);
    expect(warn).not.toHaveBeenCalled();
  });

  it('falls back to document.body with one warning for a detached element', () => {
    const { rerender } = render(
      <Overlay container={document.createElement('div')} />,
    );
    rerender(<Overlay container={document.createElement('div')} />);

    expect(screen.getByTestId('overlay').parentElement).toBe(document.body);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0][0]).toContain('portal target was not found');
  });

  it('reads a function once a ref attached in the same commit is set', () => {
    const Host = () => {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <div ref={ref} data-testid="host">
          <Overlay container={() => ref.current} />
        </div>
      );
    };

    render(<Host />);

    expect(screen.getByTestId('overlay').parentElement).toBe(
      screen.getByTestId('host'),
    );
  });

  it('renders into document.body without a warning when the function returns null', () => {
    render(<Overlay container={() => null} />);

    expect(screen.getByTestId('overlay').parentElement).toBe(document.body);
    expect(warn).not.toHaveBeenCalled();
  });
});
