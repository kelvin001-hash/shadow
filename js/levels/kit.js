// Small helpers so level files stay readable. Ground line is y = 900 unless a level says otherwise.
export const GY = 900;
export const R = (x, y, w, h, mat = 'concrete', o = {}) => ({ x, y, w, h, mat, ...o });
export const floor = (x, w, mat = 'concrete', y = GY) => R(x, y, w, 500, mat);
export const walls = (w, h = 1080) => [R(-300, -900, 300, h + 2200, 'concrete'), R(w, -900, 300, h + 2200, 'concrete')];
export const ceil = (x, w, y, mat = 'concrete') => R(x, -900, w, y + 900, mat);
export const plat = (x, y, w, o = {}) => ({ x, y, w, h: 20, kind: 'static', mat: 'wood', ...o });
export const item = (id, x, y, o = {}) => ({ id, x, y, ...o });
export const lampAt = (id, x, y, o = {}) => ({ id, x, y, r: 560, intensity: 1.1, ...o });
export const plate = (id, x, y, targets, o = {}) => ({ id, kind: 'plate', x, y, w: 90, targets, ...o });
export const lever = (id, x, y, targets, o = {}) => ({ id, kind: 'lever', x, y, targets, ...o });
export const sensor = (id, x, y, targets, o = {}) => ({ id, kind: 'sensor', x, y, targets, ...o });
export const door = (id, x, y, h, o = {}) => ({ id, x, y, w: 40, h, ...o });
export const cp = (x, y = GY, h = 220, o = {}) => ({ x: x - 20, y: y - h, w: 40, h, ...o });
export const exitAt = (x, y = GY, h = 280, w = 120, o = {}) => ({ x, y: y - h, w, h, ...o });
