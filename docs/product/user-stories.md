# User stories

Each story names the test that proves it. If the test disappears, the build fails.

## 1. Enter with everyone else

As a student, I want to start when the bell rings, even if the whole school does the same.

- Proof: `receives 600 students at once, each one twice, and loses nobody`
- Proof: `opens one attempt when the button is pressed twenty times`

## 2. Never write it again

As a student, I want my answer back if my computer turns off.

- Given an answer that says "Saved", when the power is cut and returns, then the answer is there.
- Proof: `the answer returns after the power is cut, also with the bell in the middle`
- Proof: `returns to the same attempt with everything that was saved`
- Proof: `ignores an old save that arrives late`

## 3. The end is the end

As a director, I want nobody to change an exam after handing it in.

- Proof: `does not accept changes after the exam is handed in`
- Proof: `keeps the first time when it is handed in twice`

## 4. See the copies

As a teacher, I want to see the answers that say the same, also when the words changed.

- Proof: `the AI notices a copy with other words that counting words does not see`
- Proof: `finds a reworded copy, leaves honest answers alone and lets a person decide`
- Proof: `finds the copies as well as the page says, on questions it was not tuned with`

## 5. Decide myself

As a teacher, I want the last word, and my name next to it.

- Proof: `the teacher decides every case`
- Proof: `keeps students out of the cases`

## 6. Be judged only when I finish

As a student, I want nobody to read my exam while I write it.

- Proof: `does not read an exam that is not handed in`

## 7. Try it anywhere

As a visitor, I want to use it on a phone, with a keyboard or translated, without a heavy download that I did not ask for.

- Proof: `nothing heavy is downloaded before the visitor asks`
- Proof: `a model that does not arrive can be tried again`
- Proof: `it works after the browser translates the page`
- Proof: `meets WCAG 2.2 AA and fits, before and after using it`
