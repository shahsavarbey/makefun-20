import {
  VIEW,
  FONT,
  PALETTE,
  ACTS,
  ELEMENTS,
  cardRect,
  enemyRect,
  heroRect,
  rewardCardRect,
  shopCardRect,
  shopRelicRect,
  shopPotionRect,
  choiceRect,
  BUTTONS,
  SCOPE_TEXT,
  inRect
} from './config.js';

import {
  CARD_POOL,
  cardDef,
  cardText,
  cardCost,
  RELICS,
  RELIC_BY_ID,
  POTIONS,
  POTION_BY_ID
} from './cards.js';

import { NODE_META, nodeXY, nodeById } from './map.js';

// Helper: Rounded rectangle path
export function rr(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Helper: Panel with fill and stroke
export function panel(ctx, x, y, w, h, fill, stroke, r = 12) {
  ctx.save();
  rr(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// Helper: Chip component (e.g. for badges/stats)
export function chip(ctx, x, y, text, color, bg = 'rgba(0,0,0,0.5)') {
  ctx.save();
  ctx.font = `bold 12px ${FONT}`;
  const pad = 10;
  const metrics = ctx.measureText(text);
  const w = metrics.width + pad * 2;
  const h = 26;
  
  rr(ctx, x, y, w, h, 13);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = color || PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = color || PALETTE.white;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.restore();
  return w;
}

// Helper: Bar component (HP / Energy)
export function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.save();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(20, 10, 30, 0.7)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (frac > 0) {
    const fillW = Math.max(h, (w - 2) * Math.max(0, Math.min(1, frac)));
    ctx.save();
    rr(ctx, x + 1, y + 1, fillW, h - 2, (h - 2) / 2);
    ctx.fillStyle = color || PALETTE.green;
    ctx.fill();
    ctx.restore();
  }

  if (label) {
    ctx.fillStyle = PALETTE.white;
    ctx.font = `bold 11px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}

// Helper: Wrap text utility
export function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  if (!text) return;
  const words = text.split(' ');
  let line = '';
  let linesCount = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxW && n > 0) {
      if (linesCount < maxLines - 1) {
        ctx.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineH;
        linesCount++;
      } else {
        line += '...';
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line && linesCount < maxLines) {
    ctx.fillText(line, x, y);
  }
}

// Main Scene Renderer
export function drawScene(ctx, game) {
  if (!game) return;
  const actIdx = Math.max(0, Math.min(2, (game.act || 1) - 1));
  const actConfig = ACTS[actIdx] || ACTS[0];

  // 1. Background
  drawBackground(ctx, game, actConfig);

  // 2. Top bar (always, all screens)
  drawTopBar(ctx, game);

  // 3. Footer scope strip (always)
  drawFooter(ctx, game);

  // 4. Screen bodies
  const screen = game.screen || 'title';
  if (screen === 'title') {
    drawTitleScreen(ctx, game);
  } else if (screen === 'map') {
    drawMapScreen(ctx, game, actConfig);
  } else if (screen === 'battle') {
    drawBattleScreen(ctx, game);
  } else if (screen === 'reward') {
    drawRewardScreen(ctx, game);
  } else if (screen === 'shop') {
    drawShopScreen(ctx, game);
  } else if (screen === 'rest') {
    drawRestScreen(ctx, game);
  } else if (screen === 'event') {
    drawEventScreen(ctx, game);
  } else if (screen === 'treasure') {
    drawTreasureScreen(ctx, game);
  } else if (screen === 'gameover' || screen === 'victory') {
    drawGameOverScreen(ctx, game, screen === 'victory');
  }

  // Draw floating text & particles across scenes
  drawFloatersAndParticles(ctx, game);
}

// 1. Background
function drawBackground(ctx, game, act) {
  ctx.save();
  // Vertical gradient sky
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  const skyColors = act.sky || ['#ff9a9e', '#fecfef', '#a1c4fd'];
  grad.addColorStop(0, skyColors[0]);
  grad.addColorStop(0.5, skyColors[1] || skyColors[0]);
  grad.addColorStop(1, skyColors[2] || skyColors[0]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Soft circles, prism triangles, confetti dots deterministic by formula
  const animT = game.animT || 0;
  for (let i = 0; i < 24; i++) {
    const cx = (i * 137 + Math.sin(animT * 0.2 + i) * 30) % 1280;
    const cy = (i * 89 + Math.cos(animT * 0.3 + i) * 20) % 650;
    const r = (i * 17) % 45 + 15;

    ctx.save();
    ctx.beginPath();
    if (i % 3 === 0) {
      // Triangle
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r);
      ctx.lineTo(cx - r, cy + r);
      ctx.closePath();
    } else if (i % 3 === 1) {
      // Circle
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    } else {
      // Square / rect
      ctx.beginPath();
      ctx.rect(cx - r/2, cy - r/2, r, r);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fill();
    ctx.restore();
  }

  // Rolling hills / crystal silhouettes at bottom in act colors
  ctx.beginPath();
  ctx.moveTo(0, 620);
  for (let x = 0; x <= 1280; x += 120) {
    const hOff = Math.sin(x * 0.01 + actIdx(act) * 2) * 50;
    ctx.lineTo(x, 560 + hOff);
  }
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fillStyle = act.ground || '#764ba2';
  ctx.fill();

  // Spire silhouette right
  ctx.beginPath();
  ctx.moveTo(1100, 600);
  ctx.lineTo(1160, 240);
  ctx.lineTo(1220, 600);
  ctx.closePath();
  ctx.fillStyle = 'rgba(36, 20, 51, 0.35)';
  ctx.fill();

  ctx.restore();
}

function actIdx(act) {
  if (act.sub === 'Act II') return 1;
  if (act.sub === 'Act III') return 2;
  return 0;
}

// 2. Top Bar
function drawTopBar(ctx, game) {
  ctx.save();
  // Dark-plum translucent strip h=54
  ctx.fillStyle = 'rgba(36, 20, 51, 0.88)';
  ctx.fillRect(0, 0, 1280, 54);
  ctx.strokeStyle = 'rgba(255, 194, 31, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(1280, 54);
  ctx.stroke();

  // Logo left
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textBaseline = 'middle';
  ctx.fillText('PRISMFALL', 24, 27);

  // Act / Floor
  const actName = game.act === 1 ? 'ACT 1' : (game.act === 2 ? 'ACT 2' : 'ACT 3');
  const floorNum = game.floor || 1;
  const actFloorStr = `${actName} · FLOOR ${floorNum}/15`;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(actFloorStr, 175, 27);

  // HP heart & bar
  const hp = game.hp || 0;
  const maxHp = game.maxHp || 84;
  const hpText = `♥ ${hp}/${maxHp}`;
  ctx.fillStyle = PALETTE.red;
  ctx.fillText(hpText, 350, 27);
  bar(ctx, 430, 17, 110, 20, hp / maxHp, PALETTE.red);

  // Gold coin
  const gold = game.gold || 0;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`$ ${gold}`, 565, 27);

  // Deck count
  const deckCount = (game.deck || []).length;
  ctx.fillStyle = PALETTE.blue;
  ctx.fillText(`DECK ${deckCount}`, 650, 27);

  // Relic icons row (up to 10 glyphs in circles)
  const relics = game.relics || [];
  let rx = 760;
  for (let i = 0; i < Math.min(10, relics.length); i++) {
    const relicDef = RELIC_BY_ID[relics[i]] || RELICS[0];
    ctx.save();
    ctx.beginPath();
    ctx.arc(rx + 12, 27, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fill();
    ctx.strokeStyle = relicDef.color || PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(relicDef.icon || '♦', rx + 12, 27);
    ctx.restore();
    rx += 30;
  }

  // Potion slots (3 bottles, filled colored or empty outline)
  const potions = game.potions || [null, null, null];
  let px = 1080;
  for (let i = 0; i < 3; i++) {
    const potId = potions[i];
    const potDef = potId ? POTION_BY_ID[potId] : null;

    ctx.save();
    ctx.beginPath();
    ctx.arc(px + 12, 27, 12, 0, Math.PI * 2);
    ctx.fillStyle = potDef ? (potDef.color || PALETTE.teal) : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = potDef ? PALETTE.white : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (potDef) {
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(potDef.icon || '⚗', px + 12, 27);
    }
    ctx.restore();
    px += 32;
  }

  // Score right
  const score = game.score || 0;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${score}`, 1260, 27);

  ctx.restore();
}

// 3. Footer Scope Strip
function drawFooter(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 12, 36, 0.95)';
  ctx.fillRect(0, 694, 1280, 26);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 694);
  ctx.lineTo(1280, 694);
  ctx.stroke();

  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`  ${CARD_POOL.length} cards · 48 foes · ${RELICS.length} relics · ${POTIONS.length} potions · 3 acts · 45 floors · elites · shops · events · bosses · seeded runs`, 16, 707);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('Click cards · 1-6 select · Space end turn  ', 1264, 707);
  ctx.restore();
}

