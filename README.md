# Duet ETA

How long will a claude.ai reply take? A Tampermonkey script guesses each reply's time (ETA) the moment you send it, shows a running clock, then logs the real time. No Claude steps, no usage, no prompt text kept.

**Live page:** https://mickyy212.github.io/Duet-ETA/ (reads `data/eta.csv` live)
Sister project: the [Duet usage logger](https://github.com/mickyy212/Duet-) (cost as % of the 5-hour limit). Both run side by side: the ETA box sits just above the Usage box.

## Install
The installer is separate from the tracker: [INSTALL.md](INSTALL.md), with a menu (box only, box + your own repo and page, repo only, update/remove) and it ends with your page's github.io link. Tell any Claude session: `From Repo: https://github.com/mickyy212/Duet-ETA Recall Duet ETA Install` ([INSTALL.md](INSTALL.md)). By hand:
1. Add Tampermonkey to Chrome, then right-click its icon → **Manage extension** → turn on **Allow User Scripts** (Chrome 138+).
2. Open [eta-tracker.user.js](https://raw.githubusercontent.com/mickyy212/Duet-ETA/main/eta-tracker.user.js) → **Install**. It updates itself.
3. Refresh claude.ai. The **ETA** box shows the ETA, its range, the prompt kind and a running clock; after the reply, the real time vs the ETA.

## How the ETA works
- Each prompt gets a **kind** from fixed keywords: film, build, web, repo, code, files, long, short.
- Each kind starts from a prior measured on Duet's logged turns (`PRIORS` in [eta-model.js](eta-model.js)): short ~7 s, code ~20 s, repo ~35 s, web ~45 s, build ~2.5 min, film ~9 min.
- Your own turns of that kind pull the ETA toward your real times (log-scale blend, weight n/(n+4)). The range is the 20th–80th percentile, blended the same way.
- If Claude's reply states an ETA ("ETA ~3 min"), that is logged too (`stated_eta_s`), so Claude's own guesses get scored as well.

## Import reminder (v0.2.0)
The ETA box shows `N since export` and an amber **Import due** line after 25 replies since the last **CSV**, or 5+ replies once a day has passed (**later** hides it for 6 h). Importing is the only step that uses Claude usage, so it only asks when worth it.

## Adding data
Click **CSV** in the ETA box, give the file to Claude in this repo and say `import my ETA export`. Claude runs `node tools/import.js <file>` (refuses any free text) and `node tools/fit.js`, then pushes; the page updates on its own.

## Files
- `eta-tracker.user.js`: the userscript. Its model block is copied from `eta-model.js` by `node tools/sync.js`.
- `eta-model.js`: kinds, priors, prediction, scoring (used by the script, the page and tools/fit.js).
- `data/eta.csv`: one row per reply (numbers, ids and fixed keywords only). `data/eta-fit.json`: the latest score.
- `tools/`: import.js, fit.js, sync.js, make-kit.js (blank copy for someone else).

Columns: `eta_s`/`eta_lo`/`eta_hi` = the ETA and range at send; `secs` = send → reply finished; `first_s` = send → reply started; `in_range`, `err_s` (real − ETA); `steps` = tool calls + 1; `ctx_k` = chat size in k tokens (est.); tags `cut=1` (another prompt was sent before this reply ended: not scored), `files_only=1`, `nostream=1`.
