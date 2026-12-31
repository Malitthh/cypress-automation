import { type Wishes, buildRecommendation } from '../../../support/data/recommendation';
import { pizzaHomePage } from '../../../support/pages/pizza-home.page';
import { knownIssue } from '../../../support/utils/known-issue';

const wishes: Wishes = {
  maxCaloriesPerSlice: 700,
  minNumberOfToppings: 3,
  maxNumberOfToppings: 4,
  excludedTools: ['Knife', 'Scissors'],
  mustBeVegetarian: true,
  customName: 'Practice pizza'
};

describe('R1 QuickPizza: the recommendation can be trusted', () => {
  beforeEach(() => {
    pizzaHomePage.visit();
  });

  it('shows exactly the pizza that the API recommends', () => {
    cy.intercept('POST', '/api/pizza').as('pizza');

    pizzaHomePage.askForPizza();

    cy.wait('@pizza').then(({ response }) => {
      expect(response?.statusCode).to.eq(200);
      pizzaHomePage.shouldShow(response?.body);
    });
  });

  it('sends every wish of the customer to the API', () => {
    cy.intercept('POST', '/api/pizza', { body: buildRecommendation() }).as('pizza');

    pizzaHomePage.setWishes(wishes);
    pizzaHomePage.askForPizza();

    cy.wait('@pizza').then(({ request }) => {
      expect(request.body).to.deep.include(wishes);
    });
  });

  it('keeps to the wishes: vegetarian, own name, and only the allowed tool', () => {
    cy.intercept('POST', '/api/pizza').as('pizza');

    pizzaHomePage.setWishes(wishes);
    pizzaHomePage.askForPizza();

    cy.wait('@pizza').then(({ response }) => {
      const { pizza } = response?.body ?? {};
      expect(pizza.ingredients).to.have.length.greaterThan(0);
      pizza.ingredients.forEach((ingredient: { name: string; vegetarian: boolean }) => {
        expect(ingredient.vegetarian, `${ingredient.name} is vegetarian`).to.eq(true);
      });
      expect(pizza.name).to.eq(wishes.customName);
      expect(pizza.tool).to.eq('Pizza cutter');
    });
  });

  it('replaces the old recommendation when the customer asks again', () => {
    const answers = [buildRecommendation({ name: 'First' }), buildRecommendation({ name: 'Second' })];
    cy.intercept('POST', '/api/pizza', (request) => request.reply({ body: answers.shift() }));

    pizzaHomePage.askForPizza();
    pizzaHomePage.recommendation().should('contain.text', 'Name: First');
    pizzaHomePage.askForPizza();

    pizzaHomePage.recommendation().should('contain.text', 'Name: Second').and('not.contain.text', 'First');
  });

  it('shows HTML inside a pizza name as plain text, it never runs it', () => {
    const name = '<img src="x" alt="injected">';
    cy.intercept('POST', '/api/pizza', { body: buildRecommendation({ name }) });

    pizzaHomePage.askForPizza();

    pizzaHomePage.recommendation().should('contain.text', name).find('img').should('not.exist');
  });

  knownIssue(
    {
      id: 'KI-1',
      title: 'never recommends a pizza above the calorie limit',
      failsWith: /calories per slice: expected \d+ to be at most 1/
    },
    () => {
      cy.intercept('POST', '/api/pizza').as('pizza');

      pizzaHomePage.setWishes({ ...wishes, maxCaloriesPerSlice: 1 });
      pizzaHomePage.askForPizza();

      cy.wait('@pizza').then(({ response }) => {
        expect(response?.body.calories, 'calories per slice').to.be.at.most(1);
      });
    }
  );
});