// --- SCREEN RENDERERS ---

// Title Screen
function drawTitleScreen(ctx, game) {
  ctx.save();
  // Banner / Message ribbon center
  ctx.fillStyle = 'rgba(36, 20, 51, 0.85)';
  rr(ctx, 340, 100, 600, 520, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Big PRISMFALL logo
  ctx.font = `bold 48px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('PRISMFALL', 640, 130);

  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.pink;
  ctx.fillText('— The Rainbow Spire —', 640, 185);

  // Scope chips row
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(SCOPE_TEXT, 640, 225);

  // How-to panel text
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Climb the spire: Map → Battle → Reward / Shop / Rest', 640, 275);
  ctx.fillText('Manage your energy, cards, and relics to defeat boss foes!', 640, 305);

  // Decorative colourful spire + hero + 3 creatures backdrop drawn inside title box
  ctx.save();
  ctx.fillStyle = PALETTE.blue;
  ctx.beginPath();
  ctx.arc(440, 400, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.arc(640, 370, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.green;
  ctx.beginPath();
  ctx.arc(840, 400, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Buttons: NEW RUN & CONTINUE
  const nr = BUTTONS.newRun;
  panel(ctx, nr.x, nr.y, nr.w, nr.h, PALETTE.green, PALETTE.white, 16);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nr.label, nr.x + nr.w / 2, nr.y + nr.h / 2);

  const cr = BUTTONS.continueRun;
  panel(ctx, cr.x, cr.y, cr.w, cr.h, 'rgba(46, 155, 255, 0.8)', PALETTE.blue, 16);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(cr.label, cr.x + cr.w / 2, cr.y + cr.h / 2);

  ctx.restore();
}

// Map Screen
function drawMapScreen(ctx, game, act) {
  ctx.save();
  const map = game.map;
  if (!map || !map.nodes) return;

  // Title & Subtitle
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${act.sub.toUpperCase()} — ${act.name}`, 64, 70);

  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText('Choose your path — the BOSS waits at the top', 64, 102);

  // Message ribbon if game.message
  if (game.message) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 194, 31, 0.2)';
    rr(ctx, 420, 68, 440, 36, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.message, 640, 86);
    ctx.restore();
  }

  // Draw edges between nodeXY of node and next
  map.nodes.forEach(node => {
    const p1 = nodeXY(node);
    const visited = (game.visitedIds || []).includes(node.id);
    const available = (game.availableIds || []).includes(node.id);

    (node.next || []).forEach(nextId => {
      const nextNode = nodeById(map, nextId);
      if (!nextNode) return;
      const p2 = nodeXY(nextNode);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);

      const nextVisited = (game.visitedIds || []).includes(nextId);
      if (visited && nextVisited) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3.5;
      } else if (available) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1.5;
      }
      ctx.stroke();
      ctx.restore();
    });
  });

  // Draw nodes
  const animT = game.animT || 0;
  map.nodes.forEach(node => {
    const pos = nodeXY(node);
    const meta = NODE_META[node.type] || NODE_META.battle;
    const visited = (game.visitedIds || []).includes(node.id);
    const available = (game.availableIds || []).includes(node.id);
    const isBoss = node.type === 'boss';
    const r = isBoss ? 25 : 15;

    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = meta.color || PALETTE.ink;
    ctx.fill();

    // Rings & Effects
    if (visited) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (available) {
      const pulse = Math.sin(animT * 4) * 3 + r + 4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Current node marker
    if (game.currentNodeId === node.id) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r + 8, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.green;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Icon glyph
    ctx.font = `bold ${isBoss ? 18 : 13}px ${FONT}`;
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.icon || '?', pos.x, pos.y);

    // Label under node: only draw the label when node.type==='boss' or the node id is in game.availableIds. Available/boss labels get a dark pill behind the text.
    if (isBoss || available) {
      ctx.font = `bold 11px ${FONT}`;
      const textMetrics = ctx.measureText(meta.label);
      const textW = textMetrics.width + 10;
      const textH = 18;
      const labelX = pos.x - textW / 2;
      const labelY = pos.y + r + 6;

      ctx.save();
      panel(ctx, labelX, labelY, textW, textH, 'rgba(20, 10, 30, 0.85)', PALETTE.gold, 6);
      ctx.fillStyle = PALETTE.paper;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(meta.label, pos.x, labelY + textH / 2);
      ctx.restore();
    }

    ctx.restore();
  });

  // Legend panel right side listing node types & run stats
  panel(ctx, 990, 135, 240, 520, 'rgba(36, 20, 51, 0.85)', PALETTE.gold, 16);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.fillText('PATH LEGEND', 1110, 160);

  let ly = 195;
  Object.entries(NODE_META).forEach(([type, m]) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(1025, ly, 12, 0, Math.PI * 2);
    ctx.fillStyle = m.color;
    ctx.fill();
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.icon, 1025, ly);

    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(m.label, 1055, ly);
    ctx.restore();
    ly += 32;
  });

  // Run stats summary in legend panel
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1015, ly + 10);
  ctx.lineTo(1205, ly + 10);
  ctx.stroke();

  ly += 30;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = 'left';
  ctx.fillText(`Deck Size: ${(game.deck || []).length}`, 1015, ly);
  ly += 22;
  ctx.fillText(`Relics: ${(game.relics || []).length}`, 1015, ly);
  ly += 22;
  ctx.fillText(`Gold: $${game.gold || 0}`, 1015, ly);
  ly += 22;
  ctx.fillText(`Kills: ${game.kills || 0}`, 1015, ly);
  ly += 22;
  ctx.fillText(`Score: ${game.score || 0}`, 1015, ly);

  ctx.restore();
}

