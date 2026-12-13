import { createRandom } from './random.js';
import {
  CARD_POOL,
  CARD_BY_ID,
  STARTER_IDS,
  makeCard,
  cardDef,
  cardEffects,
  cardCost,
  RELICS,
  RELIC_BY_ID,
  POTIONS,
  POTION_BY_ID,
  randomCardChoices
} from './cards.js';
import { pickEncounter, intentFor } from './enemies.js';
import { generateMap, nodeById, startNodes } from './map.js';

export const EVENTS = [
  {
    title: 'The Whispering Shrine',
    text: 'A glowing prism altar hums with ancient energies, offering power at a cost.',
    choices: [
      {
        label: 'Offer blood for rare insight (-12 HP, Gain Rare Card)',
        apply: (run, rng) => {
          run.hp = Math.max(1, run.hp - 12);
          const rareCards = CARD_POOL.filter(c => c.rarity === 'rare');
          const picked = rng.pick(rareCards) || rareCards[0];
          run.deck.push(makeCard(picked.id));
          return `Offered blood. Received ${picked.name}!`;
        }
      },
      {
        label: 'Prace the altar for gold (+75 Gold)',
        apply: (run, rng) => {
          run.gold += 75;
          return 'Scraped 75 gold from the prism altar.';
        }
      },
      {
        label: 'Walk away safely',
        apply: (run, rng) => {
          return 'You ignored the whispering shrine and moved on.';
        }
      }
    ]
  },
  {
    title: 'Crystal Spring',
    text: 'You discover a bubbling spring filled with sparkling restorative mineral waters.',
    choices: [
      {
        label: 'Drink deeply (Heal 30% Max HP)',
        apply: (run, rng) => {
          const healAmount = Math.round(run.maxHp * 0.3);
          run.hp = Math.min(run.maxHp, run.hp + healAmount);
          return `Drank from the crystal spring and restored ${healAmount} HP.`;
        }
      },
      {
        label: 'Bottle the water (Gain Random Potion)',
        apply: (run, rng) => {
          const slot = run.potions.findIndex(p => p === null);
          const randPotion = rng.pick(POTIONS);
          if (slot !== -1) {
            run.potions[slot] = randPotion.id;
            return `Bottled ${randPotion.name} into potion slot ${slot + 1}.`;
          } else {
            run.potions[0] = randPotion.id;
            return `Potion slots full! Replaced slot 1 with ${randPotion.name}.`;
          }
        }
      },
      {
        label: 'Meditate (+5 Max HP)',
        apply: (run, rng) => {
          run.maxHp += 5;
          run.hp += 5;
          return 'Meditated by the waters. Max HP increased by 5.';
        }
      }
    ]
  },
  {
    title: 'The Wandering Merchant',
    text: 'A cloaked merchant offers a mysterious trade in the dark corridors.',
    choices: [
      {
        label: 'Trade HP for Relic (-10 HP, Gain Random Relic)',
        apply: (run, rng) => {
          run.hp = Math.max(1, run.hp - 10);
          const unowned = RELICS.filter(r => !run.relics.includes(r.id));
          const relic = rng.pick(unowned) || RELICS[0];
          run.relics.push(relic.id);
          return `Traded 10 HP for ${relic.name}!`;
        }
      },
      {
        label: 'Donate gold for blessing (-50 Gold, +1 Max Energy)',
        apply: (run, rng) => {
          if (run.gold >= 50) {
            run.gold -= 50;
            // Grant a relic or boost energy
            const energyRelic = RELICS.find(r => r.effect.energy) || RELICS[3];
            if (!run.relics.includes(energyRelic.id)) {
              run.relics.push(energyRelic.id);
            } else {
              run.maxHp += 15;
            }
            return 'Donated 50 gold. Received a powerful blessing!';
          }
          return 'Not enough gold for the merchant donation.';
        }
      },
      {
        label: 'Decline trade',
        apply: (run, rng) => {
          return 'Politely declined the merchant trade.';
        }
      }
    ]
  },
  {
    title: 'Forgotten Armory',
    text: 'An abandoned weapon cache gleams with discarded armaments and honing stones.',
    choices: [
      {
        label: 'Hone your skills (Upgrade a random unupgraded deck card)',
        apply: (run, rng) => {
          const unupgraded = run.deck.filter(c => !c.upgraded);
          if (unupgraded.length > 0) {
            const card = rng.pick(unupgraded);
            card.upgraded = true;
            const def = cardDef(card);
            return `Upgraded ${def.name} in your deck!`;
          }
          return 'All cards in your deck are already upgraded.';
        }
      },
      {
        label: 'Scavenge parts (+45 Gold)',
        apply: (run, rng) => {
          run.gold += 45;
          return 'Scavenged 45 gold from the armory wreckage.';
        }
      }
    ]
  },
  {
    title: 'Radiant Fissure',
    text: 'A crack in the earth emanates brilliant prismatic radiation that tests your endurance.',
    choices: [
      {
        label: 'Absorb the radiation (+8 Max HP, -6 HP)',
        apply: (run, rng) => {
          run.maxHp += 8;
          run.hp = Math.max(1, run.hp - 6 + 8);
          return 'Absorbed prismatic radiation. Max HP increased by 8.';
        }
      },
      {
        label: 'Seal the fissure (+90 Gold)',
        apply: (run, rng) => {
          run.gold += 90;
          return 'Sealed the fissure and claimed 90 gold reward.';
        }
      }
    ]
  },
  {
    title: 'Cursed Altar',
    text: 'Dark energies swirl around an obsidian monolith etched with forbidden runes.',
    choices: [
      {
        label: 'Embrace the curse (Gain Rare Relic, take 15 damage)',
        apply: (run, rng) => {
          run.hp = Math.max(1, run.hp - 15);
          const unowned = RELICS.filter(r => !run.relics.includes(r.id));
          const relic = rng.pick(unowned) || RELICS[0];
          run.relics.push(relic.id);
          return `Embraced the curse, suffering 15 damage to claim ${relic.name}.`;
        }
      },
      {
        label: 'Sashay away (Ignore)',
        apply: (run, rng) => {
          return 'Sashayed away from the cursed altar safely.';
        }
      }
    ]
  },
  {
    title: 'Prism Alchemist',
    text: 'A cheerful alchemist offers to brew a mysterious concoction.',
    choices: [
      {
        label: 'Drink mystery brew (Heal 20 HP or Take 10 damage)',
        apply: (run, rng) => {
          if (rng.chance(0.6)) {
            run.hp = Math.min(run.maxHp, run.hp + 20);
            return 'Mystery brew was rejuvenating! Healed 20 HP.';
          } else {
            run.hp = Math.max(1, run.hp - 10);
            return 'Mystery brew was volatile! Took 10 damage.';
          }
        }
      },
      {
        label: 'Buy potion ingredients (Gain Potion, -30 Gold)',
        apply: (run, rng) => {
          if (run.gold >= 30) {
            run.gold -= 30;
            const slot = run.potions.findIndex(p => p === null);
            const potion = rng.pick(POTIONS);
            if (slot !== -1) run.potions[slot] = potion.id;
            else run.potions[0] = potion.id;
            return `Brewed ${potion.name}!`;
          }
          return 'Not enough gold to buy ingredients.';
        }
      }
    ]
  },
  {
    title: 'Sleeping Guardian',
    text: 'A dormant mechanical golem blocks the passage. You might sneak past or dismantle it.',
    choices: [
      {
        label: 'Dismantle for parts (Gain 60 Gold, 10 damage)',
        apply: (run, rng) => {
          run.gold += 60;
          run.hp = Math.max(1, run.hp - 10);
          return 'Dismantled the golem for 60 gold, taking 10 damage.';
        }
      },
      {
        label: 'Slip past quietly (No reward)',
        apply: (run, rng) => {
          return 'Successfully slipped past the sleeping guardian.';
        }
      }
    ]
  },
  {
    title: 'Gambler\'s Den',
    text: 'A shady card dealer offers a high-stakes gamble.',
    choices: [
      {
        label: 'Wager 40 gold (50% chance to win 100 gold)',
        apply: (run, rng) => {
          if (run.gold >= 40) {
            run.gold -= 40;
            if (rng.chance(0.5)) {
              run.gold += 100;
              return 'Won the gamble! Gained 100 gold.';
            }
            return 'Lost the gamble! 40 gold forfeited.';
          }
          return 'Not enough gold to gamble.';
        }
      },
      {
        label: 'Walk away',
        apply: (run, rng) => {
          return 'Walked away from the gambler\'s den.';
        }
      }
    ]
  },
  {
    title: 'Mystic Mirror',
    text: 'You gaze into a silver mirror that reflects your innermost potential.',
    choices: [
      {
        label: 'Reflect and duplicate a card (Add random uncommon card)',
        apply: (run, rng) => {
          const uncommon = CARD_POOL.filter(c => c.rarity === 'uncommon');
          const card = rng.pick(uncommon) || uncommon[0];
          run.deck.push(makeCard(card.id));
          return `The mirror duplicated ${card.name} into your deck!`;
        }
      },
      {
        label: 'Shatter mirror (+35 Gold)',
        apply: (run, rng) => {
          run.gold += 35;
          return 'Shatter the mirror and collected 35 gold shards.';
        }
      }
    ]
  },
  {
    title: 'Celestial Fountain',
    text: 'A fountain of starry water restores your vigor and cleanses your thoughts.',
    choices: [
      {
        label: 'Drink (Heal 25 HP)',
        apply: (run, rng) => {
          run.hp = Math.min(run.maxHp, run.hp + 25);
          return 'Drank from the celestial fountain and healed 25 HP.';
        }
      },
      {
        label: 'Bathe in starlight (+4 Max HP)',
        apply: (run, rng) => {
          run.maxHp += 4;
          run.hp += 4;
          return 'Bathed in starlight. Max HP increased by 4.';
        }
      }
    ]
  },
  {
    title: 'Ancient Tome',
    text: 'A floating stone tome opens its pages to reveal forbidden combat arts.',
    choices: [
      {
        label: 'Read the tome (Gain random card, -5 HP)',
        apply: (run, rng) => {
          run.hp = Math.max(1, run.hp - 5);
          const card = rng.pick(CARD_POOL);
          run.deck.push(makeCard(card.id));
          return `Studied the tome, gaining ${card.name} (took 5 damage).`;
        }
      },
      {
        label: 'Close the tome (+40 Gold)',
        apply: (run, rng) => {
          run.gold += 40;
          return 'Closed the tome and collected 40 gold bookmarks.';
        }
      }
    ]
  }
];

