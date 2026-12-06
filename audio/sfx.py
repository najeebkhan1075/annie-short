# Every sound effect + ambience bed of the Annie Edson Taylor short as a cue list timed to the
# narration (timeline.py / words.json), rendered into one stereo SFX stem.
# Levels follow the user's standard mix: each EVENT has a "naive" level (LU relative
# to the voice stem, measured as the event's max momentary loudness) and is placed
# SFX_DB = -6 dB under it; ambience BEDS (integrated loudness) are not reduced.
# All sound is original: synthesized in numpy/scipy by sfx_gen.py / instruments.py.
import math
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal)
import instruments as I
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _cut(gen, dur, fin, fout):
    def g():
        x, a = gen()
        return fades(x, fin, fout), a
    return g


def _env(gen, dur, fin, fout):
    return _cut(gen, dur, fin, fout)


def _pad(x, dur):
    """pad (or trim) a mono clip to exactly dur seconds so `+` never broadcasts wrong"""
    n = ns(dur)
    x = np.asarray(x, float)
    if len(x) >= n:
        return x[:n]
    return np.pad(x, (0, n - len(x)))


def _street(dur, r):
    """Niagara bank day air: breeze + birds."""
    x = G.breeze(dur, r, 0.9, 0.15, 850) * 0.5  # breeze is already stereo
    x += pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.07, 0.5)
    x += pan(G.bird_chirps(dur, r, 0.25, "sparrow") * 0.05, -0.6)
    return x


def _burstbed(dur, r):
    """the plunge: deep rumble that swells, then settles."""
    n = ns(dur)
    t = np.arange(n) / SR
    rum = modal(dur, [(38, 1.0, 0.5), (55, 0.8, 0.4), (82, 0.5, 0.25)], r) * 1.0
    gro = G.creak(dur, r, 40, 90, G.CHAIN, [(0, 0), (0.5, 1), (1, 0.6)], 0.25, 0.05) * 0.5
    env = np.interp(t, [0, dur * 0.3, dur], [0.5, 1.0, 0.8])
    return st(rum) * env[None, :] + st(gro) * env[None, :]


def _horn(r, dur=1.8, midi=41):
    """a container ship's horn: low brass, slow attack, two notes a fifth apart"""
    y = I.brass(I.m2f(midi), dur, 0.75, r, "horn", scoop=-10)
    y += I.brass(I.m2f(midi + 7), dur, 0.45, r, "horn", scoop=-10) * 0.7
    return y


def _groan(r, dur=1.8):
    """wood/iron straining: creak + low modal strain"""
    y = G.creak(dur, r, 40, 90, G.CHAIN, [(0, 0), (0.5, 1), (1, 0.6)], 0.25, 0.05) * 0.9
    y = st(y) + st(modal(dur, [(55, 1.0, 0.35), (110, 0.5, 0.2)], r) * 0.7)
    return y


def _thud(r, big=1.0):
    """soft earth thud: low modal thump + dirt rustle"""
    y = modal(0.4, [(70, 1.0, 0.12), (140, 0.6, 0.07), (260, 0.3, 0.04)], r) * big
    y += bp(r.standard_normal(ns(0.4)), 500, 2500, 1) * np.exp(-tt(0.4) / 0.06) * 0.3 * big
    return y


def _crash(r):
    """the barrel lands: deep boom + big splash"""
    y = G.splash_big(r) * 0.9
    boom = modal(1.6, [(42, 1.0, 0.5), (84, 0.6, 0.32), (168, 0.3, 0.16)], r)
    y = np.pad(y, (0, max(0, ns(1.6) - len(y))))[: ns(1.6)] + boom
    y += G.whoosh(1.6, r, 0.5, 120, 800, 1.0, 0.4, 0.1)
    return y


def _murmur(dur, r, voices, early=False):
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        kind = r.uniform()
        base, scale = ((r.uniform(95, 140), r.uniform(0.95, 1.05)) if kind < 0.45 else
                       (r.uniform(175, 235), r.uniform(1.12, 1.2)) if kind < 0.85 else (r.uniform(260, 330), r.uniform(1.25, 1.35)))
        y = G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400)
        y = lp(y, r.uniform(2200, 3600), 1) * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.85, 0.85))
    if early:
        for k in range(4):
            h = G.hurrah(r, r.uniform(110, 230), r.uniform(1.0, 1.18))
            place(out, pan(lp(h, 3000, 1) * 0.5, r.uniform(-0.8, 0.8)), r.uniform(0.2, 1.6))
    return fades(out, 0.25, 0.8)


