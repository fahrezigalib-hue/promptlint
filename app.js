/* PromptLint UI — wires logic.js to the page. No network calls. */
(function () {
  'use strict';
  var L = window.PromptLint;
  var $ = function (id) { return document.getElementById(id); };
  var ta = $('prompt'), original = '', diffOn = false;
  var HISTORY_KEY = 'promptlint-history-v1';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function scoreColor(score) {
    return score >= 80 ? 'var(--accent)' : score >= 55 ? 'var(--warn)' : 'var(--err)';
  }
  function verdict(r) {
    if (r.empty) return 'Paste a prompt to start linting.';
    if (r.score >= 90) return 'Excellent — ship it.';
    if (r.score >= 80) return 'Strong prompt, minor polish left.';
    if (r.score >= 70) return 'Workable, but the agent will guess at gaps.';
    if (r.score >= 55) return 'Risky — several gaps will cause drift.';
    return 'This prompt will misbehave. Fix the errors first.';
  }

  function render() {
    var text = ta.value, r = L.lintPrompt(text);
    $('stats').textContent = r.stats.words + ' words · ' + r.stats.chars +
      ' characters · ' + r.stats.lines + ' lines';
    $('score-num').textContent = r.empty ? '–' : r.score;
    $('score-grade').textContent = r.empty ? '' : 'grade ' + r.grade;
    $('score-ring').style.borderColor = r.empty ? 'var(--border)' : scoreColor(r.score);
    $('score-ring').setAttribute('aria-label',
      r.empty ? 'No score yet' : 'Score ' + r.score + ' out of 100, grade ' + r.grade);
    $('score-label').textContent = verdict(r);

    $('categories').innerHTML = L.CATEGORIES.map(function (cat) {
      var v = r.categories[cat];
      return '<div class="cat"><span>' + cat + '</span>' +
        '<div class="bar"><div class="fill" style="width:' + v + '%"></div></div>' +
        '<span class="val">' + v + '</span></div>';
    }).join('');

    var counts = { error: 0, warning: 0, info: 0 };
    r.findings.forEach(function (f) { counts[f.severity]++; });
    $('findings-count').textContent = r.empty ? '' :
      r.findings.length === 0 ? 'No findings. All 15 rules pass.' :
      r.findings.length + ' findings — ' + counts.error + ' errors, ' +
      counts.warning + ' warnings, ' + counts.info + ' info';

    $('findings').innerHTML = r.findings.map(function (f, i) {
      return '<li class="finding ' + f.severity + '">' +
        '<h4>' + esc(f.title) + ' <span class="sev ' + f.severity + '">' + f.severity + '</span>' +
        ' <span class="line-ref">line ' + f.line + '</span>' +
        ' <span class="cat-ref">' + esc(f.category) + ' · ' + esc(f.ruleId) + '</span></h4>' +
        '<p>' + esc(f.message) + '</p>' +
        '<p class="fix"><strong>Fix:</strong> ' + esc(f.fix) + '</p>' +
        (f.insert ? '<button type="button" data-fix="' + i + '">Apply fix</button>' : '') +
        '</li>';
    }).join('') || (r.empty ? '<li class="empty-note">Findings will appear here as you type.</li>' : '');

    Array.prototype.forEach.call(document.querySelectorAll('[data-fix]'), function (btn) {
      btn.addEventListener('click', function () {
        var f = L.lintPrompt(ta.value).findings[Number(btn.getAttribute('data-fix'))];
        if (!original) original = ta.value;
        ta.value = L.applyFix(ta.value, f);
        render(); saveHistory();
      });
    });
    if (diffOn) renderDiff();
  }

  function renderDiff() {
    var before = original || ta.value;
    var improved = L.applyAllFixes(ta.value);
    var rows = L.diffLines(before, improved).map(function (d) {
      var sign = d.type === 'add' ? '+ ' : d.type === 'del' ? '− ' : '  ';
      return '<div class="' + d.type + '">' + sign + esc(d.text || ' ') + '</div>';
    }).join('');
    $('diff').innerHTML = rows || '<div class="same">No changes.</div>';
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveHistory() {
    var text = ta.value.trim();
    if (text.length < 20) return;
    var items = loadHistory().filter(function (h) { return h.text !== text; });
    items.unshift({ text: text, score: L.lintPrompt(text).score, at: Date.now() });
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 8))); } catch (e) {}
    renderHistory();
  }
  function renderHistory() {
    var items = loadHistory();
    $('history-list').innerHTML = items.map(function (h, i) {
      return '<li><button type="button" data-hist="' + i + '">[' + h.score + '] ' +
        esc(h.text.slice(0, 90)) + '</button></li>';
    }).join('') || '<li class="hint">Nothing saved yet — linted prompts appear here.</li>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-hist]'), function (btn) {
      btn.addEventListener('click', function () {
        ta.value = loadHistory()[Number(btn.getAttribute('data-hist'))].text;
        original = ''; render();
      });
    });
  }

  ta.addEventListener('input', render);
  ta.addEventListener('change', saveHistory);
  document.querySelectorAll('[data-sample]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      ta.value = L.SAMPLES[btn.getAttribute('data-sample')];
      original = ta.value; render(); saveHistory();
    });
  });
  $('apply-all').addEventListener('click', function () {
    if (!original) original = ta.value;
    ta.value = L.applyAllFixes(ta.value);
    render(); saveHistory();
  });
  $('toggle-diff').addEventListener('click', function () {
    diffOn = !diffOn;
    this.setAttribute('aria-pressed', String(diffOn));
    $('diff-wrap').hidden = !diffOn;
    if (diffOn) renderDiff();
  });
  $('copy').addEventListener('click', function () {
    var improved = L.applyAllFixes(ta.value), btn = this;
    function done() { btn.textContent = 'Copied ✓'; setTimeout(function () { btn.textContent = 'Copy improved'; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(improved).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var t = document.createElement('textarea');
      t.value = improved; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      t.remove();
    }
  });
  $('download').addEventListener('click', function () {
    var blob = new Blob(['# Improved prompt\n\n' + L.applyAllFixes(ta.value) + '\n'],
      { type: 'text/markdown' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'promptlint-improved.md';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
  });
  $('clear').addEventListener('click', function () {
    ta.value = ''; original = ''; render(); ta.focus();
  });
  $('history-clear').addEventListener('click', function () {
    try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
    renderHistory();
  });

  /* Deep links for demos/screenshots: ?sample=bad|ok|great &view=diff|fixed */
  var params = new URLSearchParams(location.search);
  var sample = params.get('sample');
  if (sample && L.SAMPLES[sample]) { ta.value = L.SAMPLES[sample]; original = ta.value; }
  var view = params.get('view');
  if (view === 'fixed') { if (!original) original = ta.value; ta.value = L.applyAllFixes(ta.value); }
  if (view === 'diff' || view === 'fixed') {
    diffOn = true; $('diff-wrap').hidden = false;
    $('toggle-diff').setAttribute('aria-pressed', 'true');
  }
  render(); renderHistory();
})();
