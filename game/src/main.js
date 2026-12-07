// Sunset Strikers — main loop: kickoff, play, goals, full time, screenshots.
import { PITCH, HOME, AWAY, MATCH_SECONDS, TUNING, CANVAS_W, CANVAS_H, shotState } from './config.js';
import { Input } from './input.js';
import { makeBall, stepBall, kickBall, passBall, shootBall, dist } from './physics.js';
import { makeTeam, nearestToBall, moveToward, clampToPitch, stepAI, trySteal, bestPassTarget } from './teams.js';
import { SoundBank } from './audio.js';
import { drawCrowd, drawPitch, drawPlayer, drawBall, drawHUD, drawBanner, drawTitle, drawFullTime } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const sounds = new SoundBank();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = {
  phase: 'title', // title | play | goal | fulltime
  clock: MATCH_SECONDS,
  score: { home: 0, away: 0 },
  goalTimer: 0,
  goalScorer: null,
  excitement: 0,
  time: 0,
  confetti: [],
};

let home = makeTeam(HOME);
let away = makeTeam(AWAY);
let ball = makeBall();
let controlled = home[3];

function resetPositions(kickoffTeam) {
  home = makeTeam(HOME);
  away = makeTeam(AWAY);
  ball = makeBall();
  const kicker = kickoffTeam === 'away' ? away[4] : home[4];
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.lastTouch = kicker;
  controlled = kickoffTeam === 'away' ? away[3] : home[3];
  // Kickoff pair stands by the ball.
  if (kickoffTeam === 'away') {
    away[4].x = ball.x + 24; away[4].y = ball.y;
    away[3].x = ball.x - 40; away[3].y = ball.y + 30;
  } else {
    home[4].x = ball.x - 24; home[4].y = ball.y;
    home[3].x = ball.x + 40; home[3].y = ball.y - 30;
  }
}

function startMatch() {
  state.phase = 'play';
  state.clock = MATCH_SECONDS;
  state.score = { home: 0, away: 0 };
  state.excitement = 0;
  state.confetti = [];
  resetPositions('home');
  sounds.ensure();
  sounds.whistle(false);
  announce();
}

function announce() {
  statusEl.textContent = `${HOME.name} ${state.score.home}, ${AWAY.name} ${state.score.away}, ${Math.ceil(state.clock)} seconds left.`;
}

function onGoal(scoringTeam) {
  if (scoringTeam === 'home') state.score.home += 1;
  else state.score.away += 1;
  state.phase = 'goal';
  state.goalTimer = TUNING.goalCelebrateSeconds;
  state.goalScorer = scoringTeam;
  state.excitement = 1;
  state.confetti = Array.from({ length: 90 }, () => ({
    x: 120 + Math.random() * 720,
    y: 90 + Math.random() * 120,
    vx: (Math.random() - 0.5) * 2.4,
    vy: 1 + Math.random() * 2.2,
    color: ['#ffd166', '#ff6b4a', '#17b8a6', '#eafcff'][Math.floor(Math.random() * 4)],
    size: 4 + Math.random() * 5,
  }));
  sounds.cheer();
  sounds.whistle(false);
  announce();
}

function endMatch() {
  state.phase = 'fulltime';
  sounds.whistle(true);
  announce();
}

function aimPoint(p) {
  // Mouse aim when the pointer is inside the pitch, else straight at goal.
  const goalX = p.team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;
  if (input.mouse.x > PITCH.x && input.mouse.x < PITCH.x + PITCH.w) {
    return { x: input.mouse.x, y: input.mouse.y };
  }
  return { x: goalX, y: cy + (input.mouse.y - cy) * 0.4 };
}

function stepControlled(dt) {
  const mv = input.moveVector();
  const sprinting = input.sprint && controlled.stamina > 5 && (mv.x !== 0 || mv.y !== 0);
  const speed = sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
  controlled.stamina = Math.max(0, Math.min(100, controlled.stamina + (sprinting ? -TUNING.sprintDrain : TUNING.staminaRegen)));
  if (mv.x !== 0 || mv.y !== 0) {
    controlled.x += mv.x * speed * dt;
    controlled.y += mv.y * speed * dt;
    controlled.facing = mv.x !== 0 ? Math.sign(mv.x) : controlled.facing;
  }
  clampToPitch(controlled);
  // Dribble: the ball sticks to the controlled player when close and slow.
  const bd = dist(controlled.x, controlled.y, ball.x, ball.y);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (bd < TUNING.controlRadius && ballSpeed < 7) {
    ball.x = controlled.x + controlled.facing * 20;
    ball.y = controlled.y + 2;
    ball.vx = controlled.vx * 0.2;
    ball.vy = 0;
    ball.lastTouch = controlled;
    controlled.hasBall = true;
  } else {
    controlled.hasBall = false;
  }
  if (controlled.hasBall) {
    if (input.shoot) {
      const aim = aimPoint(controlled);
      shootBall(ball, controlled, aim.x, aim.y, TUNING.kickPower);
      sounds.kick();
      controlled.hasBall = false;
    } else if (input.pass) {
      const target = bestPassTarget(controlled, home, input.mouse.x, input.mouse.y);
      if (target) { passBall(ball, controlled, target, TUNING.passPower); sounds.pass(); }
      controlled.hasBall = false;
    } else if (input.clickPass) {
      passBall(ball, controlled, { x: input.mouse.x, y: input.mouse.y }, TUNING.passPower);
      sounds.pass();
      controlled.hasBall = false;
    }
  }
}

