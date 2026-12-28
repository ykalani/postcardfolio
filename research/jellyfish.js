(() => {
  const canvas = document.getElementById("jellyfish");
  const button = document.getElementById("motion");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, PI, sqrt } = Math;
  const bands = new Map();
  let width, height, size;
  let travel = 0;
  let time = 0;
  let last = null;
  let frame;
  let playing = !reduced.matches;

  // Reserve space for the contours first. Fade the passing strand as it
  // approaches another glyph, without snapping the motion to a text grid.
  function mark(x, y, char, ink) {
    const row = Math.floor(y / size);
    for (let r = row - 1; r <= row + 1; r++) {
      const band = bands.get(r);
      if (!band) continue;
      for (const other of band) {
        const gap = Math.max(Math.abs(x - other.x) / 0.64, Math.abs(y - other.y)) / size;
        if (gap < 1) ink *= 1 - Math.min(1, (1 - gap) * 4, other.ink * 3);
      }
    }
    if (ink < 0.06) return;
    if (!bands.has(row)) bands.set(row, []);
    bands.get(row).push({ x, y, ink });
    ctx.globalAlpha = ink;
    ctx.fillText(char, x, y);
  }

  function bell(radius, height, pulse) {
    // The front folds read as a continuous scalloped edge. A paler row
    // behind them shows through the dome.
    const half = Math.round(178 / (size * 0.76));
    for (const side of [1, -1]) {
      for (let i = -half; i <= half; i++) {
        const u = i / half;
        const a = side * Math.acos(u);
        const fold = sin(13 * a + 0.45 * pulse);
        const y = 28 * sin(a) + 6 * fold;
        mark(radius * u, y, fold > 0.45 ? "o" : fold < -0.45 ? "*" : "+",
          side === 1 ? 0.98 : 0.48);
        if (side === 1) mark(radius * u, y - size, i % 2 ? "=" : "~", 0.68);
      }
    }

    const arc = Math.round(PI * 145 / size);
    for (let i = 1; i < arc; i++) {
      const a = PI * i / arc;
      const edge = Math.abs(cos(a)) < 0.38 ? "-" : cos(a) > 0 ? "\\" : "/";
      mark(radius * cos(a), -height * sin(a), i % 3 ? edge : "*", 0.95);
    }

    // Each row follows a latitude on the dome. Its letters stay attached
    // to the same patch of tissue as the rim contracts.
    const rows = Math.round(170 / size);
    for (let row = 1; row < rows; row++) {
      const v = row / rows;
      const spread = sqrt(1 - (1 - v) ** 2);
      const count = Math.round(half * spread);
      for (let i = 1 - count; i < count; i++) {
        const u = i / count;
        const depth = sqrt(1 - u * u);
        const rib = cos(10 * Math.asin(u) + v * 1.6);
        const grain = sin(row * 84 + i * 73) * cos(row * 41 - i * 7);
        const x = radius * spread * u;
        const y = (v - 1) * height + 28 * v * depth + 4 * v * rib;
        const tone = 0.4 * (1 - v) ** 3 + 0.55 * rib ** 6 + 0.3 * u ** 6 + 0.2 * grain;
        if (tone < 0) continue;
        mark(x, y, ".:~+*o%"[Math.min(6, Math.floor(tone * 8))], Math.min(0.94, 0.42 + tone));
      }
    }
  }

  function trails(radius, phase) {
    for (let i = 0; i < 19; i++) {
      const root = (i - 9) / 10;
      const ribbon = i === 6 || i === 8 || i === 10 || i === 12;
      const length = 365 - 117 * root ** 2 + 45 * cos(i * 3.6) - (ribbon ? 74 : 0);
      const seed = i * 2.4;
      let previousX = radius * root;
      for (let step = 0; step * size < length; step++) {
        const d = step * size;
        const f = d / length;
        // The stroke travels down each strand, lagging behind the bell.
        const wave = phase - d / 59 + seed;
        const current = 40 * sin(d / 74 - time * 0.64) + 21 * cos(wave);
        const x = root * (radius - 42 * f) + current * sin(f * 2.1)
          + 8 * sin(2 * wave) + 6 * sin(seed + d / 17 - time * 0.9);
        const y = d + 12 * sin(seed) + 4 * sin(wave);
        const ink = (1 - f ** 6) * (0.75 + 0.18 * cos(wave));
        if (ribbon) {
          const twist = wave * 2 + 0.4 * sin(d / 13);
          const width = 20 * (1 - f) * cos(twist);
          mark(x + width, y + 8 * sin(twist), "*", ink);
          mark(x - width, y - 8 * sin(twist), "o", ink);
          mark(x, y, ":", ink * 0.8);
        } else {
          const dx = (x - previousX) / size;
          const stroke = dx > 0.28 ? "\\" : dx < -0.28 ? "/" : "|";
          mark(x, y, (step + i) % 2 ? ":" : stroke, ink);
          previousX = x;
        }
      }
    }
  }

  function jelly() {
    const phase = time * 1.62;
    const pulse = ((1 - cos(phase + 0.46 * sin(phase))) / 2) ** 2;
    const radius = 178 - 32 * pulse;
    ctx.translate(22 + 10 * sin(time * 0.56), -111 + 12 * cos(phase - 0.6));
    ctx.rotate(0.18 + 0.08 * sin(time * 0.57));
    bell(radius, 145 + 14 * pulse, pulse);
    trails(radius, phase);
  }

  function ray() {
    // A travelling wave along each fin lifts the tips after the shoulders.
    const beat = time * 1.15;
    ctx.rotate(-0.18 + 0.07 * sin(beat / 2));
    const steps = Math.round(215 / (size * 0.78));
    for (const side of [-1, 1]) {
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const sweep = sin(beat - 2.4 * u + side * 0.27);
        const x = side * 218 * u * (0.94 - 0.06 * sweep);
        const lift = (48 * sweep + 16) * u ** 2;
        const front = -87 + 45 * u - 29 * sin(PI * u) + lift;
        const back = front + (146 + 34 * sin(PI * u * 2)) * (1 - u) ** 1.45;
        const eye = Math.abs(i - steps * 0.16) < 0.5;
        mark(x, front, eye ? "@" : i % 3 ? "=" : "+", 0.98);
        mark(x, back, side < 0 ? "\\" : "/", 0.82);
        for (let j = 1; front + j * size < back; j++) {
          const y = front + j * size;
          const stripe = cos(u * 15 + j * 0.6 + side * 0.4);
          const spot = (i + 2 * j) % 7 === 0 && u > 0.15;
          mark(x, y, spot ? "o" : stripe > 0.4 ? "+" : stripe < -0.4 ? "." : ":",
            spot ? 0.93 : 0.58 + stripe * 0.21);
        }
      }
      // Paired cephalic fins.
      const tips = Math.round(46 / size);
      for (let i = 1; i <= tips; i++) {
        mark(side * (23 - i), -94 - size * i, side < 0 ? "(" : ")", 0.96);
      }
    }
    for (let d = 0; d < 1; d += size / 185) {
      const x = 129 * d ** 2 + 29 * d * sin(beat - 4 * d);
      const y = 59 + 91 * sin(d * 1.8);
      mark(x, y, d < 0.3 ? "|" : d < 0.57 ? "\\" : "~", 0.9 - 0.52 * d);
    }
  }

  // Shoal in staggered ranks. Each fish beats its tail independently.
  const fish = [
    [-139, -65, 0.72], [23, -62, 1], [163, -31, 0.83],
    [-93, 3, 1], [112, 44, 1], [-157, 72, 0.77], [-26, 75, 0.84],
  ];

  function school() {
    for (let i = 0; i < fish.length; i++) {
      const [cx, cy, depth] = fish[i];
      const phase = time * 2.8 + i * 4;
      const x = cx + 12 * sin(phase * 0.5);
      const y = cy + 9 * cos(phase * 0.67);
      const body = depth === 1 ? "><((:o>" : "><o>";
      const pitch = size * 0.73;
      for (let j = 0; j < body.length; j++) {
        const bend = 6 * sin(phase + j / 2) * (1 - j / body.length);
        const px = x + (j - (body.length - 1) / 2) * pitch;
        mark(px, y + bend, body[j], depth);
        if (depth === 1 && j >= 2 && j <= 5) {
          mark(px, y + bend - size, ".--."[j - 2], 0.8);
          mark(px, y + bend + size, "'--'"[j - 2], 0.8);
        }
      }
    }
  }

  // Give each animal a separate stretch of water, with room to drift and
  // a strip below the drawing for the corresponding HTML button's label.
  const creatures = [
    { id: "ray", paint: ray, w: 480, h: 330, share: 0.28, speed: 0.29, phase: 1 },
    { id: "jelly", paint: jelly, w: 500, h: 625, share: 0.47, speed: 0.19, phase: -1.35 },
    { id: "school", paint: school, w: 460, h: 245, share: 0.25, speed: 0.39, phase: 2.4 },
  ];
  for (const animal of creatures) {
    animal.target = document.querySelector('[data-creature="' + animal.id + '"]');
  }

  function place() {
    const portrait = width < height * 1.04;
    const margin = Math.min(64, height * 0.11);
    const water = height - 2 * margin;
    const lane = portrait ? width : width / 3;
    const label = 26;
    const available = water - 3 * label;
    let top = margin;
    for (const [i, animal] of creatures.entries()) {
      const { w, h, target } = animal;
      const span = portrait ? available * animal.share + label : water;
      const scale = Math.min(lane * 0.9 / w, (span - label) * (portrait ? 0.95 : 0.89) / h);
      const drift = travel * animal.speed + animal.phase;
      const bw = Math.min(lane - 4, Math.max(164, w * scale));
      const bh = h * scale + label;
      const x = (portrait ? 0 : lane * i) + (lane - bw) *
        (0.5 + 0.38 * sin(drift));
      const y = top + (span - bh) * (0.5 + 0.41 * sin(drift - 1.8));
      Object.assign(animal, { x, y, bw, bh, scale });
      if (target) {
        target.style.left = x + "px";
        target.style.top = y + "px";
        target.style.width = bw + "px";
        target.style.height = bh + "px";
      }
      if (portrait) top += span;
    }
  }

  // Long bands of broken type trace the current. Move the nearer ones
  // faster and leave a quiet patch around each silhouette and its label.
  function currents() {
    ctx.font = '13px "DejaVu Sans Mono", monospace';
    const count = Math.ceil(height / 85);
    for (let row = 0; row <= count; row++) {
      const depth = 0.5 + 0.5 * sin(row * 17);
      const spacing = 12 + depth * 7;
      const steps = Math.ceil(width / spacing) + 2;
      for (let i = 0; i < steps; i++) {
        const x = (i * spacing + time * (6 + depth * 13)) % (steps * spacing) - spacing;
        const a = x / 176 + row * 1.7 - time * 0.15;
        const crest = sin(a) * 44 + 16 * cos(x / 85 - time * 0.22);
        const y = row * height / count + crest;
        for (let j = 0; j < 3; j++) {
          const noise = sin(73 * i + 148 * j + 53 * row);
          if (noise < -0.45) continue;
          const py = y + j * (13 + 7 * sin(a)) + 3 * noise;
          let ink = (0.24 + 0.17 * depth) * (1 - j * 0.22) * (0.68 + 0.32 * cos(a + row));
          ink *= Math.min(1, Math.min(py, height - py) / 100);
          for (const animal of creatures) {
            const dx = Math.abs(x - animal.x - animal.bw / 2) - animal.bw / 2;
            const dy = Math.abs(py - animal.y - animal.bh / 2) - animal.bh / 2;
            ink *= Math.max(0.1, Math.min(1, (Math.max(dx, dy) + 38) / 74));
          }
          if (ink < 0.05) continue;
          ctx.globalAlpha = ink;
          ctx.fillText(noise > 0.96 ? "o" : noise > 0.65 ? "~" : noise > 0.2 ? "-" : ".", x, py);
        }
      }
    }
  }

  function draw() {
    if (width < 100 || height < 180) return;
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#dece99";
    place();
    currents();
    for (const animal of creatures) {
      const { x, y, bw, scale, h, paint } = animal;
      bands.clear();
      // Limit the number of letters, not just their pixel size, on phones.
      size = paint === school
        ? Math.min(32, Math.max(18, 12 / scale))
        : Math.min(37, Math.max(14, 11.5 / scale));
      ctx.save();
      ctx.translate(x + bw / 2, y + h * scale / 2);
      ctx.scale(scale, scale);
      ctx.font = `${size}px "DejaVu Sans Mono", monospace`;
      paint();
      ctx.restore();
    }
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function tick(now) {
    const delta = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    time += delta;
    if (!document.body.dataset.inspect) travel += delta;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = null;
    button.textContent = playing ? "Pause motion" : "Play motion";
    if (playing && !document.hidden) frame = requestAnimationFrame(tick);
  }

  button.addEventListener("click", () => {
    playing = !playing;
    sync();
  });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", resize);
  new ResizeObserver(resize).observe(canvas);
  resize();
  sync();
})();