export function newRun(seed) {
  const rng = createRandom(seed);
  const maxHp = 84;
  const hp = 84;
  const gold = 99;
  const deck = STARTER_IDS.map(id => makeCard(id));
  
  // Pick one starter relic id (e.g., Lesser Heart or Lesser Blade)
  const starterRelic = RELICS[0].id;
  const relics = [starterRelic];
  
  // Pick one starting potion
  const starterPotion = rng.pick(POTIONS).id;
  const potions = [starterPotion, null, null];

  const act = 1;
  const floor = 0;
  const map = generateMap(rng, act);
  const availableIds = startNodes(map).map(n => n.id);

  const run = {
    screen: 'map',
    seed: rng.seed,
    act,
    floor,
    gold,
    hp,
    maxHp,
    deck,
    relics,
    potions,
    map,
    currentNodeId: null,
    availableIds,
    visitedIds: [],
    battle: null,
    reward: null,
    shop: null,
    event: null,
    treasure: null,
    message: 'Welcome to PRISMFALL! Choose your first node.',
    banner: 'ACT I - CANDY MEADOWS',
    animT: 0,
    particles: [],
    score: 0,
    kills: 0,
    cardsPlayed: 0,
    turnsTotal: 0,
    mouse: { x: 0, y: 0 }
  };

  run._rng = rng;
  return run;
}

