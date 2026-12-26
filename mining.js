'use strict';
/** Mining planner. Executing block breaks requires version-specific
 *  block_action packets inside player_auth_input + decoded chunks, which
 *  bedrock-protocol alone does not provide. Plan is real; execution is
 *  experimental (config.experimentalBlockActions) and untested. */
function planMine(origin, depth = 8) {
  const steps = [];
  for (let i = 1; i <= depth; i++) {
    steps.push({ action: 'break_block', position: { x: origin.x + i, y: origin.y, z: origin.z }, note: 'tunnel' });
    steps.push({ action: 'break_block', position: { x: origin.x + i, y: origin.y + 1, z: origin.z }, note: 'tunnel headroom' });
    steps.push({ action: 'move', position: { x: origin.x + i, y: origin.y, z: origin.z } });
  }
  steps.push({ action: 'collect_drops', position: origin });
  return steps;
}
const ORE_HINTS = { stone: 'y<=64 cliffs/caves', coal: 'hillsides', iron: 'caves y<64', diamond: 'deep y<16 (needs iron pickaxe)' };
module.exports = { planMine, ORE_HINTS };
