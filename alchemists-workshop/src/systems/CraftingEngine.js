export class CraftingEngine {
  constructor(recipes) {
    this.recipes = recipes;
  }

  attempt({ ingredients, tool, temperature, inventory, discovered }) {
    const ids = [...ingredients].sort();
    if (ids.length !== 2) {
      return { kind: 'incomplete', message: 'Pick 2 different ingredients to put in the cauldron.' };
    }
    const recipe = this.recipes.find((r) => [...r.ingredients].sort().join('|') === ids.join('|'));
    if (!recipe) {
      return {
        kind: 'unknown',
        message: 'Nothing reacted! Check the clues in the Journal tab to see which pairs work together.',
      };
    }
    if (recipe.tool !== tool) {
      const toolNames = {
        mortar: 'Mortar & Pestle',
        dropper: 'Glass Dropper',
        alembic: 'Copper Alembic',
      };
      return {
        kind: 'tool',
        message: `Right ingredients! Switch your tool to the ${toolNames[recipe.tool] || recipe.tool} and try again.`,
      };
    }
    if (temperature < recipe.min) {
      return {
        kind: 'temperature',
        message: `Almost there! Turn the burner UP to ${recipe.min}°–${recipe.max}° (currently ${temperature}°).`,
      };
    }
    if (temperature > recipe.max) {
      return {
        kind: 'temperature',
        message: `Too hot! Turn the burner DOWN to ${recipe.min}°–${recipe.max}° (currently ${temperature}°).`,
      };
    }
    if (!inventory.hasAll(ingredients)) {
      return { kind: 'missing', message: 'One ingredient is no longer in the satchel.' };
    }
    ingredients.forEach((id) => inventory.remove(id));
    const first = !discovered.includes(recipe.id);
    return { kind: 'success', recipe, first };
  }
}
