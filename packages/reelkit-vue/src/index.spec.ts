import { describe, it, expect } from 'vitest';
import * as core from '@reelkit/core';
import * as binding from './index';

// Overlay packages import core helpers through this package, never from
// `@reelkit/core` directly, so a missing re-export only surfaces in them.
describe('core re-exports', () => {
  it('re-exports playVideo from core', () => {
    expect(binding.playVideo).toBe(core.playVideo);
  });

  it('re-exports every default icon glyph from core', () => {
    const glyphs = Object.keys(core).filter((name) => name.startsWith('kIcon'));
    expect(glyphs.length).toBeGreaterThan(0);
    for (const name of glyphs) {
      expect(binding[name as keyof typeof binding], name).toBe(
        core[name as keyof typeof core],
      );
    }
  });
});
