import products from '../../../fixtures/saucedemo/products.json';
import { cartPage } from '../../../support/pages/cart.page';
import { type Customer, checkoutPage } from '../../../support/pages/checkout.page';
import { knownIssue } from '../../../support/utils/known-issue';

const { backpack, bikeLight, onesie } = products;
const customer: Customer = { firstName: 'Ada', lastName: 'Tester', postalCode: '10100' };

describe('R5 Sauce Demo: an order can be placed for the right price', { baseUrl: Cypress.expose('SAUCE_URL') }, () => {
  it('a removed product is not ordered', () => {
    cy.loginToSauceDemo();
    cy.visitWithCart(cartPage.url, [backpack.id, bikeLight.id]);
    cartPage.items().should('have.length', 2);

    cartPage.remove(backpack.name);

    cartPage.items().should('have.length', 1);
    cartPage.item(bikeLight.name).should('be.visible');
    cartPage.badge().should('have.text', '1');
  });

  ['standard_user', 'visual_user'].forEach((username) => {
    it(`${username} pays the listed prices plus tax and gets a confirmation`, () => {
      cy.loginToSauceDemo(username);
      cy.visitWithCart(checkoutPage.informationUrl, [backpack.id, onesie.id]);

      checkoutPage.fillInformation(customer);

      const listed = backpack.price + onesie.price;
      checkoutPage.subtotal().should('eq', listed);
      checkoutPage.tax().then((tax) => {
        expect(tax, 'tax').to.be.greaterThan(0);
        checkoutPage.total().should('eq', listed + tax);
      });

      checkoutPage.finish();
      checkoutPage.completeHeader().should('have.text', 'Thank you for your order!');
      cartPage.badge().should('not.exist');
    });
  });

  const missing: { field: keyof Customer; message: string }[] = [
    { field: 'firstName', message: 'First Name is required' },
    { field: 'lastName', message: 'Last Name is required' },
    { field: 'postalCode', message: 'Postal Code is required' }
  ];

  missing.forEach(({ field, message }) => {
    it(`stops the order when ${field} is missing`, () => {
      cy.loginToSauceDemo();
      cy.visitWithCart(checkoutPage.informationUrl, [onesie.id]);

      checkoutPage.fillInformation({ ...customer, [field]: '' });

      checkoutPage.error().should('contain.text', message);
      cy.location('pathname').should('eq', checkoutPage.informationUrl);
    });
  });

  knownIssue(
    { id: 'KI-7', title: 'problem_user can fill in the checkout form', failsWith: /checkout-step-two/ },
    () => {
      cy.loginToSauceDemo('problem_user');
      cy.visitWithCart(checkoutPage.informationUrl, [onesie.id]);

      checkoutPage.fillInformation(customer);

      cy.location('pathname').should('eq', checkoutPage.overviewUrl);
    }
  );
});
