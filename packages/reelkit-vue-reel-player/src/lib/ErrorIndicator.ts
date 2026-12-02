import { defineComponent, h, type ExtractPropTypes } from 'vue';
import { iconProp, useReelPlayerIcon } from './icons';

/** Props accepted by the {@link ErrorIndicator} component. */
const errorIndicatorProps = {
  /**
   * Icon component to draw instead of the default broken-image icon. Falls
   * back to the overlay's `icons.error`, then to the default.
   */
  icon: iconProp,
};

/** Public props interface for the {@link ErrorIndicator} component. */
export type ErrorIndicatorProps = ExtractPropTypes<typeof errorIndicatorProps>;

/**
 * Default error indicator shown when a slide's media fails to load.
 */
export const ErrorIndicator = defineComponent({
  name: 'RkErrorIndicator',
  props: errorIndicatorProps,
  setup(props) {
    const icon = useReelPlayerIcon();
    return () =>
      h(
        'div',
        {
          class: 'rk-reel-media-error',
          role: 'img',
          'aria-label': 'Content unavailable',
        },
        [
          icon('error', props.icon),
          h(
            'span',
            { class: 'rk-reel-media-error-text' },
            'Content unavailable',
          ),
        ],
      );
  },
});

export default ErrorIndicator;
