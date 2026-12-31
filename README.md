# Cypress automation

A page can look fine and still lie: it hides an error, sends the wrong data, or shows an old answer. The user notices
and leaves. This repo shows how to catch that with [Cypress](https://www.cypress.io) and TypeScript, by testing the
border between the page and its API.

It tests three public practice products:

- **[QuickPizza](https://quickpizza.grafana.com)**, a pizza recommender: wishes, errors, login, ratings
- **[Sauce Demo](https://www.saucedemo.com)**, a web shop: the checkout, for several kinds of users
- **[Petstore](https://petstore.swagger.io)**, a REST API: pet records

Every test protects the user from a named risk. The plan is in [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md). The reasons
behind the code are in [docs/CODE-GUIDE.md](docs/CODE-GUIDE.md).

## What you need

| Tool                                 | Version                         | Check it         |
| ------------------------------------ | ------------------------------- | ---------------- |
| [Node.js](https://nodejs.org)        | 22.18 or newer (24 LTS is best) | `node --version` |
| [Git](https://git-scm.com/downloads) | any recent version              | `git --version`  |

Cypress brings its own browser. On Linux it also needs a few
[system libraries](https://docs.cypress.io/app/get-started/install-cypress#Linux-Prerequisites).

## Quick start

```bash
git clone https://github.com/Malitthh/cypress-automation.git
cd cypress-automation
npm ci
npm test
```

`npm ci` also downloads the Cypress app the first time. That can take a few minutes.

Then open the report:

| System             | Command                               |
| ------------------ | ------------------------------------- |
| Windows PowerShell | `start cypress/reports/index.html`    |
| macOS              | `open cypress/reports/index.html`     |
| Linux              | `xdg-open cypress/reports/index.html` |

**Expected result:** `All specs passed!` with 35 tests in 5 files, in about 2 minutes. Ten of them say
`(known issue KI-...)`. They describe faults that the sites have today: see
[Known issues](docs/TEST-STRATEGY.md#known-issues).

You do not need a `.env` file. The defaults are the logins that the sites publish.

## Walk the product first

Do this by hand before you read the code. It takes five minutes and then the tests make sense.

1. Open <https://quickpizza.grafana.com> and press **Pizza, Please!**. Read the card.
2. Press `F12`, open the **Network** tab and press the button again. Click the `pizza` line. Compare the answer with the
   card.
3. Switch on **Advanced**. Ask for a vegetarian pizza without a knife. Find your wishes in the request.
4. Set **Max Calories per Slice** to `1`. What do you get? What should you get?
5. In the Network tab choose **Offline** and press the button. What does the page tell you? Go back to **No throttling**.
6. Press **Love it!**. Then log in with the name and password that the login page shows, and try again.

Steps 4 and 5 show real faults. They are KI-1 and KI-2 in the strategy.

## How the framework is laid out

```text
cypress/
  e2e/                     what is right: the tests
    ui/quickpizza/         recommendation, failures, account
    ui/saucedemo/          checkout
    api/petstore/          pet
  support/                 how it is done
    commands.ts            typed custom commands, such as cy.loginToQuickPizza()
    pages/                 one small object per screen
    data/                  builders for pets and pizza answers
    utils/                 prices, known issues
  fixtures/                test data as JSON
types/                     a missing type of the reporter
eslint-rules/              our own rule for short comments
docs/                      strategy, code guide
cypress.config.ts          addresses, timeouts, report
Dockerfile                 the same run in a container
```

## Daily commands

| I want to                          | Command                                                          |
| ---------------------------------- | ---------------------------------------------------------------- |
| Pick tests and watch every step    | `npm run open`                                                   |
| Run only the UI tests              | `npm run test:ui`                                                |
| Run only the API tests             | `npm run test:api`                                               |
| Run one file                       | `npx cypress run --spec cypress/e2e/ui/saucedemo/checkout.cy.ts` |
| See the browser during the run     | `npm run test:headed`                                            |
| Use your own Chrome                | `npm run test:chrome`                                            |
| Check format, code rules and types | `npm run validate`                                               |
| Do everything that CI does         | `npm run quality-gate`                                           |

While you write a test, use `npm run open`. Click a step on the left and the page goes back to that moment.

### Change a setting

```bash
cp .env.example .env
```

Edit `.env`, then run the tests again. Git ignores this file.

### Run in Docker

```bash
docker build -t cypress-automation .
docker run --rm cypress-automation
```

## Write your first test

The question: does the page show a recommendation without any ingredients in a sensible way? We cannot ask the real API
for such a pizza, so we stub the answer. That is risk R1. Create `cypress/e2e/ui/quickpizza/empty-pizza.cy.ts`:

```ts
import { buildRecommendation } from '../../../support/data/recommendation';
import { pizzaHomePage } from '../../../support/pages/pizza-home.page';

it('R1 shows a pizza without ingredients', () => {
  cy.intercept('POST', '/api/pizza', { body: buildRecommendation({ name: 'Plain dough', ingredients: [] }) });
  pizzaHomePage.visit();

  pizzaHomePage.askForPizza();

  pizzaHomePage.recommendation().should('contain.text', 'Name: Plain dough').find('li').should('not.exist');
});
```

Run it:

```bash
npx cypress run --spec cypress/e2e/ui/quickpizza/empty-pizza.cy.ts
```

Now change `Name: Plain dough` to `Name: Cheese` and run it again. A test you have never seen fail proves nothing.

## Learning path

From easy to hard. Do them on your own branch.

| #   | Task                                                                                               | What good looks like                                                                                     |
| --- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1   | Stub a pizza with 20 ingredients and check that all are shown                                      | One change to the builder data, no new selector                                                          |
| 2   | Add the answer `403` to the refusals in `failures.cy.ts`                                           | One new line in the table, no copied test                                                                |
| 3   | Check that a customer can remove the last product and sees an empty cart                           | The cart is prepared with `cy.visitWithCart`, not with clicks                                            |
| 4   | Add a Petstore test for an order in `/store/order`: create, read, delete                           | Its own id, and a check that it is gone                                                                  |
| 5   | Find a fault with `error_user` in Sauce Demo and report it                                         | A `knownIssue` that says what should happen, and a new line in the strategy with steps, expected, actual |
| 6   | Name a risk we do not cover yet and defend it: add it to the strategy with the test that lowers it | A colleague understands the risk without asking you, and the test fails when you break the rule          |

More public sites to practise on: [The Internet](https://the-internet.herokuapp.com),
[Automation Exercise](https://automationexercise.com), [DemoQA](https://demoqa.com),
[ParaBank](https://parabank.parasoft.com/parabank/index.htm), [TodoMVC](https://todomvc.com) and the
[Cypress kitchen sink](https://example.cypress.io).

## Troubleshooting

| Problem                                                                | Fix                                                                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `The Electron browser is deprecated as a test browser`                 | Only a warning. `npm run test:chrome` uses your installed Chrome instead.                                     |
| `Cypress executable not found` or `No version of Cypress is installed` | Run `npx cypress install`, then `npx cypress verify`.                                                         |
| A click on a page does nothing in your own test                        | The page is visible before its script is ready. Wait for its first API call, as `pizzaHomePage.visit()` does. |
| `cy.visit() failed` with status `404` on a Sauce Demo page             | The site answers 404 for direct links and then opens the page. Use `cy.visitWithCart`.                        |
| A known issue is red: `KI-... is fixed`                                | Good news. Do what the message says.                                                                          |

## Learn more

- [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md): risks, techniques, known issues
- [docs/CODE-GUIDE.md](docs/CODE-GUIDE.md): principles, weak and better code, the enforced rules
- [Cypress documentation](https://docs.cypress.io), [best practices](https://docs.cypress.io/app/core-concepts/best-practices)
- [cy.intercept](https://docs.cypress.io/api/commands/intercept), [cy.session](https://docs.cypress.io/api/commands/session)
- [Petstore API](https://petstore.swagger.io)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). For questions or problems,
[open an issue](https://github.com/Malitthh/cypress-automation/issues).