// Battle Screen
function drawBattleScreen(ctx, game) {
  const b = game.battle;
  if (!b) return;
  const animT = game.animT || 0;

  ctx.save();
  // Banner ribbon top-centre
  ctx.save();
  panel(ctx, 440, 64, 400, 44, 'rgba(36, 20, 51, 0.9)', PALETTE.gold, 14);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.banner || 'BATTLE', 640, 86);
  ctx.restore();

  // Turn chip
  chip(ctx, 440, 116, `TURN ${b.turn || 1}`, PALETTE.blue);

  // Draw log panel first (at x24, y118, w252, h132) BEFORE hero
  panel(ctx, 24, 118, 252, 132, 'rgba(36, 20, 51, 0.8)', 'rgba(255,255,255,0.2)', 10);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let logY = 126;
  const recentLogs = (b.log || []).slice(-5);
  recentLogs.forEach(line => {
    ctx.fillText(`• ${line}`, 32, logY, 236);
    logY += 22;
  });

  // --- DRAW HERO ---
  const hRect = heroRect();
  ctx.save();
  const bob = Math.sin(animT * 4) * 4;
  const hx = 175; // centred hx=175
  const hy = hRect.y + hRect.h / 2 + bob;

  // Ground shadow ellipse
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(hx, hy + 85, 55, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Hero scale ~1.5x drawing
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(1.5, 1.5);

  // Cape / Body
  ctx.fillStyle = PALETTE.purple;
  ctx.beginPath();
  ctx.moveTo(-28, 42);
  ctx.lineTo(28, 42);
  ctx.lineTo(16, -12);
  ctx.lineTo(-16, -12);
  ctx.closePath();
  ctx.fill();

  // Helmet r40 (drawn at 0, -22 radius 22 -> scaled 1.5x ~r33-40)
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(0, -22, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Face eyes/smile
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-7, -24, 3, 0, Math.PI * 2);
  ctx.arc(7, -24, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -16, 5, 0, Math.PI);
  ctx.stroke();

  // Plume
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.quadraticCurveTo(20, -60, 12, -35);
  ctx.closePath();
  ctx.fill();

  // Rounded shield shape with rainbow prism triangle
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-35, -20);
  ctx.arcTo(-5, -20, -5, 25, 12);
  ctx.arcTo(-5, 30, -35, 30, 12);
  ctx.arcTo(-45, 30, -45, -20, 12);
  ctx.closePath();
  ctx.fillStyle = PALETTE.blue;
  ctx.fill();
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rainbow prism triangle inside shield
  ctx.beginPath();
  ctx.moveTo(-25, -8);
  ctx.lineTo(-12, 16);
  ctx.lineTo(-38, 16);
  ctx.closePath();
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.restore();

  // Bright sword blade diagonal from hero's right hand with gold guard
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(36, -32);
  ctx.strokeStyle = PALETTE.paper;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  // Gold guard & hilt
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 4);
  ctx.lineTo(22, 12);
  ctx.stroke();
  ctx.restore();

  // Boots
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(-14, 40, 10, 8);
  ctx.fillRect(4, 40, 10, 8);

  ctx.restore();
  ctx.restore();

  // Hero name baseline 12px above its HP bar with dark text outline (strokeText with ink, lineWidth 3)
  const heroHpY = 442;
  const heroNameY = heroHpY - 12;
  ctx.save();
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeText('PRISM KNIGHT', 175, heroNameY);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText('PRISM KNIGHT', 175, heroNameY);
  ctx.restore();

  bar(ctx, 75, heroHpY, 200, 16, (game.hp || 0) / (game.maxHp || 84), PALETTE.red, `${game.hp}/${game.maxHp} HP`);

  // Block/status/power chips in a row under HP bar without overlapping the energy orb
  if (b.block > 0) {
    chip(ctx, 75, 465, `⛨ BLOCK ${b.block}`, PALETTE.blue);
  }
  let pChipX = 150;
  (b.powers || []).forEach(powName => {
    chip(ctx, pChipX, 465, powName, PALETTE.gold);
    pChipX += 110;
  });

  // --- DRAW ENEMIES ---
  const livingEnemies = (b.enemies || []).filter(e => e.hp > 0);
  (b.enemies || []).forEach((enemy, i) => {
    const eRect = enemyRect(i, (b.enemies || []).length);
    if (enemy.hp <= 0) {
      return;
    }

    const ex = eRect.x + eRect.w / 2;
    const ey = eRect.y + eRect.h / 2;
    const sc = enemy.scale || 1.0;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(sc, sc);

    // Ground shadow ellipse
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 50, 45, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Creature drawing with detailed cute features
    const bodyColor = enemy.color || PALETTE.red;
    const darkColor = enemy.dark || PALETTE.ink;
    const accentColor = enemy.accent || PALETTE.gold;
    const shape = enemy.shape || 'blob';

    // Main Body
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 3.5;

    if (shape === 'blob') {
      ctx.beginPath();
      ctx.arc(0, 5, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lighter belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'spike') {
      ctx.beginPath();
      for (let s = 0; s < 10; s++) {
        const angle = (s / 10) * Math.PI * 2;
        const rad = s % 2 === 0 ? 56 : 34;
        const sx = Math.cos(angle) * rad;
        const sy = Math.sin(angle) * rad + 5;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 26, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'wing') {
      // Boss / Winged creature branch: round body + two big layered feather wings + crown + eyes/fangs (NO rect!)
      // Layered left wing
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-25, 0);
      ctx.lineTo(-75, -25);
      ctx.lineTo(-55, 30);
      ctx.lineTo(-25, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(-20, -10);
      ctx.lineTo(-60, -10);
      ctx.lineTo(-45, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Layered right wing
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(25, 0);
      ctx.lineTo(75, -25);
      ctx.lineTo(55, 30);
      ctx.lineTo(25, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(20, -10);
      ctx.lineTo(60, -10);
      ctx.lineTo(45, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rounded round body
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 10, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 28, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feet
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.ellipse(-16, 50, 10, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(16, 50, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'crab') {
      ctx.beginPath();
      ctx.ellipse(0, 10, 54, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 32, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Claws & legs
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(-62, -5, 18, 0, Math.PI * 2);
      ctx.arc(62, -5, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (shape === 'eye') {
      ctx.beginPath();
      ctx.arc(0, 5, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(0, 5, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.arc(0, 5, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'fox') {
      ctx.beginPath();
      ctx.arc(0, 15, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fox snout & ears
      ctx.beginPath();
      ctx.moveTo(-32, -10);
      ctx.lineTo(-50, -45);
      ctx.lineTo(-12, -28);
      ctx.closePath();
      ctx.moveTo(32, -10);
      ctx.lineTo(50, -45);
      ctx.lineTo(12, -28);
      ctx.closePath();
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.stroke();
    } else if (shape === 'golem') {
      // Rounded stone body (arc/ellipse, NOT rect) + gem core + arms + belly + feet
      ctx.beginPath();
      ctx.ellipse(0, 10, 48, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 28, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gem core
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(0, 6, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Stone arms & feet
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(-50, 10, 14, 0, Math.PI * 2);
      ctx.arc(50, 10, 14, 0, Math.PI * 2);
      ctx.ellipse(-20, 50, 12, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(20, 50, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Default cute creature: rounded stone body (arc/ellipse, NOT rect) + gem core + arms + belly + feet
      ctx.beginPath();
      ctx.ellipse(0, 10, 48, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Belly ellipse
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 28, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feet
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.ellipse(-18, 50, 10, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(18, 50, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // White eyes with pupils + angry brows + fangs (if not pure eye shape)
    if (shape !== 'eye') {
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(-16, -2, 9, 0, Math.PI * 2);
      ctx.arc(16, -2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.arc(-15, -2, 4, 0, Math.PI * 2);
      ctx.arc(17, -2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Angry brows
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-25, -14);
      ctx.lineTo(-8, -6);
      ctx.moveTo(25, -14);
      ctx.lineTo(8, -6);
      ctx.stroke();

      // Fangs / mouth
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.moveTo(-8, 22);
      ctx.lineTo(-4, 32);
      ctx.lineTo(0, 22);
      ctx.moveTo(0, 22);
      ctx.lineTo(4, 32);
      ctx.lineTo(8, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Accent accessory (crown/gem)
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, -42, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // INTENT BUBBLE above head
    const intent = enemy.intent || { label: '10', icon: '!' };
    ctx.save();
    const bx = eRect.x + eRect.w / 2;
    const by = eRect.y - 18;
    panel(ctx, bx - 45, by - 24, 90, 36, 'rgba(255,255,255,0.95)', PALETTE.red, 12);

    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = PALETTE.red;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${intent.icon} ${intent.label}`, bx, by - 6);

    ctx.font = `bold 9px ${FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('INTENT', bx, by + 8);
    ctx.restore();

    // Name Plate & HP bar: Move enemy name up 10px and HP bar down 4px (name baseline at eRect.y+eRect.h+2, bar at +10). Add dark text outline (strokeText with ink, lineWidth 3) behind enemy/hero names for legibility.
    const enemyNameY = eRect.y + eRect.h + 2;
    const enemyBarY = eRect.y + eRect.h + 10;

    ctx.save();
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeText(enemy.name, eRect.x + eRect.w / 2, enemyNameY);
    ctx.fillStyle = PALETTE.white;
    ctx.fillText(enemy.name, eRect.x + eRect.w / 2, enemyNameY);
    ctx.restore();

    bar(ctx, eRect.x, enemyBarY, eRect.w, 16, enemy.hp / enemy.maxHp, PALETTE.red, `${enemy.hp}/${enemy.maxHp}`);

    if (enemy.block > 0) {
      chip(ctx, eRect.x + eRect.w / 2 - 35, enemyBarY + 20, `⛨ ${enemy.block}`, PALETTE.blue);
    }
  });

  // --- DRAW HAND CARDS ---
  const hand = b.hand || [];
  hand.forEach((cardInst, i) => {
    const rect = cardRect(i, hand.length);
    const selected = b.selected === i;
    const def = cardDef(cardInst);
    const cost = cardCost(cardInst);
    const unaffordable = b.energy < cost;

    let drawY = rect.y;
    let glow = false;
    if (selected) {
      drawY -= 26;
      glow = true;
    }

    drawCard(ctx, rect.x, drawY, rect.w, rect.h, cardInst, {
      dim: unaffordable,
      glow,
      price: null
    });
  });

  // Energy Orb bottom-left
  ctx.save();
  ctx.beginPath();
  ctx.arc(80, 590, 42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(36, 20, 51, 0.9)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${b.energy}/${b.maxEnergy}`, 80, 582);
  ctx.font = `bold 11px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText('ENERGY', 80, 608);
  ctx.restore();

  // Piles: Draw & Discard & Exhaust stacks (move DRAW pile chip to x24,y500)
  chip(ctx, 24, 500, `DRAW ${(b.drawPile || []).length}`, PALETTE.blue);
  chip(ctx, 1140, 430, `DISCARD ${(b.discard || []).length}`, PALETTE.purple);
  chip(ctx, 1140, 470, `EXHAUST ${(b.exhaust || []).length}`, PALETTE.red);

  // END TURN button (BUTTONS.endTurn)
  const et = BUTTONS.endTurn;
  panel(ctx, et.x, et.y, et.w, et.h, PALETTE.green, PALETTE.white, 16);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(et.label, et.x + et.w / 2, et.y + et.h / 2 - 6);
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText('[Space]', et.x + et.w / 2, et.y + et.h / 2 + 14);

  ctx.restore();
}

// Reward Screen
function drawRewardScreen(ctx, game) {
  const r = game.reward;
  if (!r) return;

  ctx.save();
  panel(ctx, 200, 100, 880, 520, 'rgba(36, 20, 51, 0.92)', PALETTE.gold, 20);

  ctx.font = `bold 36px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('VICTORY!', 640, 130);

  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`Gained $${r.gold} Gold · Choose a card for your deck`, 640, 180);

  // 3 rewardCardRect cards
  for (let i = 0; i < (r.cards || []).length; i++) {
    const cardId = r.cards[i];
    const rect = rewardCardRect(i);
    drawCard(ctx, rect.x, rect.y, rect.w, rect.h, { id: cardId, upgraded: false }, { glow: true });
  }

  // SKIP button
  const sBtn = BUTTONS.skip;
  panel(ctx, sBtn.x, sBtn.y, sBtn.w, sBtn.h, PALETTE.red, PALETTE.white, 14);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.white;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sBtn.label, sBtn.x + sBtn.w / 2, sBtn.y + sBtn.h / 2);

  ctx.restore();
}

// Shop Screen
function drawShopScreen(ctx, game) {
  const s = game.shop;
  if (!s) return;

  ctx.save();
  panel(ctx, 60, 60, 1160, 600, 'rgba(36, 20, 51, 0.92)', PALETTE.gold, 20);

  ctx.font = `bold 32px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('PRISM MARKET', 640, 80);

  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`Gold: $${game.gold || 0}`, 640, 122);

  // 4 shop cards
  for (let i = 0; i < (s.cards || []).length; i++) {
    const item = s.cards[i];
    const rect = shopCardRect(i);
    if (item.sold) {
      panel(ctx, rect.x, rect.y, rect.w, rect.h, 'rgba(0,0,0,0.6)', 'rgba(255,255,255,0.2)', 12);
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillStyle = PALETTE.red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SOLD', rect.x + rect.w / 2, rect.y + rect.h / 2);
    } else {
      drawCard(ctx, rect.x, rect.y, rect.w, rect.h, { id: item.id, upgraded: false }, { price: item.price });
    }
  }

  // 3 relic slots: In the shop relic loop draw relicDef.icon big (28px) left/centre + relicDef.text wrapped small under the name; wrap names so they fit inside the slot (two lines max, 13px).
  for (let i = 0; i < (s.relics || []).length; i++) {
    const item = s.relics[i];
    const rect = shopRelicRect(i);
    const relicDef = RELIC_BY_ID[item.id] || RELICS[0];

    panel(ctx, rect.x, rect.y, rect.w, rect.h, item.sold ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.1)', relicDef.color, 12);
    if (item.sold) {
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillStyle = PALETTE.red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SOLD', rect.x + rect.w / 2, rect.y + rect.h / 2);
    } else {
      // Big icon (28px) at top-centre
      ctx.save();
      ctx.font = `28px ${FONT}`;
      ctx.fillStyle = relicDef.color || PALETTE.gold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(relicDef.icon || '♦', rect.x + rect.w / 2, rect.y + 12);
      ctx.restore();

      // Name (two lines max, 13px)
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      wrapText(ctx, relicDef.name, rect.x + rect.w / 2, rect.y + 46, rect.w - 16, 15, 2);

      // Description text wrapped small under the name
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = PALETTE.paper;
      wrapText(ctx, relicDef.text, rect.x + 10, rect.y + 80, rect.w - 20, 13, 3);

      // Price tag
      ctx.save();
      panel(ctx, rect.x + rect.w / 2 - 40, rect.y + rect.h - 32, 80, 24, PALETTE.ink, PALETTE.gold, 8);
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`$${item.price}`, rect.x + rect.w / 2, rect.y + rect.h - 20);
      ctx.restore();
    }
  }

  // 3 potion slots right: In the potion loop draw a bottle (rounded rect body + neck + cork) in potion colour + potion text wrapped small. Wrap names so 'Ember Potion of Vitality' fits inside the slot (two lines max, 13px).
  for (let i = 0; i < (s.potions || []).length; i++) {
    const item = s.potions[i];
    const rect = shopPotionRect(i);
    const potDef = POTION_BY_ID[item.id] || POTIONS[0];

    panel(ctx, rect.x, rect.y, rect.w, rect.h, item.sold ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.1)', potDef.color, 12);
    if (item.sold) {
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillStyle = PALETTE.red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SOLD', rect.x + rect.w / 2, rect.y + rect.h / 2);
    } else {
      // Draw bottle icon graphic (rounded rect body + neck + cork) in potion colour
      ctx.save();
      const bx = rect.x + rect.w / 2;
      const by = rect.y + 36;
      // Cork
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(bx - 4, by - 16, 8, 6);
      // Neck
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(bx - 6, by - 10, 12, 10);
      // Body (rounded rect)
      ctx.fillStyle = potDef.color || PALETTE.teal;
      rr(ctx, bx - 16, by, 32, 36, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Name (two lines max, 13px, wrap names so 'Ember Potion of Vitality' fits)
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      wrapText(ctx, potDef.name, rect.x + rect.w / 2, rect.y + 82, rect.w - 16, 15, 2);

      // Potion text wrapped small
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = PALETTE.paper;
      wrapText(ctx, potDef.text, rect.x + 10, rect.y + 116, rect.w - 20, 13, 3);

      // Price tag
      ctx.save();
      panel(ctx, rect.x + rect.w / 2 - 40, rect.y + rect.h - 32, 80, 24, PALETTE.ink, PALETTE.gold, 8);
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`$${item.price}`, rect.x + rect.w / 2, rect.y + rect.h - 20);
      ctx.restore();
    }
  }

  // Remove a card button
  const remX = 90;
  const remY = 590;
  panel(ctx, remX, remY, 360, 48, s.removed ? 'rgba(0,0,0,0.5)' : 'rgba(255,194,31,0.2)', PALETTE.gold, 12);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = s.removed ? PALETTE.red : PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.removed ? 'Card Removed' : 'Remove a card — 75g', remX + 180, remY + 24);

  // LEAVE button
  const lBtn = BUTTONS.leave;
  panel(ctx, lBtn.x, lBtn.y, lBtn.w, lBtn.h, PALETTE.green, PALETTE.white, 14);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lBtn.label, lBtn.x + lBtn.w / 2, lBtn.y + lBtn.h / 2);

  ctx.restore();
}

// Rest Screen
function drawRestScreen(ctx, game) {
  ctx.save();
  panel(ctx, 240, 120, 800, 480, 'rgba(36, 20, 51, 0.95)', PALETTE.teal, 20);

  ctx.font = `bold 32px ${FONT}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('CAMPFIRE SITE', 640, 150);

  // Campfire graphic
  ctx.fillStyle = PALETTE.orange;
  ctx.beginPath();
  ctx.arc(640, 270, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(640, 260, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`Current HP: ${game.hp} / ${game.maxHp}`, 640, 330);

  // Two choiceRect buttons
  const r1 = choiceRect(0);
  panel(ctx, r1.x - r1.w / 2, r1.y, r1.w, r1.h, 'rgba(18, 201, 192, 0.2)', PALETTE.teal, 16);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.white;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Rest — heal 30% HP', r1.x, r1.y + r1.h / 2);

  const r2 = choiceRect(1);
  panel(ctx, r2.x - r2.w / 2, r2.y, r2.w, r2.h, 'rgba(255, 194, 31, 0.2)', PALETTE.gold, 16);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('Smith — upgrade a random card', r2.x, r2.y + r2.h / 2);

  ctx.restore();
}

// Event Screen
function drawEventScreen(ctx, game) {
  const ev = game.event;
  if (!ev) return;

  ctx.save();
  panel(ctx, 240, 100, 800, 520, 'rgba(36, 20, 51, 0.95)', PALETTE.purple, 20);

  ctx.font = `bold 28px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(ev.title, 640, 130);

  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = 'center';
  wrapText(ctx, ev.text, 640, 190, 700, 24, 3);

  // Choice buttons
  const choices = ev.choices || [];
  choices.forEach((c, i) => {
    const r = choiceRect(i);
    panel(ctx, r.x - r.w / 2, r.y + 40, r.w, 56, 'rgba(255, 255, 255, 0.1)', PALETTE.pink, 14);

    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label, r.x, r.y + 40 + 28);
  });

  ctx.restore();
}

// Treasure Screen
function drawTreasureScreen(ctx, game) {
  const t = game.treasure;
  if (!t) return;

  ctx.save();
  panel(ctx, 300, 150, 680, 420, 'rgba(36, 20, 51, 0.95)', PALETTE.orange, 20);

  ctx.font = `bold 32px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('TREASURE CHAMBER', 640, 180);

  // Chest graphic
  ctx.fillStyle = PALETTE.orange;
  ctx.fillRect(580, 250, 120, 80);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(620, 280, 40, 30);

  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(`Found +${t.gold} Gold and acquired a Relic!`, 640, 360);

  const cBtn = choiceRect(1);
  panel(ctx, cBtn.x - cBtn.w / 2, cBtn.y + 30, cBtn.w, cBtn.h, PALETTE.green, PALETTE.white, 16);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Continue', cBtn.x, cBtn.y + 30 + cBtn.h / 2);

  ctx.restore();
}

// GameOver / Victory Screen
function drawGameOverScreen(ctx, game, isVictory) {
  ctx.save();
  panel(ctx, 280, 100, 720, 540, 'rgba(36, 20, 51, 0.96)', isVictory ? PALETTE.gold : PALETTE.red, 20);

  ctx.font = `bold 38px ${FONT}`;
  ctx.fillStyle = isVictory ? PALETTE.gold : PALETTE.red;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(isVictory ? 'VICTORY — PRISMFALL SAVED' : 'DEFEATED', 640, 130);

  // Stats Grid
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.paper;
  const sx = 340;
  let sy = 210;

  const stats = [
    `Act Reached: ${game.act}`,
    `Floor Reached: ${game.floor}/15`,
    `Final Score: ${game.score || 0}`,
    `Enemies Defeated: ${game.kills || 0}`,
    `Cards Played: ${game.cardsPlayed || 0}`,
    `Deck Size: ${(game.deck || []).length}`,
    `Relics Collected: ${(game.relics || []).length}`,
    `Gold Collected: $${game.gold || 0}`
  ];

  stats.forEach((st, idx) => {
    const col = idx % 2 === 0 ? sx : sx + 320;
    const row = Math.floor(idx / 2);
    ctx.fillText(`• ${st}`, col, sy + row * 32);
  });

  // NEW RUN button
  const nr = BUTTONS.newRun;
  panel(ctx, nr.x, nr.y + 50, nr.w, nr.h, PALETTE.green, PALETTE.white, 16);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nr.label, nr.x + nr.w / 2, nr.y + 50 + nr.h / 2);

  ctx.restore();
}

// --- CARD RENDERER ---
export function drawCard(ctx, x, y, w, h, inst, opts = {}) {
  const def = cardDef(inst);
  const cost = cardCost(inst);
  const text = cardText(inst);

  ctx.save();
  if (opts.glow) {
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 18;
  }

  // Card body with element-color gradient
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, def.color || PALETTE.purple);
  grad.addColorStop(1, def.dark || PALETTE.ink);

  panel(ctx, x, y, w, h, grad, opts.glow ? PALETTE.gold : PALETTE.white, 14);

  if (opts.dim) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    rr(ctx, x, y, w, h, 14);
    ctx.fill();
  }

  // White inner panel for card content
  ctx.save();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(x + 10, y + 42, w - 20, h - 52);
  ctx.restore();

  // Cost orb top-left (diameter ~32, radius 16 centered at x+18, y+18)
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 18, y + 18, 16, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(cost), x + 18, y + 18);
  ctx.restore();

  // Card names clipped by cost orb ('Umbral Guard'): name x indent = cost orb diameter + 6 (= 42), and shrink name font if name length > 12.
  let displayName = def.name;
  if (inst && inst.upgraded) displayName += '+';
  const nameFontSz = displayName.length > 12 ? 12 : 14;
  ctx.font = `bold ${nameFontSz}px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  wrapText(ctx, displayName, x + 42, y + 10, w - 50, nameFontSz + 2, 2);

  // Type + Rarity strip ('ATTACK · RARE')
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillStyle = def.color || PALETTE.purple;
  ctx.fillText(`${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}`, x + 16, y + 52);

  // Art window with big element icon glyph + shapes in element color
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.fillRect(x + 16, y + 68, w - 32, 60);

  ctx.font = `28px ${FONT}`;
  ctx.fillStyle = def.color || PALETTE.purple;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.icon || '♦', x + w / 2, y + 98);
  ctx.restore();

  // Text wrapped (cardText)
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  wrapText(ctx, text, x + 16, y + 134, w - 32, 14, 4);

  // 'EXHAUST' tag overlaps 'POWER · UNCOMMON' strip — move EXHAUST to a small pill at top-right corner of the card art window (or card top-right).
  if (inst && inst.upgraded) {
    ctx.save();
    panel(ctx, x + w / 2 - 36, y + h - 22, 72, 18, PALETTE.gold, PALETTE.ink, 8);
    ctx.font = `bold 9px ${FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UPGRADED', x + w / 2, y + h - 13);
    ctx.restore();
  } else if (def.exhaust) {
    ctx.save();
    panel(ctx, x + w - 64, y + 46, 50, 16, PALETTE.red, PALETTE.white, 8);
    ctx.font = `bold 9px ${FONT}`;
    ctx.fillStyle = PALETTE.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXHAUST', x + w - 39, y + 54);
    ctx.restore();
  }

  // Price tag under card if opts.price != null
  if (opts.price != null) {
    ctx.save();
    panel(ctx, x + w / 2 - 40, y + h + 6, 80, 26, PALETTE.ink, PALETTE.gold, 8);
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`$${opts.price}`, x + w / 2, y + h + 19);
    ctx.restore();
  }

  ctx.restore();
}

// Helpers for Floaters and Particles
function drawFloatersAndParticles(ctx, game) {
  // Particles
  if (game.particles && game.particles.length > 0) {
    ctx.save();
    game.particles.forEach(p => {
      ctx.fillStyle = p.color || PALETTE.gold;
      ctx.fillRect(p.x, p.y, p.size || 5, p.size || 5);
      p.x += p.vx;
      p.y += p.vy;
      p.t -= 0.02;
    });
    game.particles = game.particles.filter(p => p.t > 0);
    ctx.restore();
  }

  // Floaters
  if (game.battle && (game.battle.floaters || []).length > 0) {
    ctx.save();
    (game.battle.floaters || []).forEach(f => {
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillStyle = f.color || PALETTE.white;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      f.y -= 1.2;
      f.t -= 0.025;
    });
    game.battle.floaters = (game.battle.floaters || []).filter(f => f.t > 0);
    ctx.restore();
  }
}
