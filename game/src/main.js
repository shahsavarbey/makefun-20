import {
  newRun,
  chooseNode,
  startBattle,
  playCard,
  endTurn,
  usePotion,
  chooseRewardCard,
  skipReward,
  leaveToMap,
  buyShopCard,
  buyShopRelic,
  buyShopPotion,
  removeCardAtShop,
  restHeal,
  restUpgrade,
  chooseEvent,
  serializeRun,
  deserializeRun
} from './engine.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { BUTTONS, SAVE_KEY, BEST_KEY, inRect, cardRect, enemyRect, rewardCardRect, shopCardRect, shopRelicRect, shopPotionRect, choiceRect } from './config.js';
import { stageShot } from './shots.js';

let game = null;
let input = null;
let audio = null;
let ctx = null;
let canvas = null;
let lastTime = 0;

function init() {
  try {
    canvas = document.getElementById('game');
    if (canvas) {
      ctx = canvas.getContext('2d');
    }

    // Default game state
    game = newRun(12345);
    game.screen = 'title';

    // Best score from localStorage
    try {
      const bestStr = localStorage.getItem(BEST_KEY);
      if (bestStr) {
        game.best = parseInt(bestStr, 10) || 0;
      }
    } catch (e) {
      // ignore
    }

    // Check shot mode via location.search
    const params = new URLSearchParams(window.location.search);
    const shotName = params.get('shot');
    if (shotName) {
      game = newRun(7);
      stageShot(shotName, game);
      if (ctx && canvas) {
        drawScene(ctx, game);
      }
      window.__shotReady = true;
      return;
    }

    if (canvas) {
      input = createInput(canvas);
    }
    audio = createAudio();

    lastTime = performance.now();
    requestAnimationFrame(loop);
  } catch (e) {
    console.error('Initialization error:', e);
  }
}

