// Annie Edson Taylor timeline — adapted from the Molasses story.ts camera grammar.
// Shot boundaries TIMED 2026-12-06 to voice/words.json (235 words, 63.187 s,
// 24 sentences, TTS speed 135, voice avocado_v2:vdc_3756, sentence
// re-synthesis method as Molasses): cuts land on sentence starts.
// TOTAL 1896 f = 63.187 s at 30 fps (rounded).
// Beats (sentence starts, s): hook 0-5.31, setting 5.31-13.22, barrel+cat
// 13.22-23.16, climb-in/lid/pump 23.16-30.23, plunge 30.23-33.80, deadpan
// 33.80-38.82, toy analogy 38.82-49.62, consequence 49.62-55.15, manager
// 55.15-60.61, callback 60.61-63.19.
// Boundaries (f): 159, 397, 695, 907, 1014, 1164, 1489, 1655, 1818.
// Every visual reaction lands 0-3 frames before its word (LEAD in cast.ts).
// Geography: the Horseshoe Falls brink is the plane x=0. Upper river and
// plateau at y=UP (34 m, compressed from the real 51 m so the 1.4 m barrel
// still reads), falls curtain at x~1 spanning z -42..42, lower gorge river
// at y=0 flowing +x. Annie's bank platform is on the upper south bank;
// rescue/sign/callback on the lower south bank; analogy lawn at PARK.
export const FPS = 30;
export const TOTAL = 1896;
export const D0 = 0.0; // lower gorge water / bank level (m)
export const UP = 34; // upper river + plateau level (m)
export const PARK: V3 = [90, D0, 78]; // analogy lawn
export const BOWL_AT: V3 = [90, D0, 78]; // roly-poly toy barrel spot
export const POOL_AT: V3 = [90, D0, 78];
export const JAR_AT: V3 = [90, D0, 78];
export const BANK: V3 = [-24, UP, -56]; // Annie on the upper south bank
export const BARREL_BANK: V3 = [-20, UP, -54]; // the barrel beside her
export const LOWER_BANK: V3 = [42, D0, -38]; // rescue / sign / callback bank
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- anchors (words.json sentence starts, seconds) ----------------
export const SETTING0 = 5.314, BROKE0 = 7.9, AGE0 = 9.993, NOT0 = 12.137;
export const DESIGN0 = 13.217, ANVIL0 = 17.073, CAT0 = 18.868, CATOK0 = 20.909;
export const CLIMB0 = 23.158, LID0 = 25.77, PUMP0 = 28.171;
export const TIP0 = 30.226, TIPPED0 = 30.706, FELL0 = 32.255, SPLASH0 = 33.55;
export const LUCKILY = 33.8, UNLUCKY = 35.659;
export const WHY0 = 38.816, TOY0 = 40.0, MATTRESS0 = 43.651, AIR0 = 45.458, BRUISED0 = 47.265;
export const FIRST0 = 49.618, AGAIN0 = 52.516;
export const FAME0 = 55.154, MANAGER0 = 56.753, DETECTIVE0 = 59.356, POOR0 = 60.4;
export const CAREER0 = 60.612, BILL0 = 62.289;
export const SNAP = TIP0; // kept contract name: the plunge sentence

/** barrel centre-line position + tilt for shot `id` at story time tau.
 *  lid: 0 = lid on/sealed, 1 = lid off leaning beside the barrel. */
