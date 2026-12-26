'use strict';
/** Crafting planner. Real crafting needs item_stack_request packets with
 *  server recipe ids from crafting_data — version/server specific, untested.
 *  This module decides WHAT to craft next from inventory (real logic). */
const RECIPES = [
  { result: 'planks', needs: { log: 1 }, gives: 4 },
  { result: 'stick', needs: { planks: 2 }, gives: 4 },
  { result: 'crafting_table', needs: { planks: 4 }, gives: 1 },
  { result: 'wooden_pickaxe', needs: { planks: 3, stick: 2 }, gives: 1 },
  { result: 'wooden_axe', needs: { planks: 3, stick: 2 }, gives: 1 },
  { result: 'wooden_sword', needs: { planks: 2, stick: 1 }, gives: 1 },
  { result: 'stone_pickaxe', needs: { cobblestone: 3, stick: 2 }, gives: 1 },
  { result: 'stone_sword', needs: { cobblestone: 2, stick: 1 }, gives: 1 },
  { result: 'furnace', needs: { cobblestone: 8 }, gives: 1 },
  { result: 'torch', needs: { coal: 1, stick: 1 }, gives: 4 },
];
function canCraft(recipe, inventory) {
  return Object.entries(recipe.needs).every(([item, n]) => inventory.count(item) >= n);
}
function nextCraft(inventory) {
  const goals = ['crafting_table', 'wooden_pickaxe', 'wooden_axe', 'wooden_sword', 'stone_pickaxe', 'stone_sword', 'furnace', 'torch'];
  for (const g of goals) {
    if (inventory.count(g) > 0) continue;
    const recipe = RECIPES.find((r) => r.result === g);
    if (canCraft(recipe, inventory)) return recipe;
    // craft prerequisites first
    for (const [item] of Object.entries(recipe.needs)) {
      const pre = RECIPES.find((r) => r.result === item);
      if (pre && canCraft(pre, inventory)) return pre;
    }
    return null; // need to gather more
  }
  return null;
}
module.exports = { RECIPES, canCraft, nextCraft };
