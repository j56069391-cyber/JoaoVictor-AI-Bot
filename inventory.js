'use strict';
/** Tracks inventory from inventory_content / inventory_slot packets (best-effort, version-tolerant). */
function itemName(item) {
  if (!item) return null;
  return item.name || item.item_name || (item.network_id != null ? `id:${item.network_id}` : null);
}
function itemCount(item) { return (item && (item.count != null ? item.count : item.stack_size)) || 0; }
class Inventory {
  constructor() { this.slots = new Map(); }
  setSlot(index, item) {
    const name = itemName(item);
    if (!name || itemCount(item) <= 0) this.slots.delete(index);
    else this.slots.set(index, { name, count: itemCount(item), raw: item });
  }
  applyContent(packet) {
    const input = packet && (packet.input || packet.items || packet.inventory);
    if (!Array.isArray(input)) return false;
    input.forEach((item, i) => this.setSlot(i, item));
    return true;
  }
  applySlot(packet) {
    if (!packet || packet.slot == null) return false;
    this.setSlot(packet.slot, packet.item || packet.new_item);
    return true;
  }
  count(match) {
    let total = 0;
    for (const s of this.slots.values()) if (s.name.includes(match)) total += s.count;
    return total;
  }
  has(match, n = 1) { return this.count(match) >= n; }
  summary() {
    const out = {};
    for (const s of this.slots.values()) out[s.name] = (out[s.name] || 0) + s.count;
    return out;
  }
  buildingBlocks() { return this.count('plank') + this.count('log') + this.count('cobblestone') + this.count('dirt') + this.count('stone'); }
  food() { return this.count('apple') + this.count('bread') + this.count('cooked') + this.count('carrot') + this.count('potato') + this.count('beef') + this.count('porkchop') + this.count('chicken') + this.count('mutton'); }
  hasTool() { return this.has('pickaxe') || this.has('axe') || this.has('sword'); }
}
module.exports = { Inventory, itemName, itemCount };
