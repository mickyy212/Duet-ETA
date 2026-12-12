// Build a blank copy of this repo for someone else: same code, no rows.
//   node tools/make-kit.js <empty folder or fresh clone>
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.resolve(process.argv[2] || '');
if (!process.argv[2]) { console.error('usage: node tools/make-kit.js <folder>'); process.exit(1); }
if (fs.existsSync(OUT) && fs.readdirSync(OUT).filter(f => f !== '.git').length) { console.error(`refused: ${OUT} already has files`); process.exit(1); }
const copy = rel => { const d = path.join(OUT, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(ROOT, rel), d); };
['eta-model.js', 'eta-tracker.user.js', 'index.html', 'README.md', 'CLAUDE.md', 'INSTALL.md', '.gitignore',
 'tools/import.js', 'tools/fit.js', 'tools/sync.js', 'tools/make-kit.js'].forEach(copy);
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'data', 'eta.csv'), fs.readFileSync(path.join(ROOT, 'data', 'eta.csv'), 'utf8').split('\n')[0] + '\n');
console.log(`blank kit written to ${OUT}. The userscript still updates from mickyy212/Duet-ETA; data stays in the new repo.`);
