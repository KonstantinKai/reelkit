import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useRef } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  useBodyLock,
  useOverlayUrlState,
  urlIndexKey,
  urlIndexTwoAxisKey,
  type ReelProps,
  type UrlStateController,
  type OverlayUrlStateOptions,
  type TwoAxisPosition,
  kIconChevronDown,
  kIconChevronUp,
  kIconImageOff,
} from '@reelkit/react';
import type { ReelPlayerIcons } from './icons';
import { createFakeUrlAdapter } from '@reelkit/core/testing';
import type { ContentItem } from './types';
// Track Reel props
let lastReelProps: Partial<ReelProps> = {};

// Mock preloader with controllable state — vi.hoisted ensures
// these are available when vi.mock factory runs (both are hoisted).
const {
  mockPreloader,
  mockPreloaderLoaded,
  mockPreloaderErrored,
  mockPreloaderOnLoadedCallbacks,
} = vi.hoisted(() => {
  const loaded = new Set<string>();
  const errored = new Set<string>();
  const onLoadedCallbacks = new Map<string, Set<() => void>>();
  return {
    mockPreloaderLoaded: loaded,
    mockPreloaderErrored: errored,
    mockPreloaderOnLoadedCallbacks: onLoadedCallbacks,
    mockPreloader: {
      isLoaded: (src: string) => loaded.has(src),
      isErrored: (src: string) => errored.has(src),
      isPending: () => false,
      preload: vi.fn(),
      markLoaded: vi.fn((src: string) => loaded.add(src)),
      markErrored: vi.fn((src: string) => errored.add(src)),
      preloadRange: vi.fn(),
      onLoaded: vi.fn((src: string, cb: () => void) => {
        if (loaded.has(src)) {
          cb();
          return vi.fn();
        }
        let subs = onLoadedCallbacks.get(src);
        if (!subs) {
          subs = new Set();
          onLoadedCallbacks.set(src, subs);
        }
        subs.add(cb);
        return () => subs!.delete(cb);
      }),
    },
  };
});

vi.mock('@reelkit/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@reelkit/react')>();
  return {
    ...actual,
    createContentPreloader: () => mockPreloader,
    Reel: (props: ReelProps) => {
      lastReelProps = props;
      // Provide mock api ref
      if (props.apiRef) {
        const ref = props.apiRef as { current: unknown };
        ref.current = {
          next: vi.fn(),
          prev: vi.fn(),
          goTo: vi.fn().mockResolvedValue(undefined),
          adjust: vi.fn(),
          observe: vi.fn(),
          unobserve: vi.fn(),
        };
      }
      // Invoke itemBuilder for index 0 so MediaSlide gets rendered
      return (
        <div data-testid="mock-reel">
          {props.itemBuilder?.(0, 0, [400, 700])}
        </div>
      );
    },
    useBodyLock: vi.fn(),
  };
});

interface MockMediaSlideProps {
  renderNestedNavigation?: unknown;
  onReady?: () => void;
  onWaiting?: () => void;
  [key: string]: unknown;
}

let lastMediaSlideProps: MockMediaSlideProps = {};

vi.mock('./MediaSlide', () => ({
  default: (props: MockMediaSlideProps) => {
    lastMediaSlideProps = props;
    return <div data-testid="mock-media-slide" />;
  },
}));

vi.mock('./PlayerControls', () => ({
  default: ({
    showSound,
    soundDisabled,
    onClose,
  }: {
    showSound: boolean;

    soundDisabled: boolean;

    onClose: () => void;
  }) => (
    <div data-testid="mock-player-controls">
      <button onClick={onClose} aria-label="Close" />
      <span data-show-sound={showSound} data-sound-disabled={soundDisabled} />
    </div>
  ),
}));

// eslint-disable-next-line import/first
import { ReelPlayerOverlay, ReelPlayerUrlOverlay } from './ReelPlayerOverlay';

const mockContent: ContentItem[] = [
  {
    id: 'c1',
    media: [
      {
        id: 'm1',
        type: 'video',
        src: 'v1.mp4',
        aspectRatio: 0.56,
        poster: 'p1.jpg',
      },
    ],
    author: { name: 'User1', avatar: '' },
    likes: 100,
    description: 'Test content 1',
  },
  {
    id: 'c2',
    media: [{ id: 'm2', type: 'image', src: 'img.jpg', aspectRatio: 1.5 }],
    author: { name: 'User2', avatar: '' },
    likes: 200,
    description: 'Test content 2',
  },
  {
    id: 'c3',
    media: [
      { id: 'm3', type: 'image', src: 'a.jpg', aspectRatio: 1 },
      { id: 'm4', type: 'video', src: 'v2.mp4', aspectRatio: 0.56 },
    ],
    author: { name: 'User3', avatar: '' },
    likes: 300,
    description: 'Test content 3',
  },
];

