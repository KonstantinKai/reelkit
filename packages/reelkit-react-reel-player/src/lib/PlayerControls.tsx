import React from 'react';
import { Observe, useSoundState } from '@reelkit/react';
import { ReelPlayerIcon } from './icons';

/** Props for the {@link CloseButton} sub-component. */
export interface CloseButtonProps {
  /** CSS class name. Defaults to `"rk-reel-close-btn"`. */
  className?: string;

  /** Additional inline styles merged on top of the default button styles. */
  style?: React.CSSProperties;

  /**
   * Icon to draw instead of the default X. Falls back to the overlay's
   * `icons.close`, then to the default.
   */
  icon?: React.ReactNode;

  /** Callback fired when the button is clicked. */
  onClick: () => void;
}

/**
 * Reusable close button rendered as an absolutely-positioned circular icon
 * in the top-right corner. Intended for use inside `renderControls`.
 *
 * @example
 * ```tsx
 * <ReelPlayerOverlay
 *   renderControls={({ onClose }) => <CloseButton onClick={onClose} />}
 *   ...
 * />
 * ```
 */
export const CloseButton: React.FC<CloseButtonProps> = ({
  onClick,
  className = 'rk-reel-close-btn',
  style,
  icon,
}) => (
  <button
    onClick={onClick}
    className={`rk-reel-button ${className}`}
    style={style}
    aria-label="Close"
  >
    <ReelPlayerIcon name="close" icon={icon} />
  </button>
);

/** Props for the {@link SoundButton} sub-component. */
export interface SoundButtonProps {
  /**
   * When true, the button appears dimmed and click events are ignored.
   * Useful when the active slide contains an image instead of a video.
   * Defaults to `false`.
   */
  disabled?: boolean;

  /** CSS class name. Defaults to `"rk-reel-sound-btn"`. */
  className?: string;

  /** Additional inline styles merged on top of the default button styles. */
  style?: React.CSSProperties;

  /** Icon shown while sound plays. Defaults to the overlay's `icons.soundOn`, then the default. */
  soundOnIcon?: React.ReactNode;

  /** Icon shown while muted. Defaults to the overlay's `icons.soundOff`, then the default. */
  soundOffIcon?: React.ReactNode;
}

/**
 * Reusable mute/unmute toggle button rendered as an absolutely-positioned
 * circular icon in the bottom-right corner.
 *
 * Must be rendered inside a `SoundProvider` (automatically provided
 * by `ReelPlayerOverlay`). Reads mute state from `SoundState` context.
 *
 * The button is hidden when `SoundState.disabled` is `true` (i.e. the
 * active slide has no video content).
 *
 * @example
 * ```tsx
 * <ReelPlayerOverlay
 *   renderControls={({ onClose }) => (
 *     <>
 *       <CloseButton onClick={onClose} />
 *       <SoundButton />
 *     </>
 *   )}
 *   ...
 * />
 * ```
 */
export const SoundButton: React.FC<SoundButtonProps> = ({
  disabled = false,
  className = 'rk-reel-sound-btn',
  style,
  soundOnIcon,
  soundOffIcon,
}) => {
  const soundState = useSoundState();

  return (
    <Observe signals={[soundState.muted, soundState.disabled]}>
      {() => {
        if (soundState.disabled.value) return null;
        return (
          <button
            onClick={disabled ? undefined : soundState.toggle}
            className={`rk-reel-button ${className}`}
            style={style}
            aria-label={soundState.muted.value ? 'Unmute' : 'Mute'}
            aria-disabled={disabled}
          >
            {soundState.muted.value ? (
              <ReelPlayerIcon name="soundOff" icon={soundOffIcon} />
            ) : (
              <ReelPlayerIcon name="soundOn" icon={soundOnIcon} />
            )}
          </button>
        );
      }}
    </Observe>
  );
};

/** @internal Props for the default PlayerControls used by ReelPlayerOverlay. */
interface PlayerControlsProps {
  showSound?: boolean;
  soundDisabled?: boolean;
  onClose: () => void;
}

/**
 * Default player controls composing {@link CloseButton} and {@link SoundButton}.
 * Used internally by `ReelPlayerOverlay` when no `renderControls` is provided.
 * @internal
 */
const PlayerControls: React.FC<PlayerControlsProps> = ({
  onClose,
  showSound = false,
  soundDisabled = false,
}) => (
  <>
    <CloseButton onClick={onClose} />
    {showSound && <SoundButton disabled={soundDisabled} />}
  </>
);

export default PlayerControls;
