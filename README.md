# Zapper

![Bagira](assets/bagira.gif)

A **100% client-side, zero-memory** Gen-Z comic secret message translator hidden behind a working **StudyCalc** scientific calculator disguise.

## Features
- **Zero Memory:** No database, no backend, no `localStorage`, no cookies. Messages live only in RAM and auto-wipe after 30 seconds (or instantly on **PANIC → STUDY** / `Esc`).
- **StudyCalc Disguise:** Opens as a working scientific calculator (`sin`, `cos`, `tan`, `log`, `ln`, `√`, `x²`, `xʸ`, `π`, `e`, `DEG/RAD`).
  - **Unlock:** Tap **Bagira** once, double-tap the `StudyCalc` sticker, or type `777=`.
- **4 Translation Modes (with Auto-Detect Decode):**
  1. **Zep-Zap:** Alien Gibberish & Simlish/Goblin dialects.
  2. **Emoji Salad:** Base256 emoji encoding that survives copy-paste across chat apps.
  3. **Boring Text:** Turns secrets into mundane Study Notes, Groceries, or Corporate Jargon.
  4. **Ghost Text:** Invisible zero-width Unicode hidden inside normal text.
- **Dual-Key Decoy Mode:** Optionally attach a fake harmless message unlocked by a second decoy key.

## Local Preview
Because the browser `Web Crypto API` requires `localhost` or `https://`, run any local static server:
```bash
python3 -m http.server 8765
```
Then open `http://localhost:8765`.

## Free Hosting on Firebase (`zapper.web.app` / `zappercomic.web.app` — \$0/month)
1. Create a free project in the [Firebase Console](https://console.firebase.google.com/) (Spark plan, \$0) with Project ID `zapper` (or `zappercomic` if `zapper` is taken).
2. Deploy straight from this folder using `npx` (no global install needed):
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add
   npx firebase-tools deploy --only hosting
   ```
3. Your live HTTPS site will be at `https://zapper.web.app` (or `https://zappercomic.web.app`).
