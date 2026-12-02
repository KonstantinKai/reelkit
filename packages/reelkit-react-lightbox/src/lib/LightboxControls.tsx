import React from 'react';
import { LightboxIcon } from './icons';

/**
 * Props for the {@link CloseButton} sub-component.
 */
export interface CloseButtonProps {
  /** Optional CSS class. Defaults to `"rk-lightbox-close"`. */
  className?: string;

  /** Optional inline styles. */
  style?: React.CSSProperties;

  /**
   * Icon to draw instead of the default X. Falls back to the overlay's
   * `icons.close`, then to the default.
   */
  icon?: React.ReactNode;

  /** Callback to close the lightbox. */
  onClick: () => void;
}

/**
 * Close button sub-component. Renders the default X button used in the
 * lightbox header. Import and compose in a custom `renderControls` callback.
 *
 * @example
 * ```tsx
 * import { CloseButton } from '@reelkit/react-lightbox';
 *
 * <LightboxOverlay
 *   renderControls={({ onClose }) => (
 *     <CloseButton onClick={onClose} />
 *   )}
 * />
 * ```
 */
export const CloseButton: React.FC<CloseButtonProps> = ({
  onClick,
  className = 'rk-lightbox-close',
  style,
  icon,
}) => (
  <button
    className={className}
    onClick={onClick}
    title="Close (Esc)"
    style={style}
  >
    <LightboxIcon name="close" icon={icon} />
  </button>
);

/**
 * Props for the {@link Counter} sub-component.
 */
export interface CounterProps {
  /** Zero-based index of the current slide. */
  currentIndex: number;

  /** Total number of images. */
  count: number;

  /** Optional CSS class. Defaults to `"rk-lightbox-counter"`. */
  className?: string;

  /** Optional inline styles. */
  style?: React.CSSProperties;
}

/**
 * Image counter sub-component. Displays "1 / 3" style counter.
 * Import and compose in a custom `renderControls` callback.
 */
export const Counter: React.FC<CounterProps> = ({
  currentIndex,
  count,
  className = 'rk-lightbox-counter',
  style,
}) => (
  <span className={className} style={style}>
    {currentIndex + 1} / {count}
  </span>
);

/**
 * Props for the {@link FullscreenButton} sub-component.
 */
export interface FullscreenButtonProps {
  /** Whether the lightbox is currently in fullscreen mode. */
  isFullscreen: boolean;

  /** Optional CSS class. Defaults to `"rk-lightbox-btn"`. */
  className?: string;

  /** Optional inline styles. */
  style?: React.CSSProperties;

  /** Icon shown while not in fullscreen. Defaults to the overlay's `icons.fullscreenEnter`, then the default. */
  enterIcon?: React.ReactNode;

  /** Icon shown while in fullscreen. Defaults to the overlay's `icons.fullscreenExit`, then the default. */
  exitIcon?: React.ReactNode;

  /** Toggle fullscreen mode. */
  onToggle: () => void;
}

/**
 * Fullscreen toggle sub-component. Renders Maximize or Minimize icon
 * based on the current fullscreen state. Import and compose in a custom
 * `renderControls` callback.
 */
export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  isFullscreen,
  onToggle,
  className = 'rk-lightbox-btn',
  style,
  enterIcon,
  exitIcon,
}) => (
  <button
    className={className}
    onClick={onToggle}
    title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
    style={style}
  >
    {isFullscreen ? (
      <LightboxIcon name="fullscreenExit" icon={exitIcon} />
    ) : (
      <LightboxIcon name="fullscreenEnter" icon={enterIcon} />
    )}
  </button>
);

/**
 * Props for the {@link SoundButton} sub-component.
 */
export interface SoundButtonProps {
  /** Whether audio is currently muted. */
  isMuted: boolean;

  /** Optional CSS class. Defaults to `"rk-lightbox-btn"`. */
  className?: string;

  /** Optional inline styles. */
  style?: React.CSSProperties;

  /** Icon shown while sound plays. Defaults to the overlay's `icons.soundOn`, then the default. */
  soundOnIcon?: React.ReactNode;

  /** Icon shown while muted. Defaults to the overlay's `icons.soundOff`, then the default. */
  soundOffIcon?: React.ReactNode;

  /** Callback to toggle the muted state. */
  onToggle: () => void;
}

/**
 * Sound/mute toggle sub-component. Renders Volume2 (unmuted) or VolumeX
 * (muted) icon. Import and compose in a custom `renderControls` callback
 * when using video slides.
 *
 * @example
 * ```tsx
 * import { SoundButton, useVideoSlideRenderer } from '@reelkit/react-lightbox';
 *
 * const { isMuted, onToggleMute } = useVideoSlideRenderer(items);
 * <SoundButton isMuted={isMuted} onToggle={onToggleMute} />
 * ```
 */
