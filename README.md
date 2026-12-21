# Points Flights

Free personal workflow tool for comparing award flights across **Chase Ultimate Rewards**, **Capital One Miles**, and **Bilt Rewards** transfer partners — no paid APIs required.

## Two Ways to Use It

### 1. Web App (Zero Setup)
Open https://sternhuang.github.io/points-flight-finder/
- Enter your route, dates (round-trip or one-way), passengers, cabin, and cards **once**.
- Click **Open all in tabs** (or individual **Search ↗** links) to launch pre-filled award searches in your browser.
- Enter the cash fare from Google Flights + miles/taxes you see to compare **¢/pt** side-by-side.

### 2. Local Chrome Extension (Auto-Search + Scrape in Your Own Browser)
Runs locally in your browser using your existing airline logins — no passwords stored or sent anywhere.
1. Pull this repo: `git pull`
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Refresh the web app — the badge turns green (**Extension connected**). Clicking **Auto-search all partners** opens background tabs and fills the miles & taxes column automatically.

## Local Development

```bash
npx serve .
node --test test.mjs
```

## Project Structure
- `index.html`, `styles.css`, `app.js` — Material 3 dark Google Flights-style UI
- `data.js` — Credit card transfer partners, airport catalog, and airline award URL builders
- `matcher.js` — Airport autocomplete, URL generation, and ¢/pt math
- `test.mjs` — Unit tests (`node --test test.mjs`)
- `extension/` — Manifest V3 Chrome extension (`manifest.json`, `bridge.js`, `background.js`, `scraper.js`)
- `.github/workflows/pages.yml` — Auto-deploys web app to GitHub Pages on push to `main`
