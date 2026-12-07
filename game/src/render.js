// Sunset Strikers — rendering: sunset stands, striped pitch, players, HUD.
import { PITCH, HOME, AWAY, TUNING, CANVAS_W, CANVAS_H } from './config.js';

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawCrowd(ctx, time, excitement) {
  // Stands ring the pitch: sunset sky above, crowd dots that bounce on goals.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.55, '#c94b6d');
  sky.addColorStop(1, '#ff8c42');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, PITCH.y);
  ctx.fillStyle = '#241a3a';
  ctx.fillRect(0, PITCH.y + PITCH.h, CANVAS_W, CANVAS_H - (PITCH.y + PITCH.h));
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(880, 34, 20, 0, Math.PI * 2);
  ctx.fill();
  const jump = excitement > 0 ? Math.sin(time * 0.35) * 3 * excitement : 0;
  for (let i = 0; i < 220; i++) {
    const top = i < 130;
    const x = 8 + ((i * 53) % 944);
    const y = top ? 8 + ((i * 29) % 52) : PITCH.y + PITCH.h + 6 + ((i * 17) % 22);
    const palette = ['#ffd166', '#ff6b4a', '#eafcff', '#17b8a6', '#f4f1de'];
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(x, y + (top && excitement > 0 ? jump * ((i % 3) - 1) : 0), 5, 5);
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h, goalDepth, goalHalf } = PITCH;
  const cy = y + h / 2;
  // Mowing stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
    ctx.fillRect(x + (i * w) / 12, y, w / 12 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and arcs, both ends.
  for (const dir of [1, -1]) {
    const bx = dir === 1 ? x : x + w;
    ctx.strokeRect(dir === 1 ? x : x + w - 132, cy - 118, 132, 236);
    ctx.strokeRect(dir === 1 ? x : x + w - 52, cy - 62, 52, 124);
    ctx.beginPath();
    ctx.arc(dir === 1 ? x + 132 : x + w - 132, cy, 62, dir === 1 ? -Math.PI / 3 : Math.PI - Math.PI / 3, dir === 1 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(dir === 1 ? x + 92 : x + w - 92, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Goals: white posts and netting.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x - goalDepth : x + w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, cy - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, cy - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (goalDepth * i) / 4, cy - goalHalf);
      ctx.lineTo(gx + (goalDepth * i) / 4, cy + goalHalf);
      ctx.stroke();
    }
  }
}

export function drawPlayer(ctx, p, isControlled, time) {
  const r = TUNING.playerRadius;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + r * 0.75, r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit circle with trim ring.
  ctx.fillStyle = p.team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.facing * (r + 4), p.y);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Controlled ring + stamina bar.
  if (isControlled) {
    const pulse = 3 + Math.sin(time * 0.15) * 1.5;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + pulse, 0, Math.PI * 2);
    ctx.stroke();
    const bw = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - bw / 2, p.y - r - 14, bw, 6);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC98' : '#ff5d5d';
    ctx.fillRect(p.x - bw / 2 + 1, p.y - r - 13, (bw - 2) * (p.stamina / 100), 4);
  }
}

export function drawBall(ctx, ball) {
  const lift = ball.z || 0;
  const shadowScale = Math.max(0.4, 1 - lift / 90);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(ball.x, by, TUNING.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  const a = ball.spin;
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.fillRect(ball.x + Math.cos(ang) * 6 - 1.5, by + Math.sin(ang) * 6 - 1.5, 3, 3);
  }
}

export function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(20,10,40,0.92)';
  ctx.fillRect(0, 56, CANVAS_W, 20);
  // Scoreboard pill.
  ctx.fillStyle = '#10101c';
  roundRect(ctx, 250, 6, 460, 44, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, 250, 6, 460, 44, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = HOME.color;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(HOME.short, 300, 29);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${state.score.home}  —  ${state.score.away}`, 480, 29);
  ctx.fillStyle = AWAY.color;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(AWAY.short, 660, 29);
  ctx.fillStyle = '#eafcff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Clock ${fmtClock(state.clock)}`, 24, 30);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9b8e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD move · Space shoot · X pass · Shift sprint · R restart', 480, 628);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(state.phase === 'goal' ? 'GOAL!' : state.phase === 'fulltime' ? 'FULL TIME' : '', 480, 66);
}

export function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(10,5,25,0.55)';
  ctx.fillRect(0, 250, CANVAS_W, 130);
  ctx.fillStyle = color || '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 480, 300);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(sub, 480, 348);
  }
}

export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(16,8,36,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('SUNSET STRIKERS', 480, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Sunset Strikers vs Teal Tide — 5v5, two-minute match', 480, 268);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#eafcff';
  ctx.fillText('WASD / arrows — move    Space — shoot at goal (aim with mouse)', 480, 320);
  ctx.fillText('X — pass to a teammate    Click — pass toward the mouse', 480, 348);
  ctx.fillText('Shift — sprint (drains stamina)    R — restart', 480, 376);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to kick off', 480, 440);
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(16,8,36,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  const winner = state.score.home > state.score.away ? HOME.name : state.score.away > state.score.home ? AWAY.name : 'Nobody — it is a draw';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 480, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${HOME.short} ${state.score.home} — ${state.score.away} ${AWAY.short}`, 480, 290);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`${winner} takes the sunset.`, 480, 340);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', 480, 400);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
