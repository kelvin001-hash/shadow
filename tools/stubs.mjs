// Minimal browser stubs so the engine can run headless under Node.
export const mkCanvas = () => ({ width: 100, height: 100, style: {}, getContext: () => mkCtx() });
const noop = () => {};
const grad = { addColorStop: noop };
const ctxHandler = {
  get(t, p) { if (p in t) return t[p]; if (p === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }); if (p === 'measureText') return () => ({ width: 0 }); if (p === 'createPattern') return () => ({}); if (/^create.*Gradient$/.test(p)) return () => grad; return noop; },
  set(t, p, v) { t[p] = v; return true; }
};
export const mkCtx = () => new Proxy({}, ctxHandler);
globalThis.window = globalThis;
globalThis.document = { createElement: () => mkCanvas(), getElementById: () => null, body: { dataset: {} }, querySelectorAll: () => [] };
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
globalThis.addEventListener = noop; globalThis.removeEventListener = noop; globalThis.innerWidth = 1920; globalThis.innerHeight = 1080;
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
globalThis.requestAnimationFrame = noop; globalThis.cancelAnimationFrame = noop; globalThis.setTimeout = (f) => 0; globalThis.clearTimeout = noop;

