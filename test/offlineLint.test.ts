/**
 * @jest-environment node
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { ESLint } from 'eslint';

const root = join(__dirname, '..');
// eslint-disable-next-line @typescript-eslint/no-require-imports -- load the real config without dynamic import()
const config = require('../eslint.config.js');
const newEslint = () => new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: config });

async function lintFixtureAs(fixture: string, asPath: string): Promise<{ ruleId: string | null; line: number }[]> {
  const eslint = newEslint();
  const code = readFileSync(join(__dirname, 'lint-fixtures', fixture), 'utf8');
  const [result] = await eslint.lintText(code, { filePath: join(root, asPath) });
  return (result?.messages ?? []).filter((m) => m.severity === 2).map((m) => ({ ruleId: m.ruleId, line: m.line }));
}

describe('offline lint rules', () => {
  jest.setTimeout(60_000);

  it('rejects fetch, XMLHttpRequest, WebSocket and globalThis.fetch in app code', async () => {
    const errors = await lintFixtureAs('usesNetwork.ts', 'src/notify/usesNetwork.ts');
    expect(errors).toEqual(
      expect.arrayContaining([
        { ruleId: 'no-restricted-globals', line: 3 },
        { ruleId: 'no-restricted-globals', line: 4 },
        { ruleId: 'no-restricted-globals', line: 5 },
        { ruleId: 'no-restricted-properties', line: 6 },
      ]),
    );
  });

  it('rejects a network library import', async () => {
    const eslint = newEslint();
    const [result] = await eslint.lintText("import axios from 'axios';\nexport default axios;\n", {
      filePath: join(root, 'app/usesAxios.ts'),
    });
    expect(result?.messages.map((m) => m.ruleId)).toContain('no-restricted-imports');
  });

  it('keeps src/core pure and time injected', async () => {
    const errors = await lintFixtureAs('pureCore.ts', 'src/core/sample.ts');
    expect(errors).toEqual(
      expect.arrayContaining([
        { ruleId: 'no-restricted-imports', line: 2 },
        { ruleId: 'no-restricted-syntax', line: 4 },
        { ruleId: 'no-restricted-syntax', line: 5 },
      ]),
    );
  });
});
