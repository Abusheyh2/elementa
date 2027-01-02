// The heavy loops of the powder world: air, heat, movement, and packing the picture. Everything here is static memory that
// JavaScript sees as typed arrays (engine.js). Chemistry, fire, current and tools stay in sim.js and are called for the few
// dots that need them. Build with tools/build-engine.sh after every change; the .wasm file is committed.
#include <stdint.h>

#define API extern "C" __attribute__((visibility("default")))
#define JS(name) extern "C" __attribute__((import_module("js"), import_name(#name)))

static const int W = 400, H = 224, CAP = W * H, AC = 4, AW = W / AC, AH = H / AC, N = AW * AH, CW = W / 16, CHH = H / 16, AWAKE = 12;
enum Kind { EMPTY, SOLID, POWDER, LIQUID, GAS, FIRE, CHUNK, DYN };
static const double GRAVITY = 0.085, DRAG = 0.985, MAX_V = 7, ROOM = 298.15, ATM = 6, HEAT = 10, AIR_MOLAR = 28.97;
static const double WAVE = 0.24, V_LOSS = 0.975, LIFT = 0.05, MIX = 0.02, STIR = 0.15, MAX_FLOW = 0.22, GAS_PUSH = 0.22;
static const int DX[] = {1, 1, 0, -1, -1, -1, 0, 1}, DY[] = {0, 1, 1, 1, 0, -1, -1, -1};

// dots
static int32_t map[CAP];
static float px[CAP], py[CAP], vx[CAP], vy[CAP], temp[CAP], lat[CAP];
static uint16_t fuel[CAP], life[CAP], aux[CAP];
static uint8_t mat[CAP], ph[CAP], rest[CAP], chg[CAP], grain[CAP];
static int8_t dir[CAP];
static uint8_t wake[CW * CHH];
// air cells
static double am[N], ae[N], ao[N];
static float ap[N], at_[N], au[N], av[N], u2[N], v2[N], gas[N];
static uint8_t block[N], shutR[N], shutD[N], gasCount[N];
static uint16_t solid[N];
// material tables
static float meltK[256], boilK[256], density[256], liqDensity[256], molar[256], hc[256], sqrtCond[256], hiK[256], loK[256], hiL[256], loL[256], drag[256], slip[256], visc[256], tough[256], radHeat[256], swell[256];
static double burnAt[256];
static uint8_t kind[256], fixedKind[256], solidKind[256], rc[256], inert[256], buoyant[256], isElement[256], look[256];
// when react() in sim.js can do anything at all: between two temperatures, and for picky materials (1 = touching, 2 = lying on) only with a partner
static float above[256], below_[256];
static uint8_t picky[256], partner[256 * 256];
// shared numbers
static int32_t I[8];
static double D[2];
enum { TOP, TICK, CALM, RATE, SEED, ATICK };
#define MEAN D[0]
// picture
static uint32_t pic[CAP];
static float tint[N], rawP[N];
static const int STREAKS = 420;
static float sx[STREAKS], sy[STREAKS], age[STREAKS];
static double span = 1;
static uint32_t dice = 0x2545f491;
// ids that the loops treat in a special way, set by JavaScript
static int32_t ID[8];
enum { ID_FIRE, ID_SPARK, ID_SMOKE, ID_PLANT, ID_FAN, ID_WATER };

JS(flame) void jsFlame(int i, int x, int y);
JS(phase) void jsPhase(int i, int from, int to);
JS(radio) int jsRadio(int i, int x, int y);
JS(burn) void jsBurn(int i, int x, int y);
JS(ignite) void jsIgnite(int i, int x, int y);
JS(change) void jsChange(int i, int up);
JS(react) int jsReact(int i, int x, int y, double t, int j);
JS(shatter) void jsShatter(int i, double a, double b);
JS(gone) void jsGone(int i);

static inline double absd(double a) { return __builtin_fabs(a); }
static inline double mind(double a, double b) { return a < b ? a : b; }
static inline double maxd(double a, double b) { return a > b ? a : b; }
static inline double clampd(double x, double m) { return x > m ? m : x < -m ? -m : x; }
static inline double rnd() { uint32_t s = (uint32_t)I[SEED]; s ^= s << 13; s ^= s >> 17; s ^= s << 5; I[SEED] = (int32_t)s; return s / 4294967296.0; }
static inline double roll() { dice ^= dice << 13; dice ^= dice >> 17; dice ^= dice << 5; return dice / 4294967296.0; }
static inline bool inside(int x, int y) { return x >= 0 && y >= 0 && x < W && y < H; }
static inline int cellAt(int x, int y) { return (y / AC) * AW + x / AC; }

static inline int kindOf(int m, double t) {
  int k = kind[m];
  if (k != DYN) return k == LIQUID && t < meltK[m] ? SOLID : k == GAS && t < boilK[m] ? (t < meltK[m] ? SOLID : LIQUID) : k;      // compounds that freeze or condense without changing their name
  double b = boilK[m], mk = meltK[m];
  if (b > 0 && t >= b) return GAS;
  if (mk > 0 && t >= mk) return LIQUID;
  if (b == 0 && mk == 0) return fixedKind[m];
  if (mk == 0 && fixedKind[m] == GAS) return LIQUID;
  return solidKind[m];
}
static inline int kindAt(int j) { return kindOf(mat[j], temp[j]); }
static inline double densityAt(int m, double t, int k) {
  if (k == GAS || k == FIRE) return (molar[m] ? (double)molar[m] : AIR_MOLAR) / 22414 * 273.15 / maxd(t, 20);
  if (k == LIQUID && kind[m] == DYN) return liqDensity[m];
  return density[m];
}

