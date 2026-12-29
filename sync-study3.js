/* المزامنة المشفّرة لركن المذاكرة — نفس العبارة السرية، ملف بيانات منفصل (study.json) */
(function () {
  'use strict';
  var OWNER = 'saraoraalex-debug', REPO = 'life-dashboard-sync', PATH = 'study.json';
  var SALT = 'lh-sync-v1', PREFIX = 'sc:', CKEY = 'sc:sync-conflicts', BADKEY = 'sc-syncbad';
  var pass = '', token = '';
  try { token = localStorage.getItem('lh-token') || ''; pass = localStorage.getItem('lh-pass') || ''; } catch (e) { }

  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var bin = atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function key(p) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(SALT), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function enc(obj, p) {
    return key(p).then(function (k) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      var data = new TextEncoder().encode(JSON.stringify(obj));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, data).then(function (ct) {
        return { app: 'study-corner', v: 1, made: new Date().toISOString(), iv: b64(iv), ct: b64(ct) };
      });
    });
  }
  function dec(blob, p) {
    return key(p).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, k, unb64(blob.ct)).then(function (pt) {
        return JSON.parse(new TextDecoder().decode(pt));
      });
    });
  }
  function mine() {
    var out = {};
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf(PREFIX) === 0 && k !== CKEY) out[k] = localStorage.getItem(k);
      });
    } catch (e) { }
    return out;
  }
  function merge(remote) {
    var applied = 0, kept = 0, conf = [];
    try { conf = JSON.parse(localStorage.getItem(CKEY) || '[]'); } catch (e) { conf = []; }
    Object.keys(remote).forEach(function (k) {
      if (k === CKEY) return;
      var loc = localStorage.getItem(k);
      if (!loc) { localStorage.setItem(k, remote[k]); applied++; }
      else if (loc !== remote[k]) { conf.push({ at: Date.now(), key: k, remote: remote[k] }); kept++; }
    });
    try { localStorage.setItem(CKEY, JSON.stringify(conf)); } catch (e) { }
    return { applied: applied, kept: kept };
  }

  /* ---------- حالات الخطأ: كل نوع ليه رسالة ---------- */
  function bad() { try { return localStorage.getItem(BADKEY) || ''; } catch (e) { return ''; } }
  function setBad(k) { try { localStorage.setItem(BADKEY, k || 'net'); } catch (e) { } }
  function clearBad() { try { localStorage.removeItem(BADKEY); } catch (e) { } }
  function msg(k) {
    if (k === 'auth') return 'GitHub رفض التوكن (401). الصقي توكن جديد في الخانة اللي فوق.';
    if (k === 'noperm') return 'التوكن مالوش صلاحية على المستودع الخاص — لازم يكون فيه Contents: Read and write.';
    if (k === 'rate') return 'GitHub رفض الطلبات مؤقتًا (مش عيب في التوكن). استنى دقيقة وجرّبي تاني.';
    if (k === 'conflict') return 'حصل تعارض مع نسخة تانية في نفس اللحظة. جرّبي تاني.';
    if (k === 'pass') return 'التوكن شغال ✓ بس العبارة السرية مش هي اللي الملف اتشفّر بيها. اكتبي نفس العبارة القديمة.';
    if (k === 'bad') return 'الملف اللي على المستودع مش مقروء. مش هلمسه.';
    if (k === 'nopass') return 'محتاجة العبارة السرية.';
    if (k === 'notoken') return 'محتاجة التوكن الأول.';
    return 'مش عارفة أوصل لـ GitHub دلوقتي. اتأكدي من النت وجرّبي تاني.';
  }
  function kindOf(e) {
    var m = String((e && e.message) || e || '');
    if (m === 'auth') return 'auth';
    if (m === 'noperm') return 'noperm';
    if (m === 'rate') return 'rate';
    if (m === 'conflict') return 'conflict';
    if (m === 'pass') return 'pass';
    return 'net';
  }
  function repoURL() { return 'https://api.github.com/repos/' + OWNER + '/' + REPO; }
  function ghURL() { return repoURL() + '/contents/' + PATH; }
  function hdr(t) { return { 'Authorization': 'Bearer ' + (t || token), 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' }; }
  function fail(r) {
    if (r.status === 403 || r.status === 429) {
      return r.text().then(function (t) {
        throw new Error(/rate limit|secondary|abuse/i.test(String(t)) ? 'rate' : 'noperm');
      });
    }
    if (r.status === 401) throw new Error('auth');
    if (r.status === 404) throw new Error('noperm');
    if (r.status === 409) throw new Error('conflict');
    throw new Error('net');
  }
  /* فحص التوكن على المستودع نفسه — قبل ما يتحفظ */
  function check(tok) {
    return fetch(repoURL(), { headers: hdr(tok), cache: 'no-store' }).then(function (r) {
      if (r.ok) return { ok: true };
      if (r.status === 401) return { ok: false, kind: 'auth' };
      if (r.status === 404) return { ok: false, kind: 'noperm' };
      if (r.status === 403 || r.status === 429) {
        return r.text().then(function (t) { return { ok: false, kind: /rate limit|secondary|abuse/i.test(String(t)) ? 'rate' : 'noperm' }; });
      }
      return { ok: false, kind: 'net' };
    }).catch(function () { return { ok: false, kind: 'net' }; });
  }
  function pull() {
    if (!token) return Promise.resolve({ err: 'notoken' });
    if (!pass) return Promise.resolve({ err: 'nopass' });
    return fetch(ghURL() + '?t=' + Date.now(), { headers: hdr(), cache: 'no-store' }).then(function (r) {
      if (r.status === 404) { clearBad(); return { empty: true }; }
      if (!r.ok) return fail(r);
      return r.json();
    }).then(function (f) {
      if (!f || !f.content) return { empty: true };
      var text = new TextDecoder().decode(unb64(String(f.content).replace(/\s/g, '')));
      var blob;
      try { blob = JSON.parse(text); } catch (e) { return { err: 'bad' }; }
      return dec(blob, pass).then(function (remote) {
        var r = merge(remote);
        clearBad();
        return r;
      }, function () { setBad('pass'); return { err: 'pass' }; });
    }).catch(function (e) {
      var k = kindOf(e);
      if (k === 'auth' || k === 'noperm') setBad(k);
      return { err: k };
    });
  }
  function push(force) {
    if (!token) return Promise.resolve({ err: 'notoken' });
    if (!pass) return Promise.resolve({ err: 'nopass' });
    /* لو العبارة مش مطابقة للملف اللي على المستودع، مش بنكتب فوقه
       إلا لو هي طلبت بنفسها تبدأ النسخة من الجهاز ده (force) */
    if (!force && bad() === 'pass') return Promise.resolve({ err: 'pass' });
    return enc(mine(), pass).then(function (blob) {
      return fetch(ghURL() + '?t=' + Date.now(), { headers: hdr(), cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (cur) {
        var body = { message: 'study sync ' + new Date().toISOString(), content: b64(new TextEncoder().encode(JSON.stringify(blob))) };
        if (cur && cur.sha) body.sha = cur.sha;
        return fetch(ghURL(), { method: 'PUT', headers: hdr(), body: JSON.stringify(body) });
      }).then(function (r) {
        if (!r.ok) return fail(r);
        clearBad();
        return { ok: true };
      });
    }).catch(function (e) { var k = kindOf(e); setBad(k); return { err: k }; });
  }

  /* ---------- الواجهة ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#scsync-btn{position:fixed;inset-inline-start:14px;bottom:14px;z-index:99998;width:46px;height:46px;border-radius:50%;border:1px solid #E9C6CE;background:#FFF3F5;color:#A8505F;font-size:19px;box-shadow:0 6px 16px rgba(168,80,95,.22);cursor:pointer;font-family:inherit}',
    '#scsync{position:fixed;inset:0;z-index:99999;background:rgba(64,53,58,.35);display:none;align-items:flex-end;justify-content:center;padding:0}',
    '#scsync.on{display:flex}',
    '#scsync .box{width:100%;max-width:430px;background:#FFFBF7;border-radius:18px 18px 0 0;padding:16px 16px 22px;font-family:Rubik,system-ui,sans-serif;direction:rtl;text-align:right;max-height:88vh;overflow:auto}',
    '#scsync h3{margin:2px 0 6px;font-size:15px;color:#40353A}',
    '#scsync p{margin:6px 0;font-size:11.5px;line-height:1.7;color:#7A6A62}',
    '#scsync .warn{background:#FFF1F3;border:1px solid #F3D6DB;border-radius:11px;padding:9px 11px;font-size:11.5px;color:#8C4351;line-height:1.75}',
    '#scsync .tokstate{background:#F4F8EC;border:1px solid #E4EDD2;border-radius:10px;padding:7px 9px;font-size:11px;color:#5C6B45}',
    '#scsync input{width:100%;box-sizing:border-box;border:1px solid #F0E3D8;background:#fff;border-radius:10px;padding:9px 11px;font-family:inherit;font-size:12px;margin-top:6px}',
    '#scsync .row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}',
    '#scsync button.p{border:1px solid #EFD3D8;background:#FFF3F5;color:#A8505F;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12px;cursor:pointer}',
    '#scsync button.p[disabled]{opacity:.55}',
    '#scsync .st{font-size:11px;color:#8C7B72;background:#F7F4EE;border:1px solid #EDE4D8;border-radius:9px;padding:7px 9px;margin-top:9px;line-height:1.7}',
    '#scsync .x{position:absolute;top:8px;left:10px;border:0;background:none;font-size:16px;color:#A7978D;cursor:pointer}'
  ].join('');
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.id = 'scsync-btn';
  btn.type = 'button';
  btn.title = 'المزامنة';
  btn.textContent = '⟲';
  document.body.appendChild(btn);

  var modal = document.createElement('div');
  modal.id = 'scsync';
  modal.innerHTML = '<div class="box"><button class="x" type="button">×</button>'
    + '<h3>مزامنة ركن المذاكرة</h3>'
    + '<p class="warn">العبارة السرية مش بتخرج من الجهاز. لو ضاعت، النسخة المشفّرة مش هتتفتح تاني — ولا حد يقدر يفتحها.</p>'
    + '<p>نفس التوكن ونفس العبارة اللي في لوحة الحياة، وملف بيانات منفصل (study.json) فالمذاكرة لوحدها واللوحة لوحدها.</p>'
    + '<p class="tokstate" id="scsync-tokstate"></p>'
    + '<input type="password" id="scsync-token" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">'
    + '<input type="password" id="scsync-pass" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">'
    + '<div class="row"><button class="p" id="scsync-link" type="button">اربطي وزمّني</button>'
    + '<button class="p" id="scsync-clear" type="button">امسحي التوكن من الجهاز</button>'
    + '<button class="p" id="scsync-passclear" type="button">امسحي العبارة من الجهاز</button></div>'
    + '<div id="scsync-reset" style="display:none">'
    + '<p class="warn">النسخة اللي على GitHub مش بتتفتح بالعبارة اللي على الجهاز ده. لو فاكرة العبارة القديمة، اكتبيها فوق واضغطي «اربطي وزمّني». ولو مش فاكرة: نقدر نبدأ نسخة المستودع من جديد من بيانات الجهاز ده — الملف المشفّر اللي على GitHub هيتشال ويتكتب مكانه نسخة من بيانات الجهاز ده بالعبارة اللي عندك دلوقتي، والنسخة القديمة مش هتتفتح تاني من غير العبارة القديمة، ومفيش رجوع.</p>'
    + '<div class="row"><button class="p" id="scsync-reset-open" type="button">ابدأي نسخة جديدة من الجهاز ده</button></div>'
    + '<div id="scsync-reset-ok" style="display:none">'
    + '<label style="display:flex;gap:8px;align-items:flex-start;font-size:11px;color:#8C4351;margin-top:8px;line-height:1.7"><input type="checkbox" id="scsync-reset-check" style="width:auto;margin-top:2px"><span>فاهمة إن النسخة القديمة اللي على GitHub هتتمسح ومش هترجع</span></label>'
    + '<div class="row"><button class="p" id="scsync-reset-go" type="button" disabled style="background:#AB4F5D;border-color:#AB4F5D;color:#fff;opacity:.55">أكدي: ابدأي من جديد</button>'
    + '<button class="p" id="scsync-reset-no" type="button">إلغاء</button></div></div></div>'
    + '<div class="st" id="scsync-st"></div></div>';
  document.body.appendChild(modal);

  var st = modal.querySelector('#scsync-st');
  var tin = modal.querySelector('#scsync-token');
  var pin = modal.querySelector('#scsync-pass');
  var tokstate = modal.querySelector('#scsync-tokstate');
  var linkBtn = modal.querySelector('#scsync-link');
  var clearBtn = modal.querySelector('#scsync-clear');

  /* الخانة فاضية عن قصد: القيمة المحفوظة مش بتتعرض ولا بتترجع تتكتب */
  function paint() {
    tin.placeholder = token ? 'سيبيها فاضية = التوكن المحفوظ' : 'التوكن (github_pat_…)';
    pin.placeholder = pass ? 'سيبيها فاضية = العبارة المحفوظة' : 'العبارة السرية';
    var b = bad();
    var line = token ? '✓ فيه توكن محفوظ على الجهاز ده.' : 'لسه مفيش توكن على الجهاز ده.';
    if (b === 'auth') line += ' بس GitHub رفضه — الصقي توكن جديد.';
    else if (b === 'noperm') line += ' بس مالوش صلاحية على المستودع.';
    else if (b === 'pass') line += ' والعبارة مش مطابقة للملف اللي على المستودع.';
    else if (b === 'rate') line += ' وGitHub رفض الطلبات مؤقتًا.';
    tokstate.textContent = line;
    var rz = modal.querySelector('#scsync-reset');
    if (rz) rz.style.display = b === 'pass' ? 'block' : 'none';
    st.textContent = !token ? 'محتاجة التوكن مرة واحدة على الجهاز ده.'
      : !pass ? 'فيه توكن، باقي العبارة السرية.'
      : b === 'pass' ? msg('pass')
      : b === 'auth' ? msg('auth')
      : b === 'noperm' ? msg('noperm')
      : 'جاهزة.';
  }
  paint();

  btn.addEventListener('click', function () { paint(); modal.classList.add('on'); });
  modal.querySelector('.x').addEventListener('click', function () { modal.classList.remove('on'); });
  modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('on'); });

  clearBtn.addEventListener('click', function () {
    token = '';
    try { localStorage.removeItem('lh-token'); } catch (e) { }
    clearBad();
    tin.value = '';
    paint();
    st.textContent = 'التوكن اتمسح من الجهاز ده.';
  });

  linkBtn.addEventListener('click', function () {
    var typed = String(tin.value || '').trim().replace(/^bearer\s+/i, '').replace(/^["'\u00ab]|["'\u00bb]$/g, '').trim();
    var cand;
    if (!typed) {
      cand = token;
      if (!cand) { st.textContent = 'الصقي التوكن الأول.'; return; }
    } else {
      if (/^[\u2022\u00b7*.\s]+$/.test(typed)) { st.textContent = 'الخانة دي فيها نقط أو نجوم مش توكن. امسحيها والصقي التوكن الكامل.'; return; }
      if (!/^(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})$/.test(typed)) { st.textContent = 'ده مش شكل توكن GitHub — بيبدأ بـ github_pat_ وبعده حروف وأرقام.'; return; }
      cand = typed;
    }
    var p = String(pin.value || '').trim() || pass;
    linkBtn.disabled = true;
    st.textContent = 'بنجرّب التوكن على المستودع…';
    check(cand).then(function (res) {
      if (!res || !res.ok) {
        linkBtn.disabled = false;
        st.textContent = msg(res && res.kind ? res.kind : 'net') + (token ? ' (التوكن القديم زي ما هو)' : ' (ما اتحفظش)');
        return null;
      }
      token = cand;
      try { localStorage.setItem('lh-token', cand); } catch (e) { }
      if (p) { pass = p; try { localStorage.setItem('lh-pass', p); } catch (e) { } }
      tin.value = '';
      pin.value = '';
      paint();
      if (!pass) { linkBtn.disabled = false; st.textContent = 'التوكن شغال واتحفظ ✓ — باقي العبارة السرية.'; return null; }
      st.textContent = 'بيزامن…';
      return pull().then(function (r) {
        if (r && r.err) { linkBtn.disabled = false; st.textContent = msg(r.err); return null; }
        return push().then(function (pp) {
          linkBtn.disabled = false;
          st.textContent = pp && pp.err ? msg(pp.err)
            : 'تم ✓ التوكن شغال. اتضاف ' + ((r && r.applied) || 0) + ' واتحفظ ' + ((r && r.kept) || 0) + ' خلاف.';
        });
      });
    });
  });

  modal.querySelector('#scsync-passclear').addEventListener('click', function () {
    pass = '';
    try { localStorage.removeItem('lh-pass'); } catch (e) { }
    pin.value = '';
    paint();
    st.textContent = 'العبارة اتمسحت من الجهاز ده. اكتبي عبارة جديدة فوق واضغطي «اربطي وزمّني».';
  });

  var resetOpen = modal.querySelector('#scsync-reset-open');
  var resetOk = modal.querySelector('#scsync-reset-ok');
  var resetChk = modal.querySelector('#scsync-reset-check');
  var resetGo = modal.querySelector('#scsync-reset-go');
  var resetNo = modal.querySelector('#scsync-reset-no');
  resetOpen.addEventListener('click', function () {
    resetOk.style.display = 'block';
    resetOpen.style.display = 'none';
  });
  resetNo.addEventListener('click', function () {
    resetOk.style.display = 'none';
    resetChk.checked = false;
    resetGo.disabled = true;
    resetGo.style.opacity = '.55';
    resetOpen.style.display = '';
  });
  resetChk.addEventListener('change', function () {
    resetGo.disabled = !resetChk.checked;
    resetGo.style.opacity = resetChk.checked ? '1' : '.55';
  });
  resetGo.addEventListener('click', function () {
    if (!resetChk.checked) return;
    var p = String(pin.value || '').trim() || pass;
    if (!p || p.length < 6) { st.textContent = 'اكتبي عبارة سرية ٦ حروف على الأقل فوق الأول.'; return; }
    pass = p;
    try { localStorage.setItem('lh-pass', p); } catch (e) { }
    resetGo.disabled = true;
    resetGo.textContent = 'بيبعت…';
    clearBad();
    push(true).then(function (r) {
      resetGo.textContent = 'أكدي: ابدأي من جديد';
      resetGo.style.opacity = '.55';
      if (r && r.err) { st.textContent = msg(r.err); paint(); return; }
      pin.value = '';
      paint();
      st.textContent = 'تم ✓ النسخة اللي على GitHub بقت من بيانات الجهاز ده، ومشفّرة بالعبارة اللي عندك.';
    });
  });

  /* auto: pull on load, push after changes to sc: keys */
  if (token && pass) setTimeout(function () {
    pull().then(function () { if (modal.classList.contains('on')) paint(); });
  }, 1500);
  var t0 = null;
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    origSet.apply(this, arguments);
    if (String(k).indexOf(PREFIX) === 0 && token && pass) {
      var b = bad();
      if (b === 'auth' || b === 'noperm' || b === 'pass') return;
      if (t0) clearTimeout(t0);
      t0 = setTimeout(function () {
        t0 = null;
        push().then(function (r) { if (r && r.err && modal.classList.contains('on')) paint(); });
      }, 20000);
    }
  };
})();
