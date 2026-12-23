# Threat model

| Threat (STRIDE)        | Attack                                  | Defense                                                                          | Proof                                                 |
| ---------------------- | --------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Spoofing               | A student says "I am a teacher"         | Pending: login, number 8 in the backlog. It refuses to start in production       |                                                       |
| Tampering              | Change an answer after handing in       | The `UPDATE` asks if the exam is open                                            | `does not accept changes after the exam is handed in` |
| Tampering              | SQL in a name                           | Parameters in every query                                                        | `treats an attack in the name as a name`              |
| Tampering              | An answer that gives orders to the AI   | The model only turns text into numbers. It cannot follow orders                  |                                                       |
| Repudiation            | "I did not decide that"                 | The case keeps the name and the time                                             | `the teacher decides every case`                      |
| Information disclosure | A student reads the cases               | Only teachers. The errors do not show details                                    | `keeps students out of the cases`                     |
| Information disclosure | The text of a student reaches a company | The model runs here. The page only talks to its own address                      | Every browser test                                    |
| Denial of service      | Huge requests                           | 16 KB for each request, 2,000 letters for each answer                            | `without breaking`                                    |
| Elevation of privilege | Reach the attempt of another student    | Its address is a random number of 122 bits. The login has to check the owner too |                                                       |

The accepted risks are in [SECURITY.md](../../SECURITY.md).