export function ensureRng(run) {
  if (!run._rng) {
    const seedVal = `${run.seed}-${run.act}-${run.floor}-${run.deck.length}`;
    run._rng = createRandom(seedVal);
  }
  return run._rng;
}

export function relicBonus(run, key) {
  let sum = 0;
  if (!run || !run.relics) return 0;
  run.relics.forEach(id => {
    const relic = RELIC_BY_ID[id];
    if (relic && relic.effect && typeof relic.effect[key] === 'number') {
      sum += relic.effect[key];
    }
  });
  return sum;
}

export function chooseNode(run, nodeId) {
  if (!run.availableIds.includes(nodeId)) return;
  const node = nodeById(run.map, nodeId);
  if (!node) return;

  if (!run.visitedIds.includes(nodeId)) {
    run.visitedIds.push(nodeId);
  }
  run.currentNodeId = nodeId;
  run.floor = node.floor + 1;
  run.message = '';

  const rng = ensureRng(run);

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattle(run, node.type);
  } else if (node.type === 'shop') {
    genShop(run);
    run.screen = 'shop';
    run.banner = 'MERCHANT SHOP';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
    run.banner = 'RESTING SITE';
  } else if (node.type === 'event') {
    genEvent(run);
    run.screen = 'event';
    run.banner = run.event.title;
  } else if (node.type === 'treasure') {
    const goldBonus = rng.int(60, 120);
    run.gold += goldBonus;
    const unowned = RELICS.filter(r => !run.relics.includes(r.id));
    const relic = rng.pick(unowned) || RELICS[1];
    run.relics.push(relic.id);
    run.treasure = { gold: goldBonus, relicId: relic.id };
    run.screen = 'treasure';
    run.banner = 'TREASURE CHAMBER!';
    run.message = `Found ${goldBonus} gold and acquired ${relic.name}!`;
  }
}