API void mark(int x, int y) {
  int a = (x > 0 ? x - 1 : 0) >> 4, b = (x < W - 1 ? x + 1 : x) >> 4, c = (y > 0 ? y - 1 : 0) >> 4, d = (y < H - 1 ? y + 1 : y) >> 4;
  wake[c * CW + a] = AWAKE; wake[c * CW + b] = AWAKE; wake[d * CW + a] = AWAKE; wake[d * CW + b] = AWAKE;
}

// ---------------------------------------------------------------- air
API double heat(int i, double q) { double d = maxd(q / HEAT, am[i] * 3 - ae[i]); ae[i] += d; if (q > 0.5 || q < -0.5) I[CALM] = 0; return d * HEAT; }
API void sync() {
  double sum = 0; int n = 0;
  for (int i = 0; i < N; i++) { at_[i] = ae[i] / am[i]; ap[i] = ATM * (ae[i] / ROOM - 1) + GAS_PUSH * gas[i]; if (!block[i]) { sum += ap[i]; n++; } }
  MEAN = n ? sum / n : 0;
}
static inline void flowTo(int a, int b, double w) {
  double f = clampd(w, MAX_FLOW);
  if (f > 0) { double dm = am[a] * f, de = ae[a] * f, q = ao[a] * f; am[a] -= dm; am[b] += dm; ae[a] -= de; ae[b] += de; ao[a] -= q; ao[b] += q; }
  else if (f < 0) { double dm = -am[b] * f, de = -ae[b] * f, q = -ao[b] * f; am[b] -= dm; am[a] += dm; ae[b] -= de; ae[a] += de; ao[b] -= q; ao[a] += q; }
  // neighbours also mix a little, oxygen faster because flames stir the air
  double low = mind(am[a], am[b]), dT = MIX * low * (ae[a] / am[a] - ae[b] / am[b]), dO = STIR * low * (ao[a] / am[a] - ao[b] / am[b]);
  ae[a] -= dT; ae[b] += dT; ao[a] -= dO; ao[b] += dO;
}
/** One tick of air. Does nothing while the air is still and evenly warm. */
static void airStep() {
  I[ATICK]++; sync();
  double big = 0, hot = 0, cold = 1e9, mean = 0; int n = 0;
  for (int i = 0; i < N; i++) { if (block[i]) continue; double a = absd(ap[i] - MEAN) + absd(au[i]) + absd(av[i]); if (a > big) big = a; if (at_[i] > hot) hot = at_[i]; if (at_[i] < cold) cold = at_[i]; mean += am[i]; n++; }
  I[CALM] = big < 0.03 && hot - cold < 2;
  if (I[CALM] || !n) { __builtin_memset(au, 0, sizeof au); __builtin_memset(av, 0, sizeof av); return; }
  mean /= n;
  // Pressure differences and weight set the air in motion; nothing passes walls or solid blocks. Dense air is harder to move,
  // and hot air is slowed down: dividing by amount x temperature keeps every pressure wave slower than one cell per tick.
  // Without it, squeezed air overshoots and the pressure turns into a checkerboard.
  for (int y = 0, i = 0; y < AH; y++) for (int x = 0; x < AW; x++, i++) {
    int r = i + 1, d = i + AW;
    au[i] = x == AW - 1 || block[i] || block[r] || shutR[i] ? 0 : clampd((au[i] + ((double)ap[i] - ap[r]) * WAVE / maxd(1, (ae[i] + ae[r]) / 2 / ROOM)) * V_LOSS, MAX_V);
    av[i] = y == AH - 1 || block[i] || block[d] || shutD[i] ? 0 : clampd((av[i] + ((double)ap[i] - ap[d]) * WAVE / maxd(1, (ae[i] + ae[d]) / 2 / ROOM) + clampd((am[i] + am[d]) / 2 - mean, 1) * LIFT) * V_LOSS, MAX_V);
  }
  // the flow carries its own momentum
  for (int y = 0, i = 0; y < AH; y++) for (int x = 0; x < AW; x++, i++) {
    if (block[i]) { u2[i] = v2[i] = 0; continue; }
    double cu = ((double)au[i] + (x ? au[i - 1] : 0)) / 2, cv = ((double)av[i] + (y ? av[i - AW] : 0)) / 2, X = x - cu / AC, Y = y - cv / AC;
    X = X < 0 ? 0 : X > AW - 1.001 ? AW - 1.001 : X; Y = Y < 0 ? 0 : Y > AH - 1.001 ? AH - 1.001 : Y;
    int ix = (int)X, iy = (int)Y, a = iy * AW + ix, b = a + AW;
    double fx = X - ix, fy = Y - iy, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
    int l = x ? i - 1 : i, r = x < AW - 1 ? i + 1 : i, up = y ? i - AW : i, dn = y < AH - 1 ? i + AW : i;
    u2[i] = x == AW - 1 || block[r] || shutR[i] ? 0 : (au[a] * w00 + au[a + 1] * w10 + au[b] * w01 + au[b + 1] * w11) * 0.94 + ((double)au[l] + au[r] + au[up] + au[dn]) * 0.015;
    v2[i] = y == AH - 1 || block[dn] || shutD[i] ? 0 : (av[a] * w00 + av[a + 1] * w10 + av[b] * w01 + av[b + 1] * w11) * 0.94 + ((double)av[l] + av[r] + av[up] + av[dn]) * 0.015;
  }
  __builtin_memcpy(au, u2, sizeof au); __builtin_memcpy(av, v2, sizeof av);
  // move air, heat and oxygen across every face. What leaves one cell arrives in the next.
  int back = I[ATICK] & 1;
  for (int k = 0; k < N; k++) {
    int i = back ? N - 1 - k : k; if (block[i]) continue;
    if ((i + 1) % AW && !block[i + 1] && !shutR[i]) flowTo(i, i + 1, (double)au[i] / AC);
    if (i + AW < N && !block[i + AW] && !shutD[i]) flowTo(i, i + AW, (double)av[i] / AC);
  }
  sync();
}

