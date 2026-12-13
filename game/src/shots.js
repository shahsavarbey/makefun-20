import { newRun, chooseNode, startBattle, playCard, endTurn, usePotion, chooseRewardCard, skipReward, leaveToMap, buyShopCard, buyShopRelic, buyShopPotion, removeCardAtShop, restHeal, restUpgrade, chooseEvent } from './engine.js';
import { createRandom } from './random.js';
import { CARD_POOL, makeCard, RELICS, POTIONS } from './cards.js';
import { ENEMY_POOL, BOSSES, intentFor } from './enemies.js';
import { generateMap, nodeXY, nodeById } from './map.js';

export function richRun(game, act, floor) {
  game.act = act;
  game.floor = floor;
  game.maxHp = 84;
  game.hp = 63;
  game.gold = 342;
  
  // Deck = 24 instances picked across CARD_POOL (every 6th card, some upgraded)
  game.deck = [];
  for (let i = 0; i < 24; i++) {
    const cardDef = CARD_POOL[(i * 6) % CARD_POOL.length];
    const upgraded = i % 3 === 0;
    game.deck.push(makeCard(cardDef.id, upgraded));
  }

  // Relics = first 8 RELICS ids
  game.relics = RELICS.slice(0, 8).map(r => r.id);

  // Potions = 3 POTIONS ids
  game.potions = [POTIONS[0].id, POTIONS[1].id, POTIONS[2].id];

  game.score = 1420;
  game.kills = 12;
  game.cardsPlayed = 58;

  // Map = generateMap
  game.map = generateMap(createRandom(99 + act), act);

  // Mark a visited path: pick chain from start node following next[0] up to floor
  const startList = game.map.nodes.filter(n => n.floor === 0);
  let curr = startList[0] || game.map.nodes[0];
  const visitedIds = [];
  if (curr) {
    curr.visited = true;
    visitedIds.push(curr.id);
  }

  for (let f = 1; f <= floor; f++) {
    if (curr && curr.next && curr.next.length > 0) {
      const nextId = curr.next[0];
      const nextNode = nodeById(game.map, nextId);
      if (nextNode) {
        nextNode.visited = true;
        visitedIds.push(nextNode.id);
        curr = nextNode;
      }
    }
  }

  game.currentNodeId = curr ? curr.id : (game.map.nodes[0] ? game.map.nodes[0].id : null);
  const current = nodeById(game.map, game.currentNodeId);
  game.availableIds = current && current.next ? [...current.next] : [];

  game.animT = 2.4;
  game.mouse = { x: 0, y: 0 };
  game.particles = [];
  for (let i = 0; i < 50; i++) {
    const colorKey = Object.keys({ '#ff4757': 1, '#2e9bff': 1, '#2ed573': 1, '#ffc21f': 1, '#8b5cf6': 1, '#ff6bcd': 1 })[i % 6];
    game.particles.push({
      x: (i * 173) % 1280,
      y: (i * 97) % 560,
      vx: 0,
      vy: 0,
      color: colorKey,
      t: 1,
      size: 4 + (i % 5)
    });
  }

  return game;
}

