# System design

## Containers

```mermaid
flowchart TB
  student([Student]) --> page
  teacher([Teacher]) --> page
  page[Page<br/>React] -->|messages| worker[Web worker]
  subgraph shared [The same code in the browser and in Node.js]
    api[API<br/>Hono] --> rules[Exams<br/>SQL]
  end
  worker --> api
  node[Node.js server] --> api
  rules -->|port: Database| pg[(PostgreSQL + pgvector)]
  api -->|port: ReadMeaning| model[AI model<br/>ONNX]
```

The rules know two small interfaces, `Database` and `ReadMeaning`. They do not know if they run in a server or in a tab.

| Part     | In a server              | In the public page                         |
| -------- | ------------------------ | ------------------------------------------ |
| API      | `@hono/node-server`      | `app.request()`                            |
| Database | PostgreSQL               | PGlite, PostgreSQL compiled to WebAssembly |
| AI       | ONNX Runtime for Node.js | ONNX Runtime for WebAssembly               |

## Data

```mermaid
erDiagram
  EXAM ||--|{ QUESTION : asks
  EXAM ||--o{ ATTEMPT : receives
  ATTEMPT ||--o{ ANSWER : has
  ATTEMPT ||--o{ CASE : "is compared in"
  ATTEMPT {
    uuid id
    text student
    timestamptz submitted_at
  }
  ANSWER {
    smallint question
    text text
    int revision
    vector meaning
  }
  CASE {
    real likeness
    text decision
    text decided_by
  }
```

## Pressing twice

The database has one rule: a student and an exam appear together only once. Any number of servers can receive the requests and the rule still holds.

```mermaid
sequenceDiagram
  participant S as Student
  participant API
  participant DB as PostgreSQL
  par First press
    S->>API: Start
    API->>DB: INSERT ... ON CONFLICT DO NOTHING
  and Second press
    S->>API: Start
    API->>DB: INSERT ... ON CONFLICT DO NOTHING
  end
  DB-->>API: One attempt
  API-->>S: The same attempt, twice
```

## Saves out of order

Each save has a number that grows. The `UPDATE` only happens if the new number is higher, so an old save that was lost in the network cannot erase the last words.

## From an answer to a case

```mermaid
flowchart LR
  hand[Handed in] --> read[The AI turns each answer<br/>into 384 numbers]
  read --> compare[PostgreSQL measures the angle<br/>between each pair of a question]
  compare -->|72% or more| case[Case] --> person[A teacher decides]
  compare -->|less| nothing[Nothing happens]
```

Comparing every pair grows with the square of the class: 30 students are 435 pairs for each question, 600 are 179,700. For more than that, an approximate index of pgvector (HNSW) would look only for the nearest ones.
