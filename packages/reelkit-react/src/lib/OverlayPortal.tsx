import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Where an overlay renders: an element, or a function that returns one when
 * the overlay opens. Use the function form for a ref, which is still `null`
 * during the first render. `null`, or a function that returns `null`, means
 * `document.body`.
 */
export type PortalContainer = Element | (() => Element | null) | null;

/** Props of {@link OverlayPortal}. */
export interface OverlayPortalProps {
  /**
   * Element to render into. An element that is not in the document falls
   * back to `document.body` with a console warning.
   *
   * @default document.body
   */
  container?: PortalContainer;

  /** The overlay. It mounts only once the container is known. */
  children: ReactNode;
}

const warnTargetNotFound = (): void =>
  console.warn(
    '[reelkit] The portal target was not found, so the overlay renders into ' +
      'document.body. Pass an element that is in the document.',
  );

/**
 * Portals a custom overlay the way the ReelKit overlays portal theirs: into
 * `document.body`, or into a themed wrapper so the overlay inherits its font
 * and theme variables. Unlike a bare `createPortal`, it accepts a function
 * that reads a ref, and it mounts the children only once the container is
 * known, so their mount effects (focus, measuring) already see the overlay
 * in its final place.
 *
 * @example
 * ```tsx
 * <OverlayPortal container={() => themeRef.current}>
 *   <MyDialog />
 * </OverlayPortal>
 * ```
 */
export const OverlayPortal = ({
  container,
  children,
}: OverlayPortalProps): ReactNode => {
  const [resolved, setResolved] = useState<Element | null>(null);

  // A function usually reads a ref, which is attached during the commit, so
  // it is called from an effect rather than during render.
  useLayoutEffect(() => {
    if (typeof container !== 'function') return;
    const element = container();
    if (element) setResolved(element);
  }, [container]);

  // A wrapper that mounts in the same commit as the overlay, around it,
  // attaches its ref only after the overlay's layout effects have run.
  useEffect(() => {
    if (typeof container !== 'function') return;
    setResolved(container() ?? document.body);
  }, [container]);

  const candidate =
    typeof container === 'function' ? resolved : (container ?? document.body);
  const detached = candidate && !candidate.isConnected ? candidate : null;

  useEffect(() => {
    if (detached) warnTargetNotFound();
  }, [detached]);

  if (!candidate) return null;
  return createPortal(children, detached ? document.body : candidate);
};
