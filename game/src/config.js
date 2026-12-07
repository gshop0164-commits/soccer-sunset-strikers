// Sunset Strikers — match configuration: teams, pitch, timing, tuning.
export const PITCH = { x: 24, y: 76, w: 912, h: 528, goalDepth: 20, goalHalf: 62 };
export const MATCH_SECONDS = 120;
export const CANVAS_W = 960;
export const CANVAS_H = 640;

export const HOME = {
  name: 'Sunset Strikers',
  short: 'SUN',
  color: '#ff6b4a',
  dark: '#c73e24',
  trim: '#ffd166',
  attackDir: 1, // attacks the right-hand goal
};

export const AWAY = {
  name: 'Teal Tide',
  short: 'TEA',
  color: '#17b8a6',
  dark: '#0b7a6e',
  trim: '#eafcff',
  attackDir: -1,
};

// Formation anchors as fractions of the pitch (x along attack direction, y across).
// Each side: goalkeeper, two defenders, one midfielder, one forward.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5, speed: 3.1 },
  { role: 'DF', x: 0.24, y: 0.22, speed: 3.4 },
  { role: 'DF', x: 0.24, y: 0.78, speed: 3.4 },
  { role: 'MF', x: 0.5, y: 0.5, speed: 3.8 },
  { role: 'FW', x: 0.72, y: 0.5, speed: 4.0 },
];

export const TUNING = {
  playerRadius: 13,
  ballRadius: 9,
  walkSpeed: 3.6,
  sprintSpeed: 5.4,
  sprintDrain: 0.55,
  staminaRegen: 0.22,
  kickPower: 11.5,
  passPower: 8.5,
  ballFriction: 0.988,
  ballMaxSpeed: 16,
  stealRadius: 20,
  controlRadius: 26,
  aiChaseRadius: 260,
  goalCelebrateSeconds: 3,
};

export function shotState() {
  const q = new URLSearchParams(location.search);
  return q.get('shot') || '';
}
