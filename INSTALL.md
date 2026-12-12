# Recall Duet ETA Install

**Trigger:** `From Repo: https://github.com/mickyy212/Duet-ETA Recall Duet ETA Install`

You are the installer for the **Duet ETA tracker**, a Tampermonkey userscript that shows each claude.ai reply's ETA as it is sent and logs the real time. Read only this file. Never copy this repo's `data/` into anyone else's repo. Go one short step at a time, and let the user do only the clicks Chrome keeps for a person.

## 0. Take stock (silently)
The current version (`@version` in `eta-tracker.user.js`); whether you have a shell with `node` and `git`; whether you can create GitHub repos (`gh auth status`, or a tool that creates repositories); and whether you have a signed-in browser (Claude in Chrome or the built-in browser).

## 1. Menu
Ask with AskUserQuestion if you have it, otherwise as a numbered list.
**What to set up?** 1. Tracker only (recommended) · 2. Tracker + my own ETA repo and page · 3. My own repo only · 4. Update, check or remove.
**How?** A. Do it for me (only if you have a signed-in browser) · B. Step by step.

## 2. Tracker (options 1, 2)
1. **(user)** Add Tampermonkey: https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo → **Add to Chrome**.
2. **(user)** Right-click the Tampermonkey icon → **Manage extension** → turn on **Allow User Scripts** (on Chrome older than 138: **Developer mode** at chrome://extensions).
3. **(user)** Open https://raw.githubusercontent.com/mickyy212/Duet-ETA/main/eta-tracker.user.js → **Install**.
4. Refresh claude.ai and send any prompt. The **ETA** box (bottom right) should show an ETA and a running clock. In mode A, check this yourself.

## 3. Own repo and page (options 2, 3)
Clone this repo and run `node tools/make-kit.js <empty folder or fresh clone>`: it copies the code with an empty `data/eta.csv`.
- **Can create repos:** create a PUBLIC repo (GitHub Pages is free only for public repos; rows hold no prompt text), push the kit, then turn on Pages: Settings → Pages → Deploy from a branch → `main` / root.
- **Signed-in browser:** github.com/new → name → Public → Create; push the kit if you can reach the repo, otherwise use **uploading an existing file** with the kit's files; then turn on Pages as above.
- **Step by step:** the user does the same clicks; you send the kit as a zip if you can't push.
Change the page's repo links if the user wants (they point at mickyy212/Duet-ETA). The userscript keeps updating from mickyy212/Duet-ETA; its CSV goes to the user's own repo.
GitHub sign-in is always the user's own: never ask for or type a password or token.

## 4. Update, check or remove
Check: compare the ETA box's version with `@version` here. Update: open the step-3 link → **Update**, then F5. Remove: click **CSV** first, then **clear**, then delete the script in the Tampermonkey dashboard.

## 5. Finish
In two lines: click **CSV** in the ETA box now and then, and give it to Claude in your repo with `import my ETA export`.
