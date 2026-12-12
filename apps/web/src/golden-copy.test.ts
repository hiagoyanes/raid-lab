import { it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
it.each([5000, 5001])('clipboard boundary %i', async (length) => {
  const writeText = vi.fn(),
    addEventListener = vi.fn();
  runInNewContext(readFileSync('apps/web/public/copy-string.js', 'utf8'), {
    document: { addEventListener, getElementById: () => null, dispatchEvent: vi.fn() },
    navigator: { clipboard: { writeText } },
    CustomEvent,
  });
  await addEventListener.mock.calls[0][1]({
    target: { closest: () => ({ dataset: { copyText: 'x'.repeat(length) } }) },
  });
  expect(writeText).toHaveBeenCalledTimes(length === 5000 ? 1 : 0);
});