/** The air cell that a pixel breathes from: its own one, or if a wall cuts through that cell, the next one it can reach in a straight line. */
API int airAt(int x, int y) {
  int c = cellAt(x, y); if (!block[c]) return c;
  for (int d = 6; d >= 0; d -= 2) for (int s = 1; s <= AC; s++) {
    int a = x + DX[d] * s, b = y + DY[d] * s; if (!inside(a, b)) break;
    int q = b * W + a, n = cellAt(a, b); if (solid[n] >> ((b & 3) * 4 + (a & 3)) & 1) break;
    if (n != c) { if (!block[n]) return n; break; }
    if (map[q] && kindAt(map[q] - 1) == SOLID) break;
  }
  return c;
}
/** Does this 4x4 pattern of solid pixels cut its cell in two? Answers are remembered: 1 = no, 2 = yes. */
static uint8_t cuts[65536];
static int cut(unsigned mask) {
  if (!mask) return 0; if (mask == 65535) return 1; if (cuts[mask]) return cuts[mask] - 1;
  int parts = 0; unsigned seen = mask;
  for (int k = 0; k < 16; k++) {
    if (seen >> k & 1) continue;
    unsigned part = 1u << k, grown;
    while ((grown = (part | (part & 0x7777) << 1 | (part & 0xeeee) >> 1 | part << 4 | part >> 4) & 0xffff & ~mask) != part) part = grown;
    seen |= part; if (part & 0xf99f) parts++;
  }
  cuts[mask] = parts > 1 ? 2 : 1; return cuts[mask] - 1;
}
/** Find out from the dots where solids stop the air: cells that are full or cut in two, and closed faces between cells. */
static void walls() {
  __builtin_memset(solid, 0, sizeof solid);
  for (int i = 0; i < I[TOP]; i++) { int m = mat[i], k = kind[m]; if ((k == SOLID && m != ID[ID_FAN]) || (k == DYN && kindOf(m, temp[i]) == SOLID)) { int x = (int)px[i], y = (int)py[i]; solid[cellAt(x, y)] |= 1 << ((y & 3) * 4 + (x & 3)); } }
  for (int c = 0; c < N; c++) {
    unsigned m = solid[c], r = c % AW < AW - 1 ? solid[c + 1] : 0, d = c < N - AW ? solid[c + AW] : 0;
    block[c] = cut(m);
    shutR[c] = (m | r) && ((m >> 3 & 0x1111) | (r & 0x1111)) == 0x1111; shutD[c] = (m | d) && ((m >> 12 & 15) | (d & 15)) == 15;
  }
}
/** How crowded it is with gas: averaged over the neighbours and over time, because single dots jump about. */
static void crowd() {
  for (int a = 0; a < N; a++) {
    if (block[a]) { gas[a] = 0; continue; }
    int n = gasCount[a] * 2, w = 2, x = a % AW;
    if (x > 0 && !block[a - 1]) { n += gasCount[a - 1]; w++; } if (x < AW - 1 && !block[a + 1]) { n += gasCount[a + 1]; w++; }
    if (a >= AW && !block[a - AW]) { n += gasCount[a - AW]; w++; } if (a < N - AW && !block[a + AW]) { n += gasCount[a + AW]; w++; }
    double d = mind(32, (double)n / w / 6) - gas[a];
    if (absd(d) > 0.02) { if (absd(d) > 1) I[CALM] = 0; gas[a] += d * 0.3; } else gas[a] += d;
  }
  __builtin_memset(gasCount, 0, sizeof gasCount);
}

