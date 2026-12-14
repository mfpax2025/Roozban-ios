/**
 * @jest-environment node
 */
import { readdirSync } from 'fs';
import { join } from 'path';

// Expo Router bundles every file under app/ as a route, so a test there breaks the iOS bundle.
function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

it('keeps test files out of app/ (put screen tests in test/app/)', () => {
  const tests = filesUnder(join(__dirname, '..', 'app')).filter((file) => /\.test\.[jt]sx?$/.test(file));
  expect(tests).toEqual([]);
});
