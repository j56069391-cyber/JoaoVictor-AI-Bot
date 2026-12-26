'use strict';
/** Gathering: walk to dropped item entities (real, via entity tracking).
 *  Chopping trees needs block data + block-break actions (see README limits):
 *  planTreeChop returns the action plan; execution is experimental. */
function nearestItemEntity(entities, pos) {
  let best = null, bestD = Infinity;
  for (const e of entities.values()) {
    if (!e.position || e.kind !== 'item') continue;
    const d = Math.hypot(e.position.x - pos.x, e.position.z - pos.z);
    if (d < bestD) { best = e; bestD = d; }
  }
  return best;
}
function planTreeChop(treeBase) {
  if (!treeBase) return [];
  const steps = [];
  for (let y = 0; y < 4; y++) steps.push({ action: 'break_block', position: { x: treeBase.x, y: treeBase.y + y, z: treeBase.z }, note: 'log' });
  steps.push({ action: 'collect_drops', position: treeBase });
  return steps;
}
module.exports = { nearestItemEntity, planTreeChop };
