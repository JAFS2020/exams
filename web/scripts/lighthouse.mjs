/** Stops the publication when the page loses speed or accessibility. */
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MINIMUM = 90;
const REPORT = 'test-results/lighthouse.json';
const URL = 'http://localhost:4711/exams/';

const server = spawn('npx', ['sirv', 'dist', '--port', '4711', '--quiet'], {
  stdio: 'ignore',
  detached: true,
});
try {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  execFileSync(
    'npx',
    [
      'lighthouse',
      URL,
      '--quiet',
      '--output=json',
      `--output-path=${REPORT}`,
      '--chrome-flags=--headless=new --no-sandbox',
    ],
    { stdio: 'inherit' },
  );
} finally {
  process.kill(-server.pid);
}

const { categories } = JSON.parse(readFileSync(REPORT, 'utf8'));
const scores = Object.values(categories).map(({ title, score }) => [
  title,
  Math.round(score * 100),
]);
console.table(Object.fromEntries(scores));
if (scores.some(([, score]) => score < MINIMUM)) {
  console.error(`Every score has to reach ${MINIMUM}.`);
  process.exitCode = 1;
}