function separate(all) {
  // Keep players from stacking exactly on top of each other.
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 30;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        clampToPitch(a);
        clampToPitch(b);
      }
    }
  }
}

function pickControlled() {
  // Control switches to the home outfield player nearest the ball.
  const outfield = home.filter((p) => p.role !== 'GK');
  const { player } = nearestToBall(outfield, ball);
  if (player) controlled = player;
}

function step(dt) {
  state.time += dt / 60;
  if (state.excitement > 0) state.excitement = Math.max(0, state.excitement - 0.004 * dt);
  for (const c of state.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.y > 620) c.y = 80;
  }
  if (state.phase === 'title') {
    if (input.start || input.clickPass) startMatch();
    return;
  }
  if (state.phase === 'fulltime') {
    if (input.restart) startMatch();
    return;
  }
  if (state.phase === 'goal') {
    state.goalTimer -= dt / 60;
    stepBall(ball, dt);
    if (state.goalTimer <= 0) {
      state.phase = 'play';
      resetPositions(state.goalScorer === 'home' ? 'away' : 'home');
    }
    return;
  }
  // Play.
  state.clock -= dt / 60;
  if (state.clock <= 0) { state.clock = 0; endMatch(); return; }
  pickControlled();
  stepControlled(dt);
  for (const p of home) stepAI(p, ball, controlled, home, away, dt);
  for (const p of away) stepAI(p, ball, null, away, home, dt);
  separate([...home, ...away]);
  // Loose-ball steals by the nearest chasers.
  for (const p of [...home, ...away]) {
    if (p !== controlled && Math.hypot(ball.vx, ball.vy) < 6) trySteal(p, ball);
  }
  // Ball contact: a player running into a slow ball traps it.
  const goal = stepBall(ball, dt);
  if (goal) onGoal(goal);
  if (state.clock <= 0) endMatch();
}

function draw() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, state.time, state.excitement);
  drawPitch(ctx);
  for (const c of state.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
  for (const p of [...away, ...home]) drawPlayer(ctx, p, p === controlled && state.phase === 'play', state.time);
  drawBall(ctx, ball);
  drawHUD(ctx, state);
  if (state.phase === 'title') drawTitle(ctx);
  if (state.phase === 'goal') {
    const name = state.goalScorer === 'home' ? HOME.name : AWAY.name;
    drawBanner(ctx, 'GOAL!', `${name} scores — ${state.score.home} : ${state.score.away}`, '#ffd166');
  }
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
}

function applyShotState() {
  const shot = shotState();
  if (shot === 'start') { state.phase = 'title'; return; }
  if (shot === 'play') {
    startMatch();
    state.clock = 67;
    state.score = { home: 1, away: 0 };
    ball.x = 560; ball.y = 300; ball.vx = 3; ball.vy = 1;
    home[0].x = 70; home[0].y = 340;
    home[1].x = 300; home[1].y = 200;
    home[2].x = 300; home[2].y = 480;
    home[3].x = 440; home[3].y = 360;
    home[4].x = 620; home[4].y = 330;
    away[0].x = 890; away[0].y = 340;
    away[1].x = 700; away[1].y = 220;
    away[2].x = 700; away[2].y = 470;
    away[3].x = 480; away[3].y = 250;
    away[4].x = 380; away[4].y = 380;
    return;
  }
  if (shot === 'goal') {
    startMatch();
    state.score = { home: 2, away: 0 };
    state.phase = 'goal';
    state.goalTimer = 99;
    state.goalScorer = 'home';
    state.excitement = 1;
    ball.x = PITCH.x + PITCH.w - 8; ball.y = PITCH.y + PITCH.h / 2;
    home[4].x = 700; home[4].y = 300; home[4].celebrate = 1;
    away[0].x = PITCH.x + 60; away[0].y = PITCH.y + PITCH.h / 2;
    state.confetti = Array.from({ length: 90 }, () => ({
      x: 120 + Math.random() * 720, y: 90 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 2.4, vy: 1 + Math.random() * 2.2,
      color: ['#ffd166', '#ff6b4a', '#17b8a6', '#eafcff'][Math.floor(Math.random() * 4)],
      size: 4 + Math.random() * 5,
    }));
    return;
  }
  if (shot === 'end') {
    startMatch();
    state.clock = 0;
    state.score = { home: 2, away: 1 };
    state.phase = 'fulltime';
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 16.667, 3);
  last = now;
  step(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

applyShotState();
window.__soccer = { state, get home() { return home; }, get away() { return away; }, get ball() { return ball; } };
requestAnimationFrame(frame);
