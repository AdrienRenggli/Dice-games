# Dice Games

A lightweight, table-side scorekeeping web app for **5000** and **Yatzy** (including **Dry-tzy**), designed for quick, no-fuss use on phones and tablets with big touch targets, automatic light/dark mode, and local persistence.

## Games Included

### 5000 (`5000.html`)
A red-felt score counter for the classic push-your-luck dice game.
* **Quick scoring:** `+50`, `+100`, `+1000`, `-50` (mistake fix), and custom point entry.
* **Flexible settings:** Configurable target score (default `5,000`) and an optional **"Must land exactly"** rule.
* **Built-in rules (`?`):** Quick reference for house rules, including the 500-point opening minimum, Full House (`a × b × 100`), mandatory Hot Dice re-rolls, and instant win on five 1s.
* **Undo & move log:** Full undo history and a recent-moves feed.

### Yatzy (`yatzy.html`)
A green-felt score sheet following Carlit / Ravensburger 15-box rules with house-rule straights.
* **Two game modes:**
  * **Yatzy (Classic):** Up to 3 throws per turn; upper-section bonus of `25` at `63+` (3 of each).
  * **Dry-tzy:** 1 throw per turn; upper-section bonus of `25` at `42+` (2 of each).
* **Smart score picker:** Tap any cell to pick from valid dice combinations or cross it out (`0`).
* **Suspenseful finish:** Totals and the leader stay hidden until all 15 boxes are filled, followed by an animated last-to-first final reveal.
* **Hall of Fame & Shame:** A shared leaderboard for scores above `300` (Fame) and below `170` (Shame), synced via a Cloudflare Worker + D1 backend with offline caching.
* **Built-in rules (`?`):** Quick reference modal for both modes and scoring.

## Shared Features
* **Recent players:** Player names are remembered on the device (`localStorage`) and shared between 5000 and Yatzy for one-tap setup.
* **Zero build step:** Pure HTML, CSS, and vanilla JavaScript—just open or host statically.
* **Offline-friendly:** Game state is saved locally after every move.

## Project Structure

```text
.
├── index.html          # Game picker landing page
├── 5000.html           # 5000 score counter
├── yatzy.html          # Yatzy / Dry-tzy score sheet & Hall of Fame/Shame
├── missicon.jpg        # Favicon
├── andy.js / andy.mp3  # Player-name Easter egg
├── teamwork.js         # Player-name Easter egg
└── hall-api/           # Cloudflare Worker + D1 API for the shared Yatzy Hall
    ├── schema.sql      # D1 database schema
    ├── wrangler.jsonc  # Cloudflare Worker configuration
    └── src/
        └── index.js    # API endpoints (GET/POST/DELETE /entries)
```

## Running Locally

### Frontend
Since the frontend is static HTML/JS, you can serve the root directory with any local web server:

```bash
# Python
python3 -m http.server 8080

# or Node
npx serve .
```

Then open `http://localhost:8080` in your browser.

### Hall of Fame & Shame API (`hall-api/`)
The Yatzy Hall connects to a Cloudflare Worker backed by Cloudflare D1. To run or deploy your own instance:

```bash
cd hall-api
npx wrangler d1 execute <YOUR_DB_NAME> --file=./schema.sql
npx wrangler dev     # local development
npx wrangler deploy  # deploy to Cloudflare
```

If you deploy your own Worker, update the `API` constant in `yatzy.html` to point to your Worker URL.