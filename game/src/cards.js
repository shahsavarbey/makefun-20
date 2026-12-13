import { ELEMENTS } from './config.js';

export function effectsText(fx) {
  if (!fx) return '';
  const parts = [];
  if (fx.damage) {
    if (fx.hits && fx.hits > 1) {
      parts.push(`Deal ${fx.damage} damage ${fx.hits} times.`);
    } else {
      parts.push(`Deal ${fx.damage} damage.`);
    }
  } else if (fx.hits && fx.hits > 1) {
    parts.push(`Strike ${fx.hits} times.`);
  }
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.strength) parts.push(`Gain ${fx.strength} Strength.`);
  if (fx.dexterity) parts.push(`Gain ${fx.dexterity} Dexterity.`);
  if (fx.vulnerable) parts.push(`Apply ${fx.vulnerable} Vulnerable.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Poison.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.gold) parts.push(`Gain ${fx.gold} Gold.`);
  return parts.join(' ');
}

const PATTERNS = [
  // Attacks (10)
  { suffix: 'Slash', type: 'attack', baseCost: 1, baseDmg: 7, baseHits: 1, baseBlk: 0, target: 'enemy' },
  { suffix: 'Strike', type: 'attack', baseCost: 1, baseDmg: 9, baseHits: 1, baseBlk: 0, target: 'enemy' },
  { suffix: 'Volley', type: 'attack', baseCost: 1, baseDmg: 3, baseHits: 3, baseBlk: 0, target: 'enemy' },
  { suffix: 'Heavy Strike', type: 'attack', baseCost: 2, baseDmg: 16, baseHits: 1, baseBlk: 0, target: 'enemy' },
  { suffix: 'Bash', type: 'attack', baseCost: 1, baseDmg: 6, baseHits: 1, baseBlk: 0, target: 'enemy', addVuln: 2 },
  { suffix: 'Bite', type: 'attack', baseCost: 1, baseDmg: 8, baseHits: 1, baseBlk: 0, target: 'enemy', addHeal: 3 },
  { suffix: 'Cleave', type: 'attack', baseCost: 1, baseDmg: 6, baseHits: 1, baseBlk: 0, target: 'all' },
  { suffix: 'Frenzy', type: 'attack', baseCost: 0, baseDmg: 4, baseHits: 2, baseBlk: 0, target: 'enemy' },
  { suffix: 'Crush', type: 'attack', baseCost: 2, baseDmg: 20, baseHits: 1, baseBlk: 0, target: 'enemy' },
  { suffix: 'Burst', type: 'attack', baseCost: 1, baseDmg: 5, baseHits: 2, baseBlk: 0, target: 'enemy', addDraw: 1 },

  // Skills (8)
  { suffix: 'Guard', type: 'skill', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 6, target: 'self' },
  { suffix: 'Defend', type: 'skill', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 8, target: 'self' },
  { suffix: 'Wall', type: 'skill', baseCost: 2, baseDmg: 0, baseHits: 1, baseBlk: 15, target: 'self' },
  { suffix: 'Reflex', type: 'skill', baseCost: 0, baseDmg: 0, baseHits: 1, baseBlk: 4, target: 'self', addDraw: 1 },
  { suffix: 'Focus', type: 'skill', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addDraw: 2 },
  { suffix: 'Soothe', type: 'skill', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 5, target: 'self', addHeal: 4 },
  { suffix: 'Quick Step', type: 'skill', baseCost: 0, baseDmg: 0, baseHits: 1, baseBlk: 3, target: 'self', addDex: 1 },
  { suffix: 'Barrier', type: 'skill', baseCost: 2, baseDmg: 0, baseHits: 1, baseBlk: 12, target: 'self', addBlkNext: 4 },

  // Powers (6)
  { suffix: 'Aura', type: 'power', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addStr: 2, exhaust: true },
  { suffix: 'Surge', type: 'power', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addEnergy: 1, exhaust: true },
  { suffix: 'Shielding', type: 'power', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addDex: 1, exhaust: true },
  { suffix: 'Insight', type: 'power', baseCost: 1, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addDrawTurn: 1, exhaust: true },
  { suffix: 'Vigor', type: 'power', baseCost: 2, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addStr: 4, exhaust: true },
  { suffix: 'Barrier Form', type: 'power', baseCost: 2, baseDmg: 0, baseHits: 1, baseBlk: 0, target: 'self', addDex: 2, exhaust: true }
];

export const CARD_POOL = [];
export const CARD_BY_ID = {};

ELEMENTS.forEach((el, elIndex) => {
  PATTERNS.forEach((p, pIndex) => {
    const id = `${el.id}-${pIndex}`;
    const name = `${el.name} ${p.suffix}`;
    
    // Rarity: first half common (0-11), then uncommon (12-21), last 2 rare (22-23)
    let rarity = 'common';
    if (pIndex >= 12 && pIndex < 22) rarity = 'uncommon';
    else if (pIndex >= 22) rarity = 'rare';

    // Element flavor modifiers
    let dmgMod = 0;
    let blkMod = 0;
    let extraBonus = 0;
    if (el.id === 'ember') { dmgMod += 2; }
    else if (el.id === 'frost') { blkMod += 3; }
    else if (el.id === 'verdant') { extraBonus += 2; }
    else if (el.id === 'storm') { dmgMod += 1; }
    else if (el.id === 'solar') { extraBonus += 1; }
    else if (el.id === 'umbral') { dmgMod += 1; }

    const cost = p.baseCost;
    const damage = p.baseDmg > 0 ? p.baseDmg + dmgMod + Math.floor(elIndex * 0.5) : undefined;
    const hits = p.baseHits > 1 ? p.baseHits : undefined;
    const block = p.baseBlk > 0 ? p.baseBlk + blkMod + Math.floor(elIndex * 0.5) : undefined;

    const effects = {};
    if (damage) effects.damage = damage;
    if (hits) effects.hits = hits;
    if (block) effects.block = block;

    if (p.addVuln) effects.vulnerable = p.addVuln + (el.id === 'umbral' ? 1 : 0);
    if (p.addWeak && el.id === 'frost') effects.weak = p.addWeak + 1;
    else if (p.addWeak) effects.weak = p.addWeak;
    if (p.addPoison && el.id === 'verdant') effects.poison = p.addPoison + 2;
    else if (p.addPoison) effects.poison = p.addPoison;
    if (p.addHeal && el.id === 'verdant') effects.heal = p.addHeal + 2;
    else if (p.addHeal) effects.heal = p.addHeal;
    if (p.addDraw) effects.draw = p.addDraw + (el.id === 'storm' ? 1 : 0);
    if (p.addEnergy) effects.energy = p.addEnergy;
    if (p.addStr) effects.strength = p.addStr + (el.id === 'ember' ? 1 : 0);
    if (p.addDex) effects.dexterity = p.addDex + (el.id === 'frost' ? 1 : 0);
    if (p.addDrawTurn) effects.draw = p.addDrawTurn + 1;
    if (el.id === 'solar' && p.type === 'attack' && Math.random() < 0.3) effects.gold = 5;

    // Upgrade effects
    const upEffects = {};
    for (const [k, v] of Object.entries(effects)) {
      if (k === 'damage' || k === 'block' || k === 'heal') {
        upEffects[k] = v + 3;
      } else if (k === 'vulnerable' || k === 'weak' || k === 'poison' || k === 'strength' || k === 'dexterity' || k === 'draw' || k === 'energy') {
        upEffects[k] = v + 1;
      } else {
        upEffects[k] = v;
      }
    }

    const def = {
      id,
      name,
      element: el.id,
      color: el.color,
      dark: el.dark,
      icon: el.icon,
      type: p.type,
      cost,
      rarity,
      target: p.target,
      exhaust: !!p.exhaust,
      effects,
      upgrade: upEffects,
      text: effectsText(effects),
      upgradeText: effectsText(upEffects)
    };

    CARD_POOL.push(def);
    CARD_BY_ID[id] = def;
  });
});

// Pick 10 starter ids (5 cheap attacks, 4 cheap block skills, 1 special)
export const STARTER_IDS = [
  'ember-0',
  'ember-1',
  'frost-0',
  'storm-0',
  'solar-0',
  'frost-10',
  'verdant-10',
  'ember-10',
  'umbral-10',
  'storm-13'
];

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return {
    uid: uidCounter++,
    id,
    upgraded: !!upgraded
  };
}

export function cardDef(instOrId) {
  const id = typeof instOrId === 'string' ? instOrId : instOrId.id;
  return CARD_BY_ID[id] || CARD_POOL[0];
}

export function cardEffects(inst) {
  const def = cardDef(inst);
  return inst && inst.upgraded ? def.upgrade : def.effects;
}

export function cardCost(inst) {
  const def = cardDef(inst);
  let cost = def.cost;
  if (inst && inst.upgraded && (def.type === 'power' || def.type === 'skill') && cost > 0) {
    // Optionally reduce cost of upgraded powers/skills if sensible, or keep standard
  }
  return cost;
}

export function cardText(inst) {
  const def = cardDef(inst);
  return inst && inst.upgraded ? def.upgradeText : def.text;
}

// RELICS: 36 relics built from 12 bases x 3 tiers
const RELIC_BASES = [
  { base: 'Heart', effect: { maxHp: 10 }, icon: '♥', color: '#ff4757' },
  { base: 'Blade', effect: { strength: 1 }, icon: '⚔', color: '#ff8a1e' },
  { base: 'Shield', effect: { dexterity: 1 }, icon: '🛡', color: '#2e9bff' },
  { base: 'Ring', effect: { energy: 1 }, icon: '💍', color: '#ffc21f' },
  { base: 'Scroll', effect: { draw: 1 }, icon: '📜', color: '#8b5cf6' },
  { base: 'Pouch', effect: { gold: 50 }, icon: '💰', color: '#2ed573' },
  { base: 'Charm', effect: { healOnRest: 5 }, icon: '✨', color: '#ff6bcd' },
  { base: 'Plating', effect: { blockStart: 4 }, icon: '🧱', color: '#12c9c0' },
  { base: 'Gem', effect: { damageBonus: 2 }, icon: '💎', color: '#00c6ff' },
  { base: 'Crown', effect: { gold: 100 }, icon: '👑', color: '#ffc21f' },
  { base: 'Orb', effect: { energy: 1, draw: 1 }, icon: '🔮', color: '#8b5cf6' },
  { base: 'Amulet', effect: { maxHp: 20, strength: 1 }, icon: '🧿', color: '#ff4757' }
];

const RELIC_TIERS = [
  { tier: 'Lesser', mult: 1, suffix: 'Lesser' },
  { tier: 'Grand', mult: 2, suffix: 'Grand' },
  { tier: 'Royal', mult: 3, suffix: 'Royal' }
];

export const RELICS = [];
export const RELIC_BY_ID = {};

RELIC_BASES.forEach((b, bIdx) => {
  RELIC_TIERS.forEach((t, tIdx) => {
    const id = `relic-${bIdx}-${tIdx}`;
    const name = `${t.suffix} ${b.base}`;
    const effect = {};
    for (const [k, v] of Object.entries(b.effect)) {
      effect[k] = v * t.mult;
    }
    const textParts = [];
    if (effect.maxHp) textParts.push(`Max HP +${effect.maxHp}`);
    if (effect.strength) textParts.push(`Strength +${effect.strength}`);
    if (effect.dexterity) textParts.push(`Dexterity +${effect.dexterity}`);
    if (effect.energy) textParts.push(`Energy +${effect.energy} per turn`);
    if (effect.draw) textParts.push(`Draw +${effect.draw} card per turn`);
    if (effect.gold) textParts.push(`Gain ${effect.gold} Gold`);
    if (effect.healOnRest) textParts.push(`Rest sites heal +${effect.healOnRest} extra HP`);
    if (effect.blockStart) textParts.push(`Start combat with ${effect.blockStart} Block`);
    if (effect.damageBonus) textParts.push(`All attacks deal +${effect.damageBonus} damage`);

    const def = {
      id,
      name,
      icon: b.icon,
      color: b.color,
      text: textParts.join('. ') + '.',
      effect
    };
    RELICS.push(def);
    RELIC_BY_ID[id] = def;
  });
});

// POTIONS: 18 potions (6 elements x 3 kinds: heal/block/damage-or-energy)
export const POTIONS = [];
export const POTION_BY_ID = {};

ELEMENTS.forEach((el, elIndex) => {
  const kinds = [
    { kind: 'heal', name: 'Potion of Vitality', effect: { heal: 15 }, text: 'Heal 15 HP.' },
    { kind: 'block', name: 'Potion of Warding', effect: { block: 18 }, text: 'Gain 18 Block.' },
    { kind: 'surge', name: 'Potion of Surge', effect: { energy: 2, draw: 2 }, text: 'Gain 2 Energy and draw 2 cards.' }
  ];

  kinds.forEach((k, kIndex) => {
    const id = `potion-${el.id}-${kIndex}`;
    const name = `${el.name} ${k.name}`;
    const def = {
      id,
      name,
      color: el.color,
      icon: el.icon,
      text: k.text,
      effect: k.effect
    };
    POTIONS.push(def);
    POTION_BY_ID[id] = def;
  });
});

export function randomCardChoices(rng, n, act) {
  // Weighted by rarity: common 60, uncommon 30, rare 10
  const pool = CARD_POOL;
  const results = [];
  const chosen = new Set();

  while (results.length < n && results.length < pool.length) {
    const roll = (rng ? rng.next() : Math.random()) * 100;
    let targetRarity = 'common';
    if (roll >= 60 && roll < 90) targetRarity = 'uncommon';
    else if (roll >= 90) targetRarity = 'rare';

    let candidates = pool.filter(c => c.rarity === targetRarity && !chosen.has(c.id));
    if (candidates.length === 0) {
      candidates = pool.filter(c => !chosen.has(c.id));
    }
    if (candidates.length === 0) break;

    const cand = candidates[Math.floor((rng ? rng.next() : Math.random()) * candidates.length)];
    chosen.add(cand.id);
    results.push(cand.id);
  }
  return results;
}
