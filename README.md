# DP-600 Study

Static flashcards and quizzes for the DP-600 learning paths. No build step.

## Add content
Create `data/modules/<module-id>.json` (ids are in `data/paths.json`). Copy `data/modules/_template.json` as a starting point.
A module with no file shows "Coming soon". Delete the SAMPLE content in `discover-onelake.json`.

## Deploy
1. Push to `main`.
2. One time only: repo Settings > Pages > Source: **GitHub Actions**.
Every later push to `main` redeploys automatically.

## Run locally
`python -m http.server` then open http://localhost:8000
