import type { Recommendation, Wishes } from '../data/recommendation';

const replaceNumber = (label: string, value: number) => {
  cy.getByLabel(label).clear();
  cy.getByLabel(label).type(String(value));
};

export const pizzaHomePage = {
  visit() {
    cy.intercept('GET', '/api/quotes').as('homePageReady');
    cy.visit('/');
    // The buttons only work after the script of the page has started. Its first call shows that.
    cy.wait('@homePageReady');
  },

  setWishes(wishes: Wishes) {
    cy.contains('span', 'Advanced').click();
    replaceNumber('Max Calories per Slice', wishes.maxCaloriesPerSlice);
    replaceNumber('Min Number of Toppings', wishes.minNumberOfToppings);
    replaceNumber('Max Number of Toppings', wishes.maxNumberOfToppings);
    cy.getByLabel('Excluded tools').select(wishes.excludedTools);
    if (wishes.mustBeVegetarian) cy.getByLabel('Must be vegetarian').check();
    if (wishes.customName) cy.getByLabel('Custom Pizza Name').type(wishes.customName);
  },

  askButton: () => cy.contains('button', 'Pizza, Please!'),
  askForPizza: () => pizzaHomePage.askButton().click(),
  recommendation: () => cy.get('#recommendations'),
  loveIt: () => cy.contains('button', 'Love it!').click(),
  noThanks: () => cy.contains('button', 'No thanks').click(),

  /** Checks that the card shows exactly this answer of the API. */
  shouldShow({ pizza, calories }: Recommendation) {
    pizzaHomePage
      .recommendation()
      .should('contain.text', `Name: ${pizza.name}`)
      .and('contain.text', `Dough: ${pizza.dough.name}`)
      .and('contain.text', `Tool: ${pizza.tool}`)
      .and('contain.text', `Calories per slice: ${calories}`);
    pizzaHomePage
      .recommendation()
      .find('li')
      .should((items) => {
        expect([...items].map((item) => item.innerText)).to.deep.equal(pizza.ingredients.map(({ name }) => name));
      });
  }
};
