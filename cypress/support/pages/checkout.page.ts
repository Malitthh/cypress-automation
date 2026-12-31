import { toCents } from '../utils/money';

export interface Customer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

const amount = (testId: string) => cy.getByTest(testId).invoke('text').then(toCents);

/** The three checkout screens: your information, overview and complete. */
export const checkoutPage = {
  informationUrl: '/checkout-step-one.html',
  overviewUrl: '/checkout-step-two.html',

  fillInformation(customer: Customer) {
    // cy.type() does not accept an empty text, so an empty value means: leave the field alone.
    Object.entries(customer).forEach(([field, value]) => {
      if (value) cy.getByTest(field).type(value);
    });
    cy.getByTest('continue').click();
  },
  error: () => cy.getByTest('error'),
  subtotal: () => amount('subtotal-label'),
  tax: () => amount('tax-label'),
  total: () => amount('total-label'),
  finish: () => cy.getByTest('finish').click(),
  completeHeader: () => cy.getByTest('complete-header')
};
