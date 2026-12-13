import { PALETTE } from './config.js';

const SPECIES_BASES = [
  { id: 'gumdrop', name: 'Gumdrop Imp', shape: 'blob', color: '#ff6bcd', dark: '#8b2252', accent: '#ffc21f' },
  { id: 'lantern', name: 'Lantern Crab', shape: 'crab', color: '#ffc21f', dark: '#997a00', accent: '#ff4757' },
  { id: 'bubble', name: 'Bubble Witch', shape: 'eye', color: '#2e9bff', dark: '#1b4f72', accent: '#8b5cf6' },
  { id: 'prism', name: 'Prism Beetle', shape: 'spike', color: '#12c9c0', dark: '#0b6661', accent: '#ff6bcd' },
  { id: 'coral', name: 'Coral Knight', shape: 'golem', color: '#ff4757', dark: '#900c3f', accent: '#2e9bff' },
  { id: 'sugar', name: 'Sugar Golem', shape: 'golem', color: '#ff8a1e', dark: '#78281f', accent: '#ffc21f' },
  { id: 'kite', name: 'Kite Serpent', shape: 'wing', color: '#2ed573', dark: '#145a32', accent: '#2e9bff' },
  { id: 'mirror', name: 'Mirror Fox', shape: 'fox', color: '#8b5cf6', dark: '#4a235a', accent: '#12c9c0' },
  { id: 'frost', name: 'Frost Sprite', shape: 'blob', color: '#a1c4fd', dark: '#3b82f6', accent: '#ffffff' },
  { id: 'solar', name: 'Solar Drake', shape: 'wing', color: '#f12711', dark: '#7b1106', accent: '#ffc21f' },
  { id: 'velvet', name: 'Velvet Moth', shape: 'wing', color: '#d946ef', dark: '#701a75', accent: '#fbcfe8' },
  { id: 'citrus', name: 'Citrus Slime', shape: 'blob', color: '#84cc16', dark: '#365314', accent: '#facc15' },
  { id: 'obsidian', name: 'Obsidian Hound', shape: 'fox', color: '#334155', dark: '#0f172a', accent: '#38bdf8' },
  { id: 'amethyst', name: 'Amethyst Fiend', shape: 'horn', color: '#c084fc', dark: '#581c87', accent: '#e879f9' },
  { id: 'gilded', name: 'Gilded Centipede', shape: 'spike', color: '#eab308', dark: '#713f12', accent: '#fef08a' },
  { id: 'neon', name: 'Neon Jelly', shape: 'blob', color: '#06b6d4', dark: '#164e63', accent: '#67e8f9' }
];

const ACT_PREFIXES = [
  { act: 1, prefix: '', hpMult: 1.0, dmgMult: 1.0 },
  { act: 2, prefix: 'Gleaming ', hpMult: 1.6, dmgMult: 1.3 },
  { act: 3, prefix: 'Radiant ', hpMult: 2.4, dmgMult: 1.7 }
];

const PATTERNS = {
  blob: [
    [{ type: 'attack', value: 6 }, { type: 'block', value: 5 }, { type: 'debuff', value: 1 }],
    [{ type: 'attackMulti', value: 3, hits: 2 }, { type: 'buff', value: 2 }, { type: 'attack', value: 6 }]
  ],
  crab: [
    [{ type: 'block', value: 8 }, { type: 'attack', value: 7 }, { type: 'block', value: 6 }],
    [{ type: 'attackMulti', value: 4, hits: 2 }, { type: 'block', value: 10 }, { type: 'attack', value: 8 }]
  ],
  eye: [
    [{ type: 'debuff', value: 1 }, { type: 'attack', value: 5 }, { type: 'buff', value: 2 }],
    [{ type: 'attack', value: 7 }, { type: 'debuff', value: 2 }, { type: 'attackMulti', value: 4, hits: 2 }]
  ],
  spike: [
    [{ type: 'attack', value: 8 }, { type: 'block', value: 4 }, { type: 'attack', value: 7 }],
    [{ type: 'attackMulti', value: 5, hits: 2 }, { type: 'buff', value: 3 }, { type: 'attack', value: 9 }]
  ],
  golem: [
    [{ type: 'block', value: 10 }, { type: 'attack', value: 9 }, { type: 'buff', value: 2 }],
    [{ type: 'attack', value: 11 }, { type: 'block', value: 8 }, { type: 'attackMulti', value: 6, hits: 2 }]
  ],
  wing: [
    [{ type: 'attackMulti', value: 3, hits: 3 }, { type: 'buff', value: 1 }, { type: 'attack', value: 6 }],
    [{ type: 'attack', value: 8 }, { type: 'attackMulti', value: 4, hits: 2 }, { type: 'debuff', value: 1 }]
  ],
  fox: [
    [{ type: 'attack', value: 7 }, { type: 'debuff', value: 1 }, { type: 'attack', value: 7 }],
    [{ type: 'buff', value: 2 }, { type: 'attackMulti', value: 5, hits: 2 }, { type: 'attack', value: 8 }]
  ],
  horn: [
    [{ type: 'attack', value: 9 }, { type: 'block', value: 6 }, { type: 'attack', value: 8 }],
    [{ type: 'attackMulti', value: 6, hits: 2 }, { type: 'buff', value: 3 }, { type: 'attack', value: 10 }]
  ]
};

export const ENEMY_POOL = [];

