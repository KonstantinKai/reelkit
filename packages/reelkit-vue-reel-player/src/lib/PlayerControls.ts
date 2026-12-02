import {
  defineComponent,
  h,
  type CSSProperties,
  type ExtractPropTypes,
  type PropType,
} from 'vue';
import { toVueRef, useSoundState } from '@reelkit/vue';
import { iconProp, iconsProp, useReelPlayerIcon } from './icons';

/** Props accepted by the {@link CloseButton} component. */
const closeButtonProps = {
  /**
   * CSS class name.
   *
   * @default 'rk-reel-close-btn'
   */
  className: { type: String, default: 'rk-reel-close-btn' },

  /** Additional inline styles merged on top of the default button styles. */
  style: {
    type: Object as PropType<CSSProperties>,
    default: () => ({}),
  },

  /**
   * Icon component to draw instead of the default X. Falls back to the
   * overlay's `icons.close`, then to the default.
   */
  icon: iconProp,

  /** Click handler. */
  onClick: {
    type: Function as PropType<() => void>,
    required: true as const,
  },
};

/** Public props interface for the {@link CloseButton} component. */
export type CloseButtonProps = ExtractPropTypes<typeof closeButtonProps>;

/**
 * Reusable close button rendered as an absolutely-positioned circular icon
 * in the top-right corner. Intended for use inside the `controls` slot.
 */
export const CloseButton = defineComponent({
  name: 'RkCloseButton',
  props: closeButtonProps,
  setup(props) {
    const icon = useReelPlayerIcon();
    return () =>
      h(
        'button',
        {
          onClick: () => props.onClick(),
          class: ['rk-reel-button', props.className],
          style: props.style,
          'aria-label': 'Close',
        },
        [icon('close', props.icon)],
      );
  },
});

/** Props accepted by the {@link SoundButton} component. */
const soundButtonProps = {
  /**
   * Render the button dimmed and ignore clicks. Useful when the active
   * slide carries an image inside a multi-media carousel.
   *
   * @default false
   */
  disabled: { type: Boolean, default: false },

  /**
   * CSS class name.
   *
   * @default 'rk-reel-sound-btn'
   */
  className: { type: String, default: 'rk-reel-sound-btn' },

  /** Additional inline styles merged on top of the default button styles. */
  style: {
    type: Object as PropType<CSSProperties>,
    default: () => ({}),
  },

  /** Icon shown while sound plays. Defaults to the overlay's `icons.soundOn`, then the default. */
  soundOnIcon: iconProp,

  /** Icon shown while muted. Defaults to the overlay's `icons.soundOff`, then the default. */
  soundOffIcon: iconProp,
};

/** Public props interface for the {@link SoundButton} component. */
export type SoundButtonProps = ExtractPropTypes<typeof soundButtonProps>;

/**
 * Reusable mute/unmute toggle button rendered as an absolutely-positioned
 * circular icon in the bottom-right corner.
 *
 * Must be rendered inside a `SoundProvider` (automatically provided by
 * `ReelPlayerOverlay`). Reads mute state from `SoundController` context.
 *
 * Hidden when `SoundController.disabled` is `true`.
 */
export const SoundButton = defineComponent({
  name: 'RkSoundButton',
  props: soundButtonProps,
  setup(props) {
    const soundState = useSoundState();
    const muted = toVueRef(soundState.muted);
    const disabled = toVueRef(soundState.disabled);
    const icon = useReelPlayerIcon();

    return () => {
      if (disabled.value) return null;
      return h(
        'button',
        {
          onClick: props.disabled ? undefined : soundState.toggle,
          class: ['rk-reel-button', props.className],
          style: props.style,
          'aria-label': muted.value ? 'Unmute' : 'Mute',
          'aria-disabled': props.disabled,
        },
        [
          muted.value
            ? icon('soundOff', props.soundOffIcon)
            : icon('soundOn', props.soundOnIcon),
        ],
      );
    };
  },
});

/** Props accepted by the default {@link PlayerControls} composer. */
const playerControlsProps = {
  /**
   * Show the {@link SoundButton}.
   *
   * @default false
   */
  showSound: { type: Boolean, default: false },

  /**
   * Render the {@link SoundButton} dimmed and non-interactive.
   *
   * @default false
   */
  soundDisabled: { type: Boolean, default: false },

  /**
   * Icons for the close and sound buttons (`close`, `soundOn`, `soundOff`).
   * Each wins over the overlay's `icons`; names left out fall back to the
   * overlay's, then to the defaults.
   */
  icons: iconsProp,

  /** Click handler for the {@link CloseButton}. */
  onClose: {
    type: Function as PropType<() => void>,
    required: true as const,
  },
};

/** Public props interface for the default {@link PlayerControls} composer. */
export type PlayerControlsProps = ExtractPropTypes<typeof playerControlsProps>;

/**
 * Default player controls composing {@link CloseButton} and
 * {@link SoundButton}. Used internally by `ReelPlayerOverlay` when no
 * `controls` slot is provided.
 */
export const PlayerControls = defineComponent({
  name: 'RkPlayerControls',
  props: playerControlsProps,
  setup(props) {
    return () => {
      const children = [
        h(CloseButton, {
          icon: props.icons?.close,
          onClick: () => props.onClose(),
        }),
      ];
      if (props.showSound) {
        children.push(
          h(SoundButton, {
            disabled: props.soundDisabled,
            soundOnIcon: props.icons?.soundOn,
            soundOffIcon: props.icons?.soundOff,
          }),
        );
      }
      return children;
    };
  },
});

export default PlayerControls;
