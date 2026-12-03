(function () {
  var P = 'sc:';
  function get(k, d) { try { var v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(text, cls, fn) { var b = el('button', 'sx2-btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  var SUBJ = [['english', 'الإنجليزي'], ['arabic', 'العربي'], ['math', 'الرياضيات'], ['history', 'التاريخ']];
  function subjLabel(id) { for (var i = 0; i < SUBJ.length; i++) if (SUBJ[i][0] === id) return SUBJ[i][1]; return ''; }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }

  var css = '' +
    '.sx2-btn{border:1px solid #e58aa5;background:#fff;color:#d9738f;border-radius:999px;padding:8px 16px;font:inherit;font-size:14px;cursor:pointer;min-height:40px}' +
    '.sx2-btn:hover{background:#fdf0f4}.sx2-btn.pri{background:#e58aa5;color:#fff}.sx2-btn.pri:hover{background:#d9738f}' +
    '.sx2-in{width:100%;box-sizing:border-box;border:1px solid #f4dce4;border-radius:12px;background:#fdf0f4;padding:10px 12px;font:inherit;font-size:14px;line-height:22px;color:inherit;margin-top:8px}' +
    '.sx2-in:focus{outline:2px solid #e58aa5;outline-offset:1px}' +
    '.sx2-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}' +
    '.sx2-garden{background:linear-gradient(#fdf0f4,#f3fbf1);border:1px solid #f4dce4;border-radius:16px;padding:14px;margin-top:6px;min-height:120px;text-align:center;line-height:1.5}' +
    '.sx2-flower{font-size:30px;display:inline-block;margin:2px;animation:sx2pop .5s ease both}' +
    '.sx2-flower.deco{font-size:24px}' +
    '@keyframes sx2pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}' +
    '.sx2-bar{height:10px;background:#f6dde5;border-radius:99px;overflow:hidden;margin-top:10px}' +
    '.sx2-bar i{display:block;height:100%;background:#e58aa5;border-radius:99px}' +
    '.sx2-small{font-size:13px;line-height:22px;color:#7a6a70;margin:6px 0 0;text-align:center}' +
    '.sx2-q{background:#fdf0f4;border:1px solid #f4dce4;border-radius:14px;padding:14px;margin-top:10px;text-align:center}' +
    '.sx2-q b{display:block;font-size:16px;line-height:26px}' +
    '.sx2-a{margin-top:10px;color:#d9738f;font-weight:600;font-size:15px;line-height:24px}' +
    '.sx2-list{list-style:none;margin:10px 0 0;padding:0}' +
    '.sx2-list li{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #f7e8ed;font-size:13px;line-height:22px}' +
    '.sx2-list li span.t{flex:1;min-width:0;overflow-wrap:anywhere}' +
    '.sx2-x{border:none;background:transparent;color:#7a6a70;font-size:20px;cursor:pointer;width:32px;height:32px;border-radius:8px}' +
    '.sx2-x:hover{background:#fdf0f4;color:#c23377}' +
    '.sx2-tag{font-size:11px;background:#fdf0f4;color:#d9738f;border-radius:99px;padding:1px 8px;flex:none}' +
    '.sx2-env{background:#fffdfc;border:1px dashed #e58aa5;border-radius:14px;padding:12px;margin-top:10px;text-align:center}' +
    '.sx2-env p{margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:26px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- garden ---------- */
  var FL = ['🌸', '🌷', '🌼', '🌹', '🪻', '🌻', '💐', '🌺'];
  function totalMinutes() {
    var t = get('study-time.v1', {}), sum = 0;
    for (var d in t) { var day = t[d]; if (day && typeof day === 'object') for (var s in day) sum += Number(day[s]) || 0; }
    return Math.round(sum);
  }

  var PAL = [['#f4a6c0', '#ffe27a'], ['#ffb3a7', '#fff1a8'], ['#d9b8f0', '#ffe27a'], ['#e0699c', '#ffe9a0'], ['#ffd1e0', '#f0a96a'], ['#c9a7e8', '#fff1a8']];
  function svgEl(t, a) { var n = document.createElementNS('http://www.w3.org/2000/svg', t); for (var k in a) n.setAttribute(k, a[k]); return n; }
  function flowerSvg(i, cls) {
    var c = PAL[i % PAL.length], sv = svgEl('svg', { viewBox: '0 0 40 52', width: '34', height: '44' });
    sv.setAttribute('class', cls || 'sx2-flower'); sv.setAttribute('aria-hidden', 'true');
    sv.appendChild(svgEl('path', { d: 'M20 26 C20 36 19 44 20 51', stroke: '#7fb8a0', 'stroke-width': '3', fill: 'none', 'stroke-linecap': 'round' }));
    sv.appendChild(svgEl('ellipse', { cx: '27', cy: '39', rx: '7', ry: '3.5', fill: '#9fd0b8', transform: 'rotate(-30 27 39)' }));
    for (var p = 0; p < 6; p++) { var a = p * 60 * Math.PI / 180; sv.appendChild(svgEl('circle', { cx: 20 + Math.sin(a) * 9, cy: 16 - Math.cos(a) * 9, r: '7.5', fill: c[0] })); }
    sv.appendChild(svgEl('circle', { cx: '20', cy: '16', r: '5.5', fill: c[1] }));
    return sv;
  }
  function sproutSvg() {
    var sv = svgEl('svg', { viewBox: '0 0 40 52', width: '30', height: '40' }); sv.setAttribute('class', 'sx2-flower'); sv.setAttribute('aria-hidden', 'true');
    sv.appendChild(svgEl('path', { d: 'M20 50 C20 40 20 34 20 30', stroke: '#7fb8a0', 'stroke-width': '3', fill: 'none', 'stroke-linecap': 'round' }));
    sv.appendChild(svgEl('ellipse', { cx: '13', cy: '30', rx: '8', ry: '4', fill: '#9fd0b8', transform: 'rotate(-30 13 30)' }));
    sv.appendChild(svgEl('ellipse', { cx: '27', cy: '27', rx: '8', ry: '4', fill: '#7fb8a0', transform: 'rotate(30 27 27)' }));
    return sv;
  }
  function butterflySvg(i) {
    var sv = svgEl('svg', { viewBox: '0 0 40 30', width: '30', height: '22' }); sv.setAttribute('class', 'sx2-flower deco'); sv.setAttribute('aria-hidden', 'true');
    var col = ['#e58aa5', '#b98bd6', '#f0a96a'][i % 3];
    sv.appendChild(svgEl('ellipse', { cx: '12', cy: '12', rx: '10', ry: '9', fill: col }));
    sv.appendChild(svgEl('ellipse', { cx: '28', cy: '12', rx: '10', ry: '9', fill: col }));
    sv.appendChild(svgEl('ellipse', { cx: '14', cy: '23', rx: '6', ry: '5', fill: col, opacity: '.7' }));
    sv.appendChild(svgEl('ellipse', { cx: '26', cy: '23', rx: '6', ry: '5', fill: col, opacity: '.7' }));
    sv.appendChild(svgEl('rect', { x: '18.5', y: '6', width: '3', height: '20', rx: '1.5', fill: '#6b4a57' }));
    return sv;
  }
  function stage(n) {
    if (n === 0) return 'أرض فاضية';
    if (n < 3) return 'بستان صغير';
    if (n < 8) return 'حديقة بتكبر';
    if (n < 20) return 'حديقة مزهرة';
    return 'جنة ورد';
  }
  function renderGarden(box) {
    var mins = totalMinutes(), n = Math.floor(mins / 60), rest = mins % 60;
    box.innerHTML = '';
    var g = el('div', 'sx2-garden');
    if (n === 0) {
      g.appendChild(sproutSvg());
      g.appendChild(el('p', 'sx2-small', 'لسه مفيش ورد. أول ساعة مذاكرة هتزرعلك أول وردة.'));
    } else {
      var shown = Math.min(n, 60);
      for (var i = 0; i < shown; i++) {
        var f = flowerSvg(i); f.style.animationDelay = Math.min(i * 40, 800) + 'ms'; g.appendChild(f);
        if ((i + 1) % 5 === 0) g.appendChild(butterflySvg(Math.floor(i / 5)));
      }
      if (n > shown) g.appendChild(el('p', 'sx2-small', '+ ' + ar(n - shown) + ' وردة كمان'));
    }
    if (n > 0) g.appendChild(sproutSvg());
    box.appendChild(g);
    var bar = el('div', 'sx2-bar'); var inner = document.createElement('i'); inner.style.width = Math.round(rest / 60 * 100) + '%'; bar.appendChild(inner); box.appendChild(bar);
    box.appendChild(el('p', 'sx2-small', ar(n) + ' وردة (' + ar(n) + ' ساعة مذاكرة) · ' + stage(n) + ' · الوردة الجاية بعد ' + ar(60 - rest) + ' دقيقة'));
  }

  /* ---------- review questions ---------- */
  function buildQuestions(card) {
    var qs = get('study-questions.v1', []);
    var cur = null, shownAns = false;
    var filter = 'all';
    var body = el('div');
    card.appendChild(body);
    function save() { set('study-questions.v1', qs); }
    function pick() {
      var pool = qs.filter(function (q) { return filter === 'all' || q.s === filter; });
      if (!pool.length) return null;
      var w = []; pool.forEach(function (q) { var k = q.k ? 1 : 3; for (var i = 0; i < k; i++) w.push(q); });
      var c = w[Math.floor(Math.random() * w.length)];
      if (pool.length > 1 && cur && c.id === cur.id) return pick();
      return c;
    }
    function render() {
      body.innerHTML = '';
      var sel = el('select', 'sx2-in');
      var o = el('option', null, 'كل المواد'); o.value = 'all'; sel.appendChild(o);
      SUBJ.forEach(function (s) { var x = el('option', null, s[1]); x.value = s[0]; sel.appendChild(x); });
      sel.value = filter; sel.addEventListener('change', function () { filter = sel.value; cur = null; render(); });
      body.appendChild(sel);
      var count = qs.filter(function (q) { return filter === 'all' || q.s === filter; }).length;
      if (!count) {
        body.appendChild(el('p', 'sx2-small', 'لسه مفيش أسئلة هنا. ضيفي سؤال وإجابته تحت وبعدين اسأليني.'));
      } else {
        var qb = el('div', 'sx2-q');
        if (!cur) {
          qb.appendChild(el('b', null, ar(count) + ' سؤال جاهزين'));
          qb.appendChild(btn('اسأليني', 'pri', function () { cur = pick(); shownAns = false; render(); }));
        } else {
          qb.appendChild(el('span', 'sx2-tag', subjLabel(cur.s)));
          qb.appendChild(el('b', null, cur.q));
          if (!shownAns) {
            var r = el('div', 'sx2-row'); r.style.justifyContent = 'center';
            r.appendChild(btn('اعرضي الإجابة', 'pri', function () { shownAns = true; render(); }));
            qb.appendChild(r);
          } else {
            qb.appendChild(el('div', 'sx2-a', cur.a));
            var r2 = el('div', 'sx2-row'); r2.style.justifyContent = 'center';
            r2.appendChild(btn('عرفتها ✓', 'pri', function () { cur.k = true; save(); cur = pick(); shownAns = false; render(); }));
            r2.appendChild(btn('لسه محتاجة أراجع', '', function () { cur.k = false; save(); cur = pick(); shownAns = false; render(); }));
            qb.appendChild(r2);
          }
        }
        body.appendChild(qb);
        var known = qs.filter(function (q) { return q.k; }).length;
        body.appendChild(el('p', 'sx2-small', 'عارفة ' + ar(known) + ' من ' + ar(qs.length) + ' سؤال. اللي مش عارفاها بتتسأل أكتر.'));
      }
      var add = el('div'); add.style.marginTop = '14px';
      var s2 = el('select', 'sx2-in'); SUBJ.forEach(function (s) { var x = el('option', null, s[1]); x.value = s[0]; s2.appendChild(x); });
      if (filter !== 'all') s2.value = filter;
      var qi = el('input', 'sx2-in'); qi.placeholder = 'السؤال'; qi.maxLength = 300;
      var ai = el('input', 'sx2-in'); ai.placeholder = 'الإجابة'; ai.maxLength = 300;
      add.appendChild(s2); add.appendChild(qi); add.appendChild(ai);
      var rr = el('div', 'sx2-row');
      rr.appendChild(btn('ضيفي السؤال', 'pri', function () {
        var q = qi.value.trim(), a = ai.value.trim(); if (!q || !a) return;
        qs.push({ id: String(Date.now()), s: s2.value, q: q, a: a, k: false }); save(); render();
      }));
      add.appendChild(rr); body.appendChild(add);
      if (qs.length) {
        var ul = el('ul', 'sx2-list');
        qs.slice().reverse().slice(0, 8).forEach(function (q) {
          var li = el('li'); li.appendChild(el('span', 'sx2-tag', subjLabel(q.s))); li.appendChild(el('span', 't', q.q));
          var x = el('button', 'sx2-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'امسحي السؤال');
          x.addEventListener('click', function () { qs = qs.filter(function (z) { return z.id !== q.id; }); if (cur && cur.id === q.id) cur = null; save(); render(); });
          li.appendChild(x); ul.appendChild(li);
        });
        body.appendChild(ul);
      }
    }
    render();
  }

  /* ---------- note to future self ---------- */
  function dayStart(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }
  function buildNotes(card) {
    var notes = get('study-letters.v1', []);
    var opened = {};
    var body = el('div'); card.appendChild(body);
    function save() { set('study-letters.v1', notes); }
    function render() {
      body.innerHTML = '';
      body.appendChild(el('p', 'sx2-small', 'اكتبي لنفسك رسالة، وتتقفل لحد اليوم اللي تختاريه (يوم الامتحان مثلًا)، وتتفتح لك وقتها.'));
      var ta = el('textarea', 'sx2-in'); ta.rows = 3; ta.placeholder = 'رسالتك لنفسك…'; ta.maxLength = 800;
      var di = el('input', 'sx2-in'); di.type = 'date';
      var lab = el('p', 'sx2-small', 'تتفتح يوم:');
      body.appendChild(ta); body.appendChild(lab); body.appendChild(di);
      var r = el('div', 'sx2-row');
      r.appendChild(btn('اقفلي الرسالة', 'pri', function () {
        var m = ta.value.trim(); if (!m || !di.value) { lab.textContent = 'اكتبي الرسالة واختاري اليوم الأول.'; return; }
        notes.push({ id: String(Date.now()), m: m, d: di.value }); save(); render();
      }));
      body.appendChild(r);
      var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
      notes.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).forEach(function (n) {
        var days = Math.round((dayStart(n.d) - today) / 86400000);
        var open = days <= 0 || opened[n.id];
        var box = el('div', 'sx2-env');
        if (open) {
          box.appendChild(el('b', null, days <= 0 ? 'رسالتك وصلتلك' : 'فتحتيها بدري'));
          box.appendChild(el('p', null, n.m));
        } else {
          box.appendChild(el('b', null, 'مقفولة'));
          box.appendChild(el('p', 'sx2-small', 'تتفتح بعد ' + ar(days) + ' يوم (' + n.d + ')'));
          var b = btn('افتحيها دلوقتي', '', function () { opened[n.id] = true; render(); });
          box.appendChild(b);
        }
        var x = el('button', 'sx2-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'امسحي الرسالة');
        x.addEventListener('click', function () { notes = notes.filter(function (z) { return z.id !== n.id; }); save(); render(); });
        box.appendChild(x);
        body.appendChild(box);
      });
    }
    render();
  }

  /* ---------- mount ---------- */
  var ITEMS = [['sx2-garden', 'حديقة المذاكرة'], ['sx2-questions', 'أسئلة المراجعة'], ['sx2-letter', 'رسالة لنفسي']];
  var gardenBox = null;
  function card(id, title) {
    var s = el('section', 'sc-card'); s.id = id;
    var h = el('h3', 'sc-card-title'); var dot = el('span', 'sc-card-heart'); h.appendChild(dot); h.appendChild(document.createTextNode(title));
    s.appendChild(h); return s;
  }
  function mount() {
    var main = document.querySelector('.sc-main'), grid = document.querySelector('.sc-main .sc-grid');
    if (!main || !grid) return false;
    if (!document.getElementById('sx2-garden')) {
      var wrap = el('div', 'sc-grid'); wrap.id = 'sx2-wrap';
      var c1 = card('sx2-garden', 'حديقة المذاكرة'); c1.classList.add('sc-card-wide'); gardenBox = el('div'); c1.appendChild(gardenBox); renderGarden(gardenBox);
      var c2 = card('sx2-questions', 'أسئلة المراجعة'); buildQuestions(c2);
      var c3 = card('sx2-letter', 'رسالة لنفسي'); buildNotes(c3);
      wrap.appendChild(c1); wrap.appendChild(c2); wrap.appendChild(c3);
      grid.parentNode.insertBefore(wrap, grid.nextSibling);
    }
    var nav = document.querySelector('.sc-side-nav');
    if (nav && !nav.querySelector('[data-sx2]')) {
      ITEMS.forEach(function (it) {
        var a = el('a'); a.href = '#' + it[0]; a.setAttribute('data-sx2', '1');
        a.appendChild(el('span', 'sc-side-dot')); a.appendChild(document.createTextNode(it[1]));
        a.addEventListener('click', function (e) { e.preventDefault(); var t = document.getElementById(it[0]); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        nav.appendChild(a);
      });
    }
    return true;
  }
  setInterval(function () {
    mount();
    var gb = document.querySelector('#sx2-garden > div');
    if (gb) { var key = String(totalMinutes()); if (gb.getAttribute('data-k') !== key) { gb.setAttribute('data-k', key); renderGarden(gb); } }
  }, 1500);
  mount();
})();
