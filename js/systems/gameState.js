// Tiny shared runtime state (everything persistent lives in saveSystem.js).
export const state = {
  level: 1, mode: 'menu', paused: false, cutscene: false,
  flags: {}, checkpoint: null, deaths: 0, choice: null, levelTime: 0
};
export function resetLevelState() { state.flags = {}; state.checkpoint = null; state.cutscene = false; state.levelTime = 0; state.choice = null; }
