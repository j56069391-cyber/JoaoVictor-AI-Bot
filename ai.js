'use strict';
/**
 * Autonomous decision engine (pure + testable).
 * state: { health, hunger, threatDistance, hasShelter, buildingBlocks, food, hasTool, mode, ownerDistance }
 * mode: manual command override ('follow','explore','gather','mine','build','defend','come','stop') or null.
 */
function decide(state) {
  const s = Object.assign({ health: 20, hunger: 20, threatDistance: Infinity, hasShelter: false, buildingBlocks: 0, food: 0, hasTool: false, mode: null, ownerDistance: Infinity }, state || {});
  if (s.mode === 'stop') return { task: 'idle', reason: 'stopped by command', priority: 0 };
  if (s.threatDistance <= 6) return { task: 'escape', reason: 'critical danger nearby', priority: 1 };
  if (s.health <= 6) return { task: 'seek_safety', reason: 'low health', priority: 2 };
  if (s.mode) return { task: s.mode, reason: 'player command', priority: 3 };
  if (s.hunger <= 6 && s.food === 0) return { task: 'find_food', reason: 'hungry, no food', priority: 4 };
  if (!s.hasShelter && s.buildingBlocks < 32) return { task: 'gather', reason: 'no shelter: collect building materials', priority: 5 };
  if (!s.hasShelter) return { task: 'build', reason: 'enough blocks: build shelter', priority: 6 };
  if (!s.hasTool) return { task: 'gather', reason: 'no tools: collect crafting materials', priority: 7 };
  if (s.ownerDistance > 32) return { task: 'come', reason: 'too far from player', priority: 8 };
  return { task: 'explore', reason: 'no emergency: explore', priority: 9 };
}
class Brain {
  constructor(memory) { this.memory = memory; this.mode = null; this.current = null; this.failures = {}; }
  setMode(mode) { this.mode = mode; }
  think(state) {
    const decision = decide({ ...state, mode: this.mode });
    if (!this.current || this.current.task !== decision.task) {
      if (this.current) this.memory.complete(this.current.task, 'switched to ' + decision.task);
      this.current = decision;
    }
    return decision;
  }
  reportFailure(task, reason) {
    this.failures[task] = (this.failures[task] || 0) + 1;
    this.memory.fail(task, reason);
    if (this.failures[task] >= 3) { this.mode = null; this.failures[task] = 0; return 'fallback_explore'; } // recovery
    return 'retry';
  }
}
module.exports = { decide, Brain };