export type BarrelPose = { pos: V3; rotZ: number; rotX: number; lid: number };
export const barrelPose = (id: number, tau: number): BarrelPose => {
  if (id === 1 || id === 5) {
    // the plunge: drift to the brink, tip over, fall 34 m into the mist
    const u = clamp01((tau - TIPPED0) / 2.85);
    const x = 1 + 17 * u; // stays downstream of the falls curtain surface
    const y = UP + 0.6 - (UP - 0.2) * Math.pow(u, 1.65);
    return { pos: [x, Math.max(0.8, y), 0], rotZ: -0.55 * Math.sin(u * Math.PI) - 0.15 * u, rotX: 0.18 * Math.sin(u * 9), lid: 0 };
  }
  if (id === 2 || id === 3) return { pos: [...BARREL_BANK] as V3, rotZ: 0, rotX: 0, lid: 1 };
  if (id === 4) {
    // in the rowboat, then set adrift: drifts from the bank toward the brink
    const u = smooth((tau - LID0) / 4.4);
    const x = -31 + 23 * u, z = -26 + 24 * u;
    return { pos: [x, UP + 0.55 + 0.12 * Math.sin(tau * 2.1), z], rotZ: 0.05 * Math.sin(tau * 1.7), rotX: 0.04 * Math.sin(tau * 2.3), lid: 1 - smooth((tau - LID0) / 0.8) };
  }
  if (id === 6) {
    // bobbing in the lower river, rescuers rowing in
    const x = 17 + (tau - LUCKILY) * 1.35;
    return { pos: [x, 0.55 + 0.16 * Math.sin(tau * 2.4), 4], rotZ: 0.10 * Math.sin(tau * 1.9), rotX: 0.07 * Math.sin(tau * 2.6), lid: 0 };
  }
  if (id === 8) return { pos: [39.5, D0, -38], rotZ: 0, rotX: 0, lid: 1 };
  if (id === 9) {
    // the manager rolls the barrel away on a hand cart
    const u = smooth((tau - MANAGER0) / 3.6);
    return { pos: [38 + 17 * u, D0 + 0.55, -38 + 2.5 * u], rotZ: 0.04 * Math.sin(tau * 7), rotX: 0, lid: 0 };
  }
  if (id === 10) return { pos: [40, D0, -40], rotZ: 0, rotX: 0, lid: 1 };
  return { pos: [...BARREL_BANK] as V3, rotZ: 0, rotX: 0, lid: 1 }; // shot 7: toy barrel is a separate prop
};
/** roly-poly toy rocking angle (shot 7): pushed hard, always comes back upright */
export const toyRock = (tau: number) => 0.62 * Math.sin((tau - TOY0) * 2.6) * Math.exp(-Math.max(0, tau - TOY0) * 0.06);
export const fireAt = (tau: number) => smooth((tau - SPLASH0) / 0.4); // splash burst contract
export const leakAt = (_tau: number) => 0;
export const stickyAt = (_tau: number) => 0;
export const honeyAt = (tau: number) => smooth((tau - TOY0) / 4);
export type WavePose = { frontX: number; h: number; burst: number };
export const waveAt = (tau: number): WavePose => ({ frontX: barrelPose(5, tau).pos[0], h: barrelPose(5, tau).pos[1], burst: fireAt(tau) });
export const waveFrontX = (tau: number) => barrelPose(5, tau).pos[0];
export const waveH = (tau: number) => barrelPose(5, tau).pos[1];
export const frontAt = (tau: number): V3 => barrelPose(5, tau).pos;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "bank" | "watchers" | "rescuers" | "tourists" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 159, light: "day", crowd: "watchers", tau: (t) => 30.15 + t * 0.55 }, // hook: flash-forward, barrel over the falls
  { id: 2, a: 159, b: 397, light: "day", crowd: "bank", tau: (t) => t },                  // setting: Annie, widowed and broke, age joke
  { id: 3, a: 397, b: 695, light: "day", crowd: "bank", tau: (t) => t },                  // barrel design + the cat test
  { id: 4, a: 695, b: 907, light: "day", crowd: "rescuers", tau: (t) => t },              // climb in, lid, bicycle pump, drift
  { id: 5, a: 907, b: 1014, light: "day", crowd: "watchers", tau: (t) => t },             // snap: over the Horseshoe Falls
  { id: 6, a: 1014, b: 1164, light: "day", crowd: "rescuers", tau: (t) => t },            // deadpan: bobbing below, knocked to pieces
  { id: 7, a: 1164, b: 1489, light: "golden", crowd: "none", tau: (t) => t },             // roly-poly toy analogy
  { id: 8, a: 1489, b: 1655, light: "day", crowd: "tourists", tau: (t) => t },            // consequence: first ever, the warning sign
  { id: 9, a: 1655, b: 1818, light: "golden", crowd: "tourists", tau: (t) => t },         // manager runs off with the barrel
  { id: 10, a: 1818, b: TOTAL, light: "golden", crowd: "tourists", tau: (t) => t },       // callback: barrel got the career
];
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 2: 8, 7: 8, 8: 8, 9: 8, 10: 8 };
export const FLASH_AT = 159;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export type BridgeState = WavePose & { sunk: boolean };
export const bridgeState = (id: number, t: number): BridgeState => {
  const tau = SHOTS[id - 1].tau(t);
  return { ...waveAt(tau), sunk: false };
};
export const vasaState = bridgeState;