export function startBattle(run, kind) {
  const rng = ensureRng(run);
  const encounterDefs = pickEncounter(rng, run.act, run.floor, kind);

  const enemies = encounterDefs.map((def, i) => {
    const hpMin = Array.isArray(def.hp) ? def.hp[0] : def.hp;
    const hpMax = Array.isArray(def.hp) ? def.hp[1] : def.hp;
    const hp = rng.int(hpMin, hpMax);
    const scale = def.isBoss ? 1.5 : (def.elite ? 1.2 : 1.0);
    return {
      defId: def.id,
      name: def.name,
      shape: def.shape || 'blob',
      color: def.color || '#ff4757',
      dark: def.dark || '#900c3f',
      accent: def.accent || '#ffc21f',
      hp,
      maxHp: hp,
      block: 0,
      strength: 0,
      vulnerable: 0,
      weak: 0,
      poison: 0,
      intent: intentFor(def, 0),
      turn: 0,
      isBoss: !!def.isBoss,
      isElite: !!def.elite,
      scale
    };
  });

  const drawPile = rng.shuffle(run.deck.map(c => makeCard(c.id, c.upgraded)));
  const hand = [];
  const discard = [];
  const exhaust = [];

  const maxEnergy = 3 + relicBonus(run, 'energy');
  const block = relicBonus(run, 'blockStart');
  const strength = relicBonus(run, 'strength');
  const dexterity = relicBonus(run, 'dexterity');

  run.battle = {
    enemies,
    hand,
    drawPile,
    discard,
    exhaust,
    energy: maxEnergy,
    maxEnergy,
    turn: 1,
    block,
    strength,
    dexterity,
    vulnerable: 0,
    weak: 0,
    powers: [],
    selected: -1,
    kind,
    log: ['Battle started!'],
    floaters: [],
    banner: kind === 'boss' ? 'BOSS ENCOUNTER!' : (kind === 'elite' ? 'ELITE BATTLE' : 'COMBAT')
  };

  run.screen = 'battle';
  run.banner = run.battle.banner;

  // Draw initial hand
  const drawCount = 5 + relicBonus(run, 'draw');
  drawCards(run, drawCount);
}

export function drawCards(run, count) {
  const b = run.battle;
  if (!b) return;
  const rng = ensureRng(run);

  for (let i = 0; i < count; i++) {
    if (b.drawPile.length === 0) {
      if (b.discard.length === 0) break;
      b.drawPile = rng.shuffle([...b.discard]);
      b.discard = [];
    }
    if (b.drawPile.length > 0) {
      const card = b.drawPile.pop();
      b.hand.push(card);
    }
  }
}

