import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import {
  kIconDownload,
  kIconMaximize,
  kIconMinimize,
  kIconPlay,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/react';
import {
  CloseButton,
  Counter,
  DownloadButton,
  FullscreenButton,
  PlayPauseButton,
  SoundButton,
} from './LightboxControls';
import { LightboxIconsContext } from './icons';

const drawnGlyph = (root: ParentNode) =>
  Array.from(root.querySelectorAll('svg path')).map((p) => p.getAttribute('d'));

const svgSize = (root: ParentNode) =>
  root.querySelector('svg')?.getAttribute('width');

describe('CloseButton', () => {
  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<CloseButton onClick={onClick} />);

    fireEvent.click(screen.getByTitle('Close (Esc)'));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('uses default rk-lightbox-close class', () => {
    const { container } = render(<CloseButton onClick={vi.fn()} />);

    expect(container.querySelector('.rk-lightbox-close')).toBeTruthy();
  });

  it('accepts custom className', () => {
    const { container } = render(
      <CloseButton onClick={vi.fn()} className="my-close" />,
    );

    expect(container.querySelector('.my-close')).toBeTruthy();
    expect(container.querySelector('.rk-lightbox-close')).toBeNull();
  });
});

describe('Counter', () => {
  it('renders formatted counter text', () => {
    render(<Counter currentIndex={0} count={5} />);

    expect(screen.getByText('1 / 5')).toBeTruthy();
  });

  it('updates with different index', () => {
    render(<Counter currentIndex={3} count={10} />);

    expect(screen.getByText('4 / 10')).toBeTruthy();
  });

  it('uses default rk-lightbox-counter class', () => {
    const { container } = render(<Counter currentIndex={0} count={3} />);

    expect(container.querySelector('.rk-lightbox-counter')).toBeTruthy();
  });

  it('accepts custom className', () => {
    const { container } = render(
      <Counter currentIndex={0} count={3} className="my-counter" />,
    );

    expect(container.querySelector('.my-counter')).toBeTruthy();
    expect(container.querySelector('.rk-lightbox-counter')).toBeNull();
  });
});

