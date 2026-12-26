'use strict';
/** Task memory: completed/failed tasks, visited points, home. In-memory + optional JSON snapshot. */
class BotMemory {
  constructor() { this.completed = []; this.failed = []; this.visited = []; this.home = null; this.notes = {}; }
  complete(task, detail) { this.completed.push({ task, detail: detail || '', at: Date.now() }); if (this.completed.length > 200) this.completed.shift(); }
  fail(task, reason) { this.failed.push({ task, reason: String(reason || ''), at: Date.now() }); if (this.failed.length > 200) this.failed.shift(); }
  hasCompleted(task) { return this.completed.some((e) => e.task === task); }
  countCompleted(task) { return this.completed.filter((e) => e.task === task).length; }
  visit(pos) { this.visited.push({ x: pos.x, y: pos.y, z: pos.z }); if (this.visited.length > 500) this.visited.shift(); }
  setHome(pos) { this.home = pos ? { x: pos.x, y: pos.y, z: pos.z } : null; }
  snapshot() { return JSON.parse(JSON.stringify({ completed: this.completed, failed: this.failed, visited: this.visited, home: this.home, notes: this.notes })); }
  restore(s) { if (!s) return; this.completed = s.completed || []; this.failed = s.failed || []; this.visited = s.visited || []; this.home = s.home || null; this.notes = s.notes || {}; }
}
module.exports = { BotMemory };