export function stageShot(name, game) {
  // Fresh newRun(7) mutated into rich scene
  newRun(7); // ensures helpers/initializers are happy
  const run = game;

  if (name === 'cover') {
    richRun(run, 2, 9);
    run.hp = 63;
    run.maxHp = 84;
    run.gold = 342;
    run.screen = 'battle';
    run.battle = {
      kind: 'elite',
      banner: 'ELITE BATTLE \u2014 FLOOR 9',
      turn: 4,
      energy: 2,
      maxEnergy: 3,
      block: 12,
      strength: 2,
      dexterity: 1,
      vulnerable: 0,
      weak: 1,
      powers: ['Solar Aura'],
      enemies: [
        {
          name: 'Gleaming Prism Beetle',
          hp: 55,
          maxHp: 78,
          shape: 'crab',
          color: '#12c9c0',
          dark: '#0e6655',
          accent: '#ffc21f',
          block: 8,
          vulnerable: 0,
          poison: 0,
          intent: { type: 'attack', value: 14, label: '14', icon: '!' }
        },
        {
          name: 'Radiant Coral Knight',
          hp: 68,
          maxHp: 95,
          shape: 'fox',
          color: '#ff8a1e',
          dark: '#78281f',
          accent: '#ff6bcd',
          block: 15,
          vulnerable: 2,
          poison: 0,
          intent: { type: 'buff', value: 2, label: 'Buff', icon: '▲' }
        },
        {
          name: 'Gleaming Gumdrop Imp',
          hp: 42,
          maxHp: 65,
          shape: 'wing',
          color: '#8b5cf6',
          dark: '#4a235a',
          accent: '#2e9bff',
          block: 0,
          vulnerable: 0,
          poison: 3,
          intent: { type: 'attackMulti', value: 9, hits: 2, label: '9x2', icon: '!!' }
        }
      ],
      hand: [
        makeCard('ember-0', true),
        makeCard('frost-0', false),
        makeCard('storm-2', true),
        makeCard('solar-0', false),
        makeCard('umbral-10', false),
        makeCard('verdant-0', false)
      ],
      drawPile: [],
      discard: [],
      exhaust: [],
      log: [
        'Ember Slash hits for 18',
        'Gained 12 Block',
        'Storm Volley hits twice',
        'Enemy intends to attack for 14',
        'Potion ready: Solar Tonic'
      ],
      floaters: [
        { x: 900, y: 210, text: '-18', color: '#ff4757', t: 0.6 },
        { x: 1080, y: 180, text: '-9', color: '#ff4757', t: 0.4 },
        { x: 300, y: 300, text: '+12 BLOCK', color: '#2e9bff', t: 0.5 },
        { x: 760, y: 150, text: 'VULNERABLE', color: '#8b5cf6', t: 0.7 }
      ],
      selected: 1
    };
    for (let i = 0; i < 14; i++) run.battle.drawPile.push(makeCard(CARD_POOL[i % CARD_POOL.length].id));
    for (let i = 0; i < 7; i++) run.battle.discard.push(makeCard(CARD_POOL[(i + 5) % CARD_POOL.length].id));
    for (let i = 0; i < 2; i++) run.battle.exhaust.push(makeCard(CARD_POOL[(i + 12) % CARD_POOL.length].id));
  } else if (name === 'map') {
    richRun(run, 2, 7);
    run.hp = 71;
    run.maxHp = 84;
    run.gold = 268;
    run.screen = 'map';
    run.message = 'The boss waits at the top of the spire \u2014 choose your path!';
  } else if (name === 'shop') {
    richRun(run, 1, 6);
    run.hp = 65;
    run.maxHp = 80;
    run.gold = 415;
    run.screen = 'shop';
    const frostCard = CARD_POOL.find(c => c.element === 'frost' && c.type === 'skill') || CARD_POOL[1];
    const stormCard = CARD_POOL.find(c => c.element === 'storm' && c.type === 'attack') || CARD_POOL[3];
    const solarCard = CARD_POOL.find(c => c.element === 'solar' && c.type === 'power') || CARD_POOL[4];
    const verdantCard = CARD_POOL.find(c => c.element === 'verdant' && c.rarity === 'rare') || CARD_POOL[10];

    run.shop = {
      cards: [
        { id: frostCard.id, price: 55, sold: false },
        { id: stormCard.id, price: 85, sold: true },
        { id: solarCard.id, price: 155, sold: false },
        { id: verdantCard.id, price: 155, sold: false }
      ],
      relics: [
        { id: RELICS[2].id, price: 250, sold: false },
        { id: RELICS[14].id, price: 300, sold: true },
        { id: RELICS[27].id, price: 180, sold: false }
      ],
      potions: [
        { id: POTIONS[0].id, price: 45, sold: false },
        { id: POTIONS[5].id, price: 50, sold: false },
        { id: POTIONS[9].id, price: 60, sold: true }
      ],
      removePrice: 75,
      removed: false
    };
    run.banner = 'PRISM MARKET';
  } else if (name === 'boss') {
    richRun(run, 3, 15);
    run.hp = 58;
    run.maxHp = 92;
    run.gold = 512;
    run.deck = [];
    for (let i = 0; i < 31; i++) run.deck.push(makeCard(CARD_POOL[i % CARD_POOL.length].id, i % 2 === 0));
    run.relics = RELICS.slice(0, 11).map(r => r.id);
    run.screen = 'battle';
    run.battle = {
      kind: 'boss',
      banner: 'FINAL BOSS \u2014 THE SOLAR CROWN',
      turn: 6,
      energy: 3,
      maxEnergy: 4,
      block: 18,
      strength: 3,
      dexterity: 2,
      vulnerable: 0,
      weak: 0,
      powers: ['Solar Crown Aura', 'Prism Shield'],
      enemies: [
        {
          name: BOSSES[2].name,
          hp: 286,
          maxHp: 420,
          scale: 1.5,
          shape: 'golem',
          color: '#ff8a1e',
          dark: '#78281f',
          accent: '#ffc21f',
          block: 25,
          vulnerable: 0,
          poison: 0,
          intent: { type: 'attackMulti', value: 11, hits: 3, label: '11x3', icon: '!!' }
        },
        {
          name: 'Radiant Solar Minion A',
          hp: 85,
          maxHp: 110,
          shape: 'wing',
          color: '#ff5858',
          dark: '#900c3f',
          accent: '#ffc21f',
          block: 10,
          vulnerable: 0,
          poison: 0,
          intent: { type: 'attack', value: 16, label: '16', icon: '!' }
        },
        {
          name: 'Radiant Solar Minion B',
          hp: 92,
          maxHp: 110,
          shape: 'spike',
          color: '#f857a6',
          dark: '#4a235a',
          accent: '#2e9bff',
          block: 5,
          vulnerable: 0,
          poison: 0,
          intent: { type: 'debuff', value: 2, label: 'Hex', icon: '▼' }
        }
      ],
      hand: [
        makeCard('solar-0', true),
        makeCard('ember-0', true),
        makeCard('frost-10', false),
        makeCard('umbral-0', true),
        makeCard('storm-1', false),
        makeCard('verdant-2', false)
      ],
      drawPile: [],
      discard: [],
      exhaust: [],
      log: [
        'Solar Sovereign awakens!',
        'Prism Shield absorbed heavy strike',
        'Gained 18 Block',
        'Solar Flare hits for 34 damage',
        'Victory is within reach!'
      ],
      floaters: [
        { x: 920, y: 190, text: '-42', color: '#ff4757', t: 0.8 },
        { x: 1040, y: 220, text: '-34', color: '#ff4757', t: 0.6 },
        { x: 300, y: 290, text: '+18 BLOCK', color: '#2e9bff', t: 0.5 },
        { x: 880, y: 140, text: 'CRITICAL', color: '#ffc21f', t: 0.9 }
      ],
      selected: 0
    };
    for (let i = 0; i < 16; i++) run.battle.drawPile.push(makeCard(CARD_POOL[i % CARD_POOL.length].id));
    for (let i = 0; i < 9; i++) run.battle.discard.push(makeCard(CARD_POOL[(i + 4) % CARD_POOL.length].id));
    for (let i = 0; i < 3; i++) run.battle.exhaust.push(makeCard(CARD_POOL[(i + 8) % CARD_POOL.length].id));
  }

  return run;
}
