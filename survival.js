'use strict';
const HOSTILE = ['zombie', 'skeleton', 'spider', 'creeper', 'enderman', 'witch', 'drowned', 'husk', 'stray', 'pillager', 'ravager', 'phantom', 'slime', 'magma', 'blaze', 'ghast', 'wither', 'warden', 'silverfish', 'cave_spider'];
function isHostile(entity) {
  const t = String((entity && (entity.type || entity.name || entity.identifier)) || '').toLowerCase();
  return HOSTILE.some((h) => t.includes(h));
}
function nearestThreat(entities, pos, radius) {
  let best = null, bestD = Infinity;
  for (const e of entities.values()) {
    if (!e.position || !isHostile(e)) continue;
    const d = Math.hypot(e.position.x - pos.x, e.position.z - pos.z);
    if (d < radius && d < bestD) { best = e; bestD = d; }
  }
  return best ? { entity: best, distance: bestD } : null;
}
function fleeTarget(pos, threatPos, distance = 16) {
  const dx = pos.x - threatPos.x, dz = pos.z - threatPos.z;
  const len = Math.hypot(dx, dz) || 1;
  return { x: pos.x + dx / len * distance, y: pos.y, z: pos.z + dz / len * distance };
}
module.exports = { HOSTILE, isHostile, nearestThreat, fleeTarget };
