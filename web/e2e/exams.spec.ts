import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import data from '../../ai/answers.json' with { type: 'json' };

const problems = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page, baseURL }) => {
  const found: string[] = [];
  problems.set(page, found);
  page.on('pageerror', (error) => found.push(error.message));
  page.on('console', (message) => message.type() === 'error' && found.push(message.text()));
  page.on('request', (request) => {
    const { origin, protocol } = new URL(request.url());
    if (protocol.startsWith('http') && origin !== new URL(baseURL!).origin)
      found.push(`Outside: ${request.url()}`);
  });
  await page.goto('./');
});
test.afterEach(({ page }) => expect(problems.get(page)).toEqual([]));

const region = (page: Page, name: string | RegExp) => page.getByRole('region', { name });
const fool = (page: Page) => region(page, 'Fool the AI');
const verdict = (page: Page) => fool(page).getByRole('status');
const turnOn = async (page: Page) => {
  await page.getByRole('button', { name: 'Turn on the AI', exact: true }).click();
  await expect(verdict(page)).not.toHaveText('', { timeout: 60_000 });
};
const ring = async (page: Page) => {
  const section = region(page, /One bell/);
  await section.getByRole('button', { name: 'Ring the bell' }).click();
  await expect(section.getByRole('button', { name: 'Ringing...' })).toBeVisible();
  await expect(section.getByRole('status')).toContainText(
    '600 exams in, 0 lost, 0 repeated. 2,400 requests',
    { timeout: 60_000 },
  );
};

test('nothing heavy is downloaded before the visitor asks', async ({ page }) => {
  await page.waitForLoadState('networkidle');
  const files = await page.evaluate(() =>
    performance.getEntriesByType('resource').map(({ name }) => name),
  );
  expect(files.filter((name) => /wasm|onnx|\.data|worker/.test(name))).toEqual([]);
});

test('the AI notices a copy with other words that counting words does not see', async ({
  page,
}) => {
  await turnOn(page);
  await expect(verdict(page)).toContainText('Caught');
  await expect(fool(page).locator('.gauge .over')).toHaveCount(1);
});

test('an honest answer passes', async ({ page }) => {
  await turnOn(page);
  for (let turn = 0; turn < 3; turn++) {
    await fool(page).getByRole('button', { name: 'Copy with other words' }).click();
    await expect(verdict(page)).toContainText('Caught');
    await fool(page).getByRole('button', { name: 'Write an honest one' }).click();
    await expect(verdict(page)).toContainText('It passes');
  }
  await page.getByLabel('You write').fill('No idea');
  await expect(verdict(page)).toContainText('Write a little more');
});

test('a model that does not arrive can be tried again', async ({ page }) => {
  await page.route('**/*.onnx', (route) => route.fulfill({ status: 404, body: '' }));
  await page.getByRole('button', { name: 'Turn on the AI', exact: true }).click();
  await expect(page.getByText('The model did not arrive')).toBeVisible();
  await page.unroute('**/*.onnx');
  problems.set(page, []);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(verdict(page)).toContainText('Caught', { timeout: 60_000 });
});

test('the teacher decides every case', async ({ page }) => {
  await turnOn(page);
  const desk = region(page, 'Now you are the teacher.');
  await desk.getByRole('button', { name: 'Read the exams' }).click();
  await expect(desk).toContainText('to decide', { timeout: 60_000 });
  const total = Number(/(\d+) to decide/.exec(await desk.innerText())![1]);
  const copies = data.questions.filter(({ set }) => set === 'test').slice(0, 3);
  expect(total).toBeGreaterThanOrEqual(copies.flatMap((question) => question.copies).length);
  for (let left = total; left > 0; left--) {
    await expect(desk).toContainText(left === 1 ? 'Last one' : `${left} to decide`);
    await desk.getByRole('button', { name: left % 2 ? 'They copied' : 'They are fine' }).click();
  }
  await expect(desk).toContainText(`You decided ${total} cases`);
});

test('600 students hand in at once, again and again', async ({ page }) => {
  for (let times = 0; times < 3; times++) await ring(page);
});

test('the answer returns after the power is cut, also with the bell in the middle', async ({
  page,
}) => {
  const exam = region(page, /pull the cable/);
  const answer = exam.getByLabel('Why is the sky blue?');
  await answer.fill('Blue light');
  await expect(exam).toContainText('Saved.');
  await answer.fill('Blue light scatters more');
  await expect(exam).toContainText('Saving...');
  await expect(exam).toContainText('Saved.');
  await ring(page);
  for (let cuts = 0; cuts < 3; cuts++) {
    await exam.getByRole('button', { name: 'Pull the cable' }).click();
    await expect(answer).toHaveCount(0);
    await exam.getByRole('button', { name: 'Plug it in again' }).click();
    await expect(answer).toHaveValue('Blue light scatters more');
  }
  await answer.fill('Blue light scatters more than red');
  await expect(exam).toContainText('Saved.');
});

test('it works after the browser translates the page', async ({ page }) => {
  const translate = () =>
    page.evaluate(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      while (walker.nextNode()) {
        const text = walker.currentNode as Text;
        const isKept = text.parentElement?.closest('[translate=no], script, style, textarea');
        if (text.data.trim() && !isKept) texts.push(text);
      }
      for (const text of texts) {
        const font = document.createElement('font');
        font.textContent = text.data;
        text.replaceWith(font);
      }
    });
  await translate();
  await turnOn(page);
  await expect(verdict(page)).toContainText('Caught');
  await translate();
  await fool(page).getByRole('button', { name: 'Write an honest one' }).click();
  await expect(verdict(page)).toContainText('It passes');
  const desk = region(page, 'Now you are the teacher.');
  await desk.getByRole('button', { name: 'Read the exams' }).click();
  await expect(desk).toContainText('to decide', { timeout: 60_000 });
  await translate();
  await desk.getByRole('button', { name: 'They copied' }).click();
  await expect(desk).toContainText('9 to decide');
  await ring(page);
  await translate();
  await ring(page);
});

test('meets WCAG 2.2 AA and fits, before and after using it', async ({ page }, info) => {
  const check = async (moment: string) => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    expect(
      violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target)}`),
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.screenshot({
      path: `test-results/look/${info.project.name}-${moment}.png`,
      fullPage: true,
    });
  };
  await check('before');
  await turnOn(page);
  await expect(verdict(page)).toContainText('Caught');
  await page.getByRole('button', { name: 'Read the exams' }).click();
  await expect(page.getByText('to decide')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(500);
  await check('after');
});
