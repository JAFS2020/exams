# Exercises

Five bugs that real teams meet. Each one is a small patch that breaks a test. Your job is to find why.

1. Apply it: `git apply exercises/1-lost-words.patch`
2. Run `npm test` and read the failure.
3. Fix the code without looking at the patch.
4. Go back when you finish: `git checkout .`

| Patch               | Think about                                          |
| ------------------- | ---------------------------------------------------- |
| 1-lost-words        | Do messages arrive in the order they left?           |
| 2-twenty-presses    | What happens when two requests insert the same row?  |
| 3-reading-too-early | Who agreed to be read by the AI?                     |
| 4-two-teachers      | What did the second teacher erase?                   |
| 5-everyone-copied   | Why does the angle need meanings of the same length? |

<details>
<summary>Answers</summary>

1. A slow save can arrive after a newer one. Without `WHERE known.revision < excluded.revision`, the old words replace the new ones.
2. The unique rule rejects the second row with an error, and the student sees a failure. `ON CONFLICT DO NOTHING` turns the repetition into the same answer. This is called an idempotent request.
3. The query has to ask for `submitted_at IS NOT NULL`. Without it, the AI reads a text that the student is still changing, and may open a case about a draft.
4. The `UPDATE` has to include `decision IS NULL`. Without it, the last teacher erases the decision and the name of the first one.
5. `likeness` adds products, which is the cosine of the angle only if every meaning has length 1. Without `normalize`, long vectors give large numbers and everything passes the limit.

</details>
