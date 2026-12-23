# Exams with AI

Copy an answer, change the words, and see if the AI notices. **[Open it](https://jafs2020.github.io/exams/)**. Nothing to install and no text leaves your device.

![A copied answer with other words, marked by the AI](docs/product/images/caught.png)

| Problem on exam day               | What this does                                           |
| --------------------------------- | -------------------------------------------------------- |
| A copy with other words           | Compares what the answers mean, not their letters        |
| An AI that accuses                | It only opens a case. A teacher decides, with a name     |
| 600 students press at once, twice | One attempt each. 2,400 requests in seconds, nobody lost |
| A computer dies                   | The answer was saved while it was written                |

## The same code in two places

```mermaid
flowchart LR
  subgraph tab [Public page, inside the browser]
    page[React] --> worker[Web worker]
  end
  worker --> api[API<br/>Hono, TypeScript]
  server[Node.js] --> api
  api -->|SQL| pg[(PostgreSQL<br/>pgvector)]
  api --> model[AI model<br/>all-MiniLM-L6-v2]
```

The API receives a web `Request` and returns a `Response`. Node.js runs it, and a browser too. The tests run on both databases.

## Run it

You need Node 24. The page works without anything else:

```
npm ci
npm run dev
```

The server needs PostgreSQL with pgvector:

```
docker run -d -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=local pgvector/pgvector:pg17
DATABASE_URL=postgres://postgres:local@127.0.0.1:5432/postgres npm start
```

Tests: `npm test`, `npm run build && npm run e2e`. To test the server too, set `EXAMS_DATABASE` to an empty database.

## Read more

[Documentation](docs/README.md), with a [card of the AI](docs/ai/model-card.md): how it was measured and when not to use it. [Exercises](exercises/README.md): five bugs to find and fix.

**Real:** the model, PostgreSQL, the API and the tests. **Sample:** the students and their answers. The server is not deployed.
