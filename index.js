'use strict';
/**
 * JoaoVictor AI Bot — autonomous Minecraft Bedrock bot.
 * Uses PrismarineJS bedrock-protocol. No credentials in code/config:
 * online mode uses Microsoft/Xbox device-code sign-in handled by the library;
 * offline mode only works on servers that allow offline auth. Only connect
 * to servers you own or have permission to use a bot on.
 */
const path = require('path');
const { loadConfig } = require('./config');
const { Brain } = require('./ai');
const { BotMemory } = require('./memory');
const { Inventory } = require('./inventory');
const { Navigator, distXZ } = require('./navigation');
const { Movement } = require('./movement');
const { nearestThreat, fleeTarget } = require('./survival');
const { nearestItemEntity } = require('./gathering');
const { combatDecision, nearestHostile } = require('./combat');
const { nextCraft } = require('./crafting');
const { houseBlueprint } = require('./building');
const { planMine } = require('./mining');

const config = loadConfig(process.env.BOT_CONFIG || path.join(__dirname, 'config.json'));
const log = (...a) => console.log(new Date().toISOString(), ...a);

if (!config.allowConnect) {
  console.log('allowConnect=false in config.json — not connecting.');
  console.log('Edit config.json (host/port/username), set "allowConnect": true only for a server you own or have permission to bot on, then run: npm start');
  process.exit(0);
}

let bedrock;
try { bedrock = require('bedrock-protocol'); }
catch { console.error('Missing dependency. Run: npm install'); process.exit(1); }

const memory = new BotMemory();
const brain = new Brain(memory);
const inventory = new Inventory();
const nav = new Navigator();
const entities = new Map(); // runtimeId -> {kind,type,username,position}
let health = 20, hunger = 20, spawned = false, attempts = 0;
let movement = null, client = null, aiTimer = null, moveTimer = null;

function chat(message) {
  if (!client) return;
  try {
    client.queue('text', { type: 'chat', needs_translation: false, source_name: client.username || config.username, xuid: '', platform_chat_id: '', filtered_message: '', message: String(message).slice(0, 240) });
  } catch (e) { log('[chat] failed:', e.message); }
}
function ownerEntity() {
  for (const e of entities.values()) if (e.kind === 'player' && config.ownerNames.includes(e.username)) return e;
  for (const e of entities.values()) if (e.kind === 'player') return e; // fallback: first player
  return null;
}
function statusText() {
  const p = movement ? movement.position : { x: 0, y: 0, z: 0 };
  return `HP ${health} food ${hunger} pos ${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)} task ${brain.current ? brain.current.task : '-'} inv ${JSON.stringify(inventory.summary()).slice(0, 120)}`;
}

const COMMANDS = {
  '!help': () => chat('Commands: !follow !stop !explore !gather !mine !build !defend !come !status !help'),
  '!status': () => chat(statusText()),
  '!stop': () => { brain.setMode('stop'); nav.stop(); chat('Stopped.'); },
  '!follow': () => { brain.setMode('follow'); chat('Following you!'); },
  '!come': () => { brain.setMode('come'); chat('Coming!'); },
  '!explore': () => { brain.setMode('explore'); chat('Exploring.'); },
  '!gather': () => { brain.setMode('gather'); chat('Gathering (dropped items; trees need block actions - see README).'); },
  '!mine': () => { brain.setMode('mine'); const p = movement.position; chat(`Mine plan: ${planMine(p).length} steps east. Block breaking is experimental/untested.`); },
  '!build': () => { brain.setMode('build'); const bp = houseBlueprint(movement.position); memory.setHome(movement.position); chat(`House blueprint here: ${bp.length} blocks needed, I have ${inventory.buildingBlocks()}. Placement experimental.`); },
  '!defend': () => { brain.setMode('defend'); chat('Defending (escape if weak).'); },
};

