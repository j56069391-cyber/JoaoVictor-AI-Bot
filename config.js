'use strict';
const fs = require('fs');
const DEFAULTS = { host: '127.0.0.1', port: 19132, username: 'JoaoVictorBot', offline: true, version: '', allowConnect: false, ownerNames: [], aiTickMs: 500, movementTickMs: 100, movementMode: 'auto', followDistance: 3, dangerRadius: 8, exploreRadius: 24, reconnect: { enabled: false, delayMs: 10000, maxAttempts: 3 }, experimentalBlockActions: false };
function validateConfig(cfg) {
  const errors = [];
  const c = { ...DEFAULTS, ...(cfg || {}) };
  if (typeof c.host !== 'string' || !c.host) errors.push('host must be a non-empty string');
  if (!Number.isInteger(c.port) || c.port < 1 || c.port > 65535) errors.push('port must be 1-65535');
  if (typeof c.username !== 'string' || !c.username) errors.push('username required');
  if (typeof c.offline !== 'boolean') errors.push('offline must be boolean');
  if (!['auto', 'auth', 'move_player', 'none'].includes(c.movementMode)) errors.push('movementMode invalid');
  if (!(c.aiTickMs >= 100)) errors.push('aiTickMs must be >= 100 (Galaxy A05s friendly)');
  if ('password' in c || 'token' in c) errors.push('never put password/token in config');
  return { config: c, errors };
}
function loadConfig(path) {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(path, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const { config, errors } = validateConfig(raw);
  if (errors.length) throw new Error('Invalid config: ' + errors.join('; '));
  return config;
}
module.exports = { DEFAULTS, validateConfig, loadConfig };
