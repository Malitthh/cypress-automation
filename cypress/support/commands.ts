import type { Pet } from './data/pet';
import { pizzaLoginPage } from './pages/pizza-login.page';
import { sauceLoginPage } from './pages/sauce-login.page';

type ApiMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface Rating {
  id: number;
  stars: number;
  pizza_id: number;
}

declare global {
  namespace Cypress {
    interface Chainable {
      /** Finds an element by its `data-test` attribute. */
      getByTest(id: string): Chainable<JQuery<HTMLElement>>;

      /** Finds the form field that belongs to a visible label. */
      getByLabel(label: string): Chainable<JQuery<HTMLElement>>;

      /** Signs in to QuickPizza once and reuses the session in later tests. */
      loginToQuickPizza(): Chainable<void>;

      /** Reads a rating straight from the QuickPizza API, as the signed-in user. */
      storedRating(id: number): Chainable<Rating>;

      /** Signs in to Sauce Demo once per user and reuses the session in later tests. */
      loginToSauceDemo(username?: string): Chainable<void>;

      /** Opens a Sauce Demo page with these product ids already in the cart. Skips the clicks of the shop. */
      visitWithCart(path: string, productIds: number[]): Chainable<void>;

      /** Calls the Petstore API. An error status does not fail the test, so the test can check it. */
      petstore<T>(method: ApiMethod, path: string, body?: RequestBody): Chainable<Response<T>>;

      /** Stores a pet and checks that it worked. Use it to prepare data. */
      createPet(pet: Pet): Chainable<Pet>;
    }
  }
}

Cypress.Commands.add('getByTest', (id) => cy.get(`[data-test="${id}"]`));

// QuickPizza gives three fields the same id, so the `for` attribute of a label cannot be trusted.
Cypress.Commands.add('getByLabel', (label) => cy.contains('label', label).parent().find('input, select'));

Cypress.Commands.add('loginToQuickPizza', () => {
  cy.env(['PIZZA_USERNAME', 'PIZZA_PASSWORD']).then(({ PIZZA_USERNAME, PIZZA_PASSWORD }) => {
    cy.session(
      ['quickpizza', PIZZA_USERNAME],
      () => {
        pizzaLoginPage.visit();
        pizzaLoginPage.login(PIZZA_USERNAME, PIZZA_PASSWORD);
        pizzaLoginPage.logoutButton().should('be.visible');
      },
      {
        validate: () => {
          cy.getCookie('qp_user_token').should('exist');
        }
      }
    );
  });
});

Cypress.Commands.add('storedRating', (id) => {
  cy.getCookie('qp_user_token').then((cookie) => {
    const headers = { Authorization: `Token ${cookie?.value}` };
    cy.request<Rating>({ url: `/api/ratings/${id}`, headers }).its('body');
  });
});

Cypress.Commands.add('loginToSauceDemo', (username = 'standard_user') => {
  cy.env(['SAUCE_PASSWORD']).then(({ SAUCE_PASSWORD }) => {
    cy.session(
      ['saucedemo', username],
      () => {
        sauceLoginPage.visit();
        sauceLoginPage.login(username, SAUCE_PASSWORD);
        cy.location('pathname').should('eq', '/inventory.html');
      },
      {
        validate: () => {
          cy.getCookie('session-username').should('have.property', 'value', username);
        }
      }
    );
  });
});

Cypress.Commands.add('visitWithCart', (path, productIds) => {
  cy.visit(path, {
    // Sauce Demo is a single page app on static hosting: a direct link answers 404 and then opens the right page.
    failOnStatusCode: false,
    onBeforeLoad: ({ localStorage }) => {
      localStorage.setItem('cart-contents', JSON.stringify(productIds));
    }
  });
});

Cypress.Commands.add('petstore', (method, path, body) => {
  cy.env(['PETSTORE_API_KEY']).then(({ PETSTORE_API_KEY }) =>
    cy.request({
      method,
      url: `${Cypress.expose('PETSTORE_URL')}${path}`,
      headers: { api_key: PETSTORE_API_KEY, 'Content-Type': 'application/json' },
      body,
      failOnStatusCode: false
    })
  );
});

Cypress.Commands.add('createPet', (pet) => {
  cy.petstore<Pet>('POST', '/pet', pet).then((response) => {
    expect(response.status, 'create pet').to.eq(200);
    return response.body;
  });
});
