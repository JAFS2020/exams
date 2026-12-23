# Runbook

## Publish

Each push to `main` runs the tests and, if all pass, publishes the page. Nothing is uploaded by hand.

## Go back

1. In GitHub, open **Actions** and choose the last good run of `main`.
2. Press **Re-run all jobs**. It publishes that version again.
3. Then undo the change with `git revert` and push.

## If something fails

| What you see                         | Look at                                 | Do                                                  |
| ------------------------------------ | --------------------------------------- | --------------------------------------------------- |
| "The model did not arrive"           | The network panel, files under `model/` | If one is missing, publish again                    |
| The bell does nothing                | The console, errors of WebAssembly      | Very old browsers cannot run it. Update the browser |
| `npm start` says `vector` is missing | The version of PostgreSQL               | Install pgvector or use the image of the README     |
| The test of the AI fails             | `npm run evaluate`                      | If the model changed on purpose, update the card    |
| The audit stops the build            | The name of the package                 | Update it and run the tests. Do not skip the check  |

## Change the model

1. Put the files in `web/public/model` and write their origin in `NOTICE.txt`.
2. Run `npm run evaluate`.
3. Compare the new numbers with the [card](../ai/model-card.md). If they are worse, stop here.
4. Read every answer again: set `meaning` to `NULL`. Numbers from two models cannot be compared.