export function addFloater(run, x, y, text, color) {
  if (!run.battle) return;
  run.battle.floaters.push({
    x,
    y,
    text,
    color: color || '#ffffff',
    t: 1.0
  });
}

export function burst(run, x, y, color, n = 8) {
  if (!run.particles) run.particles = [];
  const rng = ensureRng(run);
  for (let i = 0; i < n; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const speed = rng.range(2, 7);
    run.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: color || '#ffc21f',
      t: 1.0,
      size: rng.range(3, 7)
    });
  }
}

export function playCard(run, handIndex, targetIndex) {
  const b = run.battle;
  if (!b) return false;
  if (handIndex < 0 || handIndex >= b.hand.length) return false;

  const cardInst = b.hand[handIndex];
  const cost = cardCost(cardInst);

  if (b.energy < cost) {
    run.message = 'Not enough energy!';
    return false;
  }

  b.energy -= cost;
  b.hand.splice(handIndex, 1);

  const def = cardDef(cardInst);
  const fx = cardEffects(cardInst);

  // Target resolution
  let target = null;
  if (def.target === 'enemy') {
    const livingEnemies = b.enemies.filter(e => e.hp > 0);
    if (targetIndex >= 0 && targetIndex < b.enemies.length && b.enemies[targetIndex].hp > 0) {
      target = b.enemies[targetIndex];
    } else if (livingEnemies.length > 0) {
      target = livingEnemies[0];
    }
  }

  let damageDealtTotal = 0;

  // Apply Effects
  if (fx.damage) {
    const hits = fx.hits || 1;
    const baseDmg = fx.damage + b.strength + relicBonus(run, 'damageBonus');
    
    const targetsHit = def.target === 'all' ? b.enemies.filter(e => e.hp > 0) : (target ? [target] : []);

    targetsHit.forEach((tEnemy, tIdx) => {
      for (let h = 0; h < hits; h++) {
        let finalDmg = baseDmg;
        if (tEnemy.vulnerable > 0) {
          finalDmg = Math.round(finalDmg * 1.5);
        }
        if (b.weak > 0) {
          finalDmg = Math.round(finalDmg * 0.75);
        }
        finalDmg = Math.max(1, finalDmg);

        if (tEnemy.block > 0) {
          if (tEnemy.block >= finalDmg) {
            tEnemy.block -= finalDmg;
            finalDmg = 0;
          } else {
            finalDmg -= tEnemy.block;
            tEnemy.block = 0;
          }
        }

        tEnemy.hp = Math.max(0, tEnemy.hp - finalDmg);
        damageDealtTotal += finalDmg;

        const tx = 980 + (tIdx * 120);
        addFloater(run, tx, 200, `-${finalDmg}`, '#ff4757');
        burst(run, tx, 250, '#ff4757', 5);
      }
    });
  }

  if (fx.block) {
    const blk = fx.block + b.dexterity;
    b.block += Math.max(0, blk);
    addFloater(run, 170, 220, `+${Math.max(0, blk)} Blk`, '#2e9bff');
  }

  if (fx.draw) {
    drawCards(run, fx.draw);
  }

  if (fx.energy) {
    b.energy += fx.energy;
  }

  if (fx.strength) {
    b.strength += fx.strength;
  }

  if (fx.dexterity) {
    b.dexterity += fx.dexterity;
  }

  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    addFloater(run, 170, 180, `+${fx.heal} HP`, '#2ed573');
  }

  if (fx.gold) {
    run.gold += fx.gold;
  }

  const targetsForDebuff = def.target === 'all' ? b.enemies.filter(e => e.hp > 0) : (target ? [target] : []);
  targetsForDebuff.forEach(tEnemy => {
    if (fx.vulnerable) tEnemy.vulnerable += fx.vulnerable;
    if (fx.weak) tEnemy.weak += fx.weak;
    if (fx.poison) tEnemy.poison += fx.poison;
  });

  if (def.type === 'power') {
    if (!b.powers.includes(def.name)) {
      b.powers.push(def.name);
    }
  }

  // Move card to exhaust or discard
  if (def.exhaust || cardInst.exhaust) {
    b.exhaust.push(cardInst);
  } else {
    b.discard.push(cardInst);
  }

  run.cardsPlayed++;
  run.score += 15 + damageDealtTotal;

  // Log action
  b.log.push(`Played ${def.name}`);
  if (b.log.length > 6) b.log.shift();

  // Check enemy deaths
  b.enemies.forEach(e => {
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      run.kills++;
      run.score += 100;
      b.log.push(`${e.name} was defeated!`);
      if (b.log.length > 6) b.log.shift();
    }
  });

  if (b.enemies.every(e => e.hp <= 0)) {
    winBattle(run);
  }

  return true;
}