// ---------------------------------------------------------------- moving
static inline void put(int i, int x, int y) { int a = (int)px[i], b = (int)py[i]; map[b * W + a] = 0; mark(a, b); px[i] = x + 0.5f; py[i] = y + 0.5f; map[y * W + x] = i + 1; mark(x, y); }
API void trade(int i, int j) {
  int xi = (int)px[i], yi = (int)py[i], xj = (int)px[j], yj = (int)py[j];
  px[i] = xj + 0.5f; py[i] = yj + 0.5f; px[j] = xi + 0.5f; py[j] = yi + 0.5f;
  map[yi * W + xi] = j + 1; map[yj * W + xj] = i + 1; rest[j] = 0; mark(xi, yi); mark(xj, yj);
}
/** Move dot i (kind k) into pixel (x, y), pushing lighter stuff out of the way. dy > 0 = going down. */
static bool go(int i, int k, int x, int y, double dy) {
  if (!inside(x, y)) return false;
  int j = map[y * W + x] - 1;
  if (j < 0) { put(i, x, y); return true; }
  int n = mat[j]; double tn = temp[j]; int kn = kindOf(n, tn);
  if (kn == SOLID) return false;
  if (k == GAS || k == FIRE) {
    if (kn == LIQUID) { if (dy < 0 && rnd() < 0.5) { trade(i, j); return true; } return false; }   // bubbles rise
    if (kn == GAS && n != mat[i] && dy != 0 && rnd() < 0.3) { double d = (double)molar[mat[i]] / temp[i] - molar[n] / tn; if (d * dy > 0) { trade(i, j); return true; } }
    if (kn == FIRE && k == GAS && rnd() < 0.3) { trade(i, j); return true; }
    return false;
  }
  if (kn == GAS || kn == FIRE) { trade(i, j); return true; }
  if (kn != LIQUID || dy < 0) return false;
  if (densityAt(mat[i], temp[i], k) > densityAt(n, tn, kn) + 0.005 && rnd() < (k == LIQUID ? 0.35 : 0.5) * maxd(0.15, visc[n])) { trade(i, j); vx[i] *= 0.5; vy[i] *= 0.5; return true; }
  return false;
}
static bool openTo(int x, int y) { if (!inside(x, y)) return false; int j = map[y * W + x] - 1; if (j < 0) return true; int k = kindAt(j); return k == GAS || k == FIRE; }
/** Open, or holding a liquid lighter than density d. */
static bool thinner(int x, int y, double d) { if (!inside(x, y)) return false; int j = map[y * W + x] - 1; if (j < 0) return true; int k = kindAt(j); return k == GAS || k == FIRE || (k == LIQUID && densityAt(mat[j], temp[j], k) < d - 0.005); }
/** Exact position inside pixel (x, y). Storing as 32-bit can round into the next pixel, so check what was stored. */
static inline void place(int i, double fx, double fy, int x, int y) { px[i] = fx; py[i] = fy; if ((int)px[i] != x) px[i] = x + 0.5f; if ((int)py[i] != y) py[i] = y + 0.5f; }
static void land(int i, int k) {
  double hit = vy[i];
  if (k == LIQUID && hit > 1.4) { vx[i] += (rnd() - 0.5) * hit * 0.9; vy[i] = -hit * 0.18 * rnd(); } else if (k == POWDER && hit > 1.8) { vx[i] += (rnd() - 0.5) * hit * 0.35; vy[i] = 0; } else vy[i] = 0;
}
/** Fly along the velocity until something is in the way. The world is a closed box. */
API void fly(int i, int k) {
  double a = vx[i], b = vy[i];
  int n = (int)maxd(1, __builtin_ceil(maxd(absd(a), absd(b)))); a /= n; b /= n;
  for (int s = 0; s < n; s++) {
    int x0 = (int)px[i], y0 = (int)py[i]; double fx = px[i] + a, fy = py[i] + b; int x = (int)__builtin_floor(fx), y = (int)__builtin_floor(fy);
    if (x == x0 && y == y0) { place(i, fx, fy, x, y); continue; }
    if (go(i, k, x, y, b)) { place(i, fx, fy, x, y); continue; }
    if (y != y0 && x != x0) {                                                  // slide along whatever is in the way
      if (go(i, k, x0, y, b)) { vx[i] *= -0.2; a = 0; continue; }
      if (go(i, k, x, y0, 0)) { land(i, k); b = 0; continue; }
    }
    if (y != y0) { land(i, k); b = 0; } else { vx[i] *= -0.25; a = 0; }
    if (!a && !b) break;
  }
}
/** Liquids run sideways until they find somewhere to fall; after a while without falling they settle. */
static void flow(int i, int m, int x, int y, double dens) {
  bool l = thinner(x - 1, y, dens), q = thinner(x + 1, y, dens);
  if (!l && !q) return;                                                        // boxed in: nothing to do, let the chunk sleep
  int up = y > 0 ? map[(y - 1) * W + x] - 1 : -1;
  if (l != q && up >= 0 && kindAt(up) == LIQUID) { vx[i] = (q ? 1 : -1) * (0.5 + rnd() * 1.1) * visc[m]; rest[i] = 0; mark(x, y); return; }   // liquid on top pushes it out
  if (rest[i] > 60 ? rnd() > 0.01 : rnd() > visc[m] * 1.4) { if (rest[i] <= 60) mark(x, y); return; }
  int d = dir[i], far = 1 + (int)(rnd() * 6 * visc[m]), tx = x;
  for (int s = 0; s < far; s++) { if (!thinner(tx + d, y, dens)) break; tx += d; if (thinner(tx, y + 1, dens) && go(i, LIQUID, tx, y + 1, 1)) { rest[i] = 0; return; } if (!openTo(tx, y)) break; }
  if (tx != x && go(i, LIQUID, tx, y, 0)) { if (rest[i] < 250) rest[i]++; } else dir[i] = -d;
}
static void moveHeavy(int i, int k, int m, int x, int y, double t) {
  int below = y + 1 < H ? map[(y + 1) * W + x] - 1 : -2;
  if (below >= 0 && mat[below] == m && vy[i] < 0.2 && vy[i] > -0.05 && x > 0 && x < W - 1 && (I[CALM] || (y > 0 && map[(y - 1) * W + x]))) {   // buried in its own kind
    int l = map[y * W + x - 1] - 1, q = map[y * W + x + 1] - 1;
    if (l >= 0 && q >= 0 && mat[l] == m && mat[q] == m && vx[i] < 0.15 && vx[i] > -0.15) { vx[i] = vy[i] = 0; return; }
  }
  double dens = densityAt(m, t, k);
  if (!I[CALM]) { int ac = cellAt(x, y); double c = mind(0.4, drag[m] + 0.045 / maxd(0.3, dens)), ax = au[ac], ay = av[ac]; if (ax || ay) { vx[i] += (ax - vx[i]) * c * mind(1, absd(ax)); vy[i] += (ay - vy[i]) * c * mind(1, absd(ay)); } }
  bool air = below == -1;
  vy[i] = mind(MAX_V, (vy[i] + GRAVITY) * DRAG); vx[i] *= air ? DRAG : 0.6;
  if (vx[i] > MAX_V) vx[i] = MAX_V; else if (vx[i] < -MAX_V) vx[i] = -MAX_V;
  if (!air && absd(vx[i]) < 0.15 && vy[i] >= 0) {                          // resting on something
    vx[i] = 0;
    if (below >= 0) { int kb = kindAt(below); if (kb != SOLID && !(kb == k && mat[below] == m) && go(i, k, x, y + 1, 1)) return; }
    vy[i] = 0;
    if (k == CHUNK && rnd() > 0.12) return;
    int d = k == LIQUID ? dir[i] : rnd() < 0.5 ? 1 : -1;
    if (k == LIQUID ? rnd() < maxd(0.1, visc[m] * 1.5) : rnd() < slip[m]) for (int q = 0, s = d > 0 ? 1 : -1; q < 2; q++, s = -s) if (thinner(x + s, y, dens) && go(i, k, x + s, y + 1, 1)) { dir[i] = s; rest[i] = 0; return; }
    if (k == LIQUID) flow(i, m, x, y, dens);
    return;
  }
  if (air) rest[i] = 0;
  fly(i, k);
}
API void moveGas(int i, int k, int x, int y, double t) {
  int ac = cellAt(x, y);
  double lift = k == FIRE ? 0.5 : maxd(-0.8, mind(0.9, 1 - ((double)molar[mat[i]] * at_[ac] / maxd(t, 20)) / AIR_MOLAR));   // ideal gas: what is hotter or lighter than the air around it rises
  vx[i] = (vx[i] + (rnd() - 0.5) * 0.45) * 0.9 + au[ac] * 0.12; vy[i] = (vy[i] - lift * 0.09 + (rnd() - 0.5) * 0.4) * 0.9 + av[ac] * 0.12;
  mark(x, y); fly(i, k);
}

