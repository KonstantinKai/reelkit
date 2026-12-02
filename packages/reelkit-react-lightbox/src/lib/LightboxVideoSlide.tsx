import React, { useRef, useLayoutEffect, useEffect, useState } from 'react';
import {
  createSignal,
  createSharedVideo,
  createDisposableList,
  observeDomEvent,
  observeMediaLoading,
  syncMutedToVideo,
  captureFrame,
  playVideo,
  Observe,
  useSoundState,
} from '@reelkit/react';
import './LightboxVideoSlide.css';

/**
 * Props for the {@link LightboxVideoSlide} component.
 */
export interface LightboxVideoSlideProps {
  /** URL of the video source. */
  src: string;

  /** Optional poster image shown while video loads. */
  poster?: string;

  /** Whether this slide is the active (visible) slide. */
  isActive: boolean;

  /** [width, height] in pixels. */
  size: [number, number];

  /** Unique key for persisting playback position and captured frames. */
  slideKey: string;

  /**
   * Whether the video starts over when it ends. Turn it off to have
   * {@link LightboxVideoSlideProps.onEnded | onEnded} called, which a looping
   * video never does.
   *
   * @default true
   */
  loop?: boolean;

  /** Called when the video starts playing (buffering complete). */
  onPlaying?: () => void;

  /** Called when the video stalls (buffering mid-playback). */
  onWaiting?: () => void;

  /** Called when the video fails to load or play. */
  onError?: () => void;

  /** Called when a video that does not loop plays to its end. */
  onEnded?: () => void;
}

const shared = createSharedVideo({
  className: 'rk-lightbox-video-element',
});

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Lightweight video slide component for the lightbox.
 *
 * Uses a shared `<video>` element (same pattern as reel-player) for iOS
 * sound continuity. Manages playback lifecycle, persists playback position,
 * and captures poster frames on deactivation.
 *
 * Import this component via `useVideoSlideRenderer` — it is not meant to
 * be used directly.
 */
const LightboxVideoSlide: React.FC<LightboxVideoSlideProps> = ({
  src,
  poster,
  isActive,
  size,
  slideKey,
  onPlaying,
  onWaiting,
  onError,
  loop = true,
  onEnded,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const soundState = useSoundState();
  const [showPoster] = useState(() => createSignal(true));
  const callbacksRef = useRef({ onPlaying, onWaiting, onError, onEnded });
  callbacksRef.current = { onPlaying, onWaiting, onError, onEnded };

  useIsomorphicLayoutEffect(() => {
    if (!isActive || !containerRef.current) return;

    const video = shared.getVideo();
    const container = containerRef.current;
    const disposables = createDisposableList();

    showPoster.value = true;

    disposables.push(
      observeMediaLoading(video, {
        onReady: () => {
          callbacksRef.current.onPlaying?.();
        },
        onWaiting: () => {
          callbacksRef.current.onWaiting?.();
        },
        onPlaying: () => {
          showPoster.value = false;
        },
      }),
      observeDomEvent(video, 'error', () => {
        if (video.error) callbacksRef.current.onError?.();
      }),
      observeDomEvent(video, 'ended', () => {
        callbacksRef.current.onEnded?.();
      }),
    );

    // The element is shared by every slide, so each activation sets it.
    video.loop = loop;
    video.src = src;
    video.muted = soundState.muted.value;
    disposables.push(syncMutedToVideo(soundState, video));
    video.style.objectFit = 'contain';

    const savedPosition = shared.playbackPositions.get(slideKey);
    video.currentTime = savedPosition ?? 0;

    container.appendChild(video);
    playVideo(video).catch(() => {
      callbacksRef.current.onError?.();
    });

    disposables.push(() => {
      shared.playbackPositions.set(slideKey, video.currentTime);

      const frame = captureFrame(video);
      if (frame) {
        shared.capturedFrames.set(slideKey, frame);
      }

      if (video.parentNode === container) {
        container.removeChild(video);
      }
    });

    return disposables.dispose;
  }, [isActive, src, slideKey, loop]);

  return (
    <div
      ref={containerRef}
      className="rk-lightbox-video-container"
      style={{
        width: size[0],
        height: size[1],
      }}
    >
      <Observe signals={[showPoster]}>
        {() => {
          const posterSrc = shared.capturedFrames.get(slideKey) ?? poster;
          if (!posterSrc) return null;
          return (
            <img
              src={posterSrc}
              alt=""
              className={`rk-lightbox-video-poster ${!isActive || showPoster.value ? 'rk-visible' : ''}`}
            />
          );
        }}
      </Observe>
    </div>
  );
};

export default LightboxVideoSlide;
