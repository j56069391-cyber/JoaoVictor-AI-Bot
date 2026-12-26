'use strict';
/** Survival house blueprint (5x5, walls 3 high, roof, door gap).
 *  Placing blocks needs version-specific item-use transactions; blueprint
 *  + material count are real, placement execution is experimental/untested. */
function houseBlueprint(origin) {
  const blocks = [];
  const size = 5, height = 3;
  for (let x = 0; x < size; x++) for (let z = 0; z < size; z++) {
    const edge = x === 0 || z === 0 || x === size - 1 || z === size - 1;
    if (edge) for (let y = 0; y < height; y++) {
      if (x === 2 && z === 0 && y < 2) continue; // door gap
      blocks.push({ x: origin.x + x, y: origin.y + y, z: origin.z + z, part: 'wall' });
    }
    blocks.push({ x: origin.x + x, y: origin.y + height, z: origin.z + z, part: 'roof' });
  }
  return blocks;
}
function materialsNeeded(origin) { return houseBlueprint(origin).length; }
module.exports = { houseBlueprint, materialsNeeded };
