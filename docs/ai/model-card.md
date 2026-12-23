# AI card

| Question             | Answer                                                                             |
| -------------------- | ---------------------------------------------------------------------------------- |
| What does it do?     | Says how much two answers to the same question mean the same, from 0% to 100%      |
| Which model?         | `all-MiniLM-L6-v2`, 8 bits, 23 MB, Apache 2.0. Fixed version in `web/public/model` |
| Who uses it?         | A teacher, to choose which pairs to read first                                     |
| Who is affected?     | The student. A false alarm can hurt                                                |
| What does it not do? | Decide, grade, or say if a text was written by an AI                               |

## How it was measured

There are 8 questions, each with 5 honest answers and 3 copies. **Four questions chose the limit. The other four, that it had never seen, gave these numbers:**

| Method            | Warns at | Copies found | False alarms |
| ----------------- | -------- | ------------ | ------------ |
| Same meaning (AI) | 72%      | 12 of 12     | 1 of 100     |
| Same words        | 25%      | 9 of 12      | 0 of 100     |

`npm run evaluate` repeats it. A test fails if the results get worse or if this page tells other numbers.

## Read this before believing it

- **The sample is small and was written by an AI**, not by students. It shows that the idea works, not how it will work in a school.
- One false alarm in 100 pairs sounds small. A class of 30 has 435 pairs for each question, so it could be four pairs of innocent students. That is why a person reads every case.
- If a question has only one correct answer, everyone will write something alike. Use it with open questions.
- It reads English. In another language it can be wrong without saying so.
- It reads about 256 pieces of words. In a longer answer, the end is not compared.
- It looks at the meaning, so it can miss a "not". Two opposite answers may look alike.

## Before using it with real students

1. Measure again with real answers, with permission.
2. Check that no group of students gets more false alarms.
3. Tell the students that it exists and let them answer to a case.
4. Ask a lawyer: in some countries, AI in education has special rules.
