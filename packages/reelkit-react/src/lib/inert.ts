import { version } from 'react';

/**
 * Picks the `inert` attribute value for the running React version.
 *
 * React 18 does not know `inert` and passes a string through, so `''` renders
 * `inert=""`, while `true` is dropped with a warning. React 19 treats `inert`
 * as a boolean, so `true` renders `inert=""`, while `''` warns and reads as
 * false, which leaves off-screen slides focusable. The experimental channel
 * reports `0.0.0-experimental-…` and follows the newest semantics. Anything
 * unreadable gets the React 18 value.
 *
 * @internal
 */
export const inertValue = (reactVersion: string): true | '' => {
  if (reactVersion.startsWith('0.0.0-experimental')) return true;
  const major = Number.parseInt(reactVersion, 10);
  return Number.isFinite(major) && major >= 19 ? true : '';
};

/**
 * Props that make an element inert under the React version this module runs
 * on. Spread on an element; typed loosely because `@types/react` 18 has no
 * `inert` prop.
 *
 * @internal
 */
export const kInertProps: Record<string, unknown> = {
  inert: inertValue(version),
};
