# Test plan

| Level         | What it checks                                                             | Where                        |
| ------------- | -------------------------------------------------------------------------- | ---------------------------- |
| API and data  | Every rule, on the PostgreSQL of the browser and on a real server          | `server/test`                |
| Load          | 600 students, each one twice                                               | `server/test`, `web/e2e`     |
| AI            | Copies found and false alarms, with questions not used to choose the limit | `ai/src/evaluation.test.ts`  |
| Contract      | The OpenAPI file says what the code does                                   | `server/test`                |
| Documents     | Links, proofs of the stories and numbers of the AI                         | `docs/docs.test.ts`          |
| Browser       | Journeys on desktop and phone, with the real AI and database               | `web/e2e`                    |
| Accessibility | WCAG 2.2 AA with axe, before and after using the page                      | `web/e2e`                    |
| Speed         | Lighthouse, 90 or more in every category                                   | `web/scripts/lighthouse.mjs` |

There are no fake databases or fake models. The tests use the real ones.

## Results

Measured on 22 December 2026:

- Lighthouse, on a simulated phone: performance 96, accessibility 100, best practices 100, SEO 100.
- The bell, 20 times in a row in the same tab: about 2 seconds each time, from the first to the last. The memory of the tab stops growing after the first times, below 1 GB.

## Not covered

- The load test runs on one computer. It proves that no rule breaks, not how many people a real server can hold.
- Safari and Firefox are not in the automatic tests.
- Automatic tools find only part of the accessibility problems: a person with a screen reader should also try it.
