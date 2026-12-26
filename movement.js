'use strict';
/**
 * Movement over the Bedrock protocol.
 * Modern servers use server-authoritative movement: the client sends
 * `player_auth_input` every tick. Older/client-authoritative servers accept
 * `move_player`. Packet field shapes differ between protocol versions, so
 * sending is wrapped: on serializer error we fall back / disable and log.
 * This is best-effort and MUST be verified against your server version.
 */
class Movement {
  constructor(client, config, log) {
    this.client = client; this.config = config; this.log = log || console.log;
    this.position = { x: 0, y: 64, z: 0 }; this.yaw = 0; this.pitch = 0;
    this.runtimeEntityId = null; this.tick = 0n; this.mode = config.movementMode || 'auto';
    this.disabled = false;
  }
  setPosition(p) { if (p && [p.x, p.y, p.z].every(Number.isFinite)) this.position = { x: p.x, y: p.y, z: p.z }; }
  lookAt(target) {
    const dx = target.x - this.position.x, dz = target.z - this.position.z, dy = target.y - this.position.y;
    this.yaw = Math.atan2(-dx, dz) * 180 / Math.PI;
    this.pitch = -Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
  }
  send() {
    if (this.disabled || this.mode === 'none') return false;
    this.tick += 1n;
    const pos = this.position;
    const tryAuth = () => this.client.queue('player_auth_input', {
      pitch: this.pitch, yaw: this.yaw, position: pos,
      move_vector: { x: 0, z: 1 }, head_yaw: this.yaw,
      input_data: {}, input_mode: 'mouse', play_mode: 'normal',
      interaction_model: 'touch', interact_pitch: this.pitch, interact_yaw: this.yaw,
      tick: this.tick, delta: { x: 0, y: 0, z: 0 },
    });
    const tryMove = () => this.client.queue('move_player', {
      runtime_entity_id: this.runtimeEntityId || 0, position: pos,
      pitch: this.pitch, yaw: this.yaw, head_yaw: this.yaw,
      mode: 'normal', on_ground: true, ridden_runtime_entity_id: 0, tick: this.tick,
    });
    try {
      if (this.mode === 'move_player') tryMove(); else tryAuth();
      return true;
    } catch (err) {
      this.log('[movement] packet failed (' + err.message + '), trying fallback');
      try { if (this.mode === 'move_player') tryAuth(); else tryMove(); this.mode = this.mode === 'move_player' ? 'auth' : 'move_player'; return true; }
      catch (err2) { this.log('[movement] disabled: ' + err2.message + ' — check movementMode for your version'); this.disabled = true; return false; }
    }
  }
}
module.exports = { Movement };
