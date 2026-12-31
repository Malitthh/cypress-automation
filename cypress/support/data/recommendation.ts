import template from '../../fixtures/quickpizza/recommendation.json';

export interface Ingredient {
  name: string;
  vegetarian: boolean;
}

export interface Recommendation {
  pizza: { id: number; name: string; dough: { name: string }; ingredients: Ingredient[]; tool: string };
  calories: number;
}

/** What the customer asks for. The names are those of the QuickPizza API. */
export interface Wishes {
  maxCaloriesPerSlice: number;
  minNumberOfToppings: number;
  maxNumberOfToppings: number;
  excludedTools: string[];
  mustBeVegetarian: boolean;
  customName: string;
}

/** A stubbed answer of the API. A test changes only the part it is about. */
export function buildRecommendation(pizza: Partial<Recommendation['pizza']> = {}): Recommendation {
  return { ...template, pizza: { ...template.pizza, ...pizza } };
}