export const SoundButton: React.FC<SoundButtonProps> = ({
  isMuted,
  onToggle,
  className = 'rk-lightbox-btn',
  style,
  soundOnIcon,
  soundOffIcon,
}) => (
  <button
    className={className}
    onClick={onToggle}
    title={isMuted ? 'Unmute' : 'Mute'}
    style={style}
  >
    {isMuted ? (
      <LightboxIcon name="soundOff" icon={soundOffIcon} />
    ) : (
      <LightboxIcon name="soundOn" icon={soundOnIcon} />
    )}
  </button>
);

/**
 * Props for the slideshow toggle. In a custom `renderControls`, render it only
 * when `onToggleAutoAdvance` is present and pass `isAutoAdvancing` through.
 */
export interface PlayPauseButtonProps {
  /** Whether the slideshow is running. Shows Pause when it is, Play when not. */
  isPlaying: boolean;

  /** Optional CSS class. Defaults to `"rk-lightbox-btn rk-lightbox-play-pause"`. */
  className?: string;

  /** Optional inline styles. */
  style?: React.CSSProperties;

  /** Icon shown while the slideshow is stopped. Defaults to the overlay's `icons.play`, then the default. */
  playIcon?: React.ReactNode;

  /** Icon shown while the slideshow runs. Defaults to the overlay's `icons.pause`, then the default. */
  pauseIcon?: React.ReactNode;

  /** Switch the slideshow on or off. */
  onToggle: () => void;
}

/**
 * Slideshow play/pause toggle. The default controls show it when
 * `autoAdvance` is on; in a custom `renderControls`, render it when
 * `onToggleAutoAdvance` is present.
 *
 * @example
 * ```tsx
 * renderControls={({ isAutoAdvancing, onToggleAutoAdvance }) =>
 *   onToggleAutoAdvance && (
 *     <PlayPauseButton
 *       isPlaying={isAutoAdvancing}
 *       onToggle={onToggleAutoAdvance}
 *     />
 *   )
 * }
 * ```
 */
export const PlayPauseButton: React.FC<PlayPauseButtonProps> = ({
  isPlaying,
  onToggle,
  className = 'rk-lightbox-btn rk-lightbox-play-pause',
  style,
  playIcon,
  pauseIcon,
}) => (
  <button
    className={className}
    onClick={onToggle}
    title={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
    aria-pressed={isPlaying}
    style={style}
  >
    {isPlaying ? (
      <LightboxIcon name="pause" icon={pauseIcon} />
    ) : (
      <LightboxIcon name="play" icon={playIcon} />
    )}
  </button>
);

/**
 * Props for the download button. In a custom `renderControls`, render it only
 * when `onDownload` is present and pass `isDownloading` through.
 */
export interface DownloadButtonProps {
  /** Whether a download is in progress. The button is disabled meanwhile. */
  isDownloading: boolean;

  /** Optional CSS class. Defaults to `"rk-lightbox-btn rk-lightbox-download"`. */
  className?: string;

  /** Optional inline styles. */
  style?: React.CSSProperties;

  /**
   * Icon to draw instead of the default download arrow. Falls back to the
   * overlay's `icons.download`, then to the default.
   */
  icon?: React.ReactNode;

  /** Start downloading the active item. */
  onClick: () => void;
}

/**
 * Download button for the active item. The default controls show it when
 * `showDownload` is on; in a custom `renderControls`, render it when
 * `onDownload` is present.
 */
export const DownloadButton: React.FC<DownloadButtonProps> = ({
  isDownloading,
  onClick,
  className = 'rk-lightbox-btn rk-lightbox-download',
  style,
  icon,
}) => (
  <button
    className={className}
    onClick={onClick}
    title="Download"
    disabled={isDownloading}
    aria-busy={isDownloading}
    style={style}
  >
    <LightboxIcon name="download" icon={icon} />
  </button>
);

/** @internal */
interface LightboxControlsProps {
  currentIndex: number;
  count: number;
  isFullscreen: boolean;
  isAutoAdvancing: boolean;
  isDownloading: boolean;
  onClose: () => void;
  onToggleFullscreen: () => void;
  onToggleAutoAdvance?: () => void;
  onDownload?: () => void;
}

/**
 * Default lightbox controls. Composes Counter, FullscreenButton, the
 * slideshow and download buttons when they are switched on, and CloseButton.
 * Used internally when no `renderControls` is provided.
 * @internal
 */
const LightboxControls: React.FC<LightboxControlsProps> = ({
  onClose,
  currentIndex,
  count,
  isFullscreen,
  onToggleFullscreen,
  isAutoAdvancing,
  onToggleAutoAdvance,
  isDownloading,
  onDownload,
}) => (
  <>
    <div className="rk-lightbox-controls-left">
      <Counter currentIndex={currentIndex} count={count} />
      <FullscreenButton
        isFullscreen={isFullscreen}
        onToggle={onToggleFullscreen}
      />
      {onToggleAutoAdvance && (
        <PlayPauseButton
          isPlaying={isAutoAdvancing}
          onToggle={onToggleAutoAdvance}
        />
      )}
      {onDownload && (
        <DownloadButton isDownloading={isDownloading} onClick={onDownload} />
      )}
    </div>
    <CloseButton onClick={onClose} />
  </>
);

export default LightboxControls;
