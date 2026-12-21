import { expect, test } from 'vitest';

// Throwaway: proves a failing check blocks the merge. Never merge this.
test('fails on purpose', () => {
  expect(1).toBe(2);
});
