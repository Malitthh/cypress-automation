# Test strategy

What we test, why, and what we leave out. Read this before you add a test.

## The products and their users

- **QuickPizza** recommends a pizza. A hungry person sets a few wishes, gets one pizza and rates it.
- **Sauce Demo** is a small web shop. A customer wants to pay the right price and get the order.
- **Petstore** is the API of a pet shop. Other programs store and look up pets in it.

## Risks

We start from what could hurt a user, not from the pages. The title of each `describe` starts with its risk.

| Risk                        | What could go wrong                                                            | How bad                              | Tests |
| --------------------------- | ------------------------------------------------------------------------------ | ------------------------------------ | ----- |
| **R1** Wrong recommendation | The card differs from the answer, or a wish is ignored. A vegetarian gets meat | High: trust, health                  | 6     |
| **R2** Left in the dark     | Something fails and the page says nothing. The user clicks again and again     | High: users leave, more load         | 6     |
| **R3** Wrong person gets in | A login that should fail works, or a password leaks                            | High: security                       | 5     |
| **R4** Lost feedback        | A rating is not saved, or goes to another pizza                                | Medium: bad data for later decisions | 4     |
| **R5** Broken checkout      | The amount is wrong, or some customers cannot order                            | High: no income                      | 7     |
| **R6** Wrong pet records    | A pet is stored, changed or found incorrectly                                  | High: other programs build on it     | 7     |

## Levels

| Level                   | Why here                                                                                                | Tests |
| ----------------------- | ------------------------------------------------------------------------------------------------------- | ----- |
| Page with a stubbed API | The only way to see how the page treats errors, slow answers and strange data. Fast and always the same | 12    |
| Page with the real API  | Proves that page and API still fit together. A stub cannot tell you that the real API changed           | 16    |
| API only                | Rules about data need no screen                                                                         | 7     |

Use both kinds of page test. Only stubs: the tests stay green when the API changes. Only real calls: nobody ever sees
the error screen.

## Techniques

| Technique                   | Example in this repo                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| Spy on the network          | The card is compared with the real answer that was caught on its way to the page                  |
| Stub a failure              | Status 500, status 401, a lost connection, a broken answer, a slow answer                         |
| Recovery                    | After an error the next click must work without a page reload                                     |
| Start from a prepared state | `cy.visitWithCart` puts products in the cart, so a checkout test does not depend on the shop page |
| Several users               | `cy.session` keeps one session per user, so the same checkout runs for different customers        |
| Decision table              | Each empty checkout field, and each rating button with its number of stars                        |
| Hostile input               | HTML inside a pizza name must be shown as text                                                    |
| Contract                    | The API must refuse a pet that breaks its own published rules                                     |

## Not tested, and why

- **The admin page and "Clear Ratings" of QuickPizza.** The account is shared. Clearing it would remove the work of others.
- **Login refusals, sorting and accessibility of Sauce Demo.** They are covered in
  [playwright-automation](https://github.com/Malitthh/playwright-automation).
- **Look and layout.** Screenshot comparison differs per operating system.
- **Load.** See [k6-performance](https://github.com/Malitthh/k6-performance).

## Known issues

These tests say what **should** happen and are written with `knownIssue()`. They are green while the fault exists. They
turn red when the fault is fixed, and also when they fail for another reason than the one we know.

| Id    | Risk | Steps                                                                                | Expected                                         | Actual                                                                                               |
| ----- | ---- | ------------------------------------------------------------------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| KI-1  | R1   | QuickPizza, Advanced, Max Calories per Slice `1`, ask for a pizza                    | No pizza, and an explanation                     | A pizza with several hundred calories, without a warning                                             |
| KI-2  | R2   | Go offline, ask for a pizza                                                          | A message that the connection is lost            | Nothing happens                                                                                      |
| KI-3  | R2   | The API answers `200` with something that is not JSON                                | A message that something went wrong              | No pizza and no message                                                                              |
| KI-4  | R2   | The API needs 4 seconds, press the button                                            | The button is blocked, or shows progress         | The button stays active, each click sends a new request                                              |
| KI-5  | R3   | Log in as `default` with any wrong password                                          | Login failed                                     | The user is signed in                                                                                |
| KI-6  | R3   | Press Sign in before the script of the login page has loaded                         | Nothing is sent                                  | The browser opens `/login?username=...&password=...`: the password is in the address and the history |
| KI-7  | R5   | Sauce Demo as `problem_user`, fill in the checkout form                              | The overview opens                               | The last name stays empty, the order stops. Planted by the site for practice                         |
| KI-8  | R6   | Petstore, `POST /pet` without `name`                                                 | A `4xx` answer: the API rules say it is required | `200`, the pet is stored                                                                             |
| KI-9  | R6   | Petstore, `POST /pet` with `id: "not-a-number"`                                      | A `4xx` answer                                   | `500` "something bad happened"                                                                       |
| KI-10 | R4   | QuickPizza, rate a pizza with an account that has more than 50 ratings, open Profile | The new rating is in the list                    | Only the oldest 50 are shown                                                                         |

## Exit rule

A change can be merged when `npm run quality-gate` is green: format, code rules, types and all 35 tests. A red test is
never fixed by weakening the assertion. Either the product is wrong (report it as a known issue) or the test is.
