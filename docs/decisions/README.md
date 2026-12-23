# Decisions

## 1. A small model of our own, not a service

- **Other option:** a large model through a paid API.
- **Why:** the texts of students stay with us, it costs nothing for each answer, and it gives the same result every time, so it can be tested.
- **Price:** it understands less, only works well in English and weighs 23 MB.

## 2. The AI compares, it does not grade

- **Other options:** give a grade, or guess if a text was written by an AI.
- **Why:** a wrong grade hurts a person, and nobody can prove that a text was written by an AI. Two answers side by side can be checked by anyone.
- **Price:** the teacher still has work.

## 3. PostgreSQL also for the meanings

- **Other option:** a separate database for vectors.
- **Why:** one database, one backup and one transaction. The answers and their meanings cannot disagree.
- **Price:** with millions of answers for each question, it would need an index or another tool.

## 4. The rules live in SQL statements

- **Other option:** read, check in TypeScript and then write.
- **Why:** between reading and writing, another request can enter. One statement cannot be interrupted, with one server or with twenty.
- **Price:** the team needs to read SQL.

## 5. The same server in the browser

- **Other options:** a free server that sleeps, or a fake one for the page.
- **Why:** it is free, private and always awake, and what the visitor tries is what the tests check.
- **Price:** the first ring of the bell downloads PostgreSQL, about 5 MB. The data disappears with the tab.

## 6. Hono

- **Other options:** Express or NestJS.
- **Why:** it works with the `Request` and `Response` of the web, which is what lets the API run in both places. The checks, the types and the OpenAPI file come from one definition.
- **Price:** fewer people know it.
