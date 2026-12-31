export const cartPage = {
  url: '/cart.html',
  item: (name: string) => cy.contains('[data-test="inventory-item"]', name),
  items: () => cy.getByTest('inventory-item'),
  badge: () => cy.getByTest('shopping-cart-badge'),
  remove: (name: string) => cartPage.item(name).contains('button', 'Remove').click()
};
