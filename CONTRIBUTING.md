# Contributing

1. Create a branch: `feat/short-name` or `fix/short-name`.
2. Write the test first. If you change what a person can do, update the [user stories](docs/product/user-stories.md).
3. Run `npm run format`, `npm run lint`, `npm test`, `npm run build` and `npm run e2e`.
4. Name the commit with [Conventional Commits](https://www.conventionalcommits.org): `feat: show the time left`.
5. Open a pull request. One change in each.

## Done means

- The rule lives in the SQL or the API, not only in the screen.
- It passes on both databases.
- There is a test that fails without the change.
- It works on a phone and with a keyboard.
- If the AI changed, `npm run evaluate` ran and the [card](docs/ai/model-card.md) tells the new numbers.
