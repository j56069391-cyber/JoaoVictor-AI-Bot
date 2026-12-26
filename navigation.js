'use strict';
/**
 * Lightweight navigation. NOTE: bedrock-protocol alone does not decode chunks
 * into a voxel world, so true block-aware A* pathfinding is not possible here
 * without an extra world provider. This module does straight-line steering
 * with stuck detection and detour waypoints (closest functional alternative).
 */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function yawTo(from, to) { return Math.atan2(-(to.x - from.x), to.z - from.z) * 180 / Math.PI; }
function stepToward(from, to, speed, dtSec) {
  const d = distXZ(from, to);
  if (d < 0.01) return { ...from };
  const step = Math.min(d, speed * dtSec);
  return { x: from.x + (to.x - from.x) / d * step, y: from.y + Math.max(-1, Math.min(1, to.y - from.y)) * Math.min(1, dtSec), z: from.z + (to.z - from.z) / d * step };
}
class Navigator {
  constructor() { this.target = null; this.lastPos = null; this.stuckTicks = 0; this.detour = null; }
  goTo(target) { this.target = target; this.stuckTicks = 0; this.detour = null; }
  stop() { this.target = null; this.detour = null; }
  /** Returns next desired position, or null when arrived/idle. */
  tick(pos, speed, dtSec, arriveRadius = 1.2) {
    const goal = this.detour || this.target;
    if (!goal) return null;
    if (this.lastPos && distXZ(pos, this.lastPos) < 0.02) this.stuckTicks++; else this.stuckTicks = 0;
    this.lastPos = { ...pos };
    if (this.stuckTicks > 20 && !this.detour) { // detour sideways to escape obstacle
      this.detour = { x: pos.x + (Math.random() < 0.5 ? -3 : 3), y: pos.y, z: pos.z + (Math.random() < 0.5 ? -3 : 3) };
      this.stuckTicks = 0;
    }
    if (distXZ(pos, goal) <= arriveRadius) {
      if (this.detour) { this.detour = null; return this.tick(pos, speed, dtSec, arriveRadius); }
      this.target = null; return null;
    }
    return stepToward(pos, goal, speed, dtSec);
  }
}
module.exports = { dist, distXZ, yawTo, stepToward, Navigator };
