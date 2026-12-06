# Annie Edson Taylor picture/sound timeline. DUR is the measured voice.wav
# duration; every beat is anchored to words.json / sentences.json.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 63.187 s (measured)
TOTAL = int(round(DUR * FPS))            # 1896 frames
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 5.314, 2: 7.9, 3: 9.993, 4: 12.137, 5: 13.217,
        6: 18.868, 7: 20.909, 8: 23.158, 9: 25.77, 10: 30.226,
        11: 33.8, 12: 35.659, 13: 38.816, 14: 40.0, 15: 43.651,
        16: 45.458, 17: 47.265, 18: 49.618, 19: 52.516, 20: 55.154,
        21: 56.753, 22: 60.612, 23: 62.289}

# ---- anchors from the narration ----
HOOK_END = SENT[1]                       # 5.314 hook -> setting
SETTING_END = SENT[5]                    # 13.217 barrel design
NOT0 = SENT[4]
DESIGN = SENT[5]
ANVIL = 17.073
CAT = SENT[6]                            # 18.868 cat test
CATOK = SENT[7]                          # 20.909 cat survived
CLIMB = SENT[8]                          # 23.158 climbed in
LID = SENT[9]                            # 25.77 lid / pump / cork
PUMP = 28.171
TIP = SENT[10]                           # 30.226 barrel tipped over
TIPPED = 30.706
FELL = 32.255
SPLASH = 33.55
LUCKILY = SENT[11]                       # 33.8
UNLUCKY = SENT[12]                       # 35.659
WHY = SENT[13]                           # 38.816
TOY = SENT[14]                           # 40.0 roly-poly analogy
MATTRESS = SENT[15]
AIR = SENT[16]
BRUISED = SENT[17]
FIRST = SENT[18]                         # 49.618 consequence
AGAIN = SENT[19]                         # 52.516 no one ought...
FAME = SENT[20]                          # 55.154 callback
MANAGER = SENT[21]                       # 56.753
DETECTIVE = 59.356
POOR = 60.4
CAREER = SENT[22]                        # 60.612
BILL = SENT[23]                          # 62.289
END = DUR

# aliases used by music.py / mix.py (same contract as Molasses)
SAND = TIP                               # music dead stop: the barrel tips
FLAME = TIP
DROPOUT_START = TIP
RETURN = LUCKILY
CRASH = TIP
POOL = TOY                               # analogy section (mix REPORT "pool")
POP = TOY
BALLOON = TOY
WIDEN = FIRST
AFTER = FIRST
TIDE = FAME
FLEW = FAME
SAILON = CAREER
# sfx.py legacy names, re-pointed at Annie beats
LEAK = DESIGN
KID = CAT
WARM = CATOK
EXPAND = CLIMB
THIN = LID
RIVET = TIP
RIP = TIPPED
SNAP = TIP
SLOW = WHY
STORED = TOY
HONEY = TOY
GRAV = MATTRESS
STRONG = FIRST
STAND = AGAIN
CLEAN = MANAGER
SMELL = CAREER

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", 28.226, SAND),
    ("dropout", SAND, RETURN),
    ("return", RETURN, POOL),
    ("pool", POOL, WIDEN),
    ("consequence", WIDEN, TIDE),
    ("callback", TIDE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
