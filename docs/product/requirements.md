# Requirements

## For everyone

On exam day the whole school enters at the same minute. The system must not fall, and no answer can be lost. Later, teachers read hundreds of answers and cannot remember who wrote the same idea with other words. The AI helps them to look, and never decides for them.

We will know it worked when:

1. Everyone can start and hand in, even if they press twice.
2. A computer that turns off does not cost a grade.
3. A teacher reads a few pairs instead of all of them.
4. No student has a problem because a machine said so.

What we will not do: give grades with AI, guess whether a text was written by an AI, or watch students with a camera.

## For the technical team

| Requirement             | Measure                                                               |
| ----------------------- | --------------------------------------------------------------------- |
| A whole school at once  | 600 students, each one twice, with one attempt each and no error      |
| Nothing written is lost | It saves 0.4 seconds after the last letter. An older save never wins  |
| Closed means closed     | After handing in, a change gets `409`                                 |
| The AI is measured      | Copies found and false alarms, with questions not used to adjust it   |
| A person decides        | A case is only closed with a name. The second decision gets `409`     |
| Private                 | The text of a student is not sent to another company                  |
| Works without a server  | The public page runs the same API in the browser                      |
| Accessible              | WCAG 2.2 AA with no detectable faults                                 |
| Fast page               | Lighthouse 90 or more in every category. The AI loads only on request |
