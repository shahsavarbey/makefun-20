export function createInput(canvas) {
  const mouse = { x: 0, y: 0, down: false };
  const keys = new Set();
  
  let clickQueue = [];
  let keyQueue = [];

  function updateMouseCoords(e) {
    try {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      
      const scaleX = 1280 / rect.width;
      const scaleY = 720 / rect.height;
      
      mouse.x = (e.clientX - rect.left) * scaleX;
      mouse.y = (e.clientY - rect.top) * scaleY;
    } catch (err) {
      // Ignore coordinate calc errors
    }
  }

  try {
    if (canvas && typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('mousemove', (e) => {
        updateMouseCoords(e);
      });

      canvas.addEventListener('mousedown', (e) => {
        updateMouseCoords(e);
        mouse.down = true;
        clickQueue.push({ x: mouse.x, y: mouse.y });
      });

      canvas.addEventListener('mouseup', (e) => {
        updateMouseCoords(e);
        mouse.down = false;
      });

      canvas.addEventListener('mouseleave', () => {
        mouse.down = false;
      });
    }
  } catch (e) {
    // Canvas event listener setup failed
  }

  try {
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
        }
        if (!keys.has(e.key)) {
          keys.add(e.key);
          keyQueue.push(e.key);
        }
      });

      window.addEventListener('keyup', (e) => {
        keys.delete(e.key);
      });
    }
  } catch (e) {
    // Window event listener setup failed
  }

  return {
    mouse,
    keys,
    consumeClick() {
      if (clickQueue.length > 0) {
        return clickQueue.shift();
      }
      return null;
    },
    consumeKey() {
      if (keyQueue.length > 0) {
        return keyQueue.shift();
      }
      return null;
    }
  };
}
