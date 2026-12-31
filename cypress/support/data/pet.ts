import petTemplate from '../../fixtures/petstore/pet.json';

export interface Pet {
  id: number;
  name: string;
  status: string;
  category: { id: number; name: string };
  photoUrls: string[];
  tags: { id: number; name: string }[];
}

/** A pet from the fixture with its own id and name, because the Petstore is shared with everybody. */
export function buildPet(overrides: Partial<Pet> = {}): Pet {
  const id = Date.now() * 1000 + Cypress._.random(0, 999);
  return { ...petTemplate, id, name: `practice-pet-${id}`, ...overrides };
}