// ---------------------------------------------------------------- heat
static inline void exchange(int i, int j) {
  double d = (double)temp[j] - temp[i];
  if (d < 0.05 && d > -0.05) return;
  double k = (double)sqrtCond[mat[i]] * sqrtCond[mat[j]] * 1.6; if (!k) return;
  double hi = hc[mat[i]], hj = hc[mat[j]], q = d * mind(k * I[RATE], 0.24 * mind(hi, hj)); temp[i] += q / hi; temp[j] -= q / hj;      // what one gains the other loses
  if (d > 2 || d < -2) mark((int)px[i], (int)py[i]);
}
/** Strongest pressure around an air cell (solids keep pressure out of their own cell). */
static double pressOn(int c) {
  double p = absd(ap[c]); int x = c % AW;
  if (x) p = maxd(p, absd(ap[c - 1])); if (x < AW - 1) p = maxd(p, absd(ap[c + 1])); if (c >= AW) p = maxd(p, absd(ap[c - AW])); if (c < N - AW) p = maxd(p, absd(ap[c + AW]));
  return p;
}

// ---------------------------------------------------------------- convection
// Warm liquid is lighter, so it rises, and the rest flows around to take its place. The current is a stream function at the corners of
// the air cells: whatever its values are, as much flows into every dot as out of it. It carries heat from dot to dot; the dots stay.
static const int NX = AW + 1, NY = AH + 1;
static const double LIGHT = 0.0012, SLOWING = 0.94, MAX_CARRY = 0.2;
static float stream[NX * NY], spin[NX * NY], warmth[N], moved[CAP];
static uint8_t liquid[N], full[N];
static bool uneven = false;      // is there a liquid that is not equally warm everywhere, or still moving?

