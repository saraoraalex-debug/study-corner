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
    '.sx2-env p{margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:26px}' +
    ".sx2-planrow{display:grid;grid-template-columns:44px 96px minmax(0,1fr);gap:6px;align-items:center;padding:6px 0;border-bottom:1px solid #f7e8ed}.sx2-planrow:last-of-type{border-bottom:none}.sx2-planrow.is-today{background:#fdf0f4;border-radius:10px;padding-inline:6px}.sx2-planday{font-size:12px;font-weight:600;color:#7a6a70}.sx2-plansel{margin-top:0;padding:6px 8px;font-size:12px;min-height:36px}.sx2-planin{margin-top:0;padding:6px 10px;font-size:13px;min-height:36px}.sx2-habit{border:1px solid #f4dce4;border-radius:14px;padding:10px 12px;margin-top:10px;background:#fffdfc}.sx2-habithead{display:flex;align-items:center;gap:8px}.sx2-habitname{flex:1;min-width:0;font-size:13.5px;font-weight:600;color:#101113;overflow-wrap:anywhere}.sx2-habittarget{font-size:12px;color:#d9738f;font-weight:700;flex:none}.sx2-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:8px}.sx2-day{border:1px solid #f4dce4;background:#fdf0f4;color:#7a6a70;border-radius:9px;min-height:34px;font:inherit;font-size:12px;cursor:pointer;padding:0}.sx2-day.on{background:#e58aa5;border-color:#e58aa5;color:#ffffff;font-weight:700}.sx2-day.today{outline:2px solid #d9738f;outline-offset:1px}.sx2-gradetop{display:flex;align-items:baseline;gap:10px;margin-top:4px;flex-wrap:wrap}.sx2-bignum{font-size:34px;font-weight:700;color:#d9738f;line-height:1.1}.sx2-num{width:64px;margin-top:0;text-align:center;padding:6px}.sx2-due{margin-top:10px;font-size:13px;color:#7a6a70;text-align:center}.sx2-srsq{background:#fdf0f4;border:1px solid #f4dce4;border-radius:14px;padding:16px;margin-top:10px;text-align:center}.sx2-srsq b{display:block;font-size:17px;line-height:26px;color:#101113}.sx2-srsa{margin-top:10px;font-size:15px;line-height:24px;color:#c23377;font-weight:600}";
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


  /* ---------- weekly plan ---------- */
  var DAYS = [['sat', 'السبت'], ['sun', 'الأحد'], ['mon', 'الاتنين'], ['tue', 'التلات'], ['wed', 'الأربع'], ['thu', 'الخميس'], ['fri', 'الجمعة']];
  var DAYL = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dk(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return dk(new Date()); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return dk(d); }
  function weekStart() {
    var n = new Date(); n = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    var back = (n.getDay() + 1) % 7; n.setDate(n.getDate() - back); return n;
  }
  function buildWeekPlan(card) {
    var plan = get('weekplan.v1', {});
    var body = el('div'); card.appendChild(body);
    function save() { set('weekplan.v1', plan); }
    function render() {
      body.innerHTML = '';
      var todayIdx = (new Date().getDay() + 1) % 7;
      DAYS.forEach(function (d, i) {
        var row = el('div', 'sx2-planrow' + (i === todayIdx ? ' is-today' : ''));
        row.appendChild(el('span', 'sx2-planday', d[1]));
        var sel = el('select', 'sx2-in sx2-plansel');
        var o0 = el('option', null, 'المادة'); o0.value = ''; sel.appendChild(o0);
        SUBJ.forEach(function (s) { var o = el('option', null, s[1]); o.value = s[0]; sel.appendChild(o); });
        var cur = plan[d[0]] || {};
        sel.value = cur.s || '';
        sel.addEventListener('change', function () { plan[d[0]] = { s: sel.value, t: (plan[d[0]] || {}).t || '' }; save(); });
        row.appendChild(sel);
        var inp = el('input', 'sx2-in sx2-planin');
        inp.placeholder = 'أهم حاجة في اليوم ده'; inp.maxLength = 90; inp.value = cur.t || '';
        inp.addEventListener('input', function () { plan[d[0]] = { s: (plan[d[0]] || {}).s || '', t: inp.value }; save(); });
        row.appendChild(inp);
        body.appendChild(row);
      });
      body.appendChild(el('p', 'sx2-small', 'الخطة بتتحفظ لوحدها، واليوم الحالي متعلّم بلون مختلف.'));
    }
    render();
  }

  /* ---------- habits ---------- */
  function buildHabits(card) {
    var habits = get('habits.v1', []);
    var body = el('div'); card.appendChild(body);
    function save() { set('habits.v1', habits); }
    function render() {
      body.innerHTML = '';
      var ws = weekStart(), keys = [];
      for (var i = 0; i < 7; i++) { var d = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i); keys.push(dk(d)); }
      var tk = todayKey();
      if (!habits.length) body.appendChild(el('p', 'sx2-small', 'ضيفي عادة عايزة تلتزمي بيها: مراجعة يومية، نوم بدري، ماية، رياضة…'));
      habits.forEach(function (h) {
        h.days = h.days || {};
        var box = el('div', 'sx2-habit');
        var head = el('div', 'sx2-habithead');
        var done = keys.filter(function (k) { return h.days[k]; }).length;
        head.appendChild(el('span', 'sx2-habitname', h.name));
        head.appendChild(el('span', 'sx2-habittarget', ar(done) + '/' + ar(h.target) + (done >= h.target ? ' ✓' : '')));
        var x = el('button', 'sx2-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'امسحي العادة');
        x.addEventListener('click', function () { habits = habits.filter(function (z) { return z.id !== h.id; }); save(); render(); });
        head.appendChild(x);
        box.appendChild(head);
        var grid = el('div', 'sx2-week');
        keys.forEach(function (k, i2) {
          var on = !!h.days[k];
          var b = el('button', 'sx2-day' + (on ? ' on' : '') + (k === tk ? ' today' : ''), DAYL[i2]);
          b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.setAttribute('aria-label', DAYS[i2][1]);
          b.addEventListener('click', function () { if (h.days[k]) delete h.days[k]; else h.days[k] = true; save(); render(); });
          grid.appendChild(b);
        });
        box.appendChild(grid);
        body.appendChild(box);
      });
      var add = el('div', 'sx2-row');
      var ni = el('input', 'sx2-in'); ni.placeholder = 'اسم العادة'; ni.maxLength = 40;
      var ti = el('input', 'sx2-in sx2-num'); ti.type = 'number'; ti.min = '1'; ti.max = '7'; ti.value = '5';
      ti.setAttribute('aria-label', 'عدد أيام الأسبوع');
      add.appendChild(ni); add.appendChild(ti);
      add.appendChild(btn('ضيفي', 'pri', function () {
        var nm = ni.value.trim(); if (!nm) return;
        var t = Math.max(1, Math.min(7, Number(ti.value) || 5));
        habits.push({ id: String(Date.now()), name: nm, target: t, days: {} }); save(); render();
      }));
      body.appendChild(add);
    }
    render();
  }

  /* ---------- grades ---------- */
  function buildGrades(card) {
    var grades = get('grades.v1', []);
    var body = el('div'); card.appendChild(body);
    function save() { set('grades.v1', grades); }
    function render() {
      body.innerHTML = '';
      var tot = 0, mx = 0, best = null;
      grades.forEach(function (g) {
        tot += g.score; mx += g.max;
        var p = g.max ? g.score / g.max : 0;
        if (!best || p > best.p) best = { p: p, g: g };
      });
      var pct = mx ? Math.round(tot / mx * 100) : 0;
      var top = el('div', 'sx2-gradetop');
      top.appendChild(el('span', 'sx2-bignum', grades.length ? ar(pct) + '٪' : '—'));
      top.appendChild(el('span', 'sx2-small', grades.length ? ('المتوسط من ' + ar(grades.length) + ' امتحان' + (best ? ' · أحسن حاجة: ' + best.g.name : '')) : 'لسه مفيش درجات مسجّلة'));
      body.appendChild(top);
      if (grades.length) {
        var ul = el('ul', 'sx2-list');
        grades.slice().reverse().forEach(function (g) {
          var li = el('li');
          li.appendChild(el('span', 'sx2-tag', ar(Math.round(g.score / g.max * 100)) + '٪'));
          li.appendChild(el('span', 't', g.name + ' · ' + ar(g.score) + '/' + ar(g.max)));
          var x = el('button', 'sx2-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'امسحي الدرجة');
          x.addEventListener('click', function () { grades = grades.filter(function (z) { return z.id !== g.id; }); save(); render(); });
          li.appendChild(x); ul.appendChild(li);
        });
        body.appendChild(ul);
      }
      var add = el('div', 'sx2-row');
      var ni = el('input', 'sx2-in'); ni.placeholder = 'اسم الامتحان'; ni.maxLength = 40;
      var si = el('input', 'sx2-in sx2-num'); si.type = 'number'; si.min = '0'; si.placeholder = 'درجة';
      var mi = el('input', 'sx2-in sx2-num'); mi.type = 'number'; mi.min = '1'; mi.placeholder = 'من';
      add.appendChild(ni); add.appendChild(si); add.appendChild(mi);
      add.appendChild(btn('ضيفي', 'pri', function () {
        var nm = ni.value.trim(), sc = Number(si.value), mxx = Number(mi.value);
        if (!nm || !mxx || isNaN(sc)) return;
        grades.push({ id: String(Date.now()), name: nm, score: Math.max(0, sc), max: mxx });
        save(); render();
      }));
      body.appendChild(add);
    }
    render();
  }

  /* ---------- spaced repetition over the hard words ---------- */
  var SRS_STEPS = [1, 3, 7, 16, 35, 70];
  function buildSrs(card) {
    var body = el('div'); card.appendChild(body);
    var shown = false, curId = null;
    function srs() { return get('srs.v1', {}); }
    function saveSrs(s) { set('srs.v1', s); }
    function cards() { var c = get('study-cards.v1', []); return Array.isArray(c) ? c : []; }
    function due(cs, s) { var t = todayKey(); return cs.filter(function (c) { var e = s[c.id]; return !e || !e.due || e.due <= t; }); }
    function render() {
      body.innerHTML = '';
      var cs = cards(), s = srs();
      if (!cs.length) {
        body.appendChild(el('p', 'sx2-small', 'لسه مفيش كروت. ضيفي كلماتك الصعبة في قسم «كلمات صعبة» وهتيجي هنا للمراجعة في وقتها.'));
        return;
      }
      var d = due(cs, s);
      body.appendChild(el('p', 'sx2-small', 'مراجعة متباعدة: الكارت يرجع لك بعد يوم، ٣، ٧، ١٦ يوم… لحد ما يثبت في دماغك.'));
      var cur = null;
      if (curId) { for (var i = 0; i < d.length; i++) if (d[i].id === curId) cur = d[i]; }
      if (!cur) { cur = d[0] || null; curId = cur ? cur.id : null; shown = false; }
      if (!d.length) {
        var ok = el('div', 'sx2-srsq');
        ok.appendChild(el('b', null, 'خلصتي مراجعة النهاردة ✓'));
        var next = null;
        cs.forEach(function (c) { var e = s[c.id]; if (e && e.due && (!next || e.due < next)) next = e.due; });
        ok.appendChild(el('p', 'sx2-small', next ? 'المراجعة الجاية يوم ' + next : ''));
        body.appendChild(ok);
        return;
      }
      var q = el('div', 'sx2-srsq');
      q.appendChild(el('span', 'sx2-tag', 'مستحق النهاردة: ' + ar(d.length)));
      q.appendChild(el('b', null, cur.front));
      if (shown) q.appendChild(el('div', 'sx2-srsa', cur.back));
      body.appendChild(q);
      var r = el('div', 'sx2-row'); r.style.justifyContent = 'center';
      if (!shown) {
        r.appendChild(btn('اعرضي الإجابة', 'pri', function () { shown = true; render(); }));
      } else {
        r.appendChild(btn('عرفتها ✓', 'pri', function () {
          var e = s[cur.id] || { box: 0 };
          var box = Math.min((e.box || 0) + 1, SRS_STEPS.length - 1);
          s[cur.id] = { box: box, due: addDays(SRS_STEPS[box]) };
          saveSrs(s); curId = null; shown = false; render();
        }));
        r.appendChild(btn('لسه محتاجة أراجع', '', function () {
          s[cur.id] = { box: 0, due: addDays(1) };
          saveSrs(s); curId = null; shown = false; render();
        }));
      }
      body.appendChild(r);
      var total = cs.length, learned = 0;
      cs.forEach(function (c) { var e = s[c.id]; if (e && e.box >= 2) learned++; });
      body.appendChild(el('p', 'sx2-small', 'ثبت ' + ar(learned) + ' من ' + ar(total) + ' كارت.'));
    }
    render();
  }

  /* ---------- mount ---------- */
  var ITEMS = [['sx2-garden', 'حديقة المذاكرة'], ['sx2-questions', 'أسئلة المراجعة'], ['sx2-letter', 'رسالة لنفسي'], ['sx2-weekplan', 'خطة الأسبوع'], ['sx2-habits', 'عاداتي'], ['sx2-grades', 'درجاتي'], ['sx2-srs', 'مراجعة الكروت']];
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
      var c4 = card('sx2-weekplan', 'خطة الأسبوع'); c4.classList.add('sc-card-wide'); buildWeekPlan(c4);
      var c5 = card('sx2-habits', 'عاداتي'); c5.classList.add('sc-card-wide'); buildHabits(c5);
      var c6 = card('sx2-grades', 'درجاتي'); buildGrades(c6);
      var c7 = card('sx2-srs', 'مراجعة الكروت'); buildSrs(c7);
      wrap.appendChild(c1); wrap.appendChild(c2); wrap.appendChild(c3);
      wrap.appendChild(c4); wrap.appendChild(c5); wrap.appendChild(c6); wrap.appendChild(c7);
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
