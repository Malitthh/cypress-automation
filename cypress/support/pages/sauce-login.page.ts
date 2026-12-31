export const sauceLoginPage = {
  visit: () => cy.visit('/'),

  login(username: string, password: string) {
    cy.getByTest('username').type(username);
    cy.getByTest('password').type(password, { log: false });
    cy.getByTest('login-button').click();
  }
};
