import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import results from '../ai/results.json' with { type: 'json' };

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const filesOf = (folder: string, end: string) =>
  readdirSync(join(ROOT, folder), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith(end))
    .map((name) => join(folder, name));

const documents = [
  ...readdirSync(ROOT).filter((name) => name.endsWith('.md')),
  ...filesOf('docs', '.md'),
  ...filesOf('exercises', '.md'),
];
const tests = ['server/test', 'ai/src', 'web/e2e'].flatMap((folder) => filesOf(folder, '.ts'));
const allTests = tests.map(read).join('\n');

describe.each(documents)('%s', (path) => {
  it('has no broken links', () => {
    const links = [...read(path).matchAll(/\]\((?!https?:)([^)#]+)/g)].map(([, link]) => link!);
    const broken = links.filter((link) => !existsSync(resolve(ROOT, dirname(path), link)));
    expect(broken).toEqual([]);
  });
});

it('proves every user story with a test that exists', () => {
  const stories = read('docs/product/user-stories.md').split(/^## /m).slice(1);
  for (const story of stories) {
    const proofs = [...story.matchAll(/Proof: `(.+)`/g)].map(([, proof]) => proof!);
    expect(proofs, story).not.toEqual([]);
    for (const proof of proofs) expect(allTests).toContain(proof);
  }
});

it('proves the threats with tests that exist', () => {
  const rows = read('docs/quality/threat-model.md').matchAll(/`([^`]+)`\s*\|$/gm);
  for (const [, proof] of rows) expect(allTests).toContain(proof);
});

it('tells the measured numbers of the AI', () => {
  const card = read('docs/ai/model-card.md');
  for (const { minimum, found, copies, falseAlarms, honestPairs } of [
    results.meaning,
    results.words,
  ]) {
    const row = new RegExp(
      `${minimum * 100}% +\\| ${found} of ${copies} +\\| ${falseAlarms} of ${honestPairs}`,
    );
    expect(card).toMatch(row);
  }
});