describe('ReelPlayerOverlay', () => {
  beforeEach(() => {
    lastReelProps = {};
    lastMediaSlideProps = {};
    mockPreloaderLoaded.clear();
    mockPreloaderOnLoadedCallbacks.clear();
    mockPreloader.markLoaded.mockClear();
    mockPreloader.preload.mockClear();
    mockPreloader.preloadRange.mockClear();
    mockPreloader.onLoaded.mockClear();
    // Mock window dimensions
    Object.defineProperty(window, 'innerWidth', {
      value: 1024,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(window, 'innerHeight', {
      value: 768,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('open/close', () => {
    it('renders nothing when closed', () => {
      const { container } = render(
        <ReelPlayerOverlay
          isOpen={false}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(container.innerHTML).toBe('');
    });

    it('renders portal when open', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(document.querySelector('.rk-reel-overlay')).toBeTruthy();
    });

    it('closes on ESC key', () => {
      const onClose = vi.fn();

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={onClose}
          content={mockContent}
        />,
      );

      fireEvent.keyDown(window, { key: 'Escape' });

      expect(onClose).toHaveBeenCalledOnce();
    });

    it('closes via PlayerControls close button', () => {
      const onClose = vi.fn();

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={onClose}
          content={mockContent}
        />,
      );

      fireEvent.click(screen.getByLabelText('Close'));

      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe('navigation', () => {
    it('renders prev and next arrows', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(screen.getByLabelText('Previous')).toBeTruthy();
      expect(screen.getByLabelText('Next')).toBeTruthy();
    });

    it('calls prev on prev arrow click', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      fireEvent.click(screen.getByLabelText('Previous'));

      const ref = lastReelProps.apiRef as unknown as {
        current: { prev: ReturnType<typeof vi.fn> };
      };
      expect(ref.current.prev).toHaveBeenCalled();
    });

    it('calls next on next arrow click', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      fireEvent.click(screen.getByLabelText('Next'));

      const ref = lastReelProps.apiRef as unknown as {
        current: { next: ReturnType<typeof vi.fn> };
      };
      expect(ref.current.next).toHaveBeenCalled();
    });
  });

  describe('reel configuration', () => {
    it('passes count from content length', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(lastReelProps.count).toBe(3);
    });

    it('uses vertical direction', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(lastReelProps.direction).toBe('vertical');
    });

    it('passes initialIndex', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          initialIndex={2}
        />,
      );

      expect(lastReelProps.initialIndex).toBe(2);
    });

    it('enables wheel by default', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(lastReelProps.enableWheel).toBe(true);
    });

    it('forwards transitionDuration', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          transitionDuration={500}
        />,
      );

      expect(lastReelProps.transitionDuration).toBe(500);
    });
  });

  describe('sound', () => {
    it('wraps content in SoundProvider', () => {
      // SoundProvider is internal - verify PlayerControls gets rendered
      // which uses useSoundState (would throw without provider)
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(screen.getByTestId('mock-player-controls')).toBeTruthy();
    });

    it('shows sound button when content has video', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          initialIndex={0}
        />,
      );

      const controls = screen.getByTestId('mock-player-controls');
      const soundSpan = controls.querySelector('span')!;
      expect(soundSpan.getAttribute('data-show-sound')).toBe('true');
    });
  });

  describe('callbacks', () => {
    it('fires onSlideChange through afterChange', () => {
      const onSlideChange = vi.fn();

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          onSlideChange={onSlideChange}
        />,
      );

      // Simulate afterChange callback from Reel
      const afterChange = lastReelProps.afterChange as (index: number) => void;
      act(() => afterChange(1));

      expect(onSlideChange).toHaveBeenCalledWith(1);
    });
  });

  describe('renderNestedNavigation', () => {
    it('forwards renderNestedNavigation to MediaSlide', () => {
      const renderNestedNavigation = vi.fn(() => <div />);

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderNestedNavigation={renderNestedNavigation}
        />,
      );

      // itemBuilder is invoked by the Reel mock, which renders MediaSlide
      expect(lastMediaSlideProps.renderNestedNavigation).toBe(
        renderNestedNavigation,
      );
    });
  });

  describe('aspectRatio', () => {
    it('uses default 9:16 aspect ratio on desktop', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      const size = lastReelProps.size as [number, number];
      // Desktop: 1024x768. Height-based: width = 768 * 9/16 = 432
      expect(size[0]).toBeCloseTo(432, 0);
      expect(size[1]).toBe(768);
    });

    it('applies custom aspect ratio', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          aspectRatio={3 / 4}
        />,
      );

      const size = lastReelProps.size as [number, number];
      // Desktop: 1024x768. Height-based: width = 768 * 0.75 = 576
      expect(size[0]).toBeCloseTo(576, 0);
      expect(size[1]).toBe(768);
    });

    it('constrains to window width when aspect ratio is wide', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          aspectRatio={16 / 9}
        />,
      );

      const size = lastReelProps.size as [number, number];
      // Desktop: 1024x768. Height-based: width = 768 * 16/9 ≈ 1365 > 1024
      // Constrained: width = 1024, height = 1024 / (16/9) = 576
      expect(size[0]).toBe(1024);
      expect(size[1]).toBeCloseTo(576, 0);
    });

    it('applies a changed aspect ratio without waiting for a window resize', () => {
      const { rerender } = render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      rerender(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          aspectRatio={3 / 4}
        />,
      );

      const size = lastReelProps.size as [number, number];
      expect(size[0]).toBeCloseTo(576, 0);
      expect(size[1]).toBe(768);
    });

    it('falls back to 9:16 for an aspect ratio that would break the layout', () => {
      for (const aspectRatio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
        const { unmount } = render(
          <ReelPlayerOverlay
            isOpen={true}
            onClose={vi.fn()}
            content={mockContent}
            aspectRatio={aspectRatio}
          />,
        );

        const size = lastReelProps.size as [number, number];
        expect(size[0]).toBeCloseTo(432, 0);
        expect(size[1]).toBe(768);
        unmount();
      }
    });

    it('fills a 768px wide viewport, the widest one treated as a phone', () => {
      Object.defineProperty(window, 'innerWidth', {
        value: 768,
        writable: true,
        configurable: true,
      });

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(lastReelProps.size).toEqual([768, 768]);
    });
  });

  describe('resize handling', () => {
    it('updates size on window resize', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      const initialSize = lastReelProps.size;

      // Change window dimensions
      Object.defineProperty(window, 'innerWidth', {
        value: 500,
        writable: true,
        configurable: true,
      });
      Object.defineProperty(window, 'innerHeight', {
        value: 900,
        writable: true,
        configurable: true,
      });

      act(() => {
        window.dispatchEvent(new Event('resize'));
      });

      // Size should have changed
      expect(lastReelProps.size).not.toEqual(initialSize);
    });
  });

  describe('loading indicator flow', () => {
    it('shows wave loader on initial mount', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();
    });

    it('clears wave loader via preloader.onLoaded for initial cached content', () => {
      mockPreloaderLoaded.add('v1.mp4');

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(document.querySelector('.rk-reel-loader')).toBeNull();
    });

    it('clears wave loader when preloader.onLoaded fires asynchronously', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();

      // Simulate the preloader finishing the load
      act(() => {
        mockPreloaderLoaded.add('v1.mp4');
        mockPreloaderOnLoadedCallbacks.get('v1.mp4')?.forEach((cb) => cb());
      });

      expect(document.querySelector('.rk-reel-loader')).toBeNull();
    });

    it('skips wave loader on navigation when content is preloaded', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      // Clear initial wave loader
      act(() => {
        mockPreloaderLoaded.add('v1.mp4');
        mockPreloaderOnLoadedCallbacks.get('v1.mp4')?.forEach((cb) => cb());
      });
      expect(document.querySelector('.rk-reel-loader')).toBeNull();

      // Mark next slide as preloaded before navigating
      mockPreloaderLoaded.add('img.jpg');

      const afterChange = lastReelProps.afterChange as (i: number) => void;
      act(() => afterChange(1));

      // Wave loader should not appear for preloaded image
      expect(document.querySelector('.rk-reel-loader')).toBeNull();
    });

    it('shows wave loader on navigation when content is not preloaded', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      // Clear initial wave loader
      act(() => {
        mockPreloaderLoaded.add('v1.mp4');
        mockPreloaderOnLoadedCallbacks.get('v1.mp4')?.forEach((cb) => cb());
      });

      const afterChange = lastReelProps.afterChange as (i: number) => void;
      act(() => afterChange(1));

      // img.jpg not preloaded → wave loader should appear
      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();
    });

    it('passes onReady to MediaSlide that clears wave loader', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();

      // Simulate MediaSlide calling onReady
      const onReady = lastMediaSlideProps.onReady as () => void;
      act(() => onReady());

      expect(document.querySelector('.rk-reel-loader')).toBeNull();
    });

    it('onReady marks media as loaded in preloader', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      const onReady = lastMediaSlideProps.onReady as () => void;
      act(() => onReady());

      expect(mockPreloader.markLoaded).toHaveBeenCalledWith('v1.mp4');
    });

    it('passes onWaiting to MediaSlide that re-enables wave loader', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      // Clear wave loader first
      const onReady = lastMediaSlideProps.onReady as () => void;
      act(() => onReady());
      expect(document.querySelector('.rk-reel-loader')).toBeNull();

      // Simulate video buffering
      const onWaiting = lastMediaSlideProps.onWaiting as () => void;
      act(() => onWaiting());

      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();
    });
  });

  describe('renderSlide', () => {
    it('passes onReady and onWaiting to renderSlide', () => {
      const renderSlide = vi.fn(() => null);

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={renderSlide}
        />,
      );

      expect(renderSlide).toHaveBeenCalledWith(
        expect.objectContaining({
          onReady: expect.any(Function),
          onWaiting: expect.any(Function),
        }),
      );
    });

    it('renderSlide onReady clears wave loader', () => {
      let capturedOnReady: (() => void) | undefined;

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={(props) => {
            capturedOnReady = props.onReady;
            return <div data-testid="custom-slide" />;
          }}
        />,
      );

      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();

      act(() => capturedOnReady!());

      expect(document.querySelector('.rk-reel-loader')).toBeNull();
    });

    it('renderSlide onReady marks media as loaded in preloader', () => {
      let capturedOnReady: (() => void) | undefined;

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={(props) => {
            capturedOnReady = props.onReady;
            return <div />;
          }}
        />,
      );

      act(() => capturedOnReady!());

      expect(mockPreloader.markLoaded).toHaveBeenCalledWith('v1.mp4');
    });

    it('renderSlide onWaiting re-enables wave loader', () => {
      let capturedOnReady: (() => void) | undefined;
      let capturedOnWaiting: (() => void) | undefined;

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={(props) => {
            capturedOnReady = props.onReady;
            capturedOnWaiting = props.onWaiting;
            return <div />;
          }}
        />,
      );

      act(() => capturedOnReady!());
      expect(document.querySelector('.rk-reel-loader')).toBeNull();

      act(() => capturedOnWaiting!());
      expect(document.querySelector('.rk-reel-loader')).toBeTruthy();
    });
  });

  describe('renderControls', () => {
    it('renders custom controls when provided', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderControls={({ onClose, activeIndex }) => (
            <div data-testid="custom-controls" data-index={activeIndex}>
              <button onClick={onClose}>X</button>
            </div>
          )}
        />,
      );

      expect(screen.getByTestId('custom-controls')).toBeTruthy();
      expect(
        screen.getByTestId('custom-controls').getAttribute('data-index'),
      ).toBe('0');
    });

    it('hides default PlayerControls when renderControls is provided', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderControls={() => <div data-testid="custom-controls" />}
        />,
      );

      expect(screen.queryByTestId('mock-player-controls')).toBeNull();
    });
  });

  describe('renderNavigation', () => {
    it('renders custom navigation when provided', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderNavigation={({ onPrev, onNext, activeIndex, count }) => (
            <div data-testid="custom-nav">
              <button onClick={onPrev}>Prev</button>
              <span>
                {activeIndex}/{count}
              </span>
              <button onClick={onNext}>Next</button>
            </div>
          )}
        />,
      );

      expect(screen.getByTestId('custom-nav')).toBeTruthy();
    });

    it('hides default arrows when renderNavigation is provided', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderNavigation={() => <div />}
        />,
      );

      expect(screen.queryByLabelText('Previous')).toBeNull();
      expect(screen.queryByLabelText('Next')).toBeNull();
    });
  });

  describe('renderSlideOverlay', () => {
    it('renders custom slide overlay when provided', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlideOverlay={(item, index) => (
            <div data-testid="custom-overlay" data-index={index}>
              {(item as ContentItem).description}
            </div>
          )}
        />,
      );

      expect(screen.getByTestId('custom-overlay')).toBeTruthy();
    });

    it('renders null overlay when renderSlideOverlay returns null', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlideOverlay={() => null}
        />,
      );

      expect(screen.queryByTestId('custom-overlay')).toBeNull();
    });
  });

  describe('mobile size', () => {
    it('uses full viewport on mobile-width screens', () => {
      Object.defineProperty(window, 'innerWidth', {
        value: 400,
        writable: true,
        configurable: true,
      });
      Object.defineProperty(window, 'innerHeight', {
        value: 700,
        writable: true,
        configurable: true,
      });

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      const size = lastReelProps.size as [number, number];
      expect(size[0]).toBe(400);
      expect(size[1]).toBe(700);
    });
  });

  describe('drag handlers', () => {
    // The active slide hands the player its video; a stand-in records what
    // the player asks of it.
    const openWithVideo = (paused: boolean) => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );
      const video = {
        paused,
        pause: vi.fn(),
        play: vi.fn().mockResolvedValue(undefined),
        dataset: { slideKey: 'c1' },
      } as unknown as HTMLVideoElement;
      act(() =>
        (lastMediaSlideProps['onVideoRef'] as (v: HTMLVideoElement) => void)(
          video,
        ),
      );
      return video;
    };

    it('pauses the playing video on drag start and resumes it when the drag is cancelled', () => {
      const video = openWithVideo(false);

      act(() => lastReelProps.onSlideDragStart?.(0));
      expect(video.pause).toHaveBeenCalledTimes(1);

      act(() => lastReelProps.onSlideDragEnd?.(0));
      act(() => lastReelProps.onSlideDragCanceled?.(0));
      expect(video.play).toHaveBeenCalledTimes(1);
    });

    it('does not resume a video that was already paused before the drag', () => {
      const video = openWithVideo(true);

      act(() => lastReelProps.onSlideDragStart?.(0));
      act(() => lastReelProps.onSlideDragCanceled?.(0));

      expect(video.pause).not.toHaveBeenCalled();
      expect(video.play).not.toHaveBeenCalled();
    });

    it('pauses the video before the slide changes', () => {
      const video = openWithVideo(false);

      act(() => lastReelProps.beforeChange?.(0, 1, 0));

      expect(video.pause).toHaveBeenCalledTimes(1);
    });
  });

  describe('timeline modes', () => {
    const timeline = () => document.querySelector('.rk-reel-timeline');

    it('renders the bar for a video in always mode', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          timeline="always"
        />,
      );

      expect(timeline()).not.toBeNull();
    });

    it('never renders the bar in never mode', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          timeline="never"
        />,
      );

      expect(timeline()).toBeNull();
    });

    it('leaves an image post without a bar in always mode', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={[mockContent[1]]}
          timeline="always"
        />,
      );

      expect(timeline()).toBeNull();
    });

    it('hands renderTimeline the default bar to reuse', () => {
      const renderTimeline = vi.fn(
        ({ defaultContent }: { defaultContent: React.ReactNode }) => (
          <div className="custom-timeline">{defaultContent}</div>
        ),
      );
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          timeline="always"
          renderTimeline={renderTimeline}
        />,
      );

      const custom = document.querySelector('.custom-timeline');
      expect(custom).not.toBeNull();
      expect(custom!.querySelector('.rk-reel-timeline')).not.toBeNull();
      expect(renderTimeline.mock.calls.at(-1)?.[0]).toMatchObject({
        activeIndex: 0,
        item: mockContent[0],
      });
    });
  });

  describe('error handling', () => {
    it('renderSlide receives onError callback', () => {
      let capturedOnError: (() => void) | undefined;

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={(props) => {
            capturedOnError = props.onError;
            return <div />;
          }}
        />,
      );

      expect(capturedOnError).toBeDefined();
    });

    it('onError clears spinner and shows error icon', () => {
      let capturedOnError: (() => void) | undefined;

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={(props) => {
            capturedOnError = props.onError;
            return <div />;
          }}
        />,
      );

      act(() => capturedOnError!());

      expect(document.querySelector('.rk-reel-media-error')).toBeTruthy();
      expect(document.querySelector('.rk-reel-loader')).toBeNull();
    });

    it('onAfterChange shows error for previously errored source', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
        />,
      );

      mockPreloaderErrored.add(mockContent[1].media[0].src);

      const afterChange = lastReelProps.afterChange as (
        i: number,
        ir: number,
      ) => void;
      act(() => afterChange(1, 1));

      expect(document.querySelector('.rk-reel-media-error')).toBeTruthy();

      mockPreloaderErrored.clear();
    });

    it('renderLoading replaces default wave loader', () => {
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderLoading={({ activeIndex }) => (
            <div data-testid="custom-loading">Loading {activeIndex}</div>
          )}
        />,
      );

      expect(document.querySelector('.rk-reel-loader')).toBeNull();
      expect(screen.getByTestId('custom-loading')).toBeTruthy();
    });

    it('renderError replaces default error icon', () => {
      let capturedOnError: (() => void) | undefined;

      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          renderSlide={(props) => {
            capturedOnError = props.onError;
            return <div />;
          }}
          renderError={({ activeIndex }) => (
            <div data-testid="custom-error">Error {activeIndex}</div>
          )}
        />,
      );

      act(() => capturedOnError!());

      expect(document.querySelector('.rk-reel-media-error')).toBeNull();
      expect(screen.getByTestId('custom-error')).toBeTruthy();
    });
  });

  describe('icons', () => {
    const drawnGlyph = (root: Element) =>
      Array.from(root.querySelectorAll('svg path')).map((p) =>
        p.getAttribute('d'),
      );

    const renderAndFail = (icons?: ReelPlayerIcons) => {
      let fail: (() => void) | undefined;
      render(
        <ReelPlayerOverlay
          isOpen={true}
          onClose={vi.fn()}
          content={mockContent}
          icons={icons}
          renderSlide={(props) => {
            fail = props.onError;
            return <div />;
          }}
        />,
      );
      act(() => fail!());
      return document.querySelector('.rk-reel-media-error')!;
    };

    it('draws the default feed arrows and error icon at their usual sizes', () => {
      const error = renderAndFail();

      const prev = screen.getByLabelText('Previous');
      expect(drawnGlyph(prev)).toEqual([...kIconChevronUp]);
      expect(prev.querySelector('svg')!.getAttribute('width')).toBe('28');
      expect(drawnGlyph(screen.getByLabelText('Next'))).toEqual([
        ...kIconChevronDown,
      ]);

      const svg = error.querySelector('svg')!;
      expect(drawnGlyph(error)).toEqual([...kIconImageOff]);
      expect(svg.getAttribute('width')).toBe('48');
      expect(svg.getAttribute('stroke-width')).toBe('1.5');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    });

    it('draws the icons passed in `icons` and keeps the defaults for the rest', () => {
      const error = renderAndFail({
        next: <i data-testid="my-next" />,
        error: <i data-testid="my-error" />,
      });

      expect(screen.getByLabelText('Next').firstElementChild).toBe(
        screen.getByTestId('my-next'),
      );
      expect(drawnGlyph(screen.getByLabelText('Previous'))).toEqual([
        ...kIconChevronUp,
      ]);
      expect(error.firstElementChild).toBe(screen.getByTestId('my-error'));
    });
  });

  describe('a11y', () => {
    it('overlay root is a labelled modal dialog', () => {
      render(
        <ReelPlayerOverlay isOpen onClose={vi.fn()} content={mockContent} />,
      );

      const overlay = document.querySelector('.rk-reel-overlay');
      expect(overlay).toBeTruthy();
      expect(overlay!.getAttribute('role')).toBe('dialog');
      expect(overlay!.getAttribute('aria-modal')).toBe('true');
      expect(overlay!.getAttribute('aria-label')).toBe('Video player');
    });

    it('ariaLabel prop overrides the default', () => {
      render(
        <ReelPlayerOverlay
          isOpen
          onClose={vi.fn()}
          content={mockContent}
          ariaLabel="Featured reels"
        />,
      );

      expect(
        document.querySelector('.rk-reel-overlay')!.getAttribute('aria-label'),
      ).toBe('Featured reels');
    });

    it('slide wrapper carries group role + slide position label', () => {
      render(
        <ReelPlayerOverlay isOpen onClose={vi.fn()} content={mockContent} />,
      );

      const wrapper = document.querySelector('.rk-reel-slide-wrapper');
      expect(wrapper).toBeTruthy();
      expect(wrapper!.getAttribute('role')).toBe('group');
      expect(wrapper!.getAttribute('aria-roledescription')).toBe('slide');
      expect(wrapper!.getAttribute('aria-label')).toBe(
        `Slide 1 of ${mockContent.length}`,
      );
    });
  });

  describe('url-driven mode', () => {
    const isOpen = () => document.querySelector('.rk-reel-overlay') !== null;

    // The default feed bounds the index against its live size.
    const count = () => mockContent.length;

    let controller: UrlStateController;
    let renders = 0;

    // The consumer builds the controller with the hook and hands it to the
    // overlay; this harness mirrors that so a test can drive the fake url.
    const renderUrl = <Id,>(
      options: OverlayUrlStateOptions<Id>,
      onSlideChange?: (index: number) => void,
    ) => {
      const Harness = () => {
        renders += 1;
        controller = useOverlayUrlState(options);
        return (
          <ReelPlayerUrlOverlay
            controller={controller}
            content={mockContent}
            onSlideChange={onSlideChange}
          />
        );
      };
      return render(<Harness />);
    };

    // Reel is mocked, so a swipe is its afterChange firing.
    const slideTo = (index: number) =>
      act(() => (lastReelProps.afterChange as (i: number) => void)(index));

    beforeEach(() => {
      renders = 0;
    });

    it('opens at the index named by the url on first render', () => {
      const fake = createFakeUrlAdapter('?reel=1');

      renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });

      expect(isOpen()).toBe(true);
      expect(lastReelProps.initialIndex).toBe(1);
    });

    it('renders nothing while the parameter is absent', () => {
      const fake = createFakeUrlAdapter('?tab=feed');

      const { container } = renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });

      expect(isOpen()).toBe(false);
      expect(container.innerHTML).toBe('');
    });

    it('pushes one history entry on open and replaces on every slide change', () => {
      const fake = createFakeUrlAdapter();

      renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });

      act(() => controller.set(0));
      expect(fake.counts.push).toBe(1);

      slideTo(1);
      slideTo(2);

      // Paging costs nothing: one back step still leaves the player.
      expect(fake.counts.push).toBe(1);
      expect(fake.adapter.read()).toBe('?reel=2');
    });

    it('writes the url and still calls onSlideChange', () => {
      const fake = createFakeUrlAdapter('?reel=0');
      const onSlideChange = vi.fn();

      renderUrl(
        { param: 'reel', adapter: fake.adapter, ...urlIndexKey(count) },
        onSlideChange,
      );

      slideTo(2);

      expect(fake.adapter.read()).toBe('?reel=2');
      expect(onSlideChange).toHaveBeenCalledWith(2);
    });

    it('drops an out-of-range parameter and stays closed', () => {
      const fake = createFakeUrlAdapter('?reel=99');

      renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });

      // The url may not assert a slide the feed cannot show.
      expect(isOpen()).toBe(false);
      expect(fake.adapter.read()).toBe('');
    });

    it('drops an unparseable parameter and stays closed', () => {
      const fake = createFakeUrlAdapter('?reel=bogus');

      renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });

      expect(isOpen()).toBe(false);
      expect(fake.adapter.read()).toBe('');
    });

    it('closes on a back step, clearing the entry it pushed', () => {
      const fake = createFakeUrlAdapter();

      renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });

      act(() => fake.adapter.push('?reel=2'));
      expect(isOpen()).toBe(true);

      act(() => fake.adapter.goBack());

      expect(isOpen()).toBe(false);
      expect(fake.adapter.read()).toBe('');
    });

    it('clears the parameter and unmounts when the player closes itself', () => {
      const fake = createFakeUrlAdapter('?reel=1');
      const onClose = vi.fn();

      const Harness = () => {
        const ctrl = useOverlayUrlState({
          param: 'reel',
          adapter: fake.adapter,
          ...urlIndexKey(count),
        });
        return (
          <ReelPlayerUrlOverlay
            controller={ctrl}
            content={mockContent}
            onClose={onClose}
          />
        );
      };
      render(<Harness />);
      expect(isOpen()).toBe(true);

      act(() => {
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      // A link that arrived with the page pushed nothing, so closing drops the
      // parameter where it stands rather than stepping off the site.
      expect(isOpen()).toBe(false);
      expect(fake.adapter.read()).toBe('');
      expect(onClose).toHaveBeenCalled();
    });

    it('does not re-render the wrapper when the index changes', () => {
      const fake = createFakeUrlAdapter();

      renderUrl({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(count),
      });
      const before = renders;

      act(() => controller.set(0));
      slideTo(1);

      // The index is a signal read inside Observe: opening and paging touch
      // only that subtree, never the component holding the controller.
      expect(renders).toBe(before);
    });
  });

  describe('url-driven mode (two-axis)', () => {
    // mockContent inner counts: c1 → 1, c2 → 1, c3 → 2.
    const outerCount = () => mockContent.length;
    const innerCounts = () => mockContent.map((c) => c.media.length);

    let controller: UrlStateController<TwoAxisPosition>;

    const isOpen = () => document.querySelector('.rk-reel-overlay') !== null;

    const render2Axis = (initial: string) => {
      const fake = createFakeUrlAdapter(initial);
      const Harness = () => {
        controller = useOverlayUrlState({
          param: 'reel',
          adapter: fake.adapter,
          ...urlIndexTwoAxisKey({ outerCount, innerCounts }),
        });
        return (
          <ReelPlayerUrlOverlay controller={controller} content={mockContent} />
        );
      };
      const utils = render(<Harness />);
      return { fake, ...utils };
    };

    const slideTo = (index: number) =>
      act(() => (lastReelProps.afterChange as (i: number) => void)(index));

    it('opens at a two-axis position, seeding outer and inner together', () => {
      render2Axis('?reel=0.0');

      expect(isOpen()).toBe(true);
      // Both axes come from one position read — outer to the vertical slider,
      // inner to the post's nested slider.
      expect(lastReelProps.initialIndex).toBe(0);
      expect(lastMediaSlideProps['initialInnerIndex']).toBe(0);
    });

    it('opens at the named outer post of a multi-media deep link', () => {
      render2Axis('?reel=2.1');
      expect(isOpen()).toBe(true);
      expect(lastReelProps.initialIndex).toBe(2);
    });

    it('treats a bare one-axis param as malformed and stays closed', () => {
      const { container } = render2Axis('?reel=3');
      expect(isOpen()).toBe(false);
      expect(container.innerHTML).toBe('');
    });

    it('writes both axes, strictly dotted, on inner navigation', () => {
      const { fake } = render2Axis('?reel=0.0');

      act(() =>
        (lastMediaSlideProps['onInnerIndexChange'] as (i: number) => void)(1),
      );

      expect(fake.adapter.read()).toBe('?reel=0.1');
    });

    it('writes the activated post with its inner index on outer navigation', () => {
      const { fake } = render2Axis('?reel=0.0');

      slideTo(1); // c2 is single-media → inner resets to 0

      expect(fake.adapter.read()).toBe('?reel=1.0');
    });

    it('pushes one entry on open and replaces across inner and outer nav', () => {
      // Start empty and open via the controller, so the entry is one we pushed
      // (a deep link that arrives with the page pushes nothing).
      const { fake } = render2Axis('');
      act(() => controller.set({ outer: 0, inner: 0 }));
      expect(fake.counts.push).toBe(1);

      act(() =>
        (lastMediaSlideProps['onInnerIndexChange'] as (i: number) => void)(1),
      );
      slideTo(1);

      // Inner and outer navigation only replace — one back step still closes.
      expect(fake.counts.push).toBe(1);
    });

    it('closes by clearing the parameter', () => {
      const { fake } = render2Axis('?reel=0.0');
      expect(isOpen()).toBe(true);

      act(() => controller.set(null));

      expect(isOpen()).toBe(false);
      expect(fake.adapter.read()).toBe('');
    });
  });
});

