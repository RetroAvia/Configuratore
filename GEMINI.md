# RetroAvia 2D/3D Configurator — Workspace Rules

> **Cos'è questo file**: Sandbox interattiva React/TypeScript per progettare in tempo reale 8 modelli Casio (F-91W, A158W, Matte, Crystal), 4 console Game Boy (GBA SP, GBC, GBA, GB Pocket — inclusa opzione Solo Scocca Personalizzata 45 €) e 4 Custodie 3D rigide Bambu Lab A1 (19,90 € stampa fino a 4 colori AMS / 14,90 € taglio-incisione SVG sul lato vuoto opposto alla scritta) con ispezione 3D e export render.

- **Production URL**: `https://configuratore-five.vercel.app/` (Vercel auto-deploy on `main`).
- **Models & Pricing**:
  - Classic Casio (`39,90 €` base / `49,90 €` w/ 3D Box): `casio-f91w`, `casio-a158w`.
  - Matte & Crystal Casio (`49,90 €` base, `+10 €` over classic): `casio-f91wb-1a`, `casio-f91wb-2a1`, `casio-f91wb-7a`, `casio-f91ws-2`, `casio-f91ws-4`, `casio-f91ws-7`.
  - Consoles (`gba-sp`, `gba-color`, `gba-advance`, `gb-pocket`): `solo-scocca-personalizzata` (`45 €`) + opzionali (`+5 €` pellicola/etichetta personalizzata, `+12 €` custodia/box 3D, `+5 €` cover trasparente), oppure console completa (`80 €` / `100 €` / `120 €`) con mod IPS/LED/Audio/Batteria e sconto `-50 €` console cliente. `gb-pocket` condivide il listino di `gba-color` con i suoi 6 colori (`grey`, `amber`, `clear`, `clear-red`, `clear-yellow`, `clear-blue`).
  - Custodie 3D Bambu Lab A1 (`case-gba-sp`, `case-gba-color`, `case-gba-advance`, `case-gb-pocket` — personalizzate sul lato vuoto opposto alla scritta): `19,90 €` in modalità `multicolor-4` (quantizzazione k-means++ client-side max 4 colori AMS + palette live) oppure `14,90 €` in modalità `incisione-svg` (upload `.svg` sanitizzato ed effetto 3D `incavo`/`rilievo`), più tinta dinamica PLA sul coperchio texturizzato PEI.
- **Technical Invariants**: Preserve sharp LCD digit overlays during user image upload/rotation and clean 3D inspection mode. Run `npm test` (vitest) + `npm run build` before `git -c http.sslBackend=openssl push origin main`.
- **No-Limits Improvement Mindset**: Do not settle for basic configurator interactions. Continuously push 2D/3D realism, studio lighting, tactile controls, export quality, and new watch/console customization ideas further on every update.
