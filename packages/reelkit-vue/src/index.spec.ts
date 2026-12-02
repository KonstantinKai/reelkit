import { describe, it, expect } from 'vitest';
import * as core from '@reelkit/core';
import * as binding from './index';

// Overlay packages import core helpers through this package, never from
// `@reelkit/core` directly, so a missing re-export only surfaces in them.
describe('core re-exports', () => {
  it('re-exports playVideo from core', () => {
    expect(binding.playVideo).toBe(core.playVideo);
  });
});
