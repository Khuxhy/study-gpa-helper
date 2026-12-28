# StudyCalc / ZAPPER!

A **100% client-side, zero-memory** Gen-Z comic-book secret message translator hidden behind a working **StudyCalc** disguise.

## Features
- **Zero Memory:** No database, no backend, no `localStorage`, no cookies. Messages live only in RAM and auto-wipe after 30 seconds (or instantly on **PANIC → STUDY** / `Esc`).
- **StudyCalc Disguise:** Opens as a working study calculator. Type `777=` (or triple-tap the `StudyCalc` sticker) to flip into **ZAPPER!**.
- **4 Translation Modes (with Auto-Detect Decode):**
  1. **Zep-Zap (Fictional Language):** Alien Gibberish, Simlish/Goblin, and Gen-Z Brainrot dialects.
  2. **Emoji Salad:** Base256 emoji encoding that survives copy-paste across chat apps.
  3. **Boring Cover Text:** Turns secrets into mundane Study Notes, Groceries, or Corporate Jargon.
  4. **Ghost Text:** Invisible zero-width Unicode hidden inside normal text.
- **Dual-Key Decoy Mode:** Optionally attach a fake harmless message unlocked by a second decoy key.

## Local Preview
Because the browser `Web Crypto API` requires `localhost` or `https://`, run any local static server:
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080`.

## Free Hosting (\$0/month)
### Option 1: Cloudflare Pages (Recommended — supports private GitHub repos)
1. Push this repo to GitHub (private or public).
2. Log in to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Select your repo, leave build command empty, set output directory to `/`, and deploy.
4. You get a free HTTPS URL like `https://study-gpa-helper.pages.dev` with unlimited static bandwidth.

### Option 2: GitHub Pages (Public repos only on Free tier)
1. Push to a public GitHub repo.
2. Go to **Settings → Pages → Deploy from branch** (`main` / `/ (root)`).
