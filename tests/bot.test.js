'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { decide, Brain } = require('../ai');
const { BotMemory } = require('../memory');
const { Inventory } = require('../inventory');
const { validateConfig } = require('../config');
const { Navigator, stepToward, distXZ } = require('../navigation');
const { isHostile, fleeTarget } = require('../survival');
const { combatDecision } = require('../combat');
const { nextCraft, canCraft, RECIPES } = require('../crafting');
const { houseBlueprint } = require('../building');
const { planMine } = require('../mining');

test('AI priority: danger beats everything', () => {
  assert.strictEqual(decide({ threatDistance: 3, mode: 'follow', health: 20 }).task, 'escape');
});
test('AI priority: low health beats command', () => {
  assert.strictEqual(decide({ health: 4, mode: 'explore' }).task, 'seek_safety');
});
test('AI priority: stop idles', () => assert.strictEqual(decide({ mode: 'stop', threatDistance: 1 }).task, 'idle'));
test('AI priority: command mode respected', () => assert.strictEqual(decide({ mode: 'follow' }).task, 'follow'));
test('AI priority: hungry no food finds food', () => {
  assert.strictEqual(decide({ hunger: 3, food: 0, hasShelter: true, hasTool: true }).task, 'find_food');
});
test('AI priority: gather blocks before building', () => {
  assert.strictEqual(decide({ hasShelter: false, buildingBlocks: 5 }).task, 'gather');
  assert.strictEqual(decide({ hasShelter: false, buildingBlocks: 64 }).task, 'build');
});
test('AI priority: explore when all good', () => {
  assert.strictEqual(decide({ hasShelter: true, hasTool: true, ownerDistance: 5 }).task, 'explore');
});
test('Brain recovery after 3 failures', () => {
  const b = new Brain(new BotMemory()); b.setMode('gather');
  assert.strictEqual(b.reportFailure('gather', 'x'), 'retry');
  b.reportFailure('gather', 'x');
  assert.strictEqual(b.reportFailure('gather', 'x'), 'fallback_explore');
  assert.strictEqual(b.mode, null);
});
test('Memory tracks completed tasks', () => {
  const m = new BotMemory(); m.complete('build'); m.complete('build');
  assert.ok(m.hasCompleted('build')); assert.strictEqual(m.countCompleted('build'), 2);
  const s = m.snapshot(); const m2 = new BotMemory(); m2.restore(s);
  assert.ok(m2.hasCompleted('build'));
});
test('Inventory counts and helpers', () => {
  const inv = new Inventory();
  inv.applyContent({ input: [{ name: 'minecraft:oak_log', count: 10 }, { name: 'minecraft:apple', count: 2 }, null] });
  assert.strictEqual(inv.count('log'), 10);
  assert.strictEqual(inv.food(), 2);
  assert.ok(inv.buildingBlocks() >= 10);
  inv.applySlot({ slot: 0, item: { name: 'minecraft:stone_pickaxe', count: 1 } });
  assert.ok(inv.hasTool());
});
test('Config validation', () => {
  assert.strictEqual(validateConfig({}).errors.length, 0);
  assert.ok(validateConfig({ port: 99999 }).errors.length > 0);
  assert.ok(validateConfig({ password: 'x' }).errors.length > 0);
  assert.ok(validateConfig({ movementMode: 'fly' }).errors.length > 0);
});
test('Navigation steps toward target and arrives', () => {
  const next = stepToward({ x: 0, y: 64, z: 0 }, { x: 10, y: 64, z: 0 }, 4, 1);
  assert.ok(next.x > 0 && next.x <= 4);
  const nav = new Navigator(); nav.goTo({ x: 1, y: 64, z: 0 });
  assert.strictEqual(nav.tick({ x: 0.5, y: 64, z: 0 }, 4, 0.1), null);
  assert.ok(distXZ({ x: 0, z: 0 }, { x: 3, z: 4 }) === 5);
});
test('Survival: hostile detection and flee direction', () => {
  assert.ok(isHostile({ type: 'minecraft:zombie' }));
  assert.ok(!isHostile({ type: 'minecraft:pig' }));
  const t = fleeTarget({ x: 0, y: 64, z: 0 }, { x: 5, y: 64, z: 0 });
  assert.ok(t.x < 0);
});
test('Combat decision', () => {
  assert.strictEqual(combatDecision({ health: 20, threatDistance: 20, hasWeapon: true }), 'ignore');
  assert.strictEqual(combatDecision({ health: 4, threatDistance: 2, hasWeapon: true }), 'escape');
  assert.strictEqual(combatDecision({ health: 20, threatDistance: 2, hasWeapon: true }), 'attack');
});
test('Crafting planner', () => {
  const inv = new Inventory();
  inv.applyContent({ input: [{ name: 'oak_log', count: 4 }] });
  assert.ok(canCraft(RECIPES[0], inv));
  assert.strictEqual(nextCraft(inv).result, 'planks');
});
test('Blueprint and mine plan have steps', () => {
  const bp = houseBlueprint({ x: 0, y: 64, z: 0 });
  assert.ok(bp.length > 40);
  assert.ok(!bp.some((b) => b.x === 2 && b.z === 0 && b.y === 64)); // door gap
  assert.ok(planMine({ x: 0, y: 64, z: 0 }, 4).length >= 12);
});