/** Which cells are filled with one liquid, and how light it is there. Water is heaviest at 4 °C. */
static void survey() {
  bool was = uneven; uneven = false;
  for (int c = 0; c < N; c++) {
    int x0 = c % AW * AC, y0 = c / AW * AC, m = 0, n = 0; double sum = 0;
    for (int b = 0; b < AC && n >= b * AC - 4; b++) for (int a = 0; a < AC; a++) {
      int i = map[(y0 + b) * W + x0 + a] - 1; if (i < 0) continue;
      if (!m && swell[mat[i]] && kindAt(i) == LIQUID) m = mat[i];
      if (m && mat[i] == m && (kind[m] == LIQUID || kindAt(i) == LIQUID)) { n++; double t = temp[i]; sum += m == ID[ID_WATER] ? absd(t - 277.15) : t - ROOM; }
    }
    liquid[c] = n >= 12 ? m : 0; full[c] = n == 16; warmth[c] = n ? sum / n * swell[m] : 0;
    if (m && !uneven) uneven = (c % AW && liquid[c - 1] == m && liquid[c] && absd((double)warmth[c] - warmth[c - 1]) > 1) || (c >= AW && liquid[c - AW] == m && liquid[c] && absd((double)warmth[c] - warmth[c - AW]) > 1);
  }
  if (was && !uneven) { __builtin_memset(stream, 0, sizeof stream); __builtin_memset(spin, 0, sizeof spin); }
}
static inline double cornerAt(int x, int y, int m, bool open) {
  if (!open) { if (x <= 0 || y <= 0 || x >= W || y >= H) return 0; for (int q = 0; q < 4; q++) { int i = map[(y - (q >> 1)) * W + x - (q & 1)] - 1; if (i < 0 || mat[i] != m) return 0; } }
  int X = x / AC, Y = y / AC; if (X >= AW) X = AW - 1; if (Y >= AH) Y = AH - 1;
  double fx = (x - X * AC) / 4.0, fy = (y - Y * AC) / 4.0; const float *p = stream + Y * NX + X;
  return (p[0] * (1 - fx) + p[1] * fx) * (1 - fy) + (p[NX] * (1 - fx) + p[NX + 1] * fx) * fy;
}
static void convection() {
  if (I[TICK] % 4 == 0) survey();
  if (!uneven) return;
  double most = 0;
  for (int k = 0; k < 3; k++) for (int Y = 1; Y < AH; Y++) for (int X = 1; X < AW; X++) {
    int n = Y * NX + X, c = Y * AW + X, m = liquid[c];
    if (!m || liquid[c - 1] != m || liquid[c - AW] != m || liquid[c - AW - 1] != m) { stream[n] = spin[n] = 0; continue; }
    if (!k) {
      double below = (double)warmth[c] + warmth[c - 1], above = (double)warmth[c - AW] + warmth[c - AW - 1], tilt = (double)warmth[c] + warmth[c - AW] - warmth[c - 1] - warmth[c - AW - 1];
      if (below > above + 1) tilt += (roll() - 0.5) * 0.2 * (below - above);      // warm under cold tips over by itself: nothing in nature is perfectly even
      spin[n] = (spin[n] - LIGHT * visc[m] * tilt) * SLOWING;
    }
    stream[n] += 1.5 * (((double)stream[n - 1] + stream[n + 1] + stream[n - NX] + stream[n + NX] + spin[n]) / 4 - stream[n]);
    if (k == 2) most = maxd(most, maxd(absd((double)stream[n] - stream[n - 1]), absd((double)stream[n] - stream[n - NX])));
  }
  if (most < 0.01) return;
  double scale = mind(1, MAX_CARRY * AC / most);
  for (int pass = 0; pass < 2; pass++) for (int c = 0; c < N; c++) {
    int m = liquid[c]; if (!m) continue;
    int X = c % AW, Y = c / AW; const float *p = stream + Y * NX + X; if (!p[0] && !p[1] && !p[NX] && !p[NX + 1]) continue;
    bool open = full[c] && X && Y && X < AW - 1 && Y < AH - 1; for (int b = -1; open && b < 2; b++) for (int a = -1; a < 2; a++) if (!full[c + b * AW + a] || liquid[c + b * AW + a] != m) open = false;
    double q[5][5]; if (!pass) for (int b = 0; b < 5; b++) for (int a = 0; a < 5; a++) q[b][a] = cornerAt(X * AC + a, Y * AC + b, m, open) * scale;
    for (int b = 0; b < AC; b++) for (int a = 0; a < AC; a++) {
      int x = X * AC + a, y = Y * AC + b, i = map[y * W + x] - 1; if (i < 0 || mat[i] != m) continue;
      if (pass) { temp[i] += moved[i]; moved[i] = 0; continue; }
      double right = q[b + 1][a + 1] - q[b][a + 1], down = q[b + 1][a] - q[b + 1][a + 1];
      if (right) { int j = map[y * W + x + 1] - 1; double h = right * (right > 0 ? temp[i] : temp[j]); moved[i] -= h; moved[j] += h; }
      if (down) { int j = map[(y + 1) * W + x] - 1; double h = down * (down > 0 ? temp[i] : temp[j]); moved[i] -= h; moved[j] += h; }
    }
  }
}