describe('FullscreenButton', () => {
  it('shows Maximize icon when not fullscreen', () => {
    render(<FullscreenButton isFullscreen={false} onToggle={vi.fn()} />);

    expect(drawnGlyph(screen.getByTitle('Enter Fullscreen'))).toEqual([
      ...kIconMaximize,
    ]);
  });

  it('shows Minimize icon when fullscreen', () => {
    render(<FullscreenButton isFullscreen={true} onToggle={vi.fn()} />);

    expect(drawnGlyph(screen.getByTitle('Exit Fullscreen'))).toEqual([
      ...kIconMinimize,
    ]);
  });

  it('calls onToggle when clicked', () => {
    const onToggle = vi.fn();
    render(<FullscreenButton isFullscreen={false} onToggle={onToggle} />);

    fireEvent.click(screen.getByTitle('Enter Fullscreen'));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('uses default rk-lightbox-btn class', () => {
    const { container } = render(
      <FullscreenButton isFullscreen={false} onToggle={vi.fn()} />,
    );

    expect(container.querySelector('.rk-lightbox-btn')).toBeTruthy();
  });

  it('accepts custom className', () => {
    const { container } = render(
      <FullscreenButton
        isFullscreen={false}
        onToggle={vi.fn()}
        className="my-fs-btn"
      />,
    );

    expect(container.querySelector('.my-fs-btn')).toBeTruthy();
    expect(container.querySelector('.rk-lightbox-btn')).toBeNull();
  });
});

describe('SoundButton', () => {
  it('shows VolumeX icon when muted', () => {
    render(<SoundButton isMuted={true} onToggle={vi.fn()} />);

    expect(drawnGlyph(screen.getByTitle('Unmute'))).toEqual([...kIconVolumeX]);
  });

  it('shows Volume2 icon when unmuted', () => {
    render(<SoundButton isMuted={false} onToggle={vi.fn()} />);

    expect(drawnGlyph(screen.getByTitle('Mute'))).toEqual([...kIconVolume2]);
  });

  it('calls onToggle when clicked', () => {
    const onToggle = vi.fn();
    render(<SoundButton isMuted={true} onToggle={onToggle} />);

    fireEvent.click(screen.getByTitle('Unmute'));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('uses default rk-lightbox-btn class', () => {
    const { container } = render(
      <SoundButton isMuted={true} onToggle={vi.fn()} />,
    );

    expect(container.querySelector('.rk-lightbox-btn')).toBeTruthy();
  });

  it('accepts custom className', () => {
    const { container } = render(
      <SoundButton isMuted={true} onToggle={vi.fn()} className="my-sound" />,
    );

    expect(container.querySelector('.my-sound')).toBeTruthy();
    expect(container.querySelector('.rk-lightbox-btn')).toBeNull();
  });
});

describe('control icons', () => {
  it('draws each default icon at its usual size, hidden from assistive technology', () => {
    const { container } = render(
      <>
        <CloseButton onClick={vi.fn()} />
        <FullscreenButton isFullscreen={false} onToggle={vi.fn()} />
        <SoundButton isMuted={false} onToggle={vi.fn()} />
        <PlayPauseButton isPlaying={false} onToggle={vi.fn()} />
        <DownloadButton isDownloading={false} onClick={vi.fn()} />
      </>,
    );

    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.map(svgSize)).toEqual(['24', '20', '20', '20', '20']);
    expect(buttons.map(drawnGlyph)).toEqual([
      [...kIconX],
      [...kIconMaximize],
      [...kIconVolume2],
      [...kIconPlay],
      [...kIconDownload],
    ]);
    for (const svg of Array.from(container.querySelectorAll('svg'))) {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('stroke')).toBe('currentColor');
    }
  });

  it('draws the icon passed to a single-state button', () => {
    render(
      <>
        <CloseButton onClick={vi.fn()} icon={<i data-testid="my-close" />} />
        <DownloadButton
          isDownloading={false}
          onClick={vi.fn()}
          icon={<i data-testid="my-download" />}
        />
      </>,
    );

    expect(screen.getByTitle('Close (Esc)').firstElementChild).toBe(
      screen.getByTestId('my-close'),
    );
    expect(screen.getByTitle('Download').firstElementChild).toBe(
      screen.getByTestId('my-download'),
    );
  });

  it('swaps a toggle button icon per state, keeping the default for the state not overridden', () => {
    const { rerender } = render(
      <SoundButton
        isMuted
        onToggle={vi.fn()}
        soundOffIcon={<i data-testid="muted" />}
      />,
    );
    expect(screen.getByTitle('Unmute').firstElementChild).toBe(
      screen.getByTestId('muted'),
    );

    rerender(
      <SoundButton
        isMuted={false}
        onToggle={vi.fn()}
        soundOffIcon={<i data-testid="muted" />}
      />,
    );
    expect(screen.queryByTestId('muted')).toBeNull();
    expect(drawnGlyph(screen.getByTitle('Mute'))).toEqual([...kIconVolume2]);
  });

  it('takes per-state icons on the play/pause and fullscreen buttons', () => {
    render(
      <>
        <PlayPauseButton
          isPlaying
          onToggle={vi.fn()}
          playIcon={<i data-testid="play" />}
          pauseIcon={<i data-testid="pause" />}
        />
        <FullscreenButton
          isFullscreen
          onToggle={vi.fn()}
          enterIcon={<i data-testid="enter" />}
          exitIcon={<i data-testid="exit" />}
        />
      </>,
    );

    expect(screen.getByTestId('pause')).toBeTruthy();
    expect(screen.queryByTestId('play')).toBeNull();
    expect(screen.getByTestId('exit')).toBeTruthy();
    expect(screen.queryByTestId('enter')).toBeNull();
    expect(screen.getByTitle('Pause slideshow')).toBeTruthy();
    expect(screen.getByTitle('Exit Fullscreen')).toBeTruthy();
  });

  it('inherits icons from the surrounding overlay, with the button’s own icon winning', () => {
    render(
      <LightboxIconsContext.Provider
        value={{
          close: <i data-testid="overlay-close" />,
          download: <i data-testid="overlay-download" />,
          pause: <i data-testid="overlay-pause" />,
        }}
      >
        <CloseButton onClick={vi.fn()} />
        <DownloadButton
          isDownloading={false}
          onClick={vi.fn()}
          icon={<i data-testid="own-download" />}
        />
        <PlayPauseButton isPlaying onToggle={vi.fn()} />
        <SoundButton isMuted onToggle={vi.fn()} />
      </LightboxIconsContext.Provider>,
    );

    expect(screen.getByTestId('overlay-close')).toBeTruthy();
    expect(screen.getByTestId('own-download')).toBeTruthy();
    expect(screen.queryByTestId('overlay-download')).toBeNull();
    expect(screen.getByTestId('overlay-pause')).toBeTruthy();
    expect(drawnGlyph(screen.getByTitle('Unmute'))).toEqual([...kIconVolumeX]);
  });
});
