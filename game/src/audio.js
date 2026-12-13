export function createAudio() {
  let ctx = null;

  function getContext() {
    if (ctx) return ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    } catch (e) {
      // Audio not available
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.1, slideTo = null, delay = 0) {
    try {
      const c = getContext();
      if (!c) return;

      if (c.state === 'suspended') {
        c.resume().catch(() => {});
      }

      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
      }

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(c.destination);

      osc.start(now);
      osc.stop(now + dur);
    } catch (e) {
      // Ignore audio errors
    }
  }

  function noise(dur, vol = 0.1, delay = 0) {
    try {
      const c = getContext();
      if (!c) return;

      if (c.state === 'suspended') {
        c.resume().catch(() => {});
      }

      const now = c.currentTime + delay;
      const bufferSize = c.sampleRate * dur;
      const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = c.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);

      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);

      whiteNoise.start(now);
      whiteNoise.stop(now + dur);
    } catch (e) {
      // Ignore audio errors
    }
  }

  return {
    start() {
      try {
        const c = getContext();
        if (c && c.state === 'suspended') {
          c.resume().catch(() => {});
        }
      } catch (e) {}
    },
    click() {
      tone(800, 0.03, 'sine', 0.05, 400);
    },
    card() {
      tone(200, 0.15, 'sine', 0.08, 600);
    },
    hit() {
      noise(0.1, 0.15);
      tone(150, 0.1, 'square', 0.1, 40);
    },
    block() {
      tone(400, 0.12, 'sine', 0.08, 700);
    },
    hurt() {
      tone(120, 0.2, 'sawtooth', 0.15, 60);
    },
    gold() {
      tone(987.77, 0.08, 'sine', 0.1, null, 0);
      tone(1318.51, 0.15, 'sine', 0.1, null, 0.08);
    },
    potion() {
      tone(300, 0.25, 'sine', 0.08, 900);
    },
    win() {
      tone(523.25, 0.1, 'sine', 0.1, null, 0);
      tone(659.25, 0.1, 'sine', 0.1, null, 0.1);
      tone(783.99, 0.1, 'sine', 0.1, null, 0.2);
      tone(1046.50, 0.3, 'sine', 0.12, null, 0.3);
    },
    lose() {
      tone(400, 0.15, 'sawtooth', 0.1, 250, 0);
      tone(300, 0.15, 'sawtooth', 0.1, 180, 0.12);
      tone(200, 0.3, 'sawtooth', 0.12, 100, 0.24);
    },
    turn() {
      tone(600, 0.05, 'triangle', 0.08, 300);
    }
  };
}
