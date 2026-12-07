// Sunset Strikers — teams: lineups, formation movement, AI chase, tackles.
import { FORMATION, HOME, AWAY, PITCH, TUNING } from './config.js';
import { dist } from './physics.js';

export function makePlayer(team, slot, index) {
  const f = FORMATION[index];
  const px = team.attackDir === 1
    ? PITCH.x + f.x * PITCH.w
    : PITCH.x + PITCH.w - f.x * PITCH.w;
  const py = PITCH.y + f.y * PITCH.h;
  return {
    team, slot, index, role: f.role, number: index + 1,
    x: px, y: py, homeX: px, homeY: py,
    vx: 0, vy: 0, speed: f.speed,
    stamina: 100, facing: team.attackDir, hasBall: false,
    tackleCooldown: 0, celebrate: 0,
  };
}

export function makeTeam(team) {
  return FORMATION.map((f, i) => makePlayer(team, f.role, i));
}

export function anchorOf(p, ball) {
  // Formation spot, pulled toward the ball so the team shapes around play.
  const pull = p.role === 'GK' ? 0.12 : 0.32;
  const ax = p.homeX + (ball.x - p.homeX) * pull;
  const ay = p.role === 'GK'
    ? PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.35
    : p.homeY + (ball.y - p.homeY) * pull;
  return { x: ax, y: ay };
}

export function nearestToBall(players, ball) {
  let best = null;
  let bd = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return { player: best, distance: bd };
}

export function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(p.vx) > 0.2) p.facing = Math.sign(p.vx);
}

export function clampToPitch(p) {
  p.x = Math.max(PITCH.x + TUNING.playerRadius, Math.min(PITCH.x + PITCH.w - TUNING.playerRadius, p.x));
  p.y = Math.max(PITCH.y + TUNING.playerRadius, Math.min(PITCH.y + PITCH.h - TUNING.playerRadius, p.y));
}

export function stepAI(p, ball, controlled, myTeam, otherTeam, dt) {
  p.tackleCooldown = Math.max(0, p.tackleCooldown - dt / 60);
  if (p === controlled) return;
  const { player: chaser, distance: chaseDist } = nearestToBall(myTeam, ball);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (p.role === 'GK') {
    // Goalkeeper holds the line, rushes a slow ball nearby.
    const cy = PITCH.y + PITCH.h / 2;
    if (ballSpeed < 3 && dist(p.x, p.y, ball.x, ball.y) < 120) {
      moveToward(p, ball.x, ball.y, p.speed * 1.15, dt);
    } else {
      moveToward(p, p.homeX, cy + (ball.y - cy) * 0.35, p.speed, dt);
    }
    return;
  }
  if (chaser === p && chaseDist < TUNING.aiChaseRadius) {
    moveToward(p, ball.x, ball.y, p.speed * 1.05, dt);
  } else {
    const a = anchorOf(p, ball);
    // Forwards push up when their team has the ball.
    if (p.role === 'FW' && ball.lastTouch && ball.lastTouch.team === p.team) {
      a.x += p.team.attackDir * 46;
    }
    moveToward(p, a.x, a.y, p.speed * 0.9, dt);
  }
  clampToPitch(p);
}

// A defender close to a loose ball pokes it away; returns true on a steal.
export function trySteal(p, ball) {
  if (p.tackleCooldown > 0) return false;
  if (dist(p.x, p.y, ball.x, ball.y) > TUNING.stealRadius) return false;
  if (Math.hypot(ball.vx, ball.vy) > 6) return false;
  const angle = Math.atan2(ball.y - p.y, ball.x - p.x);
  ball.vx = Math.cos(angle) * 5;
  ball.vy = Math.sin(angle) * 5;
  ball.lastTouch = p;
  p.tackleCooldown = 1.2;
  return true;
}

export function bestPassTarget(p, mates, aimX, aimY) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === p) continue;
    const dx = m.x - p.x;
    const dy = m.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const aimDx = aimX - p.x;
    const aimDy = aimY - p.y;
    const aimLen = Math.hypot(aimDx, aimDy) || 1;
    const align = (dx * aimDx + dy * aimDy) / (d * aimLen);
    const forward = m.team.attackDir === 1 ? dx : -dx;
    const score = align * 2 + Math.min(forward, 200) / 200 + (m.role === 'FW' ? 0.4 : 0);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export { HOME, AWAY };
