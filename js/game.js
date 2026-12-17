// État partagé : canvas, taille logique, scène courante.

export const VIEW_WIDTH = 182;

export const game = {
  canvas: null,
  ctx: null,
  width: VIEW_WIDTH,
  height: 320,
  scenes: {},
  current: null,
  currentName: '',

  go(name, params = {}) {
    if (this.current && this.current.exit) this.current.exit();
    this.current = this.scenes[name];
    this.currentName = name;
    this.current.enter(params);
  },
};

// Petit générateur pseudo-aléatoire reproductible (même partition à chaque partie).
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}
