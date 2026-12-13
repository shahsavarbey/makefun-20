export const VIEW = { w: 1280, h: 720 };

export const FONT = "'Trebuchet MS', Verdana, sans-serif";

export const PALETTE = {
  ink: '#241433',
  paper: '#fff7e6',
  gold: '#ffc21f',
  red: '#ff4757',
  blue: '#2e9bff',
  green: '#2ed573',
  purple: '#8b5cf6',
  pink: '#ff6bcd',
  orange: '#ff8a1e',
  teal: '#12c9c0',
  white: '#ffffff'
};

export const ACTS = [
  {
    name: 'Candy Meadows',
    sub: 'Act I',
    sky: ['#ff9a9e', '#fecfef', '#a1c4fd'],
    ground: '#8b5cf6',
    accent: '#ff6bcd'
  },
  {
    name: 'Crystal Reef',
    sub: 'Act II',
    sky: ['#00c6ff', '#0072ff', '#43e97b'],
    ground: '#0e8a96',
    accent: '#12c9c0'
  },
  {
    name: 'Solar Crown',
    sub: 'Act III',
    sky: ['#f857a6', '#ff5858', '#f12711'],
    ground: '#c2437a',
    accent: '#ffc21f'
  }
];

export const ELEMENTS = [
  { id: 'ember', name: 'Ember', color: '#ff4757', dark: '#900c3f', icon: '◆' },
  { id: 'frost', name: 'Frost', color: '#2e9bff', dark: '#1b4f72', icon: '❄' },
  { id: 'verdant', name: 'Verdant', color: '#2ed573', dark: '#145a32', icon: '❀' },
  { id: 'storm', name: 'Storm', color: '#ffc21f', dark: '#7d6608', icon: '⚡' },
  { id: 'solar', name: 'Solar', color: '#ff8a1e', dark: '#78281f', icon: '☀' },
  { id: 'umbral', name: 'Umbral', color: '#8b5cf6', dark: '#4a235a', icon: '☾' }
];

export function cardRect(i, n) {
  const w = 150;
  const h = 198;
  const spacing = n <= 5 ? 158 : 132;
  const totalW = (n - 1) * spacing;
  const startX = 640 - totalW / 2 - w / 2;
  const x = startX + i * spacing;
  const y = 468 + Math.abs(i - (n - 1) / 2) * 5;
  return { x, y, w, h };
}

export function enemyRect(i, n) {
  const w = 190;
  const h = 230;
  let centerX = 980;
  if (n === 2) {
    centerX = i === 0 ? 850 : 1080;
  } else if (n === 3) {
    if (i === 0) centerX = 770;
    else if (i === 1) centerX = 960;
    else centerX = 1140;
  }
  const x = centerX - w / 2;
  const y = 150;
  return { x, y, w, h };
}

export function heroRect() {
  return { x: 70, y: 170, w: 200, h: 250 };
}

export function rewardCardRect(i) {
  const w = 210;
  const h = 290;
  const x = 250 + i * 290;
  const y = 210;
  return { x, y, w, h };
}

export function shopCardRect(i) {
  const w = 170;
  const h = 235;
  const x = 90 + i * 195;
  const y = 190;
  return { x, y, w, h };
}

export function shopRelicRect(i) {
  const w = 170;
  const h = 110;
  const x = 90 + i * 195;
  const y = 460;
  return { x, y, w, h };
}

export function shopPotionRect(i) {
  const w = 170;
  const h = 110;
  const x = 1060;
  const y = 190 + i * 130;
  return { x, y, w, h };
}

export function choiceRect(i) {
  const w = 640;
  const h = 64;
  const x = 320;
  const y = 330 + i * 84;
  return { x, y, w, h };
}

export const BUTTONS = {
  endTurn: { x: 1090, y: 500, w: 160, h: 64, label: 'END TURN' },
  skip: { x: 540, y: 545, w: 200, h: 56, label: 'SKIP' },
  leave: { x: 1090, y: 610, w: 160, h: 52, label: 'LEAVE' },
  newRun: { x: 490, y: 470, w: 300, h: 68, label: 'NEW RUN' },
  continueRun: { x: 490, y: 552, w: 300, h: 56, label: 'CONTINUE' }
};

export const SAVE_KEY = 'prismfall-save-v1';
export const BEST_KEY = 'prismfall-best-v1';

export const SCOPE_TEXT = '144 cards · 48 foes · 36 relics · 18 potions · 3 acts · 45 floors · elites · shops · events · bosses';

export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
