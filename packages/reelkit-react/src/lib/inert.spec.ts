import { describe, it, expect } from 'vitest';
import { inertValue } from './inert';

describe('inertValue', () => {
  it('passes an empty string to React 18, which forwards unknown attributes as strings', () => {
    expect(inertValue('18.3.1')).toBe('');
    expect(inertValue('18.0.0')).toBe('');
  });

  it('passes true to React 19 and later, which reads inert as a boolean', () => {
    expect(inertValue('19.0.0')).toBe(true);
    expect(inertValue('19.2.1')).toBe(true);
    expect(inertValue('20.0.0')).toBe(true);
  });

  it('reads the major version of release candidates and canaries', () => {
    expect(inertValue('19.0.0-rc-66855b96-20241106')).toBe(true);
    expect(inertValue('19.1.0-canary-ef8b6fa2-20250115')).toBe(true);
    expect(inertValue('18.3.0-canary-a870b2d54-20240314')).toBe('');
  });

  it('treats the experimental channel as the newest React', () => {
    expect(inertValue('0.0.0-experimental-ef8b6fa2-20250115')).toBe(true);
  });

  it('falls back to the React 18 value for a version it cannot read', () => {
    expect(inertValue('')).toBe('');
    expect(inertValue('next')).toBe('');
  });
});