// ---------------- camera ----------------
// Same grammar as the bridge template: smootherstep glides 18-40 f, cuts on big
// jumps, holds creep (push-in 0.15-0.35 %/f, ~0.6 %/f punch), rolls 4-4.6 deg,
// impact kicks decaying over 7 f.
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const BP = (id: number, f: number) => barrelPose(id, SHOTS[id - 1].tau(T(f))).pos;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// shot 1 (hook, flash-forward plunge): wide on the falls, barrel tipping over the brink.
const S1a = (f: number) => dolly([104, 34, -118], [0, 15, 0], pushK(f, 0, 0.0025), { fov: 48 });
const S1b = (f: number) => { const p = BP(1, f); return dolly([p[0] + 20, p[1] + 5, -27], [p[0], p[1], 0], pushK(f, 60, 0.001), { fov: 46, roll: -0.04 }); };
// shot 2 (setting): Annie + barrel on the upper bank, falls behind, then closer for the age joke.
const S2a = (f: number) => dolly([-46, UP + 7, -88], [-14, UP + 1, -46], pushK(f, 159, 0.002), { fov: 44 });
const S2b = (f: number) => dolly([-33, UP + 2.6, -68], [-22, UP + 1.1, -54], pushK(f, 270, 0.002, 0.005, 30), { fov: 42, roll: 0.035 });
// shot 3 (barrel + cat): close on the barrel, anvil/mattress beside it, cat on top.
const S3a = (f: number) => dolly([-28.5, UP + 2.2, -64], [-20, UP + 0.9, -54], pushK(f, 397, 0.0022), { fov: 42 });
const S3b = (f: number) => dolly([-25.5, UP + 1.9, -61.5], [-20, UP + 1.15, -54], pushK(f, 560, 0.0018, 0.005, 28), { fov: 40, roll: -0.035 });
// shot 4 (climb in / lid / pump / drift): tracking the rowboat on the upper river.
const S4a = (f: number) => { const p = BP(4, f); return dolly([p[0] - 13, UP + 5.5, p[2] - 19], [p[0], UP + 1.2, p[2]], pushK(f, 695, 0.0015), { fov: 42 }); };
const S4b = (f: number) => { const p = BP(4, f); return dolly([p[0] - 9, UP + 3.6, p[2] - 14], [p[0], UP + 1.1, p[2]], pushK(f, 800, 0.0015, 0.004, 26), { fov: 42, roll: 0.04 }); };
// shot 5 (snap plunge): falls wide, then tracking the barrel down.
const S5a = (f: number) => dolly([108, 36, -122], [0, 15, 0], pushK(f, 907, 0.002), { fov: 48 });
const S5b = (f: number) => { const p = BP(5, f); return dolly([p[0] + 21, p[1] + 5.5, -29], [p[0], p[1], 0], pushK(f, 945, 0.0012), { fov: 46, roll: -0.04 }); };
// shot 6 (deadpan): barrel bobbing in the lower river, rescue boat rowing in.
const S6a = (f: number) => dolly([46, 7, -36], [20, 1.2, 4], pushK(f, 1014, 0.0022), { fov: 44 });
const S6b = (f: number) => { const p = BP(6, f); return dolly([p[0] + 9.5, 2.9, -11], [p[0], 1.1, 4], pushK(f, 1080, 0.002), { fov: 42, roll: 0.035 }); };
// shot 7 (toy analogy): park lawn, kid pushes the giant roly-poly barrel toy.
const S7a = (f: number) => dolly([PARK[0] - 4.2, D0 + 2.3, PARK[2] - 10.5], [PARK[0] + 0.2, D0 + 1.0, PARK[2]], pushK(f, 1164, 0.0012), { fov: 40 });
const S7b = (f: number) => dolly([PARK[0] + 4.6, D0 + 2.4, PARK[2] - 9.5], [PARK[0] + 0.1, D0 + 1.0, PARK[2]], pushK(f, 1330, 0.0015), { fov: 42, roll: -0.03 });
// shot 8 (consequence): Annie beside the barrel + warning sign on the lower bank.
const S8a = (f: number) => dolly([41.8, D0 + 2.7, -54], [41.8, D0 + 1.1, -37.5], pushK(f, 1489, 0.0016), { fov: 46 });
const S8b = (f: number) => zoom([42.2, D0 + 1.9, -46.5], [44.2, D0 + 1.35, -37.5], 42, pushK(f, 1575, 0.0022, 0.004, 24));
// shot 9 (manager steals the barrel): golden bank, cart rolling away.
const S9a = (f: number) => dolly([34, D0 + 2.6, -50], [44, D0 + 1.1, -37], pushK(f, 1655, 0.0018), { fov: 44 });
const S9b = (f: number) => { const p = BP(9, f); return dolly([p[0] - 7, D0 + 2.4, -49], [p[0] + 1, D0 + 1.1, -37], pushK(f, 1730, 0.0015), { fov: 42, roll: 0.035 }); };
// shot 10 (callback, golden): falls wide, then Annie + replica barrel + cat.
const S10a = (f: number) => zoom([104, 32, -118], [6, 15, -6], 46, pushK(f, 1818, 0.0016));
const S10b = (f: number) => dolly([35.5, D0 + 2.3, -49.5], [41.5, D0 + 1.15, -40], pushK(f, 1852, 0.0022), { fov: 42 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 60, dur: 30, s: S1b }],
  2: [{ f: 159, s: S2a }, { f: 270, dur: 24, s: S2b }],
  3: [{ f: 397, s: S3a }, { f: 560, dur: 28, s: S3b }],
  4: [{ f: 695, s: S4a }, { f: 800, dur: 24, s: S4b }],
  5: [{ f: 907, s: S5a }, { f: 945, dur: 18, s: S5b }],
  6: [{ f: 1014, s: S6a }, { f: 1080, dur: 22, s: S6b }],
  7: [{ f: 1164, s: S7a }, { f: 1330, dur: 28, s: S7b }],
  8: [{ f: 1489, s: S8a }, { f: 1575, cut: true, s: S8b }],
  9: [{ f: 1655, s: S9a }, { f: 1730, dur: 22, s: S9b }],
  10: [{ f: 1818, s: S10a }, { f: 1852, cut: true, s: S10b }],
};
void rolled;

