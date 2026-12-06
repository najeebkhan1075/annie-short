# Annie Edson Taylor - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,032,984 samples = 63.187 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.5 LU, max momentary -7.6 LUFS, max short-term -11.9 LUFS
- Stems: voice -13.6 LUFS, music -24.1 LUFS, sfx -32.0 LUFS (voice gain +6.56 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 5.74 dB, active (>0.1 dB) on 18.69 % of samples, >0.5 dB on 9.12 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.5 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.4 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-5.31 | -12.1 | -21.3 | -41.2 | -21.6 | 9.5 | 8.8 | 5.4 |
| setting | 5.31-13.22 | -13.7 | -24.2 | -30.5 | -23.3 | 9.6 | 8.2 | 2.9 |
| action | 28.23-30.23 | -15.2 | -26.9 | -39.7 | -26.7 | 11.5 | 11.7 | 4.8 |
| plunge (dropout) | 30.23-33.80 | -12.4 | -45.1 | -27.7 | -27.7 | 15.3 | 14.3 | 5.6 |
| return | 33.80-40.00 | -13.6 | -25.6 | -29.5 | -24.7 | 11.0 | 9.9 | 5.9 |
| pool | 40.00-49.62 | -13.9 | -25.4 | -35.3 | -25.1 | 11.1 | 11.2 | 5.3 |
| consequence | 49.62-55.15 | -13.5 | -24.0 | -32.5 | -23.8 | 10.3 | 10.1 | 5.1 |
| callback | 55.15-63.19 | -14.6 | -26.0 | -33.2 | -25.2 | 10.6 | 9.8 | 4.8 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, pool -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -9.5, setting -8.1, action -13.6, return -8.9, pool -8.6, consequence -7.9, callback -10.6, dropout -13.6.

Rides (music only, dB): 4.55-5.10 s -3.0, 29.30-30.10 s -4.0, 62.30-63.05 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 4.2-5.24 under 'on her birthday.' |
| 5.31 | 159 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 9.60 | 288 | full band: theme A3-A4 (cymbal) under the age joke |
| 13.50 | 405 | action: theme A5-A8 light then full under the barrel design and the cat test |
| 28.23 | 847 | action: snare roll crescendo into the dead stop |
| 30.23 | 907 | DEAD STOP as the barrel tips over the falls - music silent through the plunge |
| 33.80 | 1014 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes on 'Luckily, the barrel held together.' |
| 40.00 | 1200 | toy: music-box theme over the roly-poly barrel analogy |
| 49.70 | 1491 | consequence: march returns soft, 6 whistlers, theme A1-A2 |
| 55.30 | 1659 | callback: relaxed swung version, laid-back vibes melody, walking pizzicato bass, brushes |
| 62.55 | 1876 | final Bb chord on 'Annie got the bill', rings out to 63.19 |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.6 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_falls (bed, integrated) | the falls themselves: deep water roar under the whole story, louder at the plunge | -27 | -27.0 | -40.6 | +0.00 |
| 2 | 5.314 | 159.4 | bank_murmur | watchers on the upper bank: murmur of ~18 voices | -10 | -16.0 | -29.7 | +0.00 |
| 3 | 12.137 | 364.1 | age_gasp | a small crowd gasp on 'She was not.' | -12 | -18.0 | -31.6 | +0.00 |
| 4 | 13.217 | 396.5 | barrel_knocks | oak staves and iron hoops: knocks on the barrel as it is described | -11 | -17.0 | -30.6 | +0.00 |
| 5 | 17.073 | 512.2 | anvil_clang | the two-hundred-pound anvil: a deep iron clang | -8 | -14.0 | -27.6 | +0.20 |
| 6 | 18.868 | 566.0 | cat_meow | the test cat: an unimpressed meow (vox glide) | -11 | -17.0 | -30.6 | -0.20 |
| 7 | 20.909 | 627.3 | cat_purr | the cat survived: soft purr-like bubbles + a relieved murmur | -13 | -19.0 | -32.6 | +0.00 |
| 8 | 23.158 | 694.7 | climb_in | Annie climbs in: wood creaks, mattress rustle | -10 | -16.0 | -29.6 | +0.00 |
| 9 | 25.770 | 773.1 | lid_screws | the lid screwed down: ratchet rattle + wood thumps | -9 | -15.0 | -28.6 | +0.00 |
| 10 | 27.471 | 824.1 | bicycle_pump | bicycle pump compressing the air: rhythmic whooshes, then the cork | -9 | -15.0 | -28.6 | +0.25 |
| 11 | 30.226 | 906.8 | amb_plunge (bed, integrated) | plunge bed: roar + rumble through the fall and the deadpan | -17 | -17.0 | -30.6 | +0.00 |
| 12 | 30.226 | 906.8 | brink_gasp | the barrel tips over the brink: crowd gasp | -7 | -13.0 | -26.6 | +0.00 |
| 13 | 32.255 | 967.7 | fall_whoosh | falling a hundred and sixty-seven feet: rising whoosh | -6 | -12.0 | -25.6 | +0.00 |
| 14 | 33.550 | 1006.5 | splash_landing | BIG SPLASH as the barrel lands in the mist: deep boom + spray | -3 | -9.0 | -22.6 | +0.00 |
| 15 | 33.800 | 1014.0 | amb_bank (bed, integrated) | quiet bank returns: breeze, faint birds, distant falls (deadpan-toy-callback) | -29 | -29.0 | -42.6 | +0.00 |
| 16 | 35.000 | 1050.0 | barrel_bob | the sealed barrel bobbing: hollow wood knocks on water | -11 | -17.0 | -30.6 | +0.00 |
| 17 | 35.859 | 1075.8 | groans | quiet groans from the bank on 'Unluckily...' | -14 | -20.0 | -33.9 | +0.00 |
| 18 | 40.000 | 1200.0 | toy_rock | the roly-poly toy rocking: wooden creaks, always coming back upright | -11 | -17.0 | -30.6 | +0.00 |
| 19 | 43.651 | 1309.5 | mattress_thud | the mattress spread the landing out: a soft thud | -11 | -17.0 | -30.6 | +0.00 |
| 20 | 47.265 | 1418.0 | emerge_cheer | she came out bruised: cheers from the bank | -9 | -15.0 | -28.8 | +0.00 |
| 21 | 50.168 | 1505.0 | sign_hammer | hammer blow 1/3 on the warning sign ('first' / 'no one' / 'again') | -8 | -14.0 | -27.6 | +0.20 |
| 22 | 53.366 | 1601.0 | sign_hammer | hammer blow 2/3 on the warning sign ('first' / 'no one' / 'again') | -8 | -14.0 | -27.6 | +0.20 |
| 23 | 54.716 | 1641.5 | sign_hammer | hammer blow 3/3 on the warning sign ('first' / 'no one' / 'again') | -8 | -14.0 | -27.6 | +0.20 |
| 24 | 56.753 | 1702.6 | cart_away | the manager rolls the barrel away: cart rattle fading | -10 | -16.0 | -29.6 | -0.30 |
| 25 | 59.356 | 1780.7 | detective_steps | detectives hunting for it: brisk footsteps | -12 | -18.0 | -31.6 | +0.30 |
| 26 | 60.612 | 1818.4 | evening_bank | golden bank: warm breeze, birds, distant falls | -12 | -18.0 | -31.6 | +0.00 |
| 27 | 62.500 | 1875.0 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.6 | +0.30 |
