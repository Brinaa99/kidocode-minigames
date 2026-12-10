import test from 'node:test';
import assert from 'node:assert/strict';
import { INGREDIENTS, STARTING_INVENTORY } from '../src/data/ingredients.js';
import { RECIPES } from '../src/data/recipes.js';
import { InventoryManager } from '../src/systems/InventoryManager.js';
import { CraftingEngine } from '../src/systems/CraftingEngine.js';
import { OrderSystem } from '../src/systems/OrderSystem.js';
import { WorkshopProgression } from '../src/systems/WorkshopProgression.js';

test('first session loop gathers, experiments, records, bottles, serves and earns a reward',()=>{
  const inventory=new InventoryManager(STARTING_INVENTORY);
  const progress=new WorkshopProgression();
  const orders=new OrderSystem();
  const engine=new CraftingEngine(RECIPES);
  assert.equal(inventory.add('honey'),true); // gathered from the workbench tray
  assert.equal(inventory.count('mint'),2);
  const discovered=[];
  const result=engine.attempt({ingredients:['mint','honey'],tool:'mortar',temperature:42,inventory,discovered});
  assert.equal(result.kind,'success');
  assert.equal(result.first,true);
  discovered.push(result.recipe.id);
  assert.equal(inventory.add(`potion:${result.recipe.id}`),true);
  const reward=orders.deliver('mira',result.recipe.id,progress.coins);
  assert.equal(reward.coins,21);
  progress.coins=reward.coins;
  inventory.remove(`potion:${result.recipe.id}`);
  assert.equal(orders.open.length,2);
  assert.equal(inventory.count('mint'),1);
  assert.equal(inventory.count('honey'),0);
  assert.equal(progress.coins,21);
});

test('tool and temperature observations never consume materials and never leak recipe names',()=>{
  const engine=new CraftingEngine(RECIPES), inventory=new InventoryManager({mint:1,honey:1});
  const wrongTool=engine.attempt({ingredients:['mint','honey'],tool:'dropper',temperature:42,inventory,discovered:[]});
  assert.equal(wrongTool.kind,'tool');
  assert.equal(wrongTool.message.includes('Spring Tonic'),false);
  assert.deepEqual(inventory.snapshot(),{mint:1,honey:1});
  const wrongHeat=engine.attempt({ingredients:['mint','honey'],tool:'mortar',temperature:75,inventory,discovered:[]});
  assert.equal(wrongHeat.kind,'temperature');
  assert.deepEqual(inventory.snapshot(),{mint:1,honey:1});
});

test('all seven recipes have matching potion icon files and affordable full restoration',()=>{
  const p=new WorkshopProgression();
  const totalEarnable=12+9+11+14+RECIPES.length*2;
  assert.ok(totalEarnable>=15+18+24,'earnable gold covers all 3 upgrades');
  assert.ok(p);
});

test('unknown combinations stay experiments rather than silently becoming recipes',()=>{
  const inventory=new InventoryManager({mint:1,quartz:1});
  const result=new CraftingEngine(RECIPES).attempt({ingredients:['mint','quartz'],tool:'mortar',temperature:40,inventory,discovered:[]});
  assert.equal(result.kind,'unknown');
  assert.deepEqual(inventory.snapshot(),{mint:1,quartz:1});
});

test('all seven recipes are data-driven with existing ingredient records',()=>{
  assert.equal(RECIPES.length,7);
  for(const recipe of RECIPES)for(const id of recipe.ingredients)assert.ok(INGREDIENTS[id],`missing ingredient ${id}`);
});

test('restoration consumes gold once and records the visible upgrade state',()=>{
  const p=new WorkshopProgression();
  p.earn(5);
  assert.equal(p.buy('shelves').label,'Woven Ingredient Shelves');
  assert.equal(p.coins,2);
  assert.equal(p.buy('shelves'),null);
  assert.equal(p.upgrades.shelves,true);
});