export function endTurn(run) {
  const b = run.battle;
  if (!b) return;

  // Discard hand
  b.discard.push(...b.hand);
  b.hand = [];

  // Enemies act
  b.enemies.forEach((enemy, idx) => {
    if (enemy.hp <= 0) return;

    // Poison tick at start of enemy action
    if (enemy.poison > 0) {
      enemy.hp = Math.max(0, enemy.poison > enemy.hp ? 0 : enemy.hp - enemy.poison);
      addFloater(run, 980 + idx * 120, 220, `-${enemy.poison} Poison`, '#2ed573');
      enemy.poison--;
    }

    if (enemy.hp <= 0) return;

    // Reset enemy block unless intent was block (simplified: reset block at start of turn)
    enemy.block = 0;

    const intent = enemy.intent;
    if (!intent) return;

    if (intent.type === 'attack' || intent.type === 'attackMulti') {
      const hits = intent.hits || (intent.type === 'attackMulti' ? 2 : 1);
      const baseDmg = intent.value + enemy.strength;

      for (let h = 0; h < hits; h++) {
        let dmg = baseDmg;
        if (enemy.weak > 0) dmg = Math.round(dmg * 0.75);
        if (b.vulnerable > 0) dmg = Math.round(dmg * 1.5);
        dmg = Math.max(1, dmg);

        if (b.block > 0) {
          if (b.block >= dmg) {
            b.block -= dmg;
            dmg = 0;
          } else {
            dmg -= b.block;
            b.block = 0;
          }
        }

        run.hp = Math.max(0, run.hp - dmg);
        addFloater(run, 170, 200, `-${dmg}`, '#ff4757');
        burst(run, 170, 230, '#ff4757', 4);
      }
      b.log.push(`${enemy.name} attacked for ${intent.value} damage!`);
    } else if (intent.type === 'block') {
      enemy.block += intent.value;
      addFloater(run, 980 + idx * 120, 180, `+${intent.value} Blk`, '#2e9bff');
      b.log.push(`${enemy.name} gained ${intent.value} block.`);
    } else if (intent.type === 'buff') {
      enemy.strength += intent.value;
      b.log.push(`${enemy.name} buffed strength!`);
    } else if (intent.type === 'debuff') {
      b.vulnerable += intent.value;
      b.log.push(`${enemy.name} hexed you!`);
    }

    if (b.log.length > 6) b.log.shift();
  });

  // Check if hero died
  if (run.hp <= 0) {
    run.screen = 'gameover';
    run.banner = 'DEFEATED';
    run.message = 'Your journey ended in PRISMFALL.';
    return;
  }

  // Refresh enemy intents for next turn
  b.turn++;
  b.enemies.forEach((enemy, idx) => {
    if (enemy.hp <= 0) return;
    const def = { pattern: [] }; // fallback or find def
    const rng = ensureRng(run);
    enemy.turn++;
    // simple rotation or intentFor
    const mockDef = { pattern: [{ type: 'attack', value: 7 + b.turn }, { type: 'block', value: 8 }, { type: 'attackMulti', value: 5, hits: 2 }] };
    enemy.intent = intentFor(mockDef, enemy.turn);
  });

  // Reset player block & statuses
  b.block = 0;
  if (b.vulnerable > 0) b.vulnerable--;
  if (b.weak > 0) b.weak--;

  // Draw new hand
  b.energy = b.maxEnergy;
  const drawCount = 5 + relicBonus(run, 'draw');
  drawCards(run, drawCount);
  b.selected = -1;
  run.turnsTotal++;
}