// ---------------------------------------------------------------- one dot
static inline void update(int i) {
  int m = mat[i], x = (int)px[i], y = (int)py[i];
  if (wake[(y >> 4) * CW + (x >> 4)]) I[RATE] = 1; else { if ((I[TICK] + i) & 7) return; I[RATE] = 8; }
  if (m == ID[ID_FIRE] || m == ID[ID_SPARK]) { jsFlame(i, x, y); return; }
  // heat: right and lower neighbour, and the air that touches the dot (glowing dots also radiate, which grows fast with temperature)
  int at = y * W + x, bare = y > 0 && !map[at - W] ? at - W : -1, j = x < W - 1 ? map[at + 1] - 1 : -2;
  if (j >= 0) exchange(i, j); else if (j == -1 && bare < 0) bare = at + 1;
  j = y < H - 1 ? map[at + W] - 1 : -2; if (j >= 0) exchange(i, j); else if (j == -1 && bare < 0) bare = at + W;
  if (bare < 0 && x > 0 && !map[at - 1]) bare = at - 1;
  double t = temp[i], h = hc[m];
  if (bare >= 0 && sqrtCond[m]) {
    int c = airAt(bare % W, bare / W); double da = at_[c] - t;
    if (da > 0.5 || da < -0.5) {
      double k = t / 1000, more = t > 600 ? maxd(1, 0.35 + 0.35 * k * k * k) : kindOf(m, t) == GAS ? 60 : 1;      // gases mix with the air, so they trade heat faster
      t = t - heat(c, -da * mind(mind(mind(0.2, 0.2 * h), am[c] * HEAT / 16), 0.02 * sqrtCond[m] * I[RATE] * more)) / h;      // 16 dots touch one cell: thin air must not get hotter than they are
      temp[i] = t; if (da > 40 || da < -40) mark(x, y);
    }
  }
  int k = kindOf(m, t);
  if (isElement[m]) {
    int p = k == GAS ? 3 : k == LIQUID ? 2 : 1, old = ph[i];
    if (old != p) { if (old) jsPhase(i, old, p); ph[i] = p; mark(x, y); }
    if (radHeat[m] > 0 && jsRadio(i, x, y)) return;
  }
  if (burnAt[m]) { if (life[i]) { jsBurn(i, x, y); if (mat[i] != m) return; } else if (t >= burnAt[m] && rnd() < 0.3 * I[RATE]) jsIgnite(i, x, y); }
  // melting, boiling, freezing: the dot stays at that temperature until it has taken up (or given off) the latent heat
  if (hiK[m] && (t > hiK[m] || lat[i] > 0)) {
    lat[i] += h * (t - hiK[m]); t = temp[i] = hiK[m];
    if (lat[i] < 0) { t = t + lat[i] / h; temp[i] = t; lat[i] = 0; } else if (lat[i] >= hiL[m]) { jsChange(i, 1); return; }
  } else if (loK[m] && (t < loK[m] || lat[i] < 0)) {
    lat[i] += h * (t - loK[m]); t = temp[i] = loK[m];
    if (lat[i] > 0) { t = t + lat[i] / h; temp[i] = t; lat[i] = 0; } else if (-lat[i] >= loL[m]) { jsChange(i, 0); return; }
  }
  if (rc[m]) {
    int d = (int)(rnd() * 8), a = x + DX[d], b = y + DY[d], q = inside(a, b) ? map[b * W + a] - 1 : -1;
    int w = picky[m] == 2 ? (y + 1 < H ? map[at + W] - 1 : -1) : q;
    if (t > above[m] && t < below_[m] && (!picky[m] || (w >= 0 && partner[m * 256 + mat[w]])) && jsReact(i, x, y, t, q)) return;
  }
  if (!mat[i]) return;
  if (k == SOLID) {
    int ac = cellAt(x, y);
    if (tough[m] && !I[CALM] && pressOn(ac) > tough[m] && rnd() < 0.3) { jsShatter(i, au[ac] * 0.4, av[ac] * 0.4); return; }
    if (buoyant[m]) { int q = y > 0 ? map[at - W] - 1 : -1; if (q >= 0 && kindAt(q) == LIQUID && densityAt(mat[q], temp[q], LIQUID) > densityAt(m, t, k) && rnd() < 0.3) trade(i, q); }
    return;
  }
  if (k == GAS) {
    gasCount[cellAt(x, y)]++;
    if (m == ID[ID_SMOKE] && !(life[i] = (life[i] ? life[i] : 120) - 1)) { jsGone(i); return; }
    if (inert[m] && life[i]) life[i]--;
    moveGas(i, k, x, y, t); return;
  }
  moveHeavy(i, k, m, x, y, t);
}

/** First half of a tick: where the walls are, and the air. */
API void stepAir() { if (I[TICK] % 6 == 0) { walls(); crowd(); } airStep(); }
/** Second half: every dot, in alternating order so that nothing drifts to one side. */
API void stepDots() {
  convection();
  if (I[TICK] & 1) { for (int i = 0; i < I[TOP]; i++) if (mat[i]) update(i); } else for (int i = I[TOP] - 1; i >= 0; i--) if (mat[i]) update(i);
}
API void rested() { for (int c = 0; c < CW * CHH; c++) if (wake[c]) wake[c]--; }
API void forget() { __builtin_memset(map, 0, sizeof map); __builtin_memset(mat, 0, sizeof mat); __builtin_memset(chg, 0, sizeof chg); __builtin_memset(solid, 0, sizeof solid); __builtin_memset(gasCount, 0, sizeof gasCount); __builtin_memset(gas, 0, sizeof gas); __builtin_memset(block, 0, sizeof block); __builtin_memset(shutR, 0, sizeof shutR); __builtin_memset(shutD, 0, sizeof shutD); __builtin_memset(wake, AWAKE, sizeof wake); __builtin_memset(stream, 0, sizeof stream); __builtin_memset(spin, 0, sizeof spin); uneven = false; }

