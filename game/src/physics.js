// Sunset Strikers — ball physics: rolling, friction, walls, goals, kicks.
import { PITCH, TUNING } from './config.js';

export function makeBall() {
  return {
    x: 480, y: 340, vx: 0, vy: 0, z: 0, vz: 0,
    spin: 0, lastTouch: null, rolling: true,
  };
}

export function kickBall(ball, fromX, fromY, angle, power, rise = 0) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = rise;
  ball.x = fromX + Math.cos(angle) * (TUNING.playerRadius + TUNING.ballRadius + 1);
  ball.y = fromY + Math.sin(angle) * (TUNING.playerRadius + TUNING.ballRadius + 1);
}

export function passBall(ball, from, target, power) {
  const angle = Math.atan2(target.y - from.y, target.x - from.x);
  kickBall(ball, from.x, from.y, angle, power, 0);
}

export function shootBall(ball, from, targetX, targetY, power) {
  const angle = Math.atan2(targetY - from.y, targetX - from.x);
  kickBall(ball, from.x, from.y, angle, power, 2.2);
}

// Returns 'home' | 'away' | null when a goal is scored, after moving the ball.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(TUNING.ballFriction, dt);
  ball.vy *= Math.pow(TUNING.ballFriction, dt);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > TUNING.ballMaxSpeed) {
    ball.vx = (ball.vx / speed) * TUNING.ballMaxSpeed;
    ball.vy = (ball.vy / speed) * TUNING.ballMaxSpeed;
  }
  // Air time: a rising shot arcs and lands.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 0.22 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.spin += speed * 0.02 * dt;

  const { x, y, w, h, goalDepth, goalHalf } = PITCH;
  const cy = y + h / 2;
  const inMouth = Math.abs(ball.y - cy) < goalHalf - 4;
  // Left goal line (away defends left) and right goal line.
  if (ball.x - TUNING.ballRadius < x && inMouth && ball.vx < 0) {
    if (ball.x < x - goalDepth) return 'away';
  }
  if (ball.x + TUNING.ballRadius > x + w && inMouth && ball.vx > 0) {
    if (ball.x > x + w + goalDepth) return 'home';
  }
  // Side walls and goal-line walls outside the mouth.
  if (ball.x < x + TUNING.ballRadius) {
    if (!inMouth || ball.x < x - goalDepth) { ball.x = x + TUNING.ballRadius; ball.vx = Math.abs(ball.vx) * 0.55; }
  }
  if (ball.x > x + w - TUNING.ballRadius) {
    if (!inMouth || ball.x > x + w + goalDepth) { ball.x = x + w - TUNING.ballRadius; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.y < y + TUNING.ballRadius) { ball.y = y + TUNING.ballRadius; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > y + h - TUNING.ballRadius) { ball.y = y + h - TUNING.ballRadius; ball.vy = -Math.abs(ball.vy) * 0.55; }
  // Keep the ball inside the goal net once it crosses the line.
  if (ball.x < x - goalDepth + 4 && inMouth) { ball.x = x - goalDepth + 4; ball.vx = Math.abs(ball.vx) * 0.2; }
  if (ball.x > x + w + goalDepth - 4 && inMouth) { ball.x = x + w + goalDepth - 4; ball.vx = -Math.abs(ball.vx) * 0.2; }
  return null;
}

export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
