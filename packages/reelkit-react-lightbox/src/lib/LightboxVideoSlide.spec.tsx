import { render, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SoundProvider } from '@reelkit/react';
import LightboxVideoSlide from './LightboxVideoSlide';

const mockPlay = vi.fn().mockResolvedValue(undefined);
const mockPause = vi.fn();

beforeEach(() => {
  const origCreateElement = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(
    (tag: string, options?: ElementCreationOptions) => {
      const el = origCreateElement(tag, options);
      if (tag === 'video') {
        Object.defineProperty(el, 'play', {
          value: mockPlay,
          writable: true,
          configurable: true,
        });
        Object.defineProperty(el, 'pause', {
          value: mockPause,
          writable: true,
          configurable: true,
        });
        Object.defineProperty(el, 'videoWidth', {
          value: 1920,
          writable: true,
          configurable: true,
        });
        Object.defineProperty(el, 'videoHeight', {
          value: 1080,
          writable: true,
          configurable: true,
        });
      }
      return el;
    },
  );

  mockPlay.mockClear();
  mockPause.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const renderWithSound = (ui: React.ReactElement) =>
  render(<SoundProvider>{ui}</SoundProvider>);

describe('LightboxVideoSlide', () => {
  describe('rendering', () => {
    it('renders container with correct dimensions', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={false}
          size={[1024, 768]}
          slideKey="test-1"
        />,
      );

      const wrapper = container.querySelector(
        '.rk-lightbox-video-container',
      ) as HTMLElement;
      expect(wrapper.style.width).toBe('1024px');
      expect(wrapper.style.height).toBe('768px');
    });

    it('shows poster image when provided', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          poster="poster.jpg"
          isActive={false}
          size={[1024, 768]}
          slideKey="test-2"
        />,
      );

      const poster = container.querySelector(
        '.rk-lightbox-video-poster',
      ) as HTMLElement;
      expect(poster).toBeTruthy();
      expect(poster.getAttribute('src')).toBe('poster.jpg');
    });

    it('does not render poster when none provided', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={false}
          size={[1024, 768]}
          slideKey="test-3"
        />,
      );

      const poster = container.querySelector('.rk-lightbox-video-poster');
      expect(poster).toBeNull();
    });

    it('calls onPlaying callback when playing event fires', () => {
      const onPlaying = vi.fn();
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-4"
          onPlaying={onPlaying}
        />,
      );

      const video = container.querySelector('video')!;
      act(() => video.dispatchEvent(new Event('playing')));
      expect(onPlaying).toHaveBeenCalled();
    });

    it('calls onWaiting callback when waiting event fires', () => {
      const onWaiting = vi.fn();
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-4b"
          onWaiting={onWaiting}
        />,
      );

      const video = container.querySelector('video')!;
      video.dispatchEvent(new Event('waiting'));
      expect(onWaiting).toHaveBeenCalled();
    });
  });

  describe('playback', () => {
    it('appends video element when active', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-play-1"
        />,
      );

      const videoContainer = container.querySelector(
        '.rk-lightbox-video-container',
      )!;
      const video = videoContainer.querySelector('video');
      expect(video).toBeTruthy();
    });

    it('does not append video element when inactive', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={false}
          size={[1024, 768]}
          slideKey="test-play-2"
        />,
      );

      const videoContainer = container.querySelector(
        '.rk-lightbox-video-container',
      )!;
      const video = videoContainer.querySelector('video');
      expect(video).toBeNull();
    });

    it('calls play when becoming active', () => {
      renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-play-3"
        />,
      );

      expect(mockPlay).toHaveBeenCalled();
    });

    it('shows the video without an error when play() returns nothing', async () => {
      // jsdom and older Safari return undefined instead of a promise
      mockPlay.mockReturnValueOnce(undefined);
      const onError = vi.fn();

      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-play-undefined"
          onError={onError}
        />,
      );
      await act(() => Promise.resolve());

      expect(container.querySelector('video')).toBeTruthy();
      expect(onError).not.toHaveBeenCalled();
    });

    it('reports an error when the browser refuses to play', async () => {
      mockPlay.mockRejectedValueOnce(new Error('NotAllowedError'));
      const onError = vi.fn();

      renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-play-rejected"
          onError={onError}
        />,
      );
      await act(() => Promise.resolve());

      expect(onError).toHaveBeenCalledTimes(1);
    });

    it('reports an error when play() throws synchronously', async () => {
      mockPlay.mockImplementationOnce(() => {
        throw new Error('NotSupportedError');
      });
      const onError = vi.fn();

      renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-play-throws"
          onError={onError}
        />,
      );
      await act(() => Promise.resolve());

      expect(onError).toHaveBeenCalledTimes(1);
    });

    it('removes video element on unmount', () => {
      const { container, unmount } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-play-4"
        />,
      );

      const videoContainer = container.querySelector(
        '.rk-lightbox-video-container',
      )!;
      expect(videoContainer.querySelector('video')).toBeTruthy();

      unmount();

      expect(videoContainer.querySelector('video')).toBeNull();
    });
  });

  describe('object-fit', () => {
    it('always uses contain for object-fit', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-fit-1"
        />,
      );

      const video = container.querySelector('video')!;
      expect(video.style.objectFit).toBe('contain');
    });
  });

  describe('end of playback', () => {
    it('loops by default', () => {
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-loop-1"
        />,
      );

      expect(container.querySelector('video')!.loop).toBe(true);
    });

    it('plays once and reports the end when looping is off', () => {
      const onEnded = vi.fn();
      const { container } = renderWithSound(
        <LightboxVideoSlide
          src="video.mp4"
          isActive={true}
          size={[1024, 768]}
          slideKey="test-loop-2"
          loop={false}
          onEnded={onEnded}
        />,
      );
      const video = container.querySelector('video')!;

      act(() => {
        video.dispatchEvent(new Event('ended'));
      });

      expect(video.loop).toBe(false);
      expect(onEnded).toHaveBeenCalledOnce();
    });
  });
});