def _groans(r, parts):
    out = np.zeros((2, ns(0.9)))
    for tm, kd, g in parts:
        o = G.oof(r, kd, base=r.uniform(90, 125), scale=r.uniform(0.95, 1.05))
        place(out, pan(o * g, r.uniform(-0.6, 0.6)), tm)
    return out


def _honey(dur, r):
    """a kid tips a giant jar of honey: slow sticky pour + glugs"""
    x = G.water_bed(dur, r, close=1.2, slosh_rate=0.8) * 0.6
    x += st(G.bubbles(dur, r, 80, 200, 1800)) * 0.7
    return x


def cues():
    C = []
    R = rng(1901)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ------------------------------------------------ ambience beds (not reduced by the -6 dB event rule)
    add(Cue(0.0, "amb_falls", "the falls themselves: deep water roar under the whole story, louder at the plunge",
            _cut(lambda: (G.water_bed(T.TIP, rng(1), close=0.55, slosh_rate=0.35), 0.0), T.TIP, 0.4, 0.3), -27, "bed", send=0.0))
    add(Cue(T.TIP, "amb_plunge", "plunge bed: roar + rumble through the fall and the deadpan",
            _env(lambda: (_burstbed(T.RETURN - T.TIP + 2.0, rng(41))
                          + G.water_bed(T.RETURN - T.TIP + 2.0, rng(42), close=1.3, slosh_rate=0.5), 0.0),
                 T.RETURN - T.TIP + 2.0, 0.15, 0.8), -17, "bed", send=0.0))
    add(Cue(T.RETURN, "amb_bank", "quiet bank returns: breeze, faint birds, distant falls (deadpan-toy-callback)",
            _cut(lambda: (_street(T.DUR - T.RETURN, rng(52))
                          + G.water_bed(T.DUR - T.RETURN, rng(53), close=0.4, slosh_rate=0.3) * 0.7, 0.0),
                 T.DUR - T.RETURN, 0.5, 0.05), -29, "bed", send=0.0))

    # ------------------------------------------------ setting: watchers on the bank
    add(Cue(T.HOOK_END, "bank_murmur", "watchers on the upper bank: murmur of ~18 voices",
            lambda: (_murmur(7.5, rng(21), 18, early=False), 0.0), -10, lpf=3600, send=0.35))
    add(Cue(T.NOT0 if hasattr(T, "NOT0") else 12.137, "age_gasp", "a small crowd gasp on 'She was not.'",
            lambda: (_pad(G.whoa(rng(22)), 1.2) * 0.6, 0.0), -12, send=0.2))

    # ------------------------------------------------ barrel design + cat test
    add(Cue(T.DESIGN, "barrel_knocks", "oak staves and iron hoops: knocks on the barrel as it is described",
            lambda: (_pad(G.wood_crack(rng(23)), 1.4) * 0.5 + _pad(G.clink(rng(24), 1500, 0.2), 1.4) * 0.5, 0.0), -11, send=0.12))
    add(Cue(T.ANVIL, "anvil_clang", "the two-hundred-pound anvil: a deep iron clang",
            lambda: (G.clink(rng(25), 620, 0.9) * 0.9, 0.0), -8, p=0.2, send=0.2))
    add(Cue(T.CAT, "cat_meow", "the test cat: an unimpressed meow (vox glide)",
            lambda: (_pad(G.oof(rng(26), "ow", base=620, scale=2.3), 1.0), 0.0), -11, p=-0.2, send=0.15))
    add(Cue(T.CATOK, "cat_purr", "the cat survived: soft purr-like bubbles + a relieved murmur",
            lambda: (st(G.bubbles(1.8, rng(27), 90, 250, 1400)) * 0.5, 0.0), -13, send=0.1))

    # ------------------------------------------------ climb in, lid, bicycle pump
    add(Cue(T.CLIMB, "climb_in", "Annie climbs in: wood creaks, mattress rustle",
            lambda: (_groan(rng(28), 1.6) * 0.6, 0.0), -10, send=0.12))
    add(Cue(T.LID, "lid_screws", "the lid screwed down: ratchet rattle + wood thumps",
            lambda: (G.rattle(1.8, rng(29), density=26, heavy=True) * 0.6, 0.0), -9, send=0.15))
    add(Cue(T.PUMP - 0.7, "bicycle_pump", "bicycle pump compressing the air: rhythmic whooshes, then the cork",
            lambda: (G.whoosh(1.9, rng(30), 0.65, 500, 2600, 0.7, 0.2, 0.3)
                     + _pad(G.clink(rng(31), 900, 0.25), 1.9) * 0.4, 0.0), -9, p=0.25, send=0.12))

    # ------------------------------------------------ the plunge
    add(Cue(T.TIP, "brink_gasp", "the barrel tips over the brink: crowd gasp",
            lambda: (_pad(G.whoa(rng(32)), 1.6) * 0.85, 0.0), -7, send=0.2))
    add(Cue(T.FELL, "fall_whoosh", "falling a hundred and sixty-seven feet: rising whoosh",
            lambda: (G.whoosh(1.5, rng(33), 0.8, 250, 1800, 0.9, 0.15, 0.2), 0.0), -6, send=0.15))
    add(Cue(T.SPLASH, "splash_landing", "BIG SPLASH as the barrel lands in the mist: deep boom + spray",
            lambda: (_crash(rng(34)), 0.0), -3, send=0.15))

    # ------------------------------------------------ deadpan
    add(Cue(T.UNLUCKY + 0.2, "groans", "quiet groans from the bank on 'Unluckily...'",
            lambda: (_groans(rng(37), [(0.0, "ugh", 1.0), (0.15, "ow", 0.6)]), 0.0), -14, lpf=5000, send=0.2, group="groans"))
    add(Cue(T.LUCKILY + 1.2, "barrel_bob", "the sealed barrel bobbing: hollow wood knocks on water",
            lambda: (st(G.bubbles(2.2, rng(38), 50, 200, 1100)) * 0.6
                     + G.water_bed(2.2, rng(39), close=1.0, slosh_rate=0.9) * 0.5, 0.0), -11, send=0.1))

    # ------------------------------------------------ toy analogy
    add(Cue(T.TOY, "toy_rock", "the roly-poly toy rocking: wooden creaks, always coming back upright",
            lambda: (_groan(rng(40), 2.6) * 0.55, 0.0), -11, send=0.12))
    add(Cue(T.MATTRESS, "mattress_thud", "the mattress spread the landing out: a soft thud",
            lambda: (_thud(rng(42), 0.8), 0.0), -11, send=0.15))
    add(Cue(T.BRUISED, "emerge_cheer", "she came out bruised: cheers from the bank",
            lambda: (_murmur(2.2, rng(43), 14, early=True), 0.0), -9, lpf=3800, send=0.3))

    # ------------------------------------------------ consequence: the sign is hammered in
    for k, tm in enumerate([T.FIRST + 0.55, T.AGAIN + 0.85, T.AGAIN + 2.2]):
        add(Cue(tm, "sign_hammer", f"hammer blow {k + 1}/3 on the warning sign ('first' / 'no one' / 'again')",
                (lambda r=rr(): (G.hammer_hit(r, 1.0), 0.0)), -8, p=0.2, send=0.2, group="sign_hammer"))

    # ------------------------------------------------ callback: manager, detectives, the bill
    add(Cue(T.MANAGER, "cart_away", "the manager rolls the barrel away: cart rattle fading",
            lambda: (G.rattle(2.6, rng(44), density=22, heavy=True) * 0.55, 0.0), -10, p=-0.3, send=0.12))
    add(Cue(T.DETECTIVE, "detective_steps", "detectives hunting for it: brisk footsteps",
            lambda: (G.rattle(1.6, rng(45), density=14, heavy=False) * 0.45, 0.0), -12, p=0.3, send=0.1))
    add(Cue(T.CAREER, "evening_bank", "golden bank: warm breeze, birds, distant falls",
            lambda: (G.breeze(2.6, rng(46), 0.8, 0.15, 900) * 0.5
                     + pan(G.bird_chirps(2.6, rng(47), 0.4, "sparrow") * 0.07, 0.4), 0.0), -12, send=0.1))
    add(Cue(62.5, "final_chime", "soft triangle chime on the final chord",
            lambda: (G.clink(rng(48), 2600, 0.5) * 0.7, 0.0), -12, p=0.3, send=0.25))
    return C


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels)."""
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    field = make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, field)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
