export const pizzaLoginPage = {
  visit() {
    cy.intercept('POST', '/api/csrf-token').as('loginPageReady');
    cy.visit('/login');
    // The form only works after the script of the page has asked for this token.
    cy.wait('@loginPageReady');
  },

  login(username: string, password: string) {
    cy.get('#username').type(username);
    cy.get('#password').type(password, { log: false });
    cy.contains('button', 'Sign in').click();
  },

  logoutButton: () => cy.contains('button', 'Logout')
};