export function usePotion(run, slot, targetIndex) {
  if (slot < 0 || slot >= run.potions.length) return;
  const potionId = run.potions[slot];
  if (!potionId) return;

  const def = POTION_BY_ID[potionId];
  if (!def) return;

  const fx = def.effect;
  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    addFloater(run, 170, 180, `+${fx.heal} HP`, '#2ed573');
  }
  if (fx.block && run.battle) {
    run.battle.block += fx.block;
    addFloater(run, 170, 220, `+${fx.block} Blk`, '#2e9bff');
  }
  if (fx.energy && run.battle) {
    run.battle.energy += fx.energy;
  }
  if (fx.draw && run.battle) {
    drawCards(run, fx.draw);
  }

  run.potions[slot] = null;
  run.message = `Used ${def.name}!`;

  if (run.battle && run.battle.enemies.every(e => e.hp <= 0)) {
    winBattle(run);
  }
}

export function winBattle(run) {
  const rng = ensureRng(run);
  const kind = run.battle.kind;

  let goldMin = 18, goldMax = 35;
  if (kind === 'elite') { goldMin = 45; goldMax = 70; }
  else if (kind === 'boss') { goldMin = 90; goldMax = 130; }

  const goldReward = rng.int(goldMin, goldMax) + relicBonus(run, 'gold');
  run.gold += goldReward;

  const cards = randomCardChoices(rng, 3, run.act);
  const relicId = (kind === 'elite' || kind === 'boss') ? (RELICS.find(r => !run.relics.includes(r.id)) || RELICS[0]).id : null;
  if (relicId) run.relics.push(relicId);

  const potionId = rng.chance(0.4) ? rng.pick(POTIONS).id : null;

  run.reward = {
    cards,
    gold: goldReward,
    relicId,
    potionId
  };

  run.screen = 'reward';
  run.banner = 'VICTORY!';
  run.message = `Won battle! Gained ${goldReward} gold.`;
  run.battle = null;
}

export function chooseRewardCard(run, i) {
  if (!run.reward) return;
  const cardId = run.reward.cards[i];
  if (cardId) {
    run.deck.push(makeCard(cardId));
  }
  afterReward(run);
}

export function skipReward(run) {
  afterReward(run);
}

export function afterReward(run) {
  const rng = ensureRng(run);
  // Check if it was a boss battle
  const isBossWin = run.floor >= 14 || run.act * 15 === run.floor || (run.map && run.map.nodes.find(n => n.id === run.currentNodeId)?.type === 'boss');

  if (run.reward && run.reward.potionId) {
    const emptySlot = run.potions.findIndex(p => p === null);
    if (emptySlot !== -1) {
      run.potions[emptySlot] = run.reward.potionId;
    }
  }

  run.reward = null;

  if (isBossWin || run.floor >= 14) {
    if (run.act < 3) {
      run.act++;
      run.floor = 0;
      run.maxHp += 10;
      run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
      run.map = generateMap(rng, run.act);
      run.availableIds = startNodes(run.map).map(n => n.id);
      run.currentNodeId = null;
      run.screen = 'map';
      run.banner = `ACT ${run.act === 2 ? 'II' : 'III'}`;
      run.message = `Entering Act ${run.act}! Max HP increased.`;
    } else {
      run.screen = 'victory';
      run.banner = 'VICTORY! PRISMFALL CONQUERED';
      run.score += 2000;
      run.message = 'You have restored the prism and saved the realm!';
    }
  } else {
    leaveToMap(run);
  }
}

export function leaveToMap(run) {
  const currentNode = nodeById(run.map, run.currentNodeId);
  if (currentNode && currentNode.next && currentNode.next.length > 0) {
    run.availableIds = [...currentNode.next];
  } else {
    run.availableIds = startNodes(run.map).map(n => n.id);
  }
  run.battle = null;
  run.reward = null;
  run.shop = null;
  run.event = null;
  run.treasure = null;
  run.screen = 'map';
  run.banner = `ACT ${run.act === 1 ? 'I' : (run.act === 2 ? 'II' : 'III')}`;
}

