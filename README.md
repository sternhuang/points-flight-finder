# Points Flight Finder

Search a flight and see how to book it with **Chase Ultimate Rewards**, **Capital One Miles**, or **Bilt Rewards** points.

Zero build step, zero npm dependencies — deploys directly to GitHub Pages.

## Local Development

Serve the folder with any static server (ES modules require HTTP, not `file://`):

```bash
npx serve .
# or
python -m http.server 8080
```

Run tests (Node 18+):

```bash
node --test test.mjs
```

## Push to GitHub & Host on GitHub Pages

1. Create a GitHub repo and push:
   ```bash
   gh repo create points-flight-finder --public --source=. --remote=origin --push
   ```
   *(Or create a repo on github.com, then run `git remote add origin <url>` and `git push -u origin main`.)*
2. Enable GitHub Pages:
   - Repo **Settings → Pages → Build and deployment → Source**: select **GitHub Actions**.
   - Every push to `main` automatically deploys via `.github/workflows/pages.yml`.
3. Add your friend as a collaborator:
   - Repo **Settings → Collaborators → Add people**.
   - Suggested workflow: branch per feature (`git checkout -b feat/your-change`), open a PR, review, merge to `main`.

## Project Structure

- `index.html` — Search UI and results layout
- `styles.css` — Styling
- `app.js` — DOM state and rendering
- `data.js` — Card transfer partner graph and sample flights
- `matcher.js` — Flight filtering, point math, cents-per-point, and booking steps
- `test.mjs` — Unit tests for `matcher.js`
- `.github/workflows/pages.yml` — GitHub Pages auto-deploy

## Next Steps

- Replace `SAMPLE_FLIGHTS` in `data.js` with live award availability (e.g. Seats.aero Partner API or a small serverless proxy so API keys stay off the client).
- Add date picker, passenger count, and transfer bonus multipliers.