// ---------------------------------------------------------------- the picture
// One number per pixel, which the graphics card (gpu.js) or paint.js turns into a color:
//   bits 0-7 material, 8-17 temperature / 8, 18-25 what matters for this material (life, pH, ...), 26-27 grain, 28-31 charge.
//   Flames hold the material that colors them in bits 8-15 and "white hot" in bit 17. Empty pixels hold the strength of an air streak.
enum { NORMAL, HEATMAP, AIRMAP };
enum { L_PLAIN = 1, L_FIRE, L_SPARK, L_LAMP, L_PLANT, L_PH, L_INERT };
/** Pressure for the tint, smoothed in time and over the neighbours. Its range follows the pressure, so a draft and a blast both show as soft zones. */
static void pressure(double quick, double slow) {
  for (int a = 0; a < N; a++) rawP[a] += ((block[a] ? 0 : ap[a] - MEAN) - rawP[a]) * quick;
  double sum = 0, big = 0;
  for (int y = 0, a = 0; y < AH; y++) for (int x = 0; x < AW; x++, a++) {
    double q = 0, w = 0;
    for (int b = y ? -1 : 0; b <= (y < AH - 1 ? 1 : 0); b++) for (int c = x ? -1 : 0; c <= (x < AW - 1 ? 1 : 0); c++) { int k = a + b * AW + c; if (block[k]) continue; double f = (c ? 1 : 2) * (b ? 1 : 2); q += rawP[k] * f; w += f; }
    double z = w ? q / w : 0; tint[a] = z; sum += z * z; big = maxd(big, absd(z));
  }
  D[1] = big;      // below 0.06 no tint shows
  span += (maxd(1, __builtin_sqrt(sum / N) * 1.6) - span) * slow;
  for (int a = 0; a < N; a++) tint[a] /= span;
}
static void streaks(double k60) {
  for (int k = 0; k < STREAKS; k++) {
    if (!age[k]) { sx[k] = roll() * W; sy[k] = roll() * H; if (sx[k] >= W || sy[k] >= H) continue; age[k] = 30 + roll() * 90; continue; }
    age[k] = maxd(0, age[k] - k60); int x = (int)sx[k], y = (int)sy[k], a = cellAt(x, y); double u = au[a], v = av[a], sp = __builtin_sqrt(u * u + v * v);
    if (sp < 0.06 || block[a]) continue;
    double f = mind(1, 0.35 + sp) * mind(1, age[k] / 20) * 0.34, n = mind(7, 2 + sp * 3);
    for (int s = 0; s < n; s++) { int X = (int)__builtin_floor(x - u / sp * s + 0.5), Y = (int)__builtin_floor(y - v / sp * s + 0.5); if (!inside(X, Y) || map[Y * W + X]) break; uint32_t &c = pic[Y * W + X], g = (uint32_t)(f * (1 - s / n) * 255); if (g > (c >> 8)) c = g << 8; }
    sx[k] += clampd(u * 1.6, 2) * k60; sy[k] += clampd(v * 1.6, 2) * k60;
    if (sx[k] < 0 || sy[k] < 0 || sx[k] >= W || sy[k] >= H || map[(int)sy[k] * W + (int)sx[k]]) age[k] = 0;
  }
}
API void picture(int view, double k60, double quick, double slow) {
  if (view == HEATMAP) {
    for (int c = 0; c < CAP; c++) { int i = map[c] - 1; double t = (i < 0 ? at_[cellAt(c % W, c / W)] : temp[i]) / 8; pic[c] = (i < 0 ? 0 : mat[i]) | (uint32_t)(t > 1023 ? 1023 : t) << 8; }
    return;
  }
  if (view == AIRMAP) {
    for (int c = 0; c < CAP; c++) { int i = map[c] - 1; pic[c] = i < 0 ? 0 : mat[i]; }
    for (int a = 0; a < N; a++) tint[a] = ap[a] - MEAN;
    for (int y = 6; y < H; y += 12) for (int x = 6; x < W; x += 12) {
      int a = cellAt(x, y); double u = au[a], v = av[a], sp = absd(u) + absd(v); if (sp <= 0.15) continue;
      double f = mind(5, sp * 3), q = __builtin_sqrt(u * u + v * v); for (int s = 0; s <= f; s++) { int X = (int)__builtin_floor(x + u / q * s + 0.5), Y = (int)__builtin_floor(y + v / q * s + 0.5); if (inside(X, Y)) pic[Y * W + X] |= 1u << 31; }
    }
    return;
  }
  for (int c = 0; c < CAP; c++) {
    int i = map[c] - 1; if (i < 0) { pic[c] = 0; continue; }
    int m = mat[i], l = life[i], extra = 0; uint32_t t = temp[i] >= 8184 ? 1023 : (uint32_t)(temp[i] / 8);
    switch (look[m]) {
      case L_FIRE: t = (aux[i] & 255) | (temp[i] > 2400 ? 512 : 0); extra = l > 255 ? 255 : l; break;
      case L_SPARK: extra = aux[i] == 2 ? 255 : l > 200 ? 200 : l; break;
      case L_PLANT: extra = !l && (i & 3) == 0; break;
      case L_PH: extra = aux[i] > 255 ? 255 : aux[i]; break;
      case L_LAMP: case L_INERT: extra = l > 0; break;
    }
    pic[c] = m | t << 8 | (uint32_t)extra << 18 | (uint32_t)grain[i] << 26 | (uint32_t)(chg[i] > 15 ? 15 : chg[i]) << 28;
  }
  pressure(quick, slow);
  if (!I[CALM]) streaks(k60);
}
API void init() { for (int i = 0; i < CAP; i++) grain[i] = (uint8_t)(roll() * 4); for (int c = 0; c < CW * CHH; c++) wake[c] = AWAKE; }

/** Where everything lives, in the order of LAYOUT in engine.js. */
static void *const PLACES[] = {
  map, px, py, vx, vy, temp, lat, fuel, mat, life, aux, ph, rest, dir, chg, am, ae, ao, ap, at_, au, av, gas, block, shutR, shutD, wake,
  meltK, boilK, density, liqDensity, molar, hc, sqrtCond, hiK, loK, hiL, loL, drag, slip, visc, tough, radHeat, swell, burnAt, kind, fixedKind, solidKind, rc, inert, buoyant, isElement, look, above, below_, picky, partner,
  I, D, ID, pic, tint};
API void *where(int k) { return PLACES[k]; }
