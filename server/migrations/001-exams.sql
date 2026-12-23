CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE exams (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  closes_at timestamptz NOT NULL
);

CREATE TABLE questions (
  exam_id uuid NOT NULL REFERENCES exams,
  position smallint NOT NULL,
  text text NOT NULL,
  PRIMARY KEY (exam_id, position)
);

-- One attempt for each student and exam, however many times the start button is pressed.
CREATE TABLE attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES exams,
  student text NOT NULL CHECK (length(student) BETWEEN 1 AND 60),
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  UNIQUE (exam_id, student)
);

CREATE TABLE answers (
  attempt_id uuid NOT NULL REFERENCES attempts,
  exam_id uuid NOT NULL,
  question smallint NOT NULL,
  text text NOT NULL CHECK (length(text) <= 2000),
  -- Counts the saves of the student. An older one that arrives late is ignored.
  revision integer NOT NULL CHECK (revision > 0),
  -- What the answer means, as 384 numbers. Null until the AI reads it.
  meaning vector(384),
  PRIMARY KEY (attempt_id, question),
  FOREIGN KEY (exam_id, question) REFERENCES questions
);

CREATE INDEX answers_by_question ON answers (exam_id, question);
CREATE INDEX answers_to_read ON answers (exam_id) WHERE meaning IS NULL;

-- The AI only opens a case. A person closes it.
CREATE TABLE cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES exams,
  question smallint NOT NULL,
  first_attempt uuid NOT NULL REFERENCES attempts,
  second_attempt uuid NOT NULL REFERENCES attempts,
  likeness real NOT NULL,
  decision text CHECK (decision IN ('copied', 'fine')),
  decided_by text,
  decided_at timestamptz,
  CHECK (first_attempt < second_attempt),
  CHECK ((decision IS NULL) = (decided_by IS NULL)),
  UNIQUE (question, first_attempt, second_attempt)
);
