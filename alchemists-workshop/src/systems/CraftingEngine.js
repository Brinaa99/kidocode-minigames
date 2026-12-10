export class CraftingEngine {
  constructor(recipes){this.recipes=recipes;}
  attempt({ingredients,tool,temperature,inventory,discovered}){
    const ids=[...ingredients].sort();
    if(ids.length!==2)return {kind:'incomplete',message:'Choose two different materials to begin.'};
    const recipe=this.recipes.find(r=>[...r.ingredients].sort().join('|')===ids.join('|'));
    if(!recipe)return {kind:'unknown',message:'The materials settle without a useful reaction. Try changing the tool or the ingredients.'};
    if(recipe.tool!==tool)return {kind:'tool',message:`This combination needs a ${recipe.tool}. The tool changes how finely the solid is broken up or how the mixture is handled.`};
    if(temperature<recipe.min||temperature>recipe.max)return {kind:'temperature',message:`The mixture is outside its useful range (${recipe.min}–${recipe.max}°). Adjust the burner and observe again.`};
    if(!inventory.hasAll(ingredients))return {kind:'missing',message:'One ingredient is no longer in the satchel.'};
    ingredients.forEach(id=>inventory.remove(id));
    const first=!discovered.includes(recipe.id);
    return {kind:'success',recipe,first};
  }
}
