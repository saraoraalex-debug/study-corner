/* ============================================================================
   account-ui.js — شاشة الحساب (لوحة الحياة) + ركن المذاكرة
   ========================================================================== */
(function () {
  'use strict';
  var IS_STUDY = (window.LH_ACCOUNT_CFG && window.LH_ACCOUNT_CFG.app) === 'study';
  var SUGGEST = 'saraoraalex@gmail.com';
  var BUILD = 'v14';

  function el(tag, props) {
    var n = document.createElement(tag), k;
    props = props || {};
    for (k in props) if (props.hasOwnProperty(k)) {
      if (k === 'class') n.className = props[k];
      else if (k === 'text') n.textContent = props[k];
      else if (k === 'html') n.innerHTML = props[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), props[k]);
      else n.setAttribute(k, props[k]);
    }
    return n;
  }
  function add(p, c) {
    if (!c) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(p, x); }); return; }
    p.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function card(cls) { return el('section', { class: 'lh-card' + (cls ? ' ' + cls : '') }); }
  function eyebrow(t) { return el('span', { class: 'lh-eyebrow', text: t }); }
  function hint(t) { return el('p', { class: 'lh-card-hint', text: t }); }
  function btn(t, cls) { return el('button', { class: 'lh-pill' + (cls ? ' ' + cls : ''), type: 'button', text: t }); }

  var CSS = [
    '.lh-acct-hd{display:flex;flex-direction:column;gap:4px}',
    '.lh-acct-t{font-family:"Baloo Bhaijaan 2",Rubik,sans-serif;font-size:21px;color:#40353A;margin:2px 0}',
    '.lh-acct-l{font-size:12.5px;color:#8A7A72;line-height:1.8}',
    '.lh-acct-in{width:100%;box-sizing:border-box;border:1px solid #F0E3D8;background:#fff;border-radius:12px;padding:11px 12px;font-family:inherit;font-size:13.5px;margin-top:8px}',
    '.lh-acct-in:focus{outline:none;border-color:#E7B9C4;box-shadow:0 0 0 3px #FFF1F4}',
    '.lh-acct-chip{display:inline-flex;align-items:center;gap:6px;border:1px dashed #E9C6CE;background:#FFF7F8;color:#A8505F;border-radius:999px;padding:6px 11px;font-size:11.5px;font-family:inherit;cursor:pointer;margin-top:8px}',
    '.lh-acct-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
    '.lh-acct-msg{font-size:12px;line-height:1.9;border-radius:11px;padding:10px 12px;margin-top:10px}',
    '.lh-acct-msg.err{background:#FFF1F3;border:1px solid #F3D6DB;color:#8C4351}',
    '.lh-acct-msg.ok{background:#F5F9EC;border:1px solid #E4EDD2;color:#5C6B45}',
    '.lh-acct-msg.warn{background:#FFF8EC;border:1px solid #F2E3C8;color:#8A6A33}',
    '.lh-acct-code{font-family:ui-monospace,Menlo,monospace;font-size:15px;letter-spacing:1px;direction:ltr;text-align:center;background:#FDFEF6;border:1px solid #E9E3C8;border-radius:12px;padding:14px 10px;margin-top:10px;color:#3E3A2A;user-select:all}',
    '.lh-acct-st{font-size:11.5px;color:#8C7B72;background:#F7F4EE;border:1px solid #EDE4D8;border-radius:10px;padding:8px 10px;margin-top:10px;line-height:1.8}',
    '.lh-acct-danger{background:#FFF1F3;border:1px solid #F3D6DB;border-radius:11px;padding:10px 12px;color:#8C4351;font-size:12px;line-height:1.9}',
    '.lh-acct-big{font-family:"Baloo Bhaijaan 2",Rubik,sans-serif;font-size:15px;color:#40353A}'
  ].join('');

  function ensureCSS() {
    if (document.getElementById('lh-acct-css')) return;
    var s = el('style', { id: 'lh-acct-css' });
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var MSG = {
    bademail: 'الإيميل شكله مش مظبوط. اكتبيه كامل زي name@example.com.',
    weak: 'كلمة السر لازم ٨ حروف على الأقل.',
    exists: 'فيه حساب بالإيميل ده بالفعل. جرّبي «دخول».',
    nouser: 'مفيش حساب بالإيميل ده. جرّبي «اعملي حساب».',
    badpass: 'كلمة السر مش صح.',
    toomany: 'محاولات كتير في وقت قصير. استني شوية وجرّبي تاني.',
    disabled: 'الدخول بالإيميل متوقف دلوقتي. قوليلي وأنا أظبطه.',
    net: 'مش قادرة أوصل للسيرفر. اتأكدي من النت وجرّبي تاني.',
    needrecovery: 'كلمة السر دي مش بتفتح البيانات. لو غيّرتيها، اكتبي كود الاستعادة تحت.',
    badrecovery: 'كود الاستعادة مش صح.',
    auth: 'الجلسة انتهت. سجّلي دخول تاني.',
    nosession: 'محتاجة تسجّلي دخول الأول.'
  };

  function fmt(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }) + ' · ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  }

  /* ------------------------------------------------------------------ view */
  function view() {
    ensureCSS();
    var wrap = el('div', { class: 'lh-acct' });
    var hd = el('div', { class: 'lh-acct-hd' });
    add(hd, eyebrow('⟲ الحساب'));
    add(hd, el('h2', { class: 'lh-acct-t', text: 'حساب واحد، وكل حاجة معاك' }));
    add(hd, el('p', { class: 'lh-acct-l', text: 'دخول بإيميل وكلمة سر. مفيش توكن ومفيش عبارة سرية. بياناتك بتتشفر على الجهاز قبل ما تطلع، والسيرفر مش بيشوفها.' }));
    add(wrap, hd);

    var s = window.LHAcct.session();
    if (s && s.dek) {
      add(wrap, signedIn());
      var wasBad = !!(window.LHAcct.keyBad && window.LHAcct.keyBad());
      setTimeout(function () {
        try {
          window.LHAcct.pull(false).then(function () {
            var nowBad = !!(window.LHAcct.keyBad && window.LHAcct.keyBad());
            if (nowBad !== wasBad) viewRefresh();
          });
        } catch (e) { }
      }, 600);
    }
    else add(wrap, signedOut());
    add(wrap, footLine());
    return wrap;
  }

  /* -------------------------------------------------------------- signed out */
  function signedOut() {
    var box = el('div');
    var c = card();
    var mode = 'in'; /* in | up */

    var email = el('input', { class: 'lh-acct-in', type: 'email', placeholder: 'إيميلك', dir: 'ltr', autocomplete: 'username', inputmode: 'email' });
    var pass = el('input', { class: 'lh-acct-in', type: 'password', placeholder: 'كلمة السر', dir: 'ltr', autocomplete: 'current-password' });
    var pass2 = el('input', { class: 'lh-acct-in', type: 'password', placeholder: 'كرري كلمة السر', dir: 'ltr', autocomplete: 'new-password' });
    var rec = el('input', { class: 'lh-acct-in', type: 'text', placeholder: 'كود الاستعادة (لو ظهرتلك رسالة)', dir: 'ltr' });
    var recWrap = el('div', { style: 'display:none' });
    add(recWrap, rec);
    var sug = el('button', { class: 'lh-acct-chip', type: 'button', text: 'استخدمي ' + SUGGEST });
    sug.addEventListener('click', function () { email.value = SUGGEST; email.focus(); });

    var go = btn('دخول', 'lh-acct-go');
    var swap = btn('معنديش حساب — اعملي واحد');
    var forgot = btn('نسيتي كلمة السر؟');
    var msg = el('div', { class: 'lh-acct-msg', style: 'display:none' });

    function setMsg(kind, t) { msg.className = 'lh-acct-msg ' + kind; msg.textContent = t; msg.style.display = 'block'; }
    function clearMsg() { msg.style.display = 'none'; }
    function render() {
      pass2.style.display = mode === 'up' ? 'block' : 'none';
      go.textContent = mode === 'up' ? 'اعملي الحساب' : 'دخول';
      swap.textContent = mode === 'up' ? 'عندي حساب — دخول' : 'معنديش حساب — اعملي واحد';
      forgot.style.display = mode === 'up' ? 'none' : '';
      clearMsg();
    }
    swap.addEventListener('click', function () { mode = mode === 'up' ? 'in' : 'up'; render(); });
    forgot.addEventListener('click', function () {
      var e = String(email.value || '').trim();
      if (!e) { setMsg('warn', 'اكتبي إيميلك الأول وأنا أبعتلك لينك تغيير كلمة السر.'); return; }
      forgot.disabled = true;
      window.LHAcct.sendReset(e).then(function (r) {
        forgot.disabled = false;
        if (r && r.ok) setMsg('ok', 'بعتلك لينك على ' + e + '. افتحيه من الإيميل وغيّري كلمة السر، وبعدين ارجعي هنا وسجّلي دخول. لو كنتي غيّرتيها، هتحتاجي كود الاستعادة عشان البيانات تتفتح.');
        else setMsg('err', MSG[(r && r.err) || 'net'] || MSG.net);
      });
    });

    go.addEventListener('click', function () {
      var e = String(email.value || '').trim(), p = String(pass.value || '');
      if (mode === 'up' && p !== String(pass2.value || '')) { setMsg('err', 'كلمتين السر مش زي بعض.'); return; }
      go.disabled = true; go.textContent = mode === 'up' ? 'بتعمل الحساب…' : 'بتدخل…';
      clearMsg();
      var p1 = mode === 'up' ? window.LHAcct.create(e, p) : window.LHAcct.login(e, p, String(rec.value || '').trim());
      p1.then(function (r) {
        go.disabled = false;
        if (r && r.ok) {
          if (r.recovery) { try { sessionStorage.setItem('lh-acct-newrec', r.recovery); } catch (e) { window.__lhNewRecovery = r.recovery; } }
          if (r.how === 'recovery') { alert('فتحنا بياناتك بكود الاستعادة ✓\nبس كلمة السر اللي كتبتيها مش هي اللي بتفتحها. غيّريها من «تغيير كلمة السر» عشان ترتاحي.'); }
          location.reload();
          return;
        }
        render();
        if (r && r.err === 'needrecovery') {
          recWrap.style.display = 'block';
          setMsg('warn', 'كلمة السر دي مش بتفتح بياناتك. لو غيّرتيها من الإيميل، اكتبي كود الاستعادة اللي حفظتيه واضغطي دخول تاني.');
          return;
        }
        setMsg('err', MSG[(r && r.err) || 'net'] || MSG.net);
      });
    });

    add(c, eyebrow('الدخول'));
    add(c, el('h3', { class: 'lh-card-title', text: 'إيميلك وكلمة السر' }));
    add(c, email);
    add(c, sug);
    add(c, pass);
    add(c, pass2);
    add(c, recWrap);
    var row = el('div', { class: 'lh-acct-row' });
    add(row, go); add(row, swap);
    add(c, row);
    var row2 = el('div', { class: 'lh-acct-row' });
    add(row2, forgot);
    add(c, row2);
    add(c, msg);
    add(box, c);

    var w = card();
    add(w, eyebrow('مهم'));
    add(w, el('h3', { class: 'lh-card-title', text: 'بياناتك بتتشفر بكلمة السر' }));
    add(w, hint('البيانات بتتشفر على جهازك بمفتاح مشتق من كلمة السر، والسيرفر بيحفظ نسخة مشفرة بس. يعني محدش — ولا أنا — يقدر يفتحها من غير كلمة السر أو كود الاستعادة.'));
    add(w, hint('لو نسيتي كلمة السر ومفيش كود الاستعادة، النسخة اللي على السيرفر مش هتتفتح تاني. البيانات اللي على الجهاز اللي مسجل دخول عليه بتفضل زي ما هي.'));
    add(box, w);
    render();
    return box;
  }

  /* --------------------------------------------------------------- signed in */
  function signedIn() {
    var s = window.LHAcct.session();
    var box = el('div');

    /* كود الاستعادة الجديد — يظهر مرة واحدة */
    var pendingRec = null;
    try { pendingRec = sessionStorage.getItem('lh-acct-newrec'); } catch (e) { }
    if (pendingRec) {
      add(box, recoveryCard(pendingRec, function () {
        try { sessionStorage.removeItem('lh-acct-newrec'); } catch (e) { }
        window.__lhNewRecovery = null;
        viewRefresh();
      }));
      return box;
    }

    var c = card();
    add(c, eyebrow('مسجلة دخول'));
    add(c, el('h3', { class: 'lh-card-title', text: s.email }));
    var last = window.LHAcct.lastSync();
    var stTxt = last ? 'آخر مزامنة: ' + fmt(last) : 'متوصلة، ولسه ما زامنتش.';
    var le = window.LHAcct.lastErr ? window.LHAcct.lastErr() : null;
    if (le && le.at) stTxt += '\nآخر محاولة فشلت: ' + fmt(le.at) + ' — ' + (le.code === 'auth' ? 'الجلسة انتهت، اكتبي كلمة السر تاني.' : (le.code === 'key' ? 'الجهاز مش قادر يفتح نسخة السيرفر.' : 'مش عارفة أوصل للسيرفر.'));
    var st = el('p', { class: 'lh-acct-st', text: stTxt, style: 'white-space:pre-line' });
    add(c, st);
    /* لو الجهاز ده مش قادر يفتح نسخة السيرفر: نقولها بالعربي ونعطيها زرار واحد */
    if (window.LHAcct.keyBad && window.LHAcct.keyBad()) {
      var kc = card();
      add(kc, eyebrow('المزامنة'));
      add(kc, el('h3', { class: 'lh-card-title', text: 'الجهاز ده مش شايف نسخة السيرفر' }));
      add(kc, hint('حصل إن الجهازين عملوا مفتاحين مختلفين في الأول، فكل واحد كان بيحفظ في حاله. اكتبي كلمة السر مرة واحدة هنا، وهناخد نسخة السيرفر ونضم كل حاجة عليها.'));
      var kp = el('input', { class: 'lh-acct-in', type: 'password', placeholder: 'كلمة السر', dir: 'ltr', autocomplete: 'current-password' });
      add(kc, kp);
      var kbtn = btn('وحّدي النسخة');
      var kmsg = el('div', { class: 'lh-acct-msg', style: 'display:none' });
      var typed = '';
      var retry = btn('جرّبي تاني بنفس الكلمة');
      retry.style.display = 'none';
      function run() {
        kbtn.disabled = true; kp.disabled = true;
        kbtn.textContent = 'بنجيب بياناتك…';
        retry.style.display = 'none';
        kmsg.style.display = 'block'; kmsg.className = 'lh-acct-msg warn';
        kmsg.textContent = 'بندوّر على نسخة السيرفر ونفكها. لو النت بطيء ممكن تاخد نص دقيقة — سيبها لحد ما تخلص.';
        window.LHAcct.adoptKey(typed).then(function (r) {
          kbtn.disabled = false; kp.disabled = false; kbtn.textContent = 'وحّدي النسخة';
          if (r && r.ok) {
            kmsg.className = 'lh-acct-msg ok';
            kmsg.textContent = 'اتوحّدت ✓ ' + (r.applied ? ('وصل ' + r.applied + ' حاجة من السيرفر. ') : '') +
              (r.saved === false ? 'بس المتصفح مش قادر يحفظ الجلسة (مساحة ممتلئة أو تصفح خاص) — هتفضل شغالة لحد ما تقفلي الصفحة.' : 'هتحدّث الصفحة دلوقتي.');
            setTimeout(function () { location.reload(); }, 1400);
            return;
          }
          kmsg.className = 'lh-acct-msg err';
          if (r && r.err === 'badpass') {
            kmsg.textContent = 'كلمة السر دي بتفتح الحساب، بس مش هي اللي اتقفل بيها مفتاح التشفير على السيرفر — ده بيحصل لو كلمة السر اتغيرت من جهاز تاني. مش هطلبها منك تاني في الفاضي: يا إما كود الاستعادة اللي حفظتيه، يا إما «جرّبي كلمة سر تانية».';
            retry.style.display = 'inline-block';
          } else if (r && (r.err === 'net' || r.err === 'auth')) {
            kmsg.textContent = (r.err === 'auth' ? 'الجلسة انتهت على الجهاز ده. ' : 'مش قادرة أوصل للسيرفر. ') + 'الكلمة محفوظة عندي في الصفحة — دوسي «جرّبي تاني بنفس الكلمة» ومش هتكتبيها تاني.';
            retry.style.display = 'inline-block';
          } else {
            kmsg.textContent = MSG[(r && r.err) || 'net'] || MSG.net;
            retry.style.display = 'inline-block';
          }
        });
      }
      kbtn.addEventListener('click', function () {
        var v = String(kp.value || '').trim();
        if (v) typed = v;
        if (!typed) { kmsg.style.display = 'block'; kmsg.className = 'lh-acct-msg err'; kmsg.textContent = 'اكتبي كلمة السر الأول.'; return; }
        run();
      });
      retry.addEventListener('click', function () { if (typed) run(); });
      var krow = el('div', { class: 'lh-acct-row' });
      add(krow, kbtn);
      add(krow, retry);
      add(kc, krow);
      add(kc, kmsg);
      add(box, kc);
    }

    var row = el('div', { class: 'lh-acct-row' });
    var now = btn('زامني دلوقتي');
    now.addEventListener('click', function () {
      now.disabled = true; now.textContent = 'بيزامن…';
      st.textContent = 'بنجرّب…';
      window.LHAcct.pull(true).then(function (p) {
        return window.LHAcct.push().then(function (q) { return { p: p, q: q }; });
      }).then(function (r) {
        now.disabled = false; now.textContent = 'زامني دلوقتي';
        var pullErr = r.p && r.p.err, pushErr = r.q && r.q.err;
        if (pullErr === 'key' || pushErr === 'key') {
          st.textContent = 'الجهاز ده مش قادر يفتح النسخة اللي على السيرفر. اكتبي كلمة السر في الكارت اللي فوق ودوسي «وحّدي النسخة».';
          if (window.LHAcct.keyBad && window.LHAcct.keyBad()) viewRefresh();
          return;
        }
        if (pullErr === 'nosession' || pushErr === 'nosession' || pullErr === 'auth' || pushErr === 'auth') {
          st.textContent = 'الجلسة على الجهاز ده خلصت. اكتبي كلمة السر تحت ودوسي «دخول» — بياناتك محفوظة زي ما هي.';
          return;
        }
        if (pullErr || pushErr) {
          st.textContent = 'مش عارفة أوصل للسيرفر دلوقتي (' + (MSG[pullErr || pushErr] || MSG.net) + '). اتأكدي من النت وجرّبي تاني.';
          return;
        }
        var got = (r.p && r.p.applied) || 0;
        var up = (r.q && r.q.ok) ? 'واللي عندك اترفع' : '';
        if (got) {
          st.textContent = 'نزّلنا ' + got + ' حاجة من السيرفر ' + up + ' — الصفحة هتتحدّث دلوقتي.';
          setTimeout(function () { location.reload(); }, 900);
        } else {
          st.textContent = 'تمام، مفيش جديد على السيرفر' + (up ? '، ' + up : '') + ' · آخر مزامنة ' + fmt(window.LHAcct.lastSync());
          if (window.__lhPaintBar) window.__lhPaintBar();
        }
      });
    });
    add(row, now);
    var out = btn('تسجيل الخروج');
    out.addEventListener('click', function () {
      window.LHAcct.logout();
      alert('خرجتي. البيانات اللي على الجهاز ده زي ما هي، وهتلاقيها على أي جهاز تسجّلي دخول عليه.');
      viewRefresh();
    });
    add(row, out);
    add(c, row);
    add(box, c);

    var pc = card();
    add(pc, eyebrow('الأمان'));
    add(pc, el('h3', { class: 'lh-card-title', text: 'كلمة السر' }));
    var oldP = el('input', { class: 'lh-acct-in', type: 'password', placeholder: 'كلمة السر الحالية', dir: 'ltr', autocomplete: 'current-password' });
    var newP = el('input', { class: 'lh-acct-in', type: 'password', placeholder: 'كلمة السر الجديدة (٨ حروف على الأقل)', dir: 'ltr', autocomplete: 'new-password' });
    var ch = btn('غيّري كلمة السر');
    var chMsg = el('div', { class: 'lh-acct-msg', style: 'display:none' });
    ch.addEventListener('click', function () {
      ch.disabled = true; ch.textContent = 'بتغيّر…';
      window.LHAcct.changePassword(String(oldP.value || ''), String(newP.value || '')).then(function (r) {
        ch.disabled = false; ch.textContent = 'غيّري كلمة السر';
        chMsg.style.display = 'block';
        if (r && r.ok) { chMsg.className = 'lh-acct-msg ok'; chMsg.textContent = 'اتغيّرت ✓ استخدمي الجديدة من دلوقتي. بياناتك زي ما هي، مفيش حاجة اتمسحت.'; oldP.value = ''; newP.value = ''; }
        else { chMsg.className = 'lh-acct-msg err'; chMsg.textContent = MSG[(r && r.err) || 'net'] || MSG.net; }
      });
    });
    add(pc, oldP); add(pc, newP);
    var prow = el('div', { class: 'lh-acct-row' });
    add(prow, ch);
    var recBtn = btn('كود استعادة جديد');
    recBtn.addEventListener('click', function () {
      var p = String(oldP.value || '');
      if (!p) { chMsg.style.display = 'block'; chMsg.className = 'lh-acct-msg warn'; chMsg.textContent = 'اكتبي كلمة السر الحالية فوق الأول.'; return; }
      recBtn.disabled = true;
      window.LHAcct.newRecovery(p).then(function (r) {
        recBtn.disabled = false;
        if (r && r.ok) { try { sessionStorage.setItem('lh-acct-newrec', r.recovery); } catch (e) { window.__lhNewRecovery = r.recovery; } viewRefresh(); }
        else { chMsg.style.display = 'block'; chMsg.className = 'lh-acct-msg err'; chMsg.textContent = MSG[(r && r.err) || 'net'] || MSG.net; }
      });
    });
    add(prow, recBtn);
    add(pc, prow);
    add(pc, chMsg);
    add(box, pc);

    var dc = card();
    add(dc, eyebrow('حذف'));
    add(dc, el('h3', { class: 'lh-card-title', text: 'امسحي الحساب' }));
    add(dc, el('p', { class: 'lh-acct-danger', text: 'ده بيمسح النسخة المشفرة من السيرفر نهائيًا. البيانات اللي على الجهاز ده مش بتتمسح. مفيش رجوع.' }));
    var del = btn('امسحي حسابي من السيرفر');
    del.addEventListener('click', function () {
      if (!confirm('متأكدة؟ النسخة اللي على السيرفر هتتمسح خلاص ومش هترجع.')) return;
      del.disabled = true;
      window.LHAcct.wipe().then(function () {
        alert('اتمسح. البيانات اللي على الجهاز ده لسه موجودة.');
        viewRefresh();
      });
    });
    var drow = el('div', { class: 'lh-acct-row' });
    add(drow, del);
    add(dc, drow);
    add(box, dc);
    return box;
  }

  function recoveryCard(code, done) {
    var c = card();
    add(c, eyebrow('مرة واحدة بس'));
    add(c, el('h3', { class: 'lh-card-title', text: 'كود الاستعادة' }));
    add(c, hint('احفظي الكود ده في مكان آمن (ملاحظات، درايف، أو أي حاجة بتفتحيها). لو نسيتي كلمة السر، هو اللي هيفتح بياناتك. مش هيتعرض تاني.'));
    var box = el('div', { class: 'lh-acct-code', text: code });
    add(c, box);
    var row = el('div', { class: 'lh-acct-row' });
    var copy = btn('انسخي الكود');
    copy.addEventListener('click', function () {
      var t = code;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { copy.textContent = 'اتنسخ ✓'; }, function () { window.prompt('انسخي الكود:', t); });
      } else { window.prompt('انسخي الكود:', t); }
    });
    var dl = btn('نزّليه كملف');
    dl.addEventListener('click', function () {
      var text = 'كود الاستعادة لحسابك في لوحة الحياة وركن المذاكرة\n\n' + code + '\n\nلو نسيتي كلمة السر، الكود ده هو اللي يفتح بياناتك.\n';
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'recovery-code.txt';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
    });
    var ok = btn('حفظته ✓');
    ok.addEventListener('click', done);
    add(row, copy); add(row, dl); add(row, ok);
    add(c, row);
    var skip = btn('مش دلوقتي');
    skip.addEventListener('click', function () {
      if (!confirm('من غير الكود ده، لو نسيتي كلمة السر مفيش حاجة تفتح النسخة اللي على السيرفر.\n\nتقدري تطلعي كود جديد في أي وقت من صفحة الحساب. تحب تكمل من غيره؟')) return;
      done();
    });
    var srow = el('div', { class: 'lh-acct-row' });
    add(srow, skip);
    add(c, srow);
    return c;
  }


  /* شريط حالة دايماً ظاهر فوق: مين مسجل دخول، ومتوصلة بالسيرفر ولا لأ */
  function mountStatusBar() {
    if (document.getElementById('lh-syncbar')) return;
    if (!window.LHAcct || !window.LHAcct.isOn()) return;
    var st = el('style');
    st.textContent = [
      '#lh-syncbar{position:sticky;top:0;z-index:9990;display:flex;align-items:center;gap:8px;padding:7px 12px;background:#FFFDF6;border-bottom:1px solid #F1E7DA;font-family:Rubik,system-ui,sans-serif;font-size:11.5px;color:#6B5F58;direction:rtl;cursor:pointer}',
      '#lh-syncbar .dot{width:8px;height:8px;border-radius:99px;flex:none;background:#8FBF8A}',
      '#lh-syncbar.bad{background:#FFF3F5;border-bottom-color:#F3D6DB;color:#8C4351}',
      '#lh-syncbar.bad .dot{background:#D2667C}',
      '#lh-syncbar .mail{opacity:.85;direction:ltr;font-size:11px}',
      '#lh-syncbar .act{margin-inline-start:auto;border:1px solid #EFD3D8;background:#fff;color:#A8505F;border-radius:9px;padding:4px 9px;font-family:inherit;font-size:11px}'
    ].join('');
    document.head.appendChild(st);
    var bar = el('div', { id: 'lh-syncbar' });
    bar.addEventListener('click', function () {
      if (IS_STUDY) {
        var f = document.getElementById('lhacct-btn');
        if (f) { f.click(); return; }
      }
      if (location.hash !== '#sync') location.hash = '#sync';
    });
    var dot = el('span', { class: 'dot' });
    var txt = el('span', {});
    var mail = el('span', { class: 'mail' }, window.LHAcct.email() || '');
    var act = el('span', { class: 'act' }, 'الحساب');
    add(bar, dot); add(bar, txt); add(bar, mail); add(bar, act);
    var btag = el('span', { class: 'mail', style: 'opacity:.55;font-size:10px' }, BUILD);
    add(bar, btag);
    document.body.insertBefore(bar, document.body.firstChild);
    function paint() {
      var bad = window.LHAcct.keyBad && window.LHAcct.keyBad();
      var last = window.LHAcct.lastSync();
      var ok = window.LHAcct.sessionOk ? window.LHAcct.sessionOk() : true;
      var err = window.LHAcct.lastErr ? window.LHAcct.lastErr() : null;
      var fresh = !!(err && err.at && (Date.now() - err.at) < 30 * 60000);
      bar.className = (bad || !ok || fresh) ? 'bad' : '';
      if (!ok) txt.textContent = 'الجهاز ده محتاج تسجيل دخول تاني — اضغطي هنا واكتبي كلمة السر';
      else if (bad) txt.textContent = 'الجهاز ده مش متوصل بالسيرفر — اضغطي هنا واكتبي كلمة السر مرة واحدة';
      else if (fresh && err.code === 'auth') txt.textContent = 'الجلسة انتهت على الجهاز ده — اضغطي هنا واكتبي كلمة السر تاني';
      else if (fresh) txt.textContent = 'المزامنة بتفشل — مش عارفة أوصل للسيرفر. اضغطي هنا';
      else if (last) txt.textContent = 'متوصلة · آخر مزامنة ' + fmt(last);
      else txt.textContent = 'متوصلة · لسه ما زامنتش';
    }
    paint();
    setInterval(paint, 20000);
    window.__lhPaintBar = paint;
  }

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else setTimeout(fn, 0);
  }

  var mounted = null;
  function viewRefresh() {
    if (!mounted || !mounted.parentNode) { location.reload(); return; }
    var fresh = view();
    mounted.parentNode.replaceChild(fresh, mounted);
    mounted = fresh;
  }

  function footLine() {
    var p = el('p', { class: 'lh-acct-l', style: 'text-align:center;opacity:.7;margin-top:14px;font-size:10.5px;direction:ltr' });
    p.textContent = location.host + ' · ' + BUILD;
    return p;
  }

  /* --------------------------------------------------------------- mounting */
  if (IS_STUDY) {
    /* ركن المذاكرة: زرار عايم + شيت فوق الصفحة */
    var OVCSS = [
      '#lhacct-btn{position:fixed;inset-inline-start:14px;bottom:14px;z-index:99998;width:46px;height:46px;border-radius:50%;border:1px solid #E9C6CE;background:#FFF3F5;color:#A8505F;font-size:18px;box-shadow:0 6px 16px rgba(168,80,95,.22);cursor:pointer;font-family:inherit}',
      '#lhacct-ov{position:fixed;inset:0;z-index:99999;background:rgba(64,53,58,.35);display:none;align-items:flex-end;justify-content:center}',
      '#lhacct-ov.on{display:flex}',
      '#lhacct-box{width:100%;max-width:430px;background:#FFFBF7;border-radius:18px 18px 0 0;padding:14px 14px 26px;direction:rtl;text-align:right;max-height:90vh;overflow:auto;position:relative;font-family:Rubik,system-ui,sans-serif}',
      '#lhacct-x{position:absolute;top:6px;left:10px;border:0;background:none;font-size:20px;color:#A7978D;cursor:pointer}',
      '#lhacct-box .lh-card{background:#fff;border:1px solid #F3E7DC;border-radius:14px;padding:12px 13px;margin:10px 0}',
      '#lhacct-box .lh-eyebrow{font-size:10.5px;letter-spacing:.4px;color:#B08A93}',
      '#lhacct-box .lh-card-title{font-family:"Baloo Bhaijaan 2",Rubik,sans-serif;font-size:15px;color:#40353A;margin:3px 0 6px}',
      '#lhacct-box .lh-card-hint{font-size:11.5px;line-height:1.8;color:#7A6A62;margin:6px 0}',
      '#lhacct-box .lh-pill{border:1px solid #EFD3D8;background:#FFF3F5;color:#A8505F;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12px;cursor:pointer}',
      '#lhacct-box .lh-acct-t{font-size:17px}'
    ].join('');
    function mount() {
      if (document.getElementById('lhacct-btn')) return;
      ensureCSS();
      var st = el('style'); st.textContent = OVCSS; document.head.appendChild(st);
      var b = el('button', { id: 'lhacct-btn', type: 'button', title: 'الحساب' });
      b.textContent = '⟲';
      var ov = el('div', { id: 'lhacct-ov' });
      var box = el('div', { id: 'lhacct-box' });
      var x = el('button', { id: 'lhacct-x', type: 'button', text: '×' });
      x.addEventListener('click', function () { ov.classList.remove('on'); });
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('on'); });
      add(box, x);
      add(ov, box);
      document.body.appendChild(b);
      document.body.appendChild(ov);
      b.addEventListener('click', function () {
        while (box.children.length > 1) box.removeChild(box.lastChild);
        add(box, view());
        ov.classList.add('on');
      });
    }
    onReady(function () {
      setTimeout(function () {
        mount();
        if (window.LHAcct && window.LHAcct.isOn()) {
          mountStatusBar();
          window.LHAcct.boot().then(function (r) {
            if (window.__lhPaintBar) window.__lhPaintBar();
            if (r && r.reload && !sessionStorage.getItem('lh-acct-reloaded')) {
              sessionStorage.setItem('lh-acct-reloaded', '1');
              location.reload();
            }
          });
        }
      }, 900);
    });
  } else {
    window.LHAccountView = function () {
      var v = view();
      mounted = v;
      return v;
    };
    /* مزامنة تلقائية عند الفتح */
    onReady(function () {
      setTimeout(function () {
        if (!window.LHAcct || !window.LHAcct.isOn()) return;
        mountStatusBar();
        window.LHAcct.boot().then(function (r) {
          if (window.__lhPaintBar) window.__lhPaintBar();
          if (window.LHAcct.keyBad && window.LHAcct.keyBad()) { try { viewRefresh(); } catch (e) { } }
          if (r && r.reload) {
            if (!sessionStorage.getItem('lh-acct-reloaded')) {
              sessionStorage.setItem('lh-acct-reloaded', '1');
              location.reload();
            }
          }
        });
      }, 1500);
    });
  }
})();
