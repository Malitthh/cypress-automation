import { buildRecommendation } from '../../../support/data/recommendation';
import { pizzaHomePage } from '../../../support/pages/pizza-home.page';
import { knownIssue } from '../../../support/utils/known-issue';

const SLOW_ANSWER_MS = 4_000;
const REACTION_MS = 2_000;

describe('R2 QuickPizza: the customer knows what is going on when something fails', () => {
  beforeEach(() => {
    pizzaHomePage.visit();
  });

  const refusals = [
    { why: 'the server has an error', statusCode: 500, error: 'The oven is broken' },
    { why: 'the session has expired', statusCode: 401, error: 'authentication failed' }
  ];

  refusals.forEach(({ why, statusCode, error }) => {
    it(`shows the reason when ${why}`, () => {
      cy.intercept('POST', '/api/pizza', { statusCode, body: { error } });

      pizzaHomePage.askForPizza();

      cy.contains(error).should('be.visible');
      pizzaHomePage.recommendation().should('not.exist');
    });
  });

  it('works again after an error, without a page reload', () => {
    const error = 'The oven is broken';
    cy.intercept('POST', '/api/pizza', { body: buildRecommendation() });
    // The newest intercept answers first. `times: 1` lets the second click fall through to the good answer.
    cy.intercept({ method: 'POST', url: '/api/pizza', times: 1 }, { statusCode: 500, body: { error } });

    pizzaHomePage.askForPizza();
    cy.contains(error).should('be.visible');
    pizzaHomePage.askForPizza();

    pizzaHomePage.shouldShow(buildRecommendation());
    cy.contains(error).should('not.exist');
  });

  describe('when no usable answer arrives', () => {
    beforeEach(() => {
      // The page does not catch these errors itself. The tests look at what the customer sees.
      cy.on('uncaught:exception', (error) => !/Failed to fetch|is not valid JSON/.test(error.message));
    });

    const errorMessage = () => cy.contains(/error|failed|went wrong|try again/i);

    knownIssue(
      {
        id: 'KI-2',
        title: 'tells the customer that the connection is lost',
        failsWith: /Expected to find content: '\/error/
      },
      () => {
        cy.intercept('POST', '/api/pizza', { forceNetworkError: true }).as('pizza');

        pizzaHomePage.askForPizza();
        cy.wait('@pizza');

        errorMessage().should('be.visible');
      }
    );

    knownIssue(
      {
        id: 'KI-3',
        title: 'tells the customer that the answer is broken',
        failsWith: /Expected to find content: '\/error/
      },
      () => {
        cy.intercept('POST', '/api/pizza', { body: '<html>Bad gateway</html>' }).as('pizza');

        pizzaHomePage.askForPizza();
        cy.wait('@pizza');

        errorMessage().should('be.visible');
      }
    );
  });

  knownIssue(
    { id: 'KI-4', title: 'blocks a second click while the answer is on its way', failsWith: /to be 'disabled'/ },
    () => {
      cy.intercept('POST', '/api/pizza', { delay: SLOW_ANSWER_MS, body: buildRecommendation() });

      pizzaHomePage.askForPizza();

      cy.contains('button', 'Pizza, Please!', { timeout: REACTION_MS }).should('be.disabled');
    }
  );
});
