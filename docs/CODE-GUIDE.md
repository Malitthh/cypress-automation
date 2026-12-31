# Code guide

How the code is built, and why. The rules in the last section are checked by a tool, so nobody has to remember them.

## Principles, and where to see them

| Principle                        | In one sentence                                                                                        | Look at                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Single responsibility            | A page object knows _how_, a test knows _what is right_, a builder makes _inputs_, config says _where_ | [`pizza-home.page.ts`](../cypress/support/pages/pizza-home.page.ts), [`failures.cy.ts`](../cypress/e2e/ui/quickpizza/failures.cy.ts) |
| Do not repeat yourself           | Steps that several files need are a custom command, with types so the editor helps you                 | [`commands.ts`](../cypress/support/commands.ts)                                                                                      |
| Keep it simple                   | Page objects are plain objects. Cypress has no page to pass around, so classes would add nothing       | [`cart.page.ts`](../cypress/support/pages/cart.page.ts)                                                                              |
| You are not going to need it     | Only screens and commands that a test uses exist                                                       | [`support/`](../cypress/support)                                                                                                     |
| Immutable data                   | A builder returns a new object; a test changes only the field it is about                              | [`recommendation.ts`](../cypress/support/data/recommendation.ts)                                                                     |
| No magic numbers                 | A number with a meaning has a name                                                                     | `SLOW_ANSWER_MS` in [`failures.cy.ts`](../cypress/e2e/ui/quickpizza/failures.cy.ts)                                                  |
| Fail fast with a helpful message | A price that cannot be read stops the test and shows the text it got                                   | [`money.ts`](../cypress/support/utils/money.ts)                                                                                      |
| Arrange, act, assert             | Blank lines split a test into these three parts                                                        | [`recommendation.cy.ts`](../cypress/e2e/ui/quickpizza/recommendation.cy.ts)                                                          |
| Independent tests                | Each test makes its own data. The login is the only shared part, and `cy.session` checks it every time | [`pet.ts`](../cypress/support/data/pet.ts)                                                                                           |

## From weak to better

The weak code is from the first version of this repo.

### 1. Do not switch off the alarm

```js
// weak
Cypress.on('uncaught:exception', (err, runnable) => {
  return false;
});
```

```ts
// better
cy.on('uncaught:exception', (error) => !/Failed to fetch|is not valid JSON/.test(error.message));
```

The weak version hides every crash of the page, in every test, forever. The better one is inside two tests that are about
these errors, and lets all other crashes fail.

### 2. Wait for the reason, not for a time

```ts
// weak
cy.wait(30000 * index).then(() => {
  cy.request({ method: 'POST' /* ... */ });
});
```

```ts
// better
cy.intercept('GET', '/api/quotes').as('homePageReady');
cy.visit('/');
cy.wait('@homePageReady');
```

A fixed wait is too long on a good day and too short on a bad one. The better code waits for the event that shows the page
is ready, and goes on at once.

### 3. Do not repair a check by commenting it out

```ts
// weak
// const expectedTotal = itemTotal + tax;
// expect(total).to.equal(expectedTotal);
```

```ts
// better
checkoutPage.total().should('eq', listed + tax);
```

The total was the most important check of the checkout, and it was the one that was switched off. Adding amounts such as
29.99 and 7.99 in decimals gives rounding errors. We count in whole cents, so the check can stay on.

### 4. Find things by what they are for

```ts
// weak
cy.xpath("//div[@class='checkout_buttons']/input[@id='continue']").click();
```

```ts
// better
cy.getByTest('continue').click();
```

The XPath repeats the layout of the page and breaks with every change of it. `data-test` is put there for tests. Where a
site has none, use the text that the user sees.

### 5. Prepare the state, test one thing

```ts
// weak
cy.Login(username, password);
Common.addtoCart();
cy.xpath("//button[@id='checkout']").click();
```

```ts
// better
cy.loginToSauceDemo();
cy.visitWithCart(checkoutPage.informationUrl, [onesie.id]);
```

In the weak version every checkout test clicks through the login and the shop first. It is slow, and a fault in the shop
page breaks all of them. The better test starts where it is needed.

### 6. Run all tests

```ts
// weak
it.only('TC-01: Validate the create pet POST API', () => {
```

```ts
// better
it('stores a new pet and returns it by id', () => {
```

`it.only` was left in the file, so its other tests never ran and nobody noticed. The linter now refuses it.

## Rules checked by a tool

`npm run validate` checks all of these and stops at the first broken one. GitHub Actions runs the same rules.

| Rule                                                             | Checked by                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| A comment has at most 2 lines. A file or class header may have 5 | our own rule, [`comment-size.mjs`](../eslint-rules/comment-size.mjs) |
| Code and comments are at most 120 characters wide                | ESLint `max-len` and Prettier                                        |
| No TODO or FIXME                                                 | ESLint `no-warning-comments`                                         |
| No fixed wait, no XPath, no forced click, no `cy.pause`          | `eslint-plugin-cypress`                                              |
| No `it.only` or `describe.only`                                  | ESLint `no-restricted-properties`                                    |
| No unused code, strict types                                     | TypeScript and `typescript-eslint` strict                            |
| No warnings: every finding stops the build                       | `--max-warnings 0`                                                   |

A comment says **why**: a limit, a trap, a strange answer of the site. If it repeats the code, delete it. If it needs
more than two lines, the code is too hard to read, or the text belongs in `docs/`.
