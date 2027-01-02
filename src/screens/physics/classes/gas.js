// A small real gas for the classes: round particles that only bounce, recorded once, so that a class can show any moment of it.
/** groups: [{ n, x0, x1, v }] with speeds in points per second. A wall in the middle stays closed until `open`. */
export function gas({ w, h, r, groups, open = 0, secs, seed = 7 }) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, X = [], Y = [], U = [], V = [], of = [];
  groups.forEach((g, k) => { const cols = Math.ceil(Math.sqrt(g.n * (g.x1 - g.x0) / h)), rows = Math.ceil(g.n / cols); for (let i = 0; i < g.n; i++) { const a = rnd() * 2 * Math.PI, v = g.v * Math.sqrt(-Math.log(1 - 0.98 * rnd())); X.push(g.x0 + (i % cols + 0.5) * (g.x1 - g.x0) / cols); Y.push((Math.floor(i / cols) + 0.5) * h / rows); U.push(v * Math.cos(a)); V.push(v * Math.sin(a)); of.push(k); } });
  const n = X.length, FPS = 30, SUB = 3, frames = [], energy = [], hits = [], dt = 1 / FPS / SUB, note = (t, x, y, dx, dy) => hits.push({ t, x, y, dx, dy });
  for (let f = 0; f <= secs * FPS; f++) {
    frames.push(Float32Array.from({ length: 2 * n }, (_, i) => (i < n ? X[i] : Y[i - n]))); energy.push(groups.map((_, k) => { let e = 0, c = 0; for (let i = 0; i < n; i++) if (of[i] === k) { e += U[i] ** 2 + V[i] ** 2; c++; } return e / c; }));
    for (let q = 0; q < SUB; q++) {
      const t = (f + q / SUB) / FPS; for (let i = 0; i < n; i++) {
        const before = X[i]; X[i] += U[i] * dt; Y[i] += V[i] * dt; if (X[i] < r && U[i] < 0) { U[i] *= -1; note(t, 0, Y[i], -1, 0); } if (X[i] > w - r && U[i] > 0) { U[i] *= -1; note(t, w, Y[i], 1, 0); } if (Y[i] < r && V[i] < 0) { V[i] *= -1; note(t, X[i], 0, 0, -1); } if (Y[i] > h - r && V[i] > 0) { V[i] *= -1; note(t, X[i], h, 0, 1); }
        if (t < open && Math.abs(X[i] - w / 2) < r && (w / 2 - before) * U[i] > 0) U[i] *= -1;
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = X[j] - X[i]; if (dx > 2 * r || dx < -2 * r) continue; const dy = Y[j] - Y[i], d2 = dx * dx + dy * dy; if (d2 > 4 * r * r || d2 === 0) continue; const p = ((U[i] - U[j]) * dx + (V[i] - V[j]) * dy) / d2; if (p <= 0) continue; U[i] -= p * dx; V[i] -= p * dy; U[j] += p * dx; V[j] += p * dy; }      // equal masses swap their speed along the line between them
    }
  }
  const clip = (t) => Math.max(0, Math.min(frames.length - 1.001, t * FPS));
  return { n, of, hits, at(t) { const c = clip(t), i = Math.floor(c), f = c - i, A = frames[i], B = frames[i + 1]; return Array.from({ length: n }, (_, j) => [A[j] + (B[j] - A[j]) * f, A[j + n] + (B[j + n] - A[j + n]) * f]); },
    /** Mean energy of a group around time t, smoothed over two seconds. */
    energy(t, k) { const c = Math.round(clip(t)), a = Math.max(0, c - FPS), b = Math.min(frames.length - 1, c + FPS); let e = 0; for (let i = a; i <= b; i++) e += energy[i][k]; return e / (b - a + 1); } };
}
