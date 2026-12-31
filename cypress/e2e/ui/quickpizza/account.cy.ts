import { buildRecommendation } from '../../../support/data/recommendation';
import { pizzaHomePage } from '../../../support/pages/pizza-home.page';
import { pizzaLoginPage } from '../../../support/pages/pizza-login.page';
import { knownIssue } from '../../../support/utils/known-issue';

describe('R3 QuickPizza: only the right person gets in', () => {
  it('refuses an unknown user', () => {
    pizzaLoginPage.visit();

    pizzaLoginPage.login('nobody-with-this-name', 'any-password');

    cy.contains('Login failed').should('be.visible');
    cy.getCookie('qp_user_token').should('not.exist');
  });

  it('ends the session on logout', () => {
    cy.loginToQuickPizza();
    cy.visit('/login');

    pizzaLoginPage.logoutButton().click();

    cy.contains('a', 'Login').should('be.visible');
    cy.getCookie('qp_user_token').should('not.exist');
  });

  it('asks a visitor to log in before rating a pizza', () => {
    pizzaHomePage.visit();
    pizzaHomePage.askForPizza();

    pizzaHomePage.loveIt();

    cy.contains('Please log in').should('be.visible');
  });

  knownIssue(
    {
      id: 'KI-5',
      title: 'refuses a known user with a wrong password',
      failsWith: /Expected to find content: 'Login failed'/
    },
    () => {
      pizzaLoginPage.visit();

      cy.env(['PIZZA_USERNAME']).then(({ PIZZA_USERNAME }) => {
        pizzaLoginPage.login(PIZZA_USERNAME, 'not-the-password');
      });

      cy.contains('Login failed').should('be.visible');
    }
  );

  knownIssue(
    {
      id: 'KI-6',
      title: 'keeps the password out of the address when the page is still loading',
      failsWith: /not include 'password='/
    },
    () => {
      // Blocking the scripts holds the page in the state of a slow phone: visible, but not ready.
      cy.intercept('GET', '**/*.js', { forceNetworkError: true });
      cy.on('uncaught:exception', (error) => !error.message.includes('dynamically imported module'));
      cy.visit('/login');

      pizzaLoginPage.login('somebody', 'typed-too-early');

      cy.location('search').should('not.include', 'password=');
    }
  );
});

describe('R4 QuickPizza: feedback reaches the right pizza', () => {
  beforeEach(() => {
    cy.loginToQuickPizza();
    pizzaHomePage.visit();
  });

  const buttons = [
    { button: 'Love it!', stars: 5, press: pizzaHomePage.loveIt },
    { button: 'No thanks', stars: 1, press: pizzaHomePage.noThanks }
  ];

  buttons.forEach(({ button, stars, press }) => {
    it(`"${button}" gives ${stars} stars to the pizza on the screen`, () => {
      const id = Cypress._.random(1_000_000, 9_999_999);
      cy.intercept('POST', '/api/pizza', { body: buildRecommendation({ id }) });
      cy.intercept('POST', '/api/ratings', { statusCode: 201, body: {} }).as('rating');

      pizzaHomePage.askForPizza();
      press();

      cy.wait('@rating').then(({ request }) => {
        expect(request.body).to.deep.equal({ pizza_id: id, stars });
      });
      cy.contains('Rated!').should('be.visible');
    });
  });

  it('a signed-in customer gets a pizza, loves it and the rating is stored', () => {
    cy.intercept('POST', '/api/pizza').as('pizza');
    cy.intercept('POST', '/api/ratings').as('rating');

    pizzaHomePage.askForPizza();
    pizzaHomePage.loveIt();
    cy.contains('Rated!').should('be.visible');

    cy.wait('@pizza').then((pizza) => {
      cy.wait('@rating').then((rating) => {
        const expected = { id: rating.response?.body.id, stars: 5, pizza_id: pizza.response?.body.pizza.id };
        cy.storedRating(expected.id).should('deep.equal', expected);
      });
    });
  });

  knownIssue(
    { id: 'KI-10', title: 'shows the newest rating in the profile', failsWith: /Expected to find content: .*stars=5/ },
    () => {
      cy.intercept('POST', '/api/pizza').as('pizza');

      pizzaHomePage.askForPizza();
      pizzaHomePage.loveIt();
      cy.contains('Rated!').should('be.visible');
      cy.contains('a', 'Profile').click();

      cy.get('@pizza')
        .its('response.body.pizza.id')
        .then((id) => {
          cy.contains('li', `(stars=5, pizza_id=${id})`).should('exist');
        });
    }
  );
});
