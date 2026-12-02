import { defineComponent, h, type ExtractPropTypes, type PropType } from 'vue';

/** Props accepted by the {@link OverlayIcon} component. */
const overlayIconProps = {
  /**
   * Path data of the glyph to draw: one of the `kIcon*` exports, or any list
   * of `d` strings drawn on a 24 by 24 view box.
   */
  glyph: {
    type: Array as unknown as PropType<readonly string[]>,
    required: true as const,
  },

  /** Width and height of the icon, in pixels. */
  size: { type: Number, required: true as const },

  /**
   * Stroke width on the 24 by 24 view box.
   *
   * @default 2
   */
  strokeWidth: { type: Number, default: 2 },
};

/** Public props interface for the {@link OverlayIcon} component. */
export type OverlayIconProps = ExtractPropTypes<typeof overlayIconProps>;

/**
 * Draws one of the default overlay icons as an inline `<svg>` that takes its
 * colour from `currentColor`. The overlay packages use it for their buttons;
 * a custom overlay can use it to match their look.
 *
 * The icon is decorative (`aria-hidden`), so give the surrounding button its
 * own `aria-label`.
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { OverlayIcon, kIconX } from '@reelkit/vue';
 * </script>
 *
 * <template>
 *   <button aria-label="Close" @click="close">
 *     <OverlayIcon :glyph="kIconX" :size="24" />
 *   </button>
 * </template>
 * ```
 */
export const OverlayIcon = defineComponent({
  name: 'OverlayIcon',
  props: overlayIconProps,
  setup(props) {
    return () =>
      h(
        'svg',
        {
          width: props.size,
          height: props.size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': props.strokeWidth,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        props.glyph.map((d) => h('path', { key: d, d })),
      );
  },
});
