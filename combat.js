'use strict';
/** Combat decisions (real logic). Attacking needs version-specific
 *  inventory_transaction / player_action packets — experimental, untested.
 *  Default policy is escape, which only needs movement. */
const { isHostile } = require('./survival');
function combatDecision(state) {
  const { health, threatDistance, hasWeapon } = state;
  if (threatDistance > 8) return 'ignore';
  if (health <= 8 || !hasWeapon) return 'escape';
  if (threatDistance > 3) return 'approach';
  return 'attack';
}
function nearestHostile(entities, pos) {
  let best = null, bestD = Infinity;
  for (const e of entities.values()) {
    if (!e.position || !isHostile(e)) continue;
    const d = Math.hypot(e.position.x - pos.x, e.position.z - pos.z);
    if (d < bestD) { best = e; bestD = d; }
  }
  return best ? { entity: best, distance: bestD } : null;
}
module.exports = { combatDecision, nearestHostile };
