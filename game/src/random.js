export function hashSeed(str) {
  let hash = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    hash = Math.imul(hash ^ str.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function createRandom(seed) {
  let seedNum = typeof seed === 'number' ? seed : hashSeed(String(seed));
  let counter = 0;

  // Mulberry32 generator state
  let t = seedNum >>> 0;

  function next() {
    t += 0x6d2b79f5;
    let z = t;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    counter++;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  }

  return {
    seed: seedNum,
    get counter() {
      return counter;
    },
    next,
    int(a, b) {
      const min = Math.ceil(a);
      const max = Math.floor(b);
      return Math.floor(next() * (max - min + 1)) + min;
    },
    range(a, b) {
      return a + next() * (b - a);
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(next() * arr.length)];
    },
    shuffle(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    chance(p) {
      return next() < p;
    }
  };
}
