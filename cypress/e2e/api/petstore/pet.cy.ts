import { type Pet, buildPet } from '../../../support/data/pet';
import { knownIssue } from '../../../support/utils/known-issue';

describe('R6 Petstore API: pet records stay correct', () => {
  it('stores a new pet and returns it by id', () => {
    const pet = buildPet();

    cy.petstore<Pet>('POST', '/pet', pet).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.deep.equal(pet);
    });

    cy.petstore<Pet>('GET', `/pet/${pet.id}`).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.headers['content-type']).to.contain('application/json');
      expect(response.body).to.deep.equal(pet);
    });
  });

  it('changes only the field that was updated', () => {
    const pet = buildPet({ status: 'available' });
    cy.createPet(pet);

    cy.petstore('PUT', '/pet', { ...pet, status: 'sold' })
      .its('status')
      .should('eq', 200);

    cy.petstore<Pet>('GET', `/pet/${pet.id}`)
      .its('body')
      .should('deep.equal', { ...pet, status: 'sold' });
  });

  it('lists a new pet under its status', () => {
    const pet = buildPet({ status: 'pending' });
    cy.createPet(pet);

    cy.petstore<Pet[]>('GET', '/pet/findByStatus?status=pending').then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.find(({ id }) => id === pet.id)).to.deep.equal(pet);
    });
  });

  it('a deleted pet is gone', () => {
    const pet = buildPet();
    cy.createPet(pet);

    cy.petstore('DELETE', `/pet/${pet.id}`).its('status').should('eq', 200);

    cy.petstore('GET', `/pet/${pet.id}`).then((response) => {
      expect(response.status).to.eq(404);
      expect(response.body).to.have.property('message', 'Pet not found');
    });
  });

  it('refuses a body that is not valid JSON', () => {
    cy.petstore('POST', '/pet', '{ "name": "broken"').its('status').should('eq', 400);
  });

  knownIssue(
    { id: 'KI-8', title: 'refuses a pet without the required name', failsWith: /expected 200 to be within 400..499/ },
    () => {
      const petWithoutName = Cypress._.omit(buildPet(), 'name');

      cy.petstore('POST', '/pet', petWithoutName).its('status').should('be.within', 400, 499);
    }
  );

  knownIssue(
    {
      id: 'KI-9',
      title: 'explains a wrong data type as a client error',
      failsWith: /expected 500 to be within 400..499/
    },
    () => {
      cy.petstore('POST', '/pet', { ...buildPet(), id: 'not-a-number' })
        .its('status')
        .should('be.within', 400, 499);
    }
  );
});
