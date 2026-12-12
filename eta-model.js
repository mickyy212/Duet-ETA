// Duet ETA model: predicts how long a claude.ai reply takes (seconds), before the prompt is sent.
// One source for the userscript (copied in by tools/sync.js), tools/fit.js (node) and index.html (browser).
// Method: each prompt gets a KIND from fixed keywords. The ETA for a kind starts from a prior (measured on
// Duet's logged turns) and moves toward this user's own past turns of that kind as they pile up
// (shrinkage on the log scale: weight n/(n+K)). The range is the 20th–80th percentile, blended the same way.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EtaModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MODEL_V = '1';
  const K = 4;  // own turns needed before they outweigh the prior
  // Priors, seconds: [median, 20th pct, 80th pct]. From Duet's logger + calibration units (2026-12-11/12).
  const PRIORS = {
    film:  [540, 300, 900],   // whole animation / video build
    build: [150, 60, 450],    // make/build an artifact, page, doc, deck
    web:   [45, 20, 120],     // search / look up / latest
    repo:  [35, 15, 100],     // clone, read handoff, commit, push
    code:  [20, 8, 60],
    files: [30, 10, 90],      // files attached, little or no text
    long:  [25, 8, 70],       // long prompt (60+ words), none of the above
    short: [7, 3, 20],        // everything else
  };
  const KINDS = Object.keys(PRIORS);
  // Plain names for people (page and box)
  const NAMES = { film: 'Animation or video', build: 'Making something', web: 'Web search', repo: 'Working in a code project',
    code: 'Code', files: 'Files with little text', long: 'Long prompt', short: 'Short question' };
  const VERBS = {
    build: /\b(build|make|create|draw|design|generate|write)\b/i, film: /\b(animation|animate|film|video|motion)\b/i,
    artifact: /\b(artifact|page|site|dashboard|deck|slides|doc)\b/i, web: /\b(search|look up|latest|news|price|find out)\b/i,
    code: /\b(code|script|function|bug|fix|debug|refactor)\b/i, repo: /\b(repo|handoff|commit|push|branch|github)\b/i,
    resume: /\b(resume|continue|where we left|pick up)\b/i, explain: /\b(explain|why|how does|what is)\b/i,
    edit: /\b(edit|change|update|rename|tweak)\b/i, recall: /\b(show|pull up|recall|find)\b.*\b(my|the)\b/i,
  };
  function features(text, attachments) {
    text = text || '';
    return {
      prompt_chars: text.length, prompt_words: text.split(/\s+/).filter(Boolean).length,
      verbs: Object.keys(VERBS).filter(k => VERBS[k].test(text)).join(' '),
      has_url: /https?:\/\//.test(text) ? 1 : 0, question: /\?\s*$/.test(text.trim()) ? 1 : 0,
      attachments: +attachments || 0,
    };
  }
  function kind(f) {
    const v = (f.verbs || '').split(' ');
    const has = k => v.includes(k);
    if (has('film') && (has('build') || has('artifact'))) return 'film';
    if (has('build') && (has('artifact') || +f.prompt_words >= 8)) return 'build';
    if (has('web')) return 'web';
    if (has('repo') || has('resume')) return 'repo';
    if (has('code')) return 'code';
    if (+f.attachments > 0 && +f.prompt_words < 8) return 'files';
    if (+f.prompt_words >= 60) return 'long';
    return 'short';
  }
  const pct = (s, p) => { if (!s.length) return null; const i = (s.length - 1) * p, a = Math.floor(i), b = Math.ceil(i); return s[a] + (s[b] - s[a]) * (i - a); };
  const usable = r => r && +r.secs > 0 && !/\bcut=1\b/.test(r.tags || '');
  // rows: past rows (objects with kind, secs, tags). Returns {eta, lo, hi, kind, n}.
  function predict(f, rows) {
    const k = f.kind || kind(f);
    const own = (rows || []).filter(r => usable(r) && (r.kind || kind(r)) === k).map(r => Math.log(+r.secs)).sort((a, b) => a - b);
    const n = own.length, w = n / (n + K), P = PRIORS[k].map(Math.log);
    const mix = (prior, p) => n ? Math.exp((1 - w) * prior + w * pct(own, p)) : Math.exp(prior);
    let eta = mix(P[0], 0.5), lo = mix(P[1], 0.2), hi = mix(P[2], 0.8);
    lo = Math.min(lo, eta * 0.8); hi = Math.max(hi, eta * 1.25);  // never a zero-width range
    return { eta: Math.round(eta), lo: Math.round(lo), hi: Math.round(hi), kind: k, n };
  }
  // Claude often states an ETA in its reply ("ETA ~3 min", "ETA: 2–4 minutes"). Returns seconds (midpoint) or ''.
  function statedEta(text) {
    const m = /\bETA\b[^0-9\n]{0,24}(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(s|secs?|seconds?|m|mins?|minutes?)\b/i.exec(text || '');
    if (!m) return '';
    const a = +m[1], b = m[2] ? +m[2] : a, unit = /^m/i.test(m[3]) ? 60 : 1;
    return Math.round((a + b) / 2 * unit);
  }
  // Score rows as logged live (eta_lo/eta_hi were fixed at send time).
  function score(rows) {
    const u = (rows || []).filter(r => usable(r) && r.eta_s !== '' && r.eta_s != null);
    const inr = u.filter(r => +r.secs >= +r.eta_lo && +r.secs <= +r.eta_hi).length;
    const errs = u.map(r => Math.abs(+r.secs - +r.eta_s)).sort((a, b) => a - b);
    const ratio = u.map(r => Math.abs(Math.log(+r.secs / Math.max(1, +r.eta_s)))).sort((a, b) => a - b);
    return { n: u.length, in_range: u.length ? inr / u.length : null, median_err_s: pct(errs, 0.5),
      median_factor: ratio.length ? Math.exp(pct(ratio, 0.5)) : null };
  }
  return { MODEL_V, PRIORS, KINDS, NAMES, VERBS, features, kind, predict, statedEta, score, usable };
});