SPECIES_BASES.forEach((species, sIdx) => {
  ACT_PREFIXES.forEach((actInfo) => {
    const act = actInfo.act;
    const isElite = (sIdx % 8 === 0 || sIdx % 8 === 5) && (act === 1 || act === 2 || act === 3);
    const id = `a${act}_${species.id}${isElite ? '_elite' : ''}`;
    const name = actInfo.prefix + species.name;

    let baseMinHp = 38 + sIdx * 3;
    let baseMaxHp = 48 + sIdx * 4;
    if (isElite) {
      baseMinHp *= 2.2;
      baseMaxHp *= 2.2;
    }

    const hpMin = Math.round(baseMinHp * actInfo.hpMult);
    const hpMax = Math.round(baseMaxHp * actInfo.hpMult);

    const basePattern = PATTERNS[species.shape] || PATTERNS.blob;
    const rawPattern = basePattern[(sIdx + act) % basePattern.length];

    const pattern = rawPattern.map((step) => {
      const valMult = actInfo.dmgMult * (isElite ? 1.3 : 1.0);
      const val = Math.round(step.value * valMult * (1 + (act - 1) * 0.4));
      if (step.type === 'attack' || step.type === 'attackMulti') {
        return {
          type: step.type,
          value: Math.max(4, val),
          ...(step.hits ? { hits: step.hits } : {})
        };
      }
      return {
        type: step.type,
        value: Math.max(1, Math.round(step.value * (1 + (act - 1) * 0.2)))
      };
    });

    ENEMY_POOL.push({
      id,
      name,
      act,
      shape: species.shape,
      color: species.color,
      dark: species.dark,
      accent: species.accent,
      hp: [hpMin, hpMax],
      pattern,
      ...(isElite ? { elite: true } : {})
    });
  });
});

export const BOSSES = [
  {
    id: 'boss_act1',
    name: 'Prism Queen Prismia',
    act: 1,
    shape: 'horn',
    color: '#ff6bcd',
    dark: '#581c87',
    accent: '#ffc21f',
    hp: [180, 180],
    isBoss: true,
    pattern: [
      { type: 'attackMulti', value: 6, hits: 3 },
      { type: 'block', value: 15 },
      { type: 'debuff', value: 2 },
      { type: 'attack', value: 14 }
    ]
  },
  {
    id: 'boss_act2',
    name: 'Abyssal Leviathan',
    act: 2,
    shape: 'crab',
    color: '#00c6ff',
    dark: '#0f2027',
    accent: '#12c9c0',
    hp: [280, 280],
    isBoss: true,
    pattern: [
      { type: 'attack', value: 18 },
      { type: 'block', value: 20 },
      { type: 'attackMulti', value: 8, hits: 3 },
      { type: 'buff', value: 3 }
    ]
  },
  {
    id: 'boss_act3',
    name: 'Solar Sovereign Solarius',
    act: 3,
    shape: 'wing',
    color: '#f12711',
    dark: '#2c3e50',
    accent: '#ffc21f',
    hp: [420, 420],
    isBoss: true,
    pattern: [
      { type: 'attackMulti', value: 11, hits: 4 },
      { type: 'buff', value: 4 },
      { type: 'attack', value: 25 },
      { type: 'debuff', value: 3 }
    ]
  }
];

export const ENEMY_BY_ID = {};
ENEMY_POOL.forEach((e) => {
  ENEMY_BY_ID[e.id] = e;
});
BOSSES.forEach((b) => {
  ENEMY_BY_ID[b.id] = b;
});

export function pickEncounter(rng, act, floor, kind) {
  if (kind === 'boss') {
    const boss = BOSSES[act - 1] || BOSSES[0];
    const encounter = [JSON.parse(JSON.stringify(boss))];
    if (act === 3) {
      // Add minion in act 3
      const minions = ENEMY_POOL.filter((e) => e.act === 3 && !e.elite);
      const minion = rng.pick(minions) || minions[0];
      encounter.push(JSON.parse(JSON.stringify(minion)));
    }
    return encounter;
  }

  if (kind === 'elite') {
    const elites = ENEMY_POOL.filter((e) => e.act === act && e.elite);
    const elite = rng.pick(elites) || elites[0];
    const enc = [JSON.parse(JSON.stringify(elite))];
    if (rng.chance(0.4)) {
      const normals = ENEMY_POOL.filter((e) => e.act === act && !e.elite);
      const normal = rng.pick(normals);
      if (normal) enc.push(JSON.parse(JSON.stringify(normal)));
    }
    return enc;
  }

  // Battle
  const normals = ENEMY_POOL.filter((e) => e.act === act && !e.elite);
  const count = floor <= 2 ? 1 : rng.int(1, 3);
  const enc = [];
  for (let i = 0; i < count; i++) {
    const picked = rng.pick(normals) || normals[0];
    enc.push(JSON.parse(JSON.stringify(picked)));
  }
  return enc;
}

export function intentFor(def, turn) {
  const pattern = def.pattern || [{ type: 'attack', value: 6 }];
  const step = pattern[turn % pattern.length];
  let label = '';
  let icon = '!';

  if (step.type === 'attack') {
    label = String(step.value);
    icon = '!';
  } else if (step.type === 'attackMulti') {
    label = `${step.value}x${step.hits || 2}`;
    icon = '!!';
  } else if (step.type === 'block') {
    label = String(step.value);
    icon = '▣';
  } else if (step.type === 'buff' || step.type === 'summonBuff') {
    label = 'Buff';
    icon = '▲';
  } else if (step.type === 'debuff') {
    label = 'Hex';
    icon = '▼';
  } else {
    label = String(step.value || '');
    icon = '!';
  }

  return {
    type: step.type,
    value: step.value,
    hits: step.hits,
    label,
    icon
  };
}
