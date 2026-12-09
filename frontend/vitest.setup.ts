import { beforeEach, vi } from 'vitest';

// Zero-network suites (Step 7c): any fetch in a test is a bug.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => {
      throw new Error('Unexpected network call in test');
    }),
  );
});
