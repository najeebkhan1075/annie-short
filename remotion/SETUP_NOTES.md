# Annie Edson Taylor — setup notes

See ../NOTES.md for the full build record (numbers, shots, audio, test results,
GitHub render path). Composition: AnnieShort, 1896 frames, 30 fps, 1080x1920 base,
scale 1.3333 for 1440x2560 (2K). Render scripts in scripts/ (render-frames.mjs with
SwiftShader wrapper, per-frame JPEGs, resume). Workflow for GitHub Actions lives
outside the repo at ~/workspace/annie-workflow-render.yml (gh token lacks workflow
scope; parent adds it via the GitHub web UI and triggers a fresh run).
