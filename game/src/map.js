export const NODE_META = {
  battle: { label: 'Battle', icon: '✕', color: '#ff4757' },
  elite: { label: 'Elite', icon: '★', color: '#ffc21f' },
  event: { label: 'Event', icon: '?', color: '#8b5cf6' },
  shop: { label: 'Shop', icon: '$', color: '#2ed573' },
  rest: { label: 'Rest', icon: '♥', color: '#12c9c0' },
  treasure: { label: 'Treasure', icon: '◆', color: '#ff8a1e' },
  boss: { label: 'BOSS', icon: '♛', color: '#ff6bcd' }
};

export function generateMap(rng, act) {
  const floorsCount = 15;
  const floors = [];
  const nodes = [];

  // Floor 0..13 node generation
  for (let f = 0; f < floorsCount; f++) {
    if (f === 14) {
      // Boss floor
      const node = {
        id: `a${act}f14c3`,
        floor: 14,
        col: 3,
        type: 'boss',
        next: [],
        visited: false
      };
      nodes.push(node);
      continue;
    }

    let colsCount;
    if (f === 0) {
      colsCount = rng.int(3, 5);
    } else if (f === 13) {
      colsCount = rng.int(3, 4);
    } else {
      colsCount = rng.int(3, 5);
    }

    // Pick distinct columns from 0..6
    const availableCols = [0, 1, 2, 3, 4, 5, 6];
    rng.shuffle(availableCols);
    const chosenCols = availableCols.slice(0, colsCount).sort((a, b) => a - b);

    // Ensure floor 0 has good spread or floor 13 is all rest
    chosenCols.forEach((col) => {
      let type = 'battle';
      if (f === 0) {
        type = 'battle';
      } else if (f === 13) {
        type = 'rest';
      } else if (f === 8) {
        // treasure floor: 1-2 treasure nodes, others weighted
        type = rng.chance(0.35) ? 'treasure' : weightedType(rng, f);
      } else {
        type = weightedType(rng, f);
      }

      // Avoid two rests adjacent floors in same column (best effort check against previous floor nodes)
      if (type === 'rest' && f > 0) {
        const prevNode = nodes.find((n) => n.floor === f - 1 && n.col === col);
        if (prevNode && prevNode.type === 'rest') {
          type = 'battle';
        }
      }

      nodes.push({
        id: `a${act}f${f}c${col}`,
        floor: f,
        col,
        type,
        next: [],
        visited: false
      });
    });
  }

  // Build edges between floors f and f+1
  for (let f = 0; f < 14; f++) {
    const currentNodes = nodes.filter((n) => n.floor === f);
    const nextNodes = nodes.filter((n) => n.floor === f + 1);

    currentNodes.forEach((node) => {
      // Connect to 1-3 nodes on next floor with |col diff| <= 2
      const candidates = nextNodes.filter((n) => Math.abs(n.col - node.col) <= 2);
      if (candidates.length === 0) {
        // Fallback to absolute closest if none within 2
        nextNodes.sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
        candidates.push(nextNodes[0]);
      }

      // Sort candidates by proximity and deterministic sort
      candidates.sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));

      const count = Math.min(candidates.length, rng.int(1, 3));
      const chosenNext = candidates.slice(0, count);

      chosenNext.forEach((target) => {
        if (!node.next.includes(target.id)) {
          node.next.push(target.id);
        }
      });
    });

    // Ensure every next-floor node has at least one incoming edge
    nextNodes.forEach((nextNode) => {
      const hasIncoming = currentNodes.some((n) => n.next.includes(nextNode.id));
      if (!hasIncoming) {
        // Find closest current node and add edge
        currentNodes.sort((a, b) => Math.abs(a.col - nextNode.col) - Math.abs(b.col - nextNode.col));
        const closest = currentNodes[0];
        if (closest && !closest.next.includes(nextNode.id)) {
          closest.next.push(nextNode.id);
        }
      }
    });
  }

  // Boss floor connections: all floor 13 nodes connect to boss
  const floor13Nodes = nodes.filter((n) => n.floor === 13);
  const bossNode = nodes.find((n) => n.floor === 14);
  if (bossNode) {
    floor13Nodes.forEach((n) => {
      if (!n.next.includes(bossNode.id)) {
        n.next.push(bossNode.id);
      }
    });
  }

  return {
    act,
    floors: 15,
    nodes
  };
}

function weightedType(rng, floor) {
  const roll = rng.next();
  // Weights: battle 45%, event 20%, elite 12% (not before floor 3), shop 10%, rest 13%
  // Cumulative:
  // battle: 0.45
  // event: 0.65 (0.45 + 0.20)
  // elite: 0.77 (0.65 + 0.12) [if floor < 3, redistribute to battle]
  // shop: 0.87 (0.77 + 0.10)
  // rest: 1.00 (0.87 + 0.13)

  if (floor < 3 && roll >= 0.45 && roll < 0.77) {
    return 'battle';
  }

  if (roll < 0.45) return 'battle';
  if (roll < 0.65) return 'event';
  if (roll < 0.77) return floor >= 3 ? 'elite' : 'battle';
  if (roll < 0.87) return 'shop';
  return 'rest';
}

export function nodeXY(node) {
  const x = 140 + node.col * 138;
  const y = 652 - node.floor * 37;
  return { x, y };
}

export function startNodes(map) {
  return map.nodes.filter((n) => n.floor === 0);
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id) || null;
}