describe('ReelPlayerOverlay portal container', () => {
  const overlay = () => document.querySelector('.rk-reel-overlay');
  let host: HTMLElement;

  beforeEach(() => {
    vi.mocked(useBodyLock).mockClear();
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    host.remove();
    vi.restoreAllMocks();
  });

  it('renders straight into document.body when no container is given', () => {
    render(
      <ReelPlayerOverlay isOpen onClose={vi.fn()} content={mockContent} />,
    );

    expect(overlay()?.parentElement).toBe(document.body);
  });

  it('renders inside the given element', () => {
    render(
      <ReelPlayerOverlay
        isOpen
        onClose={vi.fn()}
        content={mockContent}
        portalContainer={host}
      />,
    );

    expect(overlay()?.parentElement).toBe(host);
  });

  it('stays a focused, scroll-locking modal that Escape closes', () => {
    const onClose = vi.fn();

    render(
      <ReelPlayerOverlay
        isOpen
        onClose={onClose}
        content={mockContent}
        portalContainer={host}
      />,
    );

    expect(overlay()?.getAttribute('aria-modal')).toBe('true');
    expect(overlay()?.contains(document.activeElement)).toBe(true);
    expect(useBodyLock).toHaveBeenCalledWith(true);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('moves to a new element as a single overlay that keeps focus', () => {
    const next = document.createElement('div');
    document.body.appendChild(next);

    const { rerender } = render(
      <ReelPlayerOverlay
        isOpen
        onClose={vi.fn()}
        content={mockContent}
        portalContainer={host}
      />,
    );
    rerender(
      <ReelPlayerOverlay
        isOpen
        onClose={vi.fn()}
        content={mockContent}
        portalContainer={next}
      />,
    );

    expect(document.querySelectorAll('.rk-reel-overlay')).toHaveLength(1);
    expect(overlay()?.parentElement).toBe(next);
    expect(overlay()?.contains(document.activeElement)).toBe(true);

    next.remove();
  });

  // An overlay inside a detached element would be invisible while the page
  // stays scroll-locked and focus stays trapped in it.
  it('falls back to document.body with one warning when the element is not in the document', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    render(
      <ReelPlayerOverlay
        isOpen
        onClose={vi.fn()}
        content={mockContent}
        portalContainer={document.createElement('div')}
      />,
    );

    expect(overlay()?.parentElement).toBe(document.body);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain('portal target was not found');
  });

  it('renders inside an element whose ref attaches in the same commit', () => {
    const Themed = () => {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <div ref={ref} data-testid="themed">
          <ReelPlayerOverlay
            isOpen
            onClose={vi.fn()}
            content={mockContent}
            portalContainer={() => ref.current}
          />
        </div>
      );
    };

    render(<Themed />);

    expect(overlay()?.parentElement).toBe(screen.getByTestId('themed'));
  });

  it('renders into document.body without a warning when the function returns null', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    render(
      <ReelPlayerOverlay
        isOpen
        onClose={vi.fn()}
        content={mockContent}
        portalContainer={() => null}
      />,
    );

    expect(overlay()?.parentElement).toBe(document.body);
    expect(warn).not.toHaveBeenCalled();
  });

  it('url overlay renders inside the given element', () => {
    const fake = createFakeUrlAdapter('?reel=1');
    const Harness = () => {
      const controller = useOverlayUrlState({
        param: 'reel',
        adapter: fake.adapter,
        ...urlIndexKey(() => mockContent.length),
      });
      return (
        <ReelPlayerUrlOverlay
          controller={controller}
          content={mockContent}
          portalContainer={host}
        />
      );
    };

    render(<Harness />);

    expect(overlay()?.parentElement).toBe(host);
  });
});

// A font named in a `:root` default would replace the one the overlay
// inherits from where it is rendered, so the token falls back inside `var()`.
describe('font token', () => {
  const css = readFileSync(
    join(import.meta.dirname, 'ReelPlayerOverlay.css'),
    'utf8',
  );

  it('takes the overlay font from the token and inherits it when unset', () => {
    const rootRule = css.match(/\.rk-reel-overlay\s*\{[^}]*\}/)?.[0];

    expect(rootRule).toMatch(
      /font-family:\s*var\(--rk-reel-font-family,\s*inherit\);/,
    );
  });

  it('gives the token no default on the document root', () => {
    const rootDefaults = [...css.matchAll(/:root\s*\{[^}]*\}/g)]
      .map(([rule]) => rule)
      .join('\n');

    expect(rootDefaults).not.toContain('--rk-reel-font-family');
  });

  it('sets a font only on the overlay root, so the text inside inherits it', () => {
    expect(css.match(/font-family:/g)).toHaveLength(1);
  });
});
