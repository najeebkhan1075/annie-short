# Annie Edson Taylor — build notes

Queue story: Annie Edson Taylor, Niagara Falls barrel ride, 24 Oct 1901.
Built for GitHub rendering (GitHub freed up after Great Molasses Flood completed;
LOCKED no-idle rule — next story starts immediately). Blanket ALWAYS approval.
Full local render NOT run (by instruction). $0 spent. Other projects untouched
(Halifax/Kaggle, London Beer/Modal, Pisa/local).

## Verified numbers
- Script: 235 words, 24 sentences (SCRIPT.md, facts + sources at top;
  Wikipedia / Guinness / Britannica / Atlas Obscura, verified 2026-12-06).
- Voice: avocado_v2:vdc_3756, speed 135, English steady tone.
  voice/voice.wav 63.187 s (48 kHz mono), 3.72 words/s.
  voice/words.json: 235 words aligned (sentence-scale 0.8767, last word end 63.187 s).
- Total frames: 1896 at 30 fps (63.2 s). Composition AnnieShort, 1080x1920 base,
  scale 1.3333 -> 1440x2560 (2K). No captions/labels.
- Shots: 10 (shots.json; flash at frame 159).
  1 hook flash-forward plunge 0-159 | 2 setting/age joke 159-397 |
  3 barrel design + cat test 397-695 | 4 climb in/lid/pump/drift 695-907 |
  5 plunge snap 907-1014 | 6 deadpan bobbing/rescue 1014-1164 |
  7 roly-poly toy analogy (golden) 1164-1489 | 8 consequence + warning sign 1489-1655 |
  9 manager steals barrel (golden) 1655-1818 | 10 callback (golden) 1818-1896.
- Audio: audio/mix.wav exact voice length; integrated -14.0 LUFS (ffmpeg ebur128),
  true peak -1.2 dBTP, LRA 2.5 LU. Music +3 dB / SFX -6 dB per skill.
  Music dead stop at "tipped" (30.226 s), returns at "Luckily" (33.8 s).
  Stems + cue sheet in audio/ (cues.md). Section margins 9.5-15.3 dB.
- TypeScript: tsc --noEmit clean.
- Stills: every shot visually inspected at scale 0.5 (out/stills/, local only).
  Fixes applied after inspection: blue river texture (waterNear marks are on black),
  lighter falls curtain, smaller/fainter rainbow + foam, barrel scaled 1.7x in
  plunge shots and plunge path moved downstream of the curtain surface so the
  barrel reads against the falls, crowds moved behind subjects (no foreground
  blobs), toy barrel smaller + cameras back, cart smaller, consequence shot
  widened/compressed so Annie + barrel + cat + sign + officer share the frame.
- 5-frame 2K test PASS (out/test-2k/, local only): frames 120, 560, 960, 1330, 1560
  all exactly 1440x2560, non-blank (luma std 21.2 / 42.4 / 25.5 / 55.0 / 39.0),
  visually verified (hook plunge, cat on barrel, plunge, toy analogy, consequence).
  Local speed 97-154 s/frame (SwiftShader, 1.5 CPU) — GitHub runners ~12 s/frame
  per molasses/ever-given measurements, so expect roughly 30-50 min wall clock
  across 20 parallel ranges.

## World / cast
- Niagara geography compressed for readability: brink x=0, upper plateau/river
  y=34 m (real Horseshoe drop 51 m), bowed falls curtain 84 m wide with animated
  falling-streak texture, lower gorge river y=0, rainbow, mist, foam.
- Annie: long black dress + bonnet + grey hair (ANNIE outfit in toon.ts).
  New fxCat (orange tabby, nicked ear) and fxSignAnnie (text-free barrel-over-falls
  sign with red X) added to toon.ts. Final look values unchanged from template.
- Dynamic props: oak barrel (stave texture, iron hoops, separate lid), heart-shaped
  pillow, bicycle pump with animated handle, anvil + rolled mattress + straps,
  launch/rescue rowboats, hand cart, painted toy barrel with heavy base.
- Sound: original Bb march theme retimed to Annie anchors (same house style),
  snare roll into plunge dead stop, music-box toy analogy, swung callback;
  SFX incl. falls roar bed, cat meow/purr, pump/cork, splash, sign hammer x3,
  cart wheels, final chime.

## Render path (GitHub)
- Repo: https://github.com/najeebkhan1075/annie-short (public).
  Everything pushed EXCEPT .github/workflows (gh token lacks workflow scope).
- Workflow file for parent to add via GitHub web UI:
  ~/workspace/annie-workflow-render.yml
  Adapted from the proven molasses workflow: 20 ranges covering frames 0-1895
  continuously (16x95 + 4x94), ffmpeg install, frames-XX backup artifacts uploaded
  BEFORE encode, image2 encode with -framerate 30 before -i, absolute concat
  paths, numpy+pillow before QA, QA failure fails the job, final artifact
  annie-final containing annie-video.mp4. (Mux deliberately has no -shortest,
  which truncated endings on earlier projects.)
- Local fallback: run-chunks-frames.sh (50-frame chunks, verified-skip, 38 chunks)
  + remotion/scripts/render-frames.mjs (SwiftShader wrapper, per-frame JPEGs, resume).
- Parent: add workflow via browser, trigger a FRESH workflow run, assign watchman.
  Verify final artifact frame count = 1896 before delivery; repair from frames-XX
  backups if the stitch truncates (never re-render finished frames).
