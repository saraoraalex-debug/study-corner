/* المزامنة المشفّرة لركن المذاكرة — نفس العبارة السرية، ملف بيانات منفصل (study.json) */
(function () {
  'use strict';
  var OWNER = 'saraoraalex-debug', REPO = 'life-dashboard-sync', PATH = 'study.json';
  var SALT = 'lh-sync-v1', PREFIX = 'sc:', CKEY = 'sc:sync-conflicts';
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
  function ghURL() { return 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + PATH; }
  function hdr() { return { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' }; }
  function pull() {
    if (!pass) return Promise.resolve({ err: 'محتاجة العبارة السرية' });
    if (!token) return Promise.resolve({ err: 'محتاجة التوكن' });
    return fetch(ghURL() + '?t=' + Date.now(), { headers: hdr(), cache: 'no-store' }).then(function (r) {
      if (r.status === 404) return { empty: true };
      if (!r.ok) throw new Error('gh ' + r.status);
      return r.json();
    }).then(function (f) {
      if (!f || !f.content) return { empty: true };
      var text = new TextDecoder().decode(unb64(String(f.content).replace(/\s/g, '')));
      return dec(JSON.parse(text), pass).then(function (remote) { return merge(remote); });
    }).catch(function (e) { return { err: String(e.message || e) }; });
  }
  function push() {
    if (!pass || !token) return Promise.resolve({ err: 'ناقص التوكن أو العبارة' });
    return enc(mine(), pass).then(function (blob) {
      return fetch(ghURL() + '?t=' + Date.now(), { headers: hdr(), cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (cur) {
        var body = { message: 'study sync ' + new Date().toISOString(), content: b64(new TextEncoder().encode(JSON.stringify(blob))) };
        if (cur && cur.sha) body.sha = cur.sha;
        return fetch(ghURL(), { method: 'PUT', headers: hdr(), body: JSON.stringify(body) });
      }).then(function (r) { if (!r.ok) throw new Error('gh put ' + r.status); return { ok: true }; });
    }).catch(function (e) { return { err: String(e.message || e) }; });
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
    '#scsync input{width:100%;box-sizing:border-box;border:1px solid #F0E3D8;background:#fff;border-radius:10px;padding:9px 11px;font-family:inherit;font-size:12px;margin-top:6px}',
    '#scsync .row{display:flex;gap:8px;margin-top:10px}',
    '#scsync button.p{border:1px solid #EFD3D8;background:#FFF3F5;color:#A8505F;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12px;cursor:pointer}',
    '#scsync .st{font-size:11px;color:#8C7B72;background:#F7F4EE;border:1px solid #EDE4D8;border-radius:9px;padding:7px 9px;margin-top:9px}',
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
    + '<p>نفس العبارة اللي في لوحة الحياة، وملف بيانات منفصل (study.json) فالمذاكرة لوحدها واللوحة لوحدها.</p>'
    + '<input type="password" id="scsync-token" placeholder="التوكن (github_pat_…)" dir="ltr">'
    + '<input type="password" id="scsync-pass" placeholder="العبارة السرية" dir="ltr">'
    + '<div class="row"><button class="p" id="scsync-now" type="button">زامني دلوقتي</button>'
    + '<button class="p" id="scsync-save" type="button">احفظي على الجهاز</button></div>'
    + '<div class="st" id="scsync-st">جاهزة</div></div>';
  document.body.appendChild(modal);

  var st = modal.querySelector('#scsync-st');
  var tin = modal.querySelector('#scsync-token');
  var pin = modal.querySelector('#scsync-pass');
  if (token) tin.value = '••••••••';
  if (pass) pin.value = '••••••••';
  btn.addEventListener('click', function () { modal.classList.add('on'); });
  modal.querySelector('.x').addEventListener('click', function () { modal.classList.remove('on'); });
  modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('on'); });
  modal.querySelector('#scsync-save').addEventListener('click', function () {
    if (tin.value && tin.value.indexOf('••') !== 0) { token = tin.value.trim(); localStorage.setItem('lh-token', token); }
    if (pin.value && pin.value.indexOf('••') !== 0) { pass = pin.value; localStorage.setItem('lh-pass', pass); }
    st.textContent = token && pass ? 'اتحفظت على الجهاز ده.' : 'ناقص التوكن أو العبارة.';
  });
  modal.querySelector('#scsync-now').addEventListener('click', function () {
    if (tin.value && tin.value.indexOf('••') !== 0) { token = tin.value.trim(); localStorage.setItem('lh-token', token); }
    if (pin.value && pin.value.indexOf('••') !== 0) { pass = pin.value; localStorage.setItem('lh-pass', pass); }
    st.textContent = 'بيزامن…';
    pull().then(function (r) {
      if (r && r.err) { st.textContent = 'فشل السحب: ' + r.err; return; }
      return push().then(function (p) {
        st.textContent = p && p.err ? 'فشل الرفع: ' + p.err
          : 'تم. اتضاف ' + ((r && r.applied) || 0) + ' واتحفظ ' + ((r && r.kept) || 0) + ' خلاف.';
      });
    });
  });

  /* auto: pull on load, push after changes to sc: keys */
  if (token && pass) setTimeout(function () { pull(); }, 1500);
  var t0 = null;
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    origSet.apply(this, arguments);
    if (String(k).indexOf(PREFIX) === 0 && token && pass) {
      if (t0) clearTimeout(t0);
      t0 = setTimeout(function () { t0 = null; push(); }, 20000);
    }
  };
})();