function loop(timestamp) {
  const dt = Math.min(0.1, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  if (game) {
    game.animT = (game.animT || 0) + dt;

    // Update mouse pos if input present
    if (input && canvas) {
      const m = input.mouse();
      game.mouse = { x: m.x, y: m.y };

      // Handle clicks
      if (m.clicked) {
        handleClicks(m.x, m.y);
      }

      // Handle keys
      const keys = input.keysPressed();
      handleKeys(keys);
    }

    // Update particles and floaters
    if (game.particles) {
      game.particles.forEach(p => {
        p.x += (p.vx || 0) * dt * 60;
        p.y += (p.vy || 0) * dt * 60;
        p.t = Math.max(0, p.t - dt * 0.5);
      });
    }

    if (game.battle && game.battle.floaters) {
      game.battle.floaters.forEach(f => {
        f.y -= dt * 30;
        f.t -= dt;
      });
      game.battle.floaters = game.battle.floaters.filter(f => f.t > 0);
    }

    // Draw
    if (ctx && canvas) {
      drawScene(ctx, game);
    }
  }

  requestAnimationFrame(loop);
}

function handleClicks(x, y) {
  if (!game) return;

  // Save/Best persistence helper
  const persist = () => {
    try {
      if (game.score && (!game.best || game.score > game.best)) {
        game.best = game.score;
        localStorage.setItem(BEST_KEY, String(game.best));
      }
      localStorage.setItem(SAVE_KEY, serializeRun(game));
    } catch (e) {
      // ignore
    }
  };

  const soundAction = () => {
    try {
      if (audio && audio.play) audio.play('click');
    } catch (e) {}
  };

  if (game.screen === 'title') {
    if (inRect(x, y, BUTTONS.newRun)) {
      soundAction();
      game = newRun(Date.now() % 100000);
      if (audio && audio.start) {
        try { audio.start(); } catch (e) {}
      }
      persist();
    } else if (inRect(x, y, BUTTONS.continueRun)) {
      soundAction();
      try {
        const saved = localStorage.getItem(SAVE_KEY);
        if (saved) {
          game = deserializeRun(saved);
        }
      } catch (e) {}
    }
  } else if (game.screen === 'map') {
    // Click available node within 30px of nodeXY
    if (game.availableIds && game.map) {
      for (const id of game.availableIds) {
        const node = nodeById(game.map, id);
        if (node) {
          const xy = nodeXY(node);
          const dist = Math.hypot(x - xy.x, y - xy.y);
          if (dist <= 30) {
            soundAction();
            chooseNode(game, id);
            persist();
            break;
          }
        }
      }
    }
  } else if (game.screen === 'battle') {
    const b = game.battle;
    if (!b) return;

    // Click potion slots in top bar: x approx: 820 + i * 44, y = 8, w = 38, h = 38
    for (let i = 0; i < (game.potions ? game.potions.length : 3); i++) {
      const px = 820 + i * 44;
      const py = 8;
      const pw = 38;
      const ph = 38;
      if (x >= px && x <= px + pw && y >= py && y <= py + ph) {
        if (game.potions[i]) {
          soundAction();
          const firstLiving = b.enemies.findIndex(e => e.hp > 0);
          usePotion(game, i, firstLiving !== -1 ? firstLiving : 0);
          persist();
          return;
        }
      }
    }

    // End turn button
    if (inRect(x, y, BUTTONS.endTurn)) {
      soundAction();
      endTurn(game);
      persist();
      return;
    }

    // Click hand card
    const hand = b.hand || [];
    for (let i = 0; i < hand.length; i++) {
      const r = cardRect(i, hand.length);
      if (inRect(x, y, r)) {
        soundAction();
        const cardInst = hand[i];
        // Check if target self/all or no target needed
        // If attack target enemy -> select it (b.selected = i)
        // Otherwise play immediately if self/all
        b.selected = i;
        const targetType = cardInst && cardInst.id ? (cardInst.target || 'enemy') : 'enemy';
        if (targetType === 'self' || targetType === 'all') {
          const firstLiving = b.enemies.findIndex(e => e.hp > 0);
          playCard(game, i, firstLiving !== -1 ? firstLiving : 0);
          b.selected = -1;
          persist();
        }
        return;
      }
    }

    // Click enemy rect with selected >= 0
    if (b.selected >= 0 && b.selected < hand.length) {
      const enemies = b.enemies || [];
      for (let i = 0; i < enemies.length; i++) {
        if (enemies[i].hp > 0) {
          const er = enemyRect(i, enemies.length);
          if (inRect(x, y, er)) {
            soundAction();
            playCard(game, b.selected, i);
            b.selected = -1;
            persist();
            return;
          }
        }
      }
    }
  } else if (game.screen === 'reward') {
    const rewards = game.rewards || [];
    for (let i = 0; i < rewards.length; i++) {
      const r = rewardCardRect(i);
      if (inRect(x, y, r)) {
        soundAction();
        chooseRewardCard(game, i);
        persist();
        return;
      }
    }
    if (inRect(x, y, BUTTONS.skip)) {
      soundAction();
      skipReward(game);
      persist();
      return;
    }
  } else if (game.screen === 'shop') {
    const shop = game.shop;
    if (shop) {
      // shop cards
      for (let i = 0; i < (shop.cards ? shop.cards.length : 0); i++) {
        const r = shopCardRect(i);
        if (inRect(x, y, r)) {
          soundAction();
          buyShopCard(game, i);
          persist();
          return;
        }
      }
      // shop relics
      for (let i = 0; i < (shop.relics ? shop.relics.length : 0); i++) {
        const r = shopRelicRect(i);
        if (inRect(x, y, r)) {
          soundAction();
          buyShopRelic(game, i);
          persist();
          return;
        }
      }
      // shop potions
      for (let i = 0; i < (shop.potions ? shop.potions.length : 0); i++) {
        const r = shopPotionRect(i);
        if (inRect(x, y, r)) {
          soundAction();
          buyShopPotion(game, i);
          persist();
          return;
        }
      }
      // remove panel rect {x:90, y:585, w:360, h:52}
      if (x >= 90 && x <= 450 && y >= 585 && y <= 637) {
        soundAction();
        removeCardAtShop(game, 0);
        persist();
        return;
      }
    }
    if (inRect(x, y, BUTTONS.leave)) {
      soundAction();
      leaveToMap(game);
      persist();
      return;
    }
  } else if (game.screen === 'rest') {
    if (inRect(x, y, choiceRect(0))) {
      soundAction();
      restHeal(game);
      persist();
    } else if (inRect(x, y, choiceRect(1))) {
      soundAction();
      restUpgrade(game, 0);
      persist();
    }
  } else if (game.screen === 'event') {
    const choices = game.eventChoices || [];
    for (let i = 0; i < choices.length; i++) {
      if (inRect(x, y, choiceRect(i))) {
        soundAction();
        chooseEvent(game, i);
        persist();
        return;
      }
    }
  } else if (game.screen === 'treasure') {
    if (inRect(x, y, choiceRect(0))) {
      soundAction();
      leaveToMap(game);
      persist();
    }
  } else if (game.screen === 'gameover' || game.screen === 'victory') {
    if (inRect(x, y, BUTTONS.newRun)) {
      soundAction();
      game = newRun(Date.now() % 100000);
      persist();
    }
  }
}

function handleKeys(keys) {
  if (!game) return;

  const persist = () => {
    try {
      if (game.score && (!game.best || game.score > game.best)) {
        game.best = game.score;
        localStorage.setItem(BEST_KEY, String(game.best));
      }
      localStorage.setItem(SAVE_KEY, serializeRun(game));
    } catch (e) {}
  };

  if (keys.includes('Escape')) {
    if (game.screen === 'battle' && game.battle) {
      game.battle.selected = -1;
    }
  }

  if (keys.includes('m') || keys.includes('M')) {
    // 'm' nothing harmful (noop)
  }

  if (game.screen === 'battle' && game.battle) {
    if (keys.includes(' ') || keys.includes('Enter')) {
      endTurn(game);
      persist();
      return;
    }

    // '1'..'6' select/play hand card like click
    const numMap = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4, '6': 5 };
    for (const [k, idx] of Object.entries(numMap)) {
      if (keys.includes(k)) {
        const hand = game.battle.hand || [];
        if (idx < hand.length) {
          game.battle.selected = idx;
          const cardInst = hand[idx];
          const targetType = cardInst && cardInst.target ? cardInst.target : 'enemy';
          if (targetType === 'self' || targetType === 'all') {
            const firstLiving = game.battle.enemies.findIndex(e => e.hp > 0);
            playCard(game, idx, firstLiving !== -1 ? firstLiving : 0);
            game.battle.selected = -1;
            persist();
          }
        }
        break;
      }
    }
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('DOMContentLoaded', init);
}