// impact kicks: barrel tips over the brink + splash landing; flip sign every
// frame, decay over 7 f. Story seconds from words.json.
const KICKS: [number, number][] = [[TIPPED0, 0.7], [SPLASH0, 1.2]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground framing ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const barrelFocus = (id: number) => (f: number): V3 => { const p = BP(id, f); return [p[0], p[1] + 0.8, p[2]]; };
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: barrelFocus(1) },
  { f: 159, cInf: 0 }, // setting wide, kept sharp
  { f: 270, dur: 24, cInf: 12, focus: () => [BANK[0], UP + 1.2, BANK[2]] }, // Annie age joke CU
  { f: 397, cInf: 12, focus: () => [BARREL_BANK[0], UP + 1.0, BARREL_BANK[2]] }, // barrel + cat CU
  { f: 695, cInf: 10, focus: barrelFocus(4) }, // boat / lid / pump
  { f: 907, cInf: 0 }, // plunge wide, kept sharp
  { f: 1014, cInf: 12, focus: barrelFocus(6) }, // bobbing barrel deadpan
  { f: 1164, cInf: 7 }, // toy analogy: focus = look
  { f: 1489, cInf: 10, focus: () => [41.5, D0 + 1.2, -38] }, // Annie + barrel
  { f: 1575, cInf: 12, focus: () => [44.2, D0 + 1.35, -37.5] }, // warning sign
  { f: 1655, cInf: 10, focus: barrelFocus(9) }, // manager + cart
  { f: 1818, cInf: 0 }, // callback wide, kept sharp
  { f: 1852, cInf: 10, focus: () => [41.5, D0 + 1.2, -40] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 1164, b: 1330, kit: "flower_redA", pos: [PARK[0] - 3.6, D0, PARK[2] - 5.2], s: 0.55, yaw: 0.6 },
];