function aiTick() {
  if (!spawned || !movement) return;
  const pos = movement.position;
  const threat = nearestThreat(entities, pos, config.dangerRadius + 8);
  const owner = ownerEntity();
  const decision = brain.think({
    health, hunger,
    threatDistance: threat ? threat.distance : Infinity,
    hasShelter: !!memory.home && memory.hasCompleted('build'),
    buildingBlocks: inventory.buildingBlocks(), food: inventory.food(),
    hasTool: inventory.hasTool(),
    ownerDistance: owner && owner.position ? distXZ(pos, owner.position) : Infinity,
  });
  switch (decision.task) {
    case 'escape': case 'seek_safety':
      if (threat) nav.goTo(fleeTarget(pos, threat.entity.position));
      else if (owner && owner.position) nav.goTo(owner.position);
      break;
    case 'follow': case 'come':
      if (owner && owner.position && distXZ(pos, owner.position) > config.followDistance) nav.goTo(owner.position);
      else nav.stop();
      break;
    case 'explore': case 'find_food': {
      if (!nav.target) {
        const a = Math.random() * Math.PI * 2, r = config.exploreRadius * (0.5 + Math.random() * 0.5);
        nav.goTo({ x: pos.x + Math.cos(a) * r, y: pos.y, z: pos.z + Math.sin(a) * r });
        memory.visit(pos);
      }
      break;
    }
    case 'gather': {
      const item = nearestItemEntity(entities, pos);
      if (item) nav.goTo(item.position);
      else if (!nav.target) { const a = Math.random() * Math.PI * 2; nav.goTo({ x: pos.x + Math.cos(a) * 16, y: pos.y, z: pos.z + Math.sin(a) * 16 }); }
      const craft = nextCraft(inventory);
      if (craft) log('[craft] next craft ready:', craft.result, '(execution needs item_stack_request - untested)');
      break;
    }
    case 'defend': {
      const h = nearestHostile(entities, pos);
      const act = combatDecision({ health, threatDistance: h ? h.distance : Infinity, hasWeapon: inventory.has('sword') });
      if (act === 'escape' && h) nav.goTo(fleeTarget(pos, h.entity.position));
      else if (act === 'approach' && h) nav.goTo(h.entity.position);
      else if (owner && owner.position) nav.goTo(owner.position);
      break;
    }
    case 'build': case 'mine':
      log(`[${decision.task}] planner ready; block actions experimental=${config.experimentalBlockActions} (see README limits)`);
      brain.setMode(null); memory.complete(decision.task, 'plan only');
      break;
    default: break; // idle
  }
}
function moveTick() {
  if (!spawned || !movement) return;
  const next = nav.tick(movement.position, 4.3, config.movementTickMs / 1000);
  if (next) { movement.lookAt(next); movement.setPosition(next); }
  movement.send();
}

function connect() {
  attempts++;
  const options = { host: config.host, port: config.port, username: config.username, offline: config.offline };
  if (config.version) options.version = config.version;
  log(`Connecting to ${config.host}:${config.port} as ${config.username} (offline=${config.offline}) attempt ${attempts}`);
  client = bedrock.createClient(options);
  movement = new Movement(client, config, log);

  client.on('join', () => log('Joined server (authenticated).'));
  client.on('spawn', () => {
    spawned = true; log('Spawned in world.');
    clearInterval(aiTimer); clearInterval(moveTimer);
    aiTimer = setInterval(aiTick, config.aiTickMs);
    moveTimer = setInterval(moveTick, config.movementTickMs);
    setTimeout(() => chat('JoaoVictor AI Bot online! Type !help'), 1500);
  });
  client.on('start_game', (p) => {
    if (p.player_position) movement.setPosition(p.player_position);
    if (p.runtime_entity_id != null) movement.runtimeEntityId = p.runtime_entity_id;
    log('start_game: position', movement.position);
  });
  client.on('set_health', (p) => { if (p.health != null) health = p.health; });
  client.on('update_attributes', (p) => {
    for (const a of p.attributes || []) {
      if (/health/i.test(a.name || '')) health = a.current != null ? a.current : health;
      if (/hunger|food/i.test(a.name || '')) hunger = a.current != null ? a.current : hunger;
    }
  });
  const upsert = (kind) => (p) => {
    const id = p.runtime_entity_id != null ? p.runtime_entity_id : p.runtime_id;
    if (id == null) return;
    entities.set(String(id), { kind, type: p.entity_type || p.type || p.identifier || '', username: p.username || '', position: p.position || null });
  };
  client.on('add_player', upsert('player'));
  client.on('add_entity', upsert('entity'));
  client.on('add_item_entity', upsert('item'));
  client.on('remove_entity', (p) => entities.delete(String(p.entity_id_self != null ? p.entity_id_self : p.runtime_entity_id)));
  const moveEnt = (p) => {
    const id = String(p.runtime_entity_id != null ? p.runtime_entity_id : p.runtime_id);
    const e = entities.get(id);
    if (e && p.position) e.position = p.position;
    if (movement.runtimeEntityId != null && id === String(movement.runtimeEntityId) && p.position) movement.setPosition(p.position);
  };
  client.on('move_entity', moveEnt);
  client.on('move_player', moveEnt);
  client.on('inventory_content', (p) => inventory.applyContent(p));
  client.on('inventory_slot', (p) => inventory.applySlot(p));
  client.on('text', (p) => {
    const msg = (p.message || '').trim();
    if (!msg || p.source_name === (client.username || config.username)) return;
    log(`[chat] ${p.source_name}: ${msg}`);
    const cmd = msg.split(/\s+/)[0].toLowerCase();
    if (COMMANDS[cmd]) {
      if (config.ownerNames.length && !config.ownerNames.includes(p.source_name)) { log('Ignoring command from non-owner', p.source_name); return; }
      try { COMMANDS[cmd](); } catch (e) { log('[command] error', e.message); }
    }
  });
  client.on('kick', (p) => log('Kicked:', JSON.stringify(p).slice(0, 300)));
  client.on('error', (e) => log('Client error:', e && e.message));
  client.on('close', () => {
    spawned = false; clearInterval(aiTimer); clearInterval(moveTimer);
    log('Connection closed.');
    if (config.reconnect.enabled && attempts <= config.reconnect.maxAttempts) {
      log(`Reconnecting in ${config.reconnect.delayMs}ms...`);
      setTimeout(connect, config.reconnect.delayMs);
    }
  });
}
connect();
process.on('SIGINT', () => { log('Bye!'); try { client && client.close(); } catch {} process.exit(0); });
