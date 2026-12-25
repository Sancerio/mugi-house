// Two short animations about the PI controller. Nothing here talks to the house.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => (t = Math.min(1, Math.max(0, t)), t * t * (3 - 2 * t));

  /* A film runs from 0 to `length` seconds and starts again. It only runs while
     it's on screen, and the button stops it. */
  function film(box, { length, still, steps, draw, near }) {
    const button = box.querySelector('button'), words = [...box.querySelectorAll('.step')];
    let at = still, then = 0, frame = 0, seen = false, begun = false, stopped = calm.matches;
    const show = () => {
      const now = steps.filter(s => at >= s).length - 1;
      words.forEach((w, i) => w.classList.toggle('on', i === now));
      draw(at, now);
    };
    const tick = time => {
      frame = requestAnimationFrame(tick);
      at += Math.min(0.05, (time - (then || time)) / 1000);
      then = time;
      if (at >= length) at = 0;
      show();
    };
    const run = () => {
      const go = seen && !stopped && !document.hidden;
      if (go && !begun) { begun = true; at = 0; }
      if (go && !frame) { then = 0; frame = requestAnimationFrame(tick); }
      if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
      button.textContent = stopped ? 'Play' : 'Pause';
    };
    button.addEventListener('click', () => { stopped = !stopped; run(); });
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.45 }).observe(box);
    new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); near?.(show); } }, { rootMargin: '900px' }).observe(box);
    addEventListener('resize', show);
    dark.addEventListener('change', show);
    run();
    show();
  }

  /* ---- Cruise control: one hill, two cars ----
     The hill takes 8 km/h off for as long as it lasts. P gives gas for the gap,
     I gives gas for the gap added up over time. The speeds are made up; the way
     the two cars behave comes out of the sums. */
  const HILL = 4, KI = 0.16, LOAD = 8;
  const pace = t => t < HILL ? 0 : t < 9 ? Math.min(3.2, t - HILL) + Math.max(0, t - HILL - 3.2) * 0.1
    : t < 15 ? 3.38 + (t - 9) * 0.1 : 3.98 + (t - 15) * 2;
  const ride = [false, true].map(withI => {
    const log = [];
    let gap = 0, sum = 0, lost = 0;
    for (let i = 0; i <= 3200; i++) {
      log.push([gap, withI ? KI * sum : 0, lost]);
      gap += (LOAD - gap - (withI ? KI * sum : 0)) * 0.01;
      sum += gap * 0.01;
      lost += gap * 0.01;
    }
    return t => log[Math.min(3200, Math.round(pace(t) * 100))];
  });

  const cruise = document.getElementById('cruise');
  const lanes = [...cruise.querySelectorAll('.lane')];
  const picture = src => { const i = new Image(); i.src = src; return i; };
  let cars = [], wheel;
  const SLOPE = 0.17;
  const START = 1.02;                         // where the hill starts, in car lengths ahead of the pace line at t = HILL
  const SPEED = 1.7;                          // car lengths a second
  // the road: flat, then a steady climb, with the corner rounded off
  const road = x => x < -0.9 ? 0 : x < 0.9 ? SLOPE * (x + 0.9) ** 2 / 3.6 : SLOPE * x;

  function lane(canvas, car, [, , lost], t) {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2.5, devicePixelRatio || 1);
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const g = canvas.getContext('2d'), night = dark.matches;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const unit = Math.min(w * 0.42, h * 1.02);       // one car length
    const travel = t * SPEED, middle = w * 0.6;      // the pace line stands still, the world goes by
    const world = px => (px - middle) / unit + travel - HILL * SPEED - START + 0.6;
    const eye = road(world(middle));
    const y = px => h * 0.86 - (road(world(px)) - eye) * unit;

    const sky = g.createLinearGradient(0, 0, 0, h);
    (night ? ['#182238', '#3b3f66'] : ['#a9d3ea', '#f5ecd6']).forEach((c, i) => sky.addColorStop(i, c));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = night ? '#f3e7c0' : '#fff6d8';
    g.beginPath(); g.arc(w * 0.1, h * 0.52, unit * 0.09, 0, 7); g.fill();

    // hills far away go by slowly, near ones faster
    for (const [far, tall, colour] of [[0.1, 0.52, night ? '#2c3658' : '#a9cbb9'], [0.24, 0.36, night ? '#27304a' : '#86b79a']]) {
      g.fillStyle = colour; g.beginPath(); g.moveTo(0, h);
      for (let px = 0; px <= w + 8; px += 8) {
        const x = px / unit + travel * far;
        g.lineTo(px, h * (0.86 - tall * (0.55 + 0.25 * Math.sin(x * 1.9) + 0.2 * Math.sin(x * 0.83 + 2))) + eye * unit * far * 0.2);
      }
      g.lineTo(w, h); g.fill();
    }

    // trees beside the road
    const first = Math.floor(world(0) / 1.15);
    for (let n = first; n <= world(w) / 1.15 + 1; n++) {
      const px = (n * 1.15 - world(0)) * unit, base = y(px) - 1, s = unit * (0.2 + 0.07 * Math.abs(Math.sin(n * 7.3)));
      g.fillStyle = night ? '#4a3b35' : '#8a6a4d'; g.fillRect(px - s * 0.07, base - s * 0.7, s * 0.14, s * 0.7);
      g.fillStyle = night ? '#2f5a4d' : '#4f9a6c'; g.beginPath(); g.arc(px, base - s * 1.05, s * 0.52, 0, 7); g.fill();
      g.fillStyle = night ? '#3a6d5c' : '#65b17f'; g.beginPath(); g.arc(px - s * 0.13, base - s * 1.18, s * 0.33, 0, 7); g.fill();
    }

    // the road, and its markings
    g.beginPath(); g.moveTo(0, h);
    for (let px = 0; px <= w + 6; px += 6) g.lineTo(px, y(px));
    g.lineTo(w, h); g.fillStyle = night ? '#20242f' : '#59606e'; g.fill();
    g.strokeStyle = night ? '#dfe3ee88' : '#ffffffd9'; g.lineWidth = Math.max(1.5, unit * 0.016);
    for (let n = Math.floor(world(0) / 0.5); n <= world(w) / 0.5; n++) {
      const a = (n * 0.5 - world(0)) * unit, b = a + unit * 0.24;
      g.beginPath(); g.moveTo(a, y(a) + unit * 0.09); g.lineTo(b, y(b) + unit * 0.09); g.stroke();
    }

    // where a car doing exactly 80 would be
    g.save(); g.setLineDash([4, 4]); g.strokeStyle = night ? '#ffffff99' : '#1c223088'; g.lineWidth = 1.5;
    const line = middle + unit * 0.44;
    g.beginPath(); g.moveTo(line, h * 0.34); g.lineTo(line, y(line)); g.stroke(); g.restore();
    g.fillStyle = night ? '#ffffffcc' : '#1c2230cc'; g.font = '700 12px "Space Grotesk", sans-serif'; g.fillText('on pace', line + 5, h * 0.42);

    // the car, as far behind that line as it has lost
    const px = middle - lost * unit * 0.0042, size = unit * 1.22, wheelAt = size * 1.42 / 6, r = size * 0.5 / 6;
    const lean = Math.atan2(y(px + wheelAt) - y(px - wheelAt), 2 * wheelAt);
    if (car.complete && car.naturalWidth && wheel.complete && wheel.naturalWidth) {
      g.save(); g.translate(px, (y(px + wheelAt) + y(px - wheelAt)) / 2 - r + Math.sin(t * 23) * 0.35); g.rotate(lean);
      if (night) {
        const beam = g.createLinearGradient(size * 0.38, 0, size * 0.95, 0);
        beam.addColorStop(0, '#ffe9a866'); beam.addColorStop(1, '#ffe9a800');
        g.fillStyle = beam; g.beginPath(); g.moveTo(size * 0.38, -size * 0.08); g.lineTo(size * 0.95, -size * 0.16); g.lineTo(size * 0.95, r); g.lineTo(size * 0.38, -size * 0.03); g.fill();
      }
      g.drawImage(car, -size / 2, -size * 0.35, size, size / 2);
      for (const side of [-1, 1]) {
        g.save(); g.translate(side * wheelAt, 0); g.rotate(((travel - lost * 0.0042) * unit) / r);
        g.drawImage(wheel, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2); g.restore();
      }
      g.restore();
    }
  }

  const pct = n => Math.max(0, n) + '%';
  film(cruise, {
    length: 28, still: 24, steps: [0, 4, 9, 15, 21.5],
    near(show) {
      cars = ['pi/drive-blue.webp', 'pi/drive-red.webp'].map(picture); wheel = picture('pi/wheel.webp');
      [...cars, wheel].forEach(i => { i.onload = show; });
    },
    draw(t, step) {
      lanes.forEach((box, i) => {
        const now = ride[i](t), [gap, held] = now;
        if (cars.length) lane(box.querySelector('canvas'), cars[i], now, t);
        box.querySelector('b').textContent = Math.round(80 - gap);
        box.classList.toggle('slow', Math.round(gap) > 0);
        const [p, m] = box.querySelectorAll('.gas i');
        p.style.width = pct(gap * 10);
        if (m) m.style.width = pct(held * 10);
        box.classList.toggle('aside', (step === 2 && i === 1) || (step === 3 && i === 0));
      });
      cruise.style.setProperty('--cut', t > 27.6 ? (28 - t) / 0.4 : Math.min(1, t / 0.4));
    },
  });

  /* ---- The same two letters, at home ----
     Numbers from native_backend: 1.2 x gap + 0.08 x running total, 25° at 0.5,
     back to 26° at 25.3°. How fast the room cools is made up. */
  const home = [];
  for (let minute = 0, sum = 0, cold = false; minute <= 60; minute += 0.25) {
    const crossed = home.findIndex(h => h.cold);
    const room = crossed < 0 ? 25.8 : Math.max(25.3, 25.8 - ease((minute - crossed / 4) / 24) * 0.5);
    const gap = room - 25.5, p = 1.2 * gap, i = 0.08 * sum;
    if (p + i >= 0.5) cold = true;
    home.push({ minute, room, p, i, cold: cold && room > 25.301 });
    if (!(cold && p + i >= 0.5 && gap > 0)) sum += gap * 0.25 / 5;
  }
  const turn = home.findIndex(h => h.cold), back = home.findIndex((h, n) => n > turn && !h.cold);

  const ac = document.getElementById('ac-film');
  const part = name => ac.querySelector(name);
  film(ac, {
    length: 27, still: 13.6, steps: [0, 4, 13, 17, 23],
    draw(t) {
      const n = t < 4 ? 0 : t < 13 ? mix(0, turn, (t - 4) / 9) : t < 17 ? turn : t < 23 ? mix(turn, back, (t - 17) / 6) : back;
      const now = home[Math.min(home.length - 1, Math.round(n))];
      part('.room-now b').textContent = now.room.toFixed(1) + '°';
      part('.clock').textContent = Math.round(now.minute) + ' min';
      part('.set b').textContent = now.cold ? '25°' : '26°';
      part('.view').classList.toggle('cold', now.cold);
      const [p, i] = ac.querySelectorAll('.score i');
      p.style.width = pct(now.p / 0.6 * 100);
      i.style.width = pct(Math.min(now.i, now.p + now.i) / 0.6 * 100);
      part('.p').textContent = 'P ' + now.p.toFixed(2).replace('-', '−');
      part('.i').textContent = 'I ' + now.i.toFixed(2);
      part('.sum').textContent = (now.p + now.i).toFixed(2).replace('-', '−');
      ac.style.setProperty('--cut', t > 26.6 ? (27 - t) / 0.4 : Math.min(1, t / 0.4));
    },
  });
})();
