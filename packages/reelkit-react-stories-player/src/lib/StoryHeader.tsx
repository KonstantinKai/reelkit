import type { FC } from 'react';
import { formatTimeAgo, type AuthorInfo } from '@reelkit/stories-core';
import { StoriesIcon, type StoriesIcons } from './icons';
import './StoryHeader.css';

/** Props for the {@link StoryHeader} component. */
export interface StoryHeaderProps {
  /** Author information (avatar, name, verified status). */
  author: AuthorInfo;

  /** When the story was created. Used to display a relative time string. */
  createdAt?: string | Date;

  /** Whether the story is currently paused. Controls the pause/play icon. */
  isPaused?: boolean;

  /** Picks which sound icon is drawn; the header mutes nothing itself. */
  isMuted?: boolean;

  /** Whether the current story is a video (shows sound toggle). */
  isVideo?: boolean;

  /** Whether content is loading (shows spinner). */
  isLoading?: boolean;

  /** Whether content failed to load. Hides spinner when true. */
  isError?: boolean;

  /**
   * Whether the header is visible. When false, the header fades out.
   * @default true
   */
  visible?: boolean;

  /**
   * Icons for the header's buttons (`close`, `soundOn`, `soundOff`, `play`,
   * `pause`). Each wins over the overlay's `icons`; names left out fall back
   * to the overlay's, then to the defaults.
   */
  icons?: Pick<
    StoriesIcons,
    'close' | 'soundOn' | 'soundOff' | 'play' | 'pause'
  >;

  /** Required — the close button is always drawn, so it always needs a home. */
  onClose: () => void;

  /** Left out, the pause button is not drawn at all. */
  onTogglePause?: () => void;

  /** The sound button needs both this and `isVideo`; either missing hides it. */
  onToggleSound?: () => void;
}

/** Inline SVG for the verified badge (blue checkmark circle). */
const VerifiedBadge: FC = () => (
  <svg
    className="rk-stories-header-verified"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
  >
    <circle cx="12" cy="12" r="12" fill="#3897F0" />
    <path
      d="M9.5 12.5L11 14L15 10"
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Default header for a stories player slide.
 *
 * Renders the author avatar, name, optional verified badge, relative
 * timestamp, and a close button. Supports an opacity transition for
 * show/hide (e.g. when paused with `hideUIOnPause`).
 */
export const StoryHeader: FC<StoryHeaderProps> = ({
  author,
  createdAt,
  onClose,
  isPaused,
  onTogglePause,
  isMuted,
  onToggleSound,
  isVideo,
  isLoading,
  isError,
  visible = true,
  icons,
}) => (
  <div
    className={`rk-stories-header ${visible ? '' : 'rk-stories-header--hidden'}`}
  >
    <img
      className="rk-stories-header-avatar"
      src={author.avatar}
      alt={author.name}
    />
    <span className="rk-stories-header-name">{author.name}</span>
    {author.verified && <VerifiedBadge />}
    {createdAt && (
      <span className="rk-stories-header-time">{formatTimeAgo(createdAt)}</span>
    )}
    <div className="rk-stories-header-actions">
      {isLoading && !isError && <div className="rk-stories-header-spinner" />}
      {isVideo && onToggleSound && (
        <button
          className="rk-stories-header-btn"
          onClick={onToggleSound}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? (
            <StoriesIcon name="soundOff" icon={icons?.soundOff} />
          ) : (
            <StoriesIcon name="soundOn" icon={icons?.soundOn} />
          )}
        </button>
      )}
      {onTogglePause && (
        <button
          className="rk-stories-header-btn rk-stories-header-btn--desktop"
          onClick={onTogglePause}
          aria-label={isPaused ? 'Play' : 'Pause'}
        >
          {isPaused ? (
            <StoriesIcon name="play" icon={icons?.play} />
          ) : (
            <StoriesIcon name="pause" icon={icons?.pause} />
          )}
        </button>
      )}
      <button
        className="rk-stories-header-btn"
        onClick={onClose}
        aria-label="Close"
      >
        <StoriesIcon name="close" icon={icons?.close} />
      </button>
    </div>
  </div>
);
