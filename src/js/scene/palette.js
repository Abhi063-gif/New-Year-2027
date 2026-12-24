// Fireworks colours a sender can choose between. Each firework opens in "core" and fades to "edge".
const GOLD = { core: '#ffe3a3', edge: '#d6912f' }, CREAM = { core: '#fff4dc', edge: '#d6b66e' }, ROSE = { core: '#ff7aa6', edge: '#b30e4c' };
export const FIRES = {
  gold: [GOLD, GOLD, CREAM, CREAM, ROSE],
  rose: [ROSE, ROSE, ROSE, GOLD, { core: '#ffd0df', edge: '#e0407c' }],
  festival: [GOLD, ROSE, { core: '#8fe0ff', edge: '#2187c9' }, { core: '#a9f0c4', edge: '#1f9a6b' }, { core: '#d9b8ff', edge: '#7b4fd0' }, { core: '#ffb27a', edge: '#e2571e' }],
  silver: [{ core: '#ffffff', edge: '#b9c4dd' }, { core: '#eef3ff', edge: '#8fa0c8' }, CREAM],
};
let now = FIRES.gold;
export const setFire = (id) => { now = FIRES[id] ?? FIRES.gold; };
export const pickFire = () => now[(Math.random() * now.length) | 0];