export function genShop(run) {
  const rng = ensureRng(run);
  const cards = [];
  const cardChoices = randomCardChoices(rng, 3, run.act);
  cardChoices.forEach(id => {
    const def = CARD_BY_ID[id];
    let price = 50;
    if (def.rarity === 'uncommon') price = 85;
    else if (def.rarity === 'rare') price = 160;
    cards.push({ id, price, sold: false });
  });

  const relics = [];
  const unownedRelics = RELICS.filter(r => !run.relics.includes(r.id));
  for (let i = 0; i < 2; i++) {
    const relic = rng.pick(unownedRelics);
    if (relic && !relics.some(r => r.id === relic.id)) {
      relics.push({ id: relic.id, price: rng.int(180, 250), sold: false });
    }
  }

  const potions = [];
  for (let i = 0; i < 2; i++) {
    const pot = rng.pick(POTIONS);
    if (pot) {
      potions.push({ id: pot.id, price: 55, sold: false });
    }
  }

  run.shop = {
    cards,
    relics,
    potions,
    removePrice: 75,
    removed: false
  };
}

export function buyShopCard(run, i) {
  if (!run.shop || !run.shop.cards[i]) return;
  const item = run.shop.cards[i];
  if (item.sold || run.gold < item.price) return;

  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCard(item.id));
  run.message = `Bought card from shop!`;
}

export function buyShopRelic(run, i) {
  if (!run.shop || !run.shop.relics[i]) return;
  const item = run.shop.relics[i];
  if (item.sold || run.gold < item.price) return;

  run.gold -= item.price;
  item.sold = true;
  run.relics.push(item.id);
  run.message = `Acquired relic from shop!`;
}

export function buyShopPotion(run, i) {
  if (!run.shop || !run.shop.potions[i]) return;
  const item = run.shop.potions[i];
  if (item.sold || run.gold < item.price) return;

  const emptySlot = run.potions.findIndex(p => p === null);
  if (emptySlot === -1) {
    run.message = 'Potion slots are full!';
    return;
  }

  run.gold -= item.price;
  item.sold = true;
  run.potions[emptySlot] = item.id;
  run.message = `Purchased potion!`;
}

export function removeCardAtShop(run) {
  if (!run.shop || run.shop.removed || run.gold < run.shop.removePrice) return;
  const unupgraded = run.deck.filter(c => !c.upgraded);
  if (unupgraded.length === 0) {
    run.message = 'No unupgraded cards to remove!';
    return;
  }

  run.gold -= run.shop.removePrice;
  run.shop.removed = true;
  const removedCard = unupgraded[0];
  run.deck = run.deck.filter(c => c.uid !== removedCard.uid);
  run.message = 'Removed a card from your deck.';
}

export function restHeal(run) {
  const healAmount = Math.round(run.maxHp * 0.3) + relicBonus(run, 'healOnRest');
  run.hp = Math.min(run.maxHp, run.hp + healAmount);
  run.message = `Rested and healed ${healAmount} HP.`;
  leaveToMap(run);
}

export function restUpgrade(run) {
  const unupgraded = run.deck.filter(c => !c.upgraded);
  if (unupgraded.length > 0) {
    const rng = ensureRng(run);
    const card = rng.pick(unupgraded);
    card.upgraded = true;
    const def = cardDef(card);
    run.message = `Upgraded ${def.name} at the rest site!`;
  } else {
    run.message = 'No unupgraded cards to upgrade.';
  }
  leaveToMap(run);
}

export function genEvent(run) {
  const rng = ensureRng(run);
  const ev = rng.pick(EVENTS) || EVENTS[0];
  run.event = {
    title: ev.title,
    text: ev.text,
    choices: ev.choices.map(c => ({ label: c.label, apply: c.apply }))
  };
}

export function chooseEvent(run, i) {
  if (!run.event || !run.event.choices[i]) return;
  const choice = run.event.choices[i];
  const rng = ensureRng(run);
  const resultMsg = choice.apply(run, rng);
  run.message = resultMsg;
  leaveToMap(run);
}

export function serializeRun(run) {
  const copy = { ...run };
  delete copy._rng;
  return JSON.stringify(copy);
}

export function deserializeRun(json) {
  const run = JSON.parse(json);
  ensureRng(run);
  return run;
}
