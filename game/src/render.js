// Aurora Harvest — everything the eye sees. One canvas, one logical
// field of 960x540 scaled to the window. The HUD is drawn on the canvas
// too, so a screenshot always shows score at the top, lanterns in a
// corner and the wave number, exactly as the player sees them.

import { FIELD, KEEPER, SKY_COLOURS, COMET } from './config.js';

function ridgePath(ctx, base, amp, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, base);
  const peaks = [0.08, 0.22, 0.38, 0.55, 0.7, 0.86, 1.0];
  for (let i = 0; i < peaks.length; i += 1) {
    const x = peaks[i] * FIELD.width;
    const y = base - amp * (0.4 + 0.6 * Math.abs(Math.sin(i * 2.7 + 1.3)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawPine(ctx, x, y, h) {
  ctx.fillStyle = '#0a1a12';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - h * 0.32, y);
  ctx.lineTo(x + h * 0.32, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 2, y, 4, h * 0.2);
}

function drawKeeper(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Cloak: a warm amber hooded figure.
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(16, -22, 15, -2);
  ctx.lineTo(19, 26);
  ctx.lineTo(-19, 26);
  ctx.lineTo(-15, -2);
  ctx.quadraticCurveTo(-16, -22, 0, -26);
  ctx.closePath();
  ctx.fill();
  // Hood shadow and face glow.
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(0, -15, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // The lantern in the keeper's hand, swinging gently.
  const swing = Math.sin(time * 2.2) * 0.18;
  ctx.save();
  ctx.translate(20, -4);
  ctx.rotate(swing);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1c08';
  ctx.fillRect(-5, -9, 10, 14);
  ctx.fillStyle = '#ffd678';
  ctx.fillRect(-3, -6, 6, 9);
  ctx.restore();
  ctx.restore();
}

function drawMote(ctx, mote, time) {
  const colour = mote.comet ? COMET : SKY_COLOURS[mote.colour];
  const pulse = 1 + Math.sin(time * 5 + mote.phase) * 0.12;
  const r = mote.r * pulse;
  const halo = ctx.createRadialGradient(mote.x, mote.y, 1, mote.x, mote.y, r * 3.2);
  halo.addColorStop(0, colour.glow);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour.main;
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(mote.x - r * 0.3, mote.y - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  if (mote.comet) {
    ctx.strokeStyle = 'rgba(255, 247, 214, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mote.x, mote.y - r - 26);
    ctx.lineTo(mote.x, mote.y - r - 4);
    ctx.stroke();
  }
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.8)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd678' : '#3a3f4a';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? '#2b1c08' : '#22252c';
  ctx.fillRect(-7, -9, 14, 3);
  ctx.restore();
}

export function makeRenderer(canvas, stars) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function drawSky(state) {
    const sky = SKY_COLOURS[state.skyIndex];
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, '#070b1d');
    g.addColorStop(0.55, '#101736');
    g.addColorStop(1, '#1c1440');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(state.time * 0.9 + s.tw));
      ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Aurora ribbons in the sky's colour, drifting with time.
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let band = 0; band < 2; band += 1) {
      ctx.beginPath();
      const baseY = 70 + band * 46;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= FIELD.width; x += 24) {
        const y = baseY + Math.sin(x * 0.008 + state.time * (0.5 + band * 0.22) + band * 2) * 26;
        ctx.lineTo(x, y);
      }
      for (let x = FIELD.width; x >= 0; x -= 24) {
        const y = baseY + 34 + Math.sin(x * 0.008 + state.time * (0.5 + band * 0.22) + band * 2) * 26;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      const ribbon = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 70);
      ribbon.addColorStop(0, sky.glow);
      ribbon.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ribbon;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state) {
    ctx.save();
    ctx.textBaseline = 'middle';
    // Lanterns: lives, top-left.
    for (let i = 0; i < 3; i += 1) drawLanternIcon(ctx, 30 + i * 30, 30, i < state.lives);
    // Sky chip: what colour is safe right now.
    const sky = SKY_COLOURS[state.skyIndex];
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SKY', 22, 58);
    ctx.fillStyle = sky.main;
    ctx.beginPath();
    ctx.arc(58, 58, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(sky.name, 72, 58);
    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, FIELD.width / 2, 30);
    if (state.streak >= 3) {
      ctx.fillStyle = '#ffd678';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`STREAK ${state.streak}${state.multiplier > 1 ? `  x${state.multiplier}` : ''}`, FIELD.width / 2, 56);
    }
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 22, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`BEST ${state.best}`, FIELD.width - 22, 56);
    ctx.restore();
  }

  function drawBanner(state) {
    // Only during play: on the title and game-over screens the banner
    // would sit on top of the big panel text.
    if (state.screen !== 'play') return;
    if (state.bannerTimer <= 0 || !state.banner) return;
    const a = Math.min(1, state.bannerTimer / 0.4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(7, 11, 29, 0.55)';
    ctx.fillRect(0, 118, FIELD.width, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(state.banner, FIELD.width / 2, 145);
    ctx.restore();
  }

  function drawCatchLabel(state) {
    // Only during play: on the title and game-over screens the label
    // would sit on top of the big panel text.
    if (state.screen !== 'play') return;
    if (state.lastCatchTimer <= 0 || !state.lastCatchLabel) return;
    const a = Math.min(1, state.lastCatchTimer / 0.35);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = state.lastCatchLabel === 'WRONG COLOUR' ? '#ff7a7a' : '#ffe9b0';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(state.lastCatchLabel, FIELD.width / 2, 200);
    ctx.restore();
  }

  function drawWorld(state) {
    drawSky(state);
    // The ridge the keeper walks, with pines on the far bank.
    ridgePath(ctx, FIELD.groundY + 14, 26, '#0d1526');
    drawPine(ctx, 90, FIELD.groundY + 8, 46);
    drawPine(ctx, 180, FIELD.groundY + 12, 34);
    drawPine(ctx, 780, FIELD.groundY + 10, 42);
    drawPine(ctx, 880, FIELD.groundY + 12, 30);
    ridgePath(ctx, FIELD.groundY + 34, 18, '#070d18');
    // The catch band: the last-second zone glows faintly.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(0, FIELD.lastSecondY, FIELD.width, FIELD.groundY - FIELD.lastSecondY);
    for (const mote of state.motes) drawMote(ctx, mote, state.time);
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawKeeper(ctx, state.keeperX, KEEPER.y, state.time);
    drawHud(state);
    drawBanner(state);
    drawCatchLabel(state);
    if (state.flashRed > 0) {
      ctx.fillStyle = `rgba(255, 40, 40, ${(state.flashRed * 0.25).toFixed(2)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawTitle(state) {
    drawWorld(state);
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 29, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd678';
    ctx.font = '700 64px system-ui, sans-serif';
    ctx.fillText('AURORA HARVEST', FIELD.width / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Catch only the motes that match the sky.', FIELD.width / 2, 205);
    ctx.fillText('A wrong colour costs a lantern. Comets are worth 50, any colour.', FIELD.width / 2, 233);
    ctx.fillStyle = '#a78bfa';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('Catch low for LAST SECOND +25  •  5 in a row doubles your points', FIELD.width / 2, 272);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('← → or A / D to move  •  mouse steers too  •  P pause  •  M mute', FIELD.width / 2, 330);
    ctx.fillStyle = '#ffd678';
    ctx.font = '700 24px system-ui, sans-serif';
    const blink = 0.75 + 0.25 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS ENTER TO PLAY', FIELD.width / 2, 395);
    ctx.restore();
  }

  function drawOver(state) {
    drawWorld(state);
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 29, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff8a8a';
    ctx.font = '700 56px system-ui, sans-serif';
    ctx.fillText('GAME OVER', FIELD.width / 2, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE  ${state.score}`, FIELD.width / 2, 235);
    ctx.fillStyle = '#ffd678';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(`BEST  ${state.best}     •     WAVE ${state.wave}`, FIELD.width / 2, 275);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px system-ui, sans-serif';
    const blink = 0.75 + 0.25 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS R TO PLAY AGAIN', FIELD.width / 2, 340);
    ctx.restore();
  }

  function drawPaused(state) {
    drawWorld(state);
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 29, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 46);
    ctx.restore();
  }

  return {
    draw(state) {
      fit();
      ctx.save();
      if (state.shake > 0) {
        const mag = state.shake * 22;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      if (state.screen === 'title') drawTitle(state);
      else if (state.screen === 'over') drawOver(state);
      else if (state.paused) drawPaused(state);
      else drawWorld(state);
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
