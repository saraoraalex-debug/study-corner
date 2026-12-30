/* ============================================================================
   account.js — حساب واحد لدخول لوحة الحياة وركن المذاكرة
   ----------------------------------------------------------------------------
   • تسجيل دخول بإيميل وكلمة سر (Firebase Auth، REST مباشرة بدون SDK).
   • البيانات بتتشفر في المتصفح قبل ما تطلع: مفتاح بيانات عشوائي (DEK) بيشفّر كل
     حاجة بـ AES-GCM، والمفتاح ده ملفوف مرتين: مرة بكلمة السر (PBKDF2) ومرة
     بكود استعادة. السيرفر بيشوف ciphertext + salt + المفتاح الملفوف وبس.
   • التخزين: Firestore، مستند meta لكل تطبيق + chunks (حد المستند 1MB).
   • ما فيش توكن GitHub وما فيش عبارة سرية.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.LH_ACCOUNT_CFG || {};
  var APP = CFG.app || 'dashboard';            /* 'dashboard' | 'study' */
  var PREFIX = APP === 'study' ? 'sc:' : 'lh'; /* أي مفاتيح localStorage تتحفظ */
  var IS_STUDY = APP === 'study';
  var FB = CFG.firebase || {
    apiKey: 'AIzaSyBboZIXpKgP3Hz1N_qUHOvEFwqdQfbi_Rw',
    authDomain: 'sara-life-10a09.firebaseapp.com',
    projectId: 'sara-life-10a09',
    appId: '1:1004205641147:web:85944f242149bc8073c89e'
  };
  var LS_SESSION = IS_STUDY ? 'sc-acct' : 'lh-acct';
  var LS_LAST = IS_STUDY ? 'sc-acct-last' : 'lh-acct-last';
  var LS_ERR = IS_STUDY ? 'sc-acct-err' : 'lh-acct-err';
  var LS_DEL = IS_STUDY ? 'sc-acct-del' : 'lh-acct-del';
  var LS_CONF = IS_STUDY ? 'sc:sync-conflicts' : 'lh-conflicts-acct';
  var CHUNK = 620000; /* حجم كل قطعة من الـ base64 */

  /* ---------------------------------------------------------------- utilities */
  function b64(buf) {
    var a = new Uint8Array(buf), s = '', i;
    for (i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function unb64(s) {
    var bin = atob(s), a = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function enc(s) { return new TextEncoder().encode(s); }
  function dec(b) { return new TextDecoder().decode(b); }
  function rand(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function jget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function jset(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function jdel(k) { try { localStorage.removeItem(k); } catch (e) { } }

  /* ------------------------------------------------------------- crypto core */
  var ITER = 310000;
  function kek(password, salt) {
    return crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
  }
  function wrapKey(dekRaw, password, salt) {
    return kek(password, salt).then(function (k) {
      var iv = rand(12);
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, dekRaw).then(function (ct) {
        return { iv: b64(iv), ct: b64(ct) };
      });
    });
  }
  function unwrapKey(wrapped, password, salt) {
    return kek(password, salt).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(wrapped.iv) }, k, unb64(wrapped.ct));
    });
  }
  /* المفتاح بيتولّد من كلمة السر نفسها + السالت اللي على السيرفر.
     كده أي جهاز بيكتب كلمة السر الصح بيوصل لنفس المفتاح بالظبط. */
  function deriveDek(password, salt) {
    return crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveBits'])
      .then(function (base) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' }, base, 256);
      }).then(function (bits) { return new Uint8Array(bits); });
  }
  function rawWrap(rawKey, keyToWrap) {
    return importDek(rawKey).then(function (k) {
      var iv = rand(12);
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, keyToWrap).then(function (ct) {
        return { iv: b64(iv), ct: b64(ct) };
      });
    });
  }
  function rawUnwrap(rawKey, wrapped) {
    return importDek(rawKey).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(wrapped.iv) }, k, unb64(wrapped.ct));
    }).then(function (pt) { return new Uint8Array(pt); });
  }
  function importDek(dekRaw) {
    return crypto.subtle.importKey('raw', dekRaw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }
  function sealData(dekRaw, obj) {
    return importDek(dekRaw).then(function (k) {
      var iv = rand(12);
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, enc(JSON.stringify(obj))).then(function (ct) {
        return { iv: b64(iv), ct: b64(ct) };
      });
    });
  }
  function openData(dekRaw, blob) {
    return importDek(dekRaw).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, k, unb64(blob.ct));
    }).then(function (pt) { return JSON.parse(dec(pt)); });
  }
  function recoveryCode() {
    var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = [], raw = rand(20), i;
    for (i = 0; i < 20; i++) out.push(abc[raw[i] % abc.length]);
    return out.join('').replace(/(.{5})/g, '$1 ').trim();
  }
  function normRecovery(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  /* ------------------------------------------------------------------ session */
  function session() {
    var s = null;
    try { s = JSON.parse(jget(LS_SESSION) || 'null'); } catch (e) { return null; }
    if (s && s.dek && !(s.dek instanceof Uint8Array)) {
      /* المفتاح بيتحفظ في المتصفح كـ base64، وبيرجع Uint8Array عند القراءة */
      try { s.dek = unb64(s.dek); } catch (e) { s.dek = null; }
      if (s.dek && !s.dek.length) s.dek = null;
    }
    return s;
  }
  var persistOk = true;
  function setSession(s) {
    if (!s) { jdel(LS_SESSION); return true; }
    var copy = {}, k;
    for (k in s) if (s.hasOwnProperty(k)) copy[k] = s[k];
    if (s.dek) copy.dek = b64(s.dek);
    try { localStorage.setItem(LS_SESSION, JSON.stringify(copy)); persistOk = true; }
    catch (e) { persistOk = false; }
    return persistOk;
  }

  /* ------------------------------------------------------------------- firebase */
  function api(path) { return 'https://identitytoolkit.googleapis.com/v1/' + path + '?key=' + FB.apiKey; }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j }; }); });
  }
  function authError(j) {
    var m = (j && j.error && j.error.message) || 'NET';
    if (/EMAIL_EXISTS/.test(m)) return 'exists';
    if (/EMAIL_NOT_FOUND/.test(m)) return 'nouser';
    if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|MISSING_PASSWORD/.test(m)) return 'badpass';
    if (/WEAK_PASSWORD/.test(m)) return 'weak';
    if (/INVALID_EMAIL/.test(m)) return 'bademail';
    if (/TOO_MANY_ATTEMPTS|QUOTA/.test(m)) return 'toomany';
    if (/OPERATION_NOT_ALLOWED/.test(m)) return 'disabled';
    return 'net';
  }
  function signUp(email, password) {
    return post(api('accounts:signUp'), { email: email, password: password, returnSecureToken: true })
      .then(function (r) { return r.ok ? { ok: true, d: r.json } : { err: authError(r.json) }; });
  }
  function signIn(email, password) {
    return post(api('accounts:signInWithPassword'), { email: email, password: password, returnSecureToken: true })
      .then(function (r) { return r.ok ? { ok: true, d: r.json } : { err: authError(r.json) }; });
  }
  function refreshToken(rt) {
    return post('https://securetoken.googleapis.com/v1/token?key=' + FB.apiKey,
      { grant_type: 'refresh_token', refresh_token: rt })
      .then(function (r) {
        if (!r.ok) return null;
        return { idToken: r.json.id_token, refreshToken: r.json.refresh_token, exp: Date.now() + (parseInt(r.json.expires_in, 10) || 3600) * 1000 };
      });
  }
  function changePassword(idToken, newPass) {
    return post(api('accounts:update'), { idToken: idToken, password: newPass, returnSecureToken: true })
      .then(function (r) { return r.ok ? { ok: true, d: r.json } : { err: authError(r.json) }; });
  }
  function resetEmail(email) {
    return post(api('accounts:sendOobCode'), { requestType: 'PASSWORD_RESET', email: email })
      .then(function (r) { return r.ok ? { ok: true } : { err: authError(r.json) }; });
  }
  function deleteAccount(idToken) {
    return post(api('accounts:delete'), { idToken: idToken }).then(function (r) { return { ok: r.ok }; });
  }

  /* ------------------------------------------------------------------ firestore */
  var FS = 'https://firestore.googleapis.com/v1/projects/' + FB.projectId + '/databases/(default)/documents/';
  function noteErr(code) {
    try { if (code) jset(LS_ERR, code + '|' + Date.now()); else jset(LS_ERR, ''); } catch (e) { }
  }
  function fsGet(path, idToken) {
    return fetch(FS + path, { headers: { Authorization: 'Bearer ' + idToken }, cache: 'no-store' })
      .then(function (r) {
        if (r.status === 404) return null;
        if (!r.ok) return r.text().then(function (t) { throw new Error('fs ' + r.status + ' ' + t.slice(0, 120)); });
        return r.json();
      });
  }
  function fsPatch(path, fields, idToken, precondition) {
    var url = FS + path;
    if (precondition) url += '?currentDocument.updateTime=' + encodeURIComponent(precondition);
    return fetch(url, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: fields })
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error('fs ' + r.status + ' ' + t.slice(0, 160)); });
      return r.json();
    });
  }
  function fsDelete(path, idToken) {
    return fetch(FS + path, { method: 'DELETE', headers: { Authorization: 'Bearer ' + idToken } })
      .then(function (r) { return r.ok || r.status === 404; });
  }
  /* الوقت المعتمد للمقارنة هو وقت السيرفر نفسه (updateTime)، مش ساعة الجهاز.
     لو ساعة جهاز مظبوطة غلط، المقارنة بالساعة المحلية بتجمّد المزامنة للأبد. */
  function stampOf(doc) {
    if (!doc) return 0;
    var t = Date.parse(doc.updateTime || '') || 0;
    return t || (fv(doc, 'at') || 0);
  }
  function sv(v) { return { stringValue: String(v) }; }
  function iv(v) { return { integerValue: String(v) }; }
  function fv(doc, name) {
    var f = doc && doc.fields && doc.fields[name];
    if (!f) return null;
    return f.stringValue != null ? f.stringValue : (f.integerValue != null ? parseInt(f.integerValue, 10) : null);
  }

  /* --------------------------------------------------------------------- keys */
  function collect() {
    var out = {}, i, k;
    try {
      var keys = Object.keys(localStorage);
      for (i = 0; i < keys.length; i++) {
        k = keys[i];
        if (k === LS_SESSION || k === LS_LAST || k === LS_CONF) continue;
        if (k === LS_DEL) { out[k] = localStorage.getItem(k); continue; }
        if (k === 'lh-token' || k === 'lh-pass' || k === 'lh-syncbad') continue;
        if (k === 'lh_gemini_key') continue; /* مفتاح API مش بيتزامن */
        if (IS_STUDY) { if (k.indexOf('sc:') !== 0 || k === LS_CONF) continue; }
        else { if (k.indexOf('lh') !== 0) continue; }
        out[k] = localStorage.getItem(k);
      }
    } catch (e) { }
    return out;
  }
  function hasLocal() {
    var c = collect();
    if (IS_STUDY) return Object.keys(c).length > 0;
    var raw = c['lh2'];
    if (!raw) return false;
    try { var o = JSON.parse(raw); return !!(o && o.days && Object.keys(o.days).length); } catch (e) { return false; }
  }
  function empty(v) {
    if (v === undefined || v === null) return true;
    if (typeof v === 'string') {
      if (!v.trim()) return true;
      try { return empty(JSON.parse(v)); } catch (e) { return false; }
    }
    if (Array.isArray(v)) return !v.length;
    if (typeof v === 'object') return !Object.keys(v).length;
    return false;
  }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* دمج عميق: مفيش حاجة بتضيع من أي جهاز.
     - مصفوفات فيها id: اتحاد بالـ id
     - مصفوفات قيم: اتحاد
     - كائنات: دمج مفتاح بمفتاح
     - قيم مفردة: المحلي بيفضل لو مش فاضي، والبعيد بيملا الفاضي */
  /* دمج الحقول مش العناصر كلها:
     - عنصر بنفس الـ id بيتدمج حقل بحقل، والفاضي ما بيمسحش المليان (الصور تفضل).
     - عنصر متمسوح (تومبستون) بيختفي من النسختين.
     - الترتيب بيفضل زي ما هو، والجديد بيتزق آخر القايمة. */
  function isPlainObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function emptier(a, b) {
    function score(o) {
      var n = 0, k;
      for (k in o) if (o.hasOwnProperty(k)) {
        var v = o[k];
        if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) continue;
        n++;
      }
      return n;
    }
    return score(a) >= score(b) ? a : b;
  }
  function mergeItem(a, b, key, id) {
    var o = {}, k;
    for (k in a) if (a.hasOwnProperty(k)) o[k] = a[k];
    for (k in b) if (b.hasOwnProperty(k)) {
      if (!(k in o)) { o[k] = b[k]; continue; }
      var lv = o[k], rv = b[k];
      if (isPlainObj(lv) && isPlainObj(rv)) o[k] = mergeItem(lv, rv, key, id);
      else if (Array.isArray(lv) && Array.isArray(rv)) o[k] = deepMerge(lv, rv, key);
      else if (lv === null || lv === undefined || lv === '') o[k] = rv;
      /* عدّاد بقى صفر عند جهة ومش صفر عند التانية: ناخد اللي فيه رقم (الأرقام مش بتتصفر) */
      else if (lv === 0 && typeof rv === 'number' && rv !== 0) o[k] = rv;
      else if (rv === null || rv === undefined || rv === '') { /* سيب المليان */ }
      else o[k] = emptier(lv, rv) === lv ? lv : rv;
    }
    return o;
  }
  function deepMerge(loc, rem, key) {
    if (loc === undefined || loc === null) return rem;
    if (rem === undefined || rem === null) return loc;
    if (Array.isArray(loc) && Array.isArray(rem)) {
      if (!loc.length) return rem;
      if (!rem.length) return loc;
      var byId = isPlainObj(loc[0]) && loc[0].id !== undefined;
      if (byId) {
        var tomb = (typeof tombs === 'object' && tombs && tombs[key]) ? tombs[key] : {};
        var rmap = {}, out = [], seen = {};
        rem.forEach(function (x) { if (isPlainObj(x) && x.id !== undefined) rmap[x.id] = x; });
        loc.forEach(function (x) {
          if (!isPlainObj(x) || x.id === undefined) return;
          if (seen[x.id] || tomb[x.id]) return;
          seen[x.id] = 1;
          out.push(rmap[x.id] ? mergeItem(x, rmap[x.id], key, x.id) : x);
        });
        rem.forEach(function (x) {
          if (!isPlainObj(x) || x.id === undefined) return;
          if (seen[x.id] || tomb[x.id]) return;
          seen[x.id] = 1; out.push(x);
        });
        return out;
      }
      var outp = loc.slice();
      rem.forEach(function (x) { if (!outp.some(function (y) { return same(y, x); })) outp.push(x); });
      return outp;
    }
    if (isObj(loc) && isObj(rem)) {
      var o = {}, k;
      for (k in loc) if (loc.hasOwnProperty(k)) o[k] = loc[k];
      for (k in rem) if (rem.hasOwnProperty(k)) o[k] = (k in o) ? deepMerge(o[k], rem[k], (key ? key + '.' + k : k)) : rem[k];
      return o;
    }
    if (loc === '') return rem;
    if (rem === '' || rem === null) return loc;
    /* عدّاد صفر عند جهة ومش صفر عند التانية: ناخد اللي فيه رقم */
    if (loc === 0 && typeof rem === 'number' && rem !== 0) return rem;
    return loc;
  }

  var tombs = {};
  function mergeInto(remote) {
    var applied = 0, conflicts = [];
    try { conflicts = JSON.parse(jget(LS_CONF) || '[]'); } catch (e) { conflicts = []; }
    try { tombs = JSON.parse((remote && remote[LS_DEL]) || '{}') || {}; } catch (e) { tombs = {}; }
    /* بنشيل التومبستون معانا كمان، عشان لو الجهاز ده رفع بعدين مايرجّعش العنصر المتمسوح */
    try {
      if (tombs && Object.keys(tombs).length) {
        var mine = JSON.parse(jget(LS_DEL) || '{}') || {};
        Object.keys(tombs).forEach(function (k) {
          mine[k] = mine[k] || {};
          Object.keys(tombs[k]).forEach(function (id) { if (!mine[k][id]) mine[k][id] = tombs[k][id]; });
        });
        jset(LS_DEL, JSON.stringify(mine));
      }
    } catch (e2) { }
    Object.keys(remote).forEach(function (k) {
      if (k === LS_CONF || k === LS_DEL) return;
      var loc = jget(k);
      if (loc === null || loc === undefined || loc === '') { jset(k, remote[k]); applied++; return; }
      if (loc === remote[k]) return;
      var L, R;
      try { L = JSON.parse(loc); R = JSON.parse(remote[k]); } catch (e) {
        conflicts.push({ at: Date.now(), key: k });
        return;
      }
      var M = deepMerge(L, R, k);
      if (!same(M, L)) { jset(k, JSON.stringify(M)); applied++; }
    });
    try { jset(LS_CONF, JSON.stringify(conflicts.slice(-40))); } catch (e) { }
    return applied;
  }

  /* بعد الدمج، التطبيق لازم يشوف البيانات الجديدة */
  function refreshApp() {
    try {
      if (!IS_STUDY && typeof window.__lhReload === 'function') { window.__lhReload(); return; }
      if (typeof location !== 'undefined' && location.reload) { location.reload(); return; }
    } catch (e) { }
  }

  /* ---------------------------------------------------------------------- sync */
  /* وضع الأمان: مفيش رفع ولا تنزيل خالص لحد ما يتشال بإيد */
  function safeNow() {
    /* وضع الأمان شغال على كل حساب حقيقي. الاستثناء الوحيد: حسابات الاختبار kai.*@example.com */
    var e = String((S && S.email) || '').toLowerCase();
    return !(/^kai\./.test(e) && /@example\.com$/.test(e));
  }
  var S = session();
  var busy = false, pending = null, timer = null;
  var sessionPass = ''; /* في الذاكرة بس، بيتفضى مع إغلاق الصفحة */

  function metaPath() { return 'u/' + S.uid + '/apps/' + APP; }
  function chunkPath(i) { return metaPath() + '/chunks/' + i; }

  function ensureToken() {
    if (!S) return Promise.reject(new Error('nosession'));
    if (S.exp && S.exp - Date.now() > 120000) return Promise.resolve(S);
    return refreshToken(S.refreshToken).then(function (t) {
      if (!t) { setSession(null); S = null; throw new Error('expired'); }
      S.idToken = t.idToken; S.refreshToken = t.refreshToken; S.exp = t.exp;
      setSession(S);
      return S;
    });
  }

  /* الرفع: بنقارن نسخة السيرفر باللي شفناه آخر مرة.
     لو حد تاني كتب، بننزّل وندمج الأول وبعدين نرفع — عشان جهاز ميفرمش شغل التاني. */
  function push() {
    if (safeNow()) return Promise.resolve({ err: 'safe' });
    if (!S || !S.dek) return Promise.resolve({ err: 'nosession' });
    return ensureToken().then(function (s) {
      return fsGet(metaPath(), s.idToken).then(function (doc) {
        var serverAt = stampOf(doc);
        var last = parseInt(jget(LS_LAST) || '0', 10);
        /* نفس الحساب بس مفتاح مختلف = النسختين مش هيتقروا. مش بنكتب فوق حاجة مش قادرين نقراها */
        if (doc && fv(doc, 'salt') && S.salt && fv(doc, 'salt') !== S.salt) { markKey(); return { err: 'key' }; }
        if (doc && serverAt > last) {
          return pullDoc(s, doc, true, true).then(function (r) {
            if (r && r.err === 'key') { markKey(); return { err: 'key' }; }
            return writeDoc(s, doc && doc.updateTime, 1).then(function (w) {
              if (r && r.applied > 0) afterMergeRefresh();
              return w;
            });
          });
        }
        return writeDoc(s, doc && doc.updateTime, 1);
      });
    }).catch(function (e) {
      var m = String(e && e.message || e);
      var c = /401|403/.test(m) ? 'auth' : 'net'; noteErr(c); return { err: c, detail: m };
    });
  }

  /* المسح بيتحوّل لتومبستون: بنقارن آخر حاجة اترفعت بالحالة الحالية،
     وأي عنصر اختفى بنسجّل إنه متمسوح عشان مايرجعش من جهاز تاني. */
  var lastSnap = null;
  function diffDeletes(oldP, newP) {
    if (!oldP) return 0;
    var tombs = {};
    try { tombs = JSON.parse(jget(LS_DEL) || '{}') || {}; } catch (e) { tombs = {}; }
    var n = 0, now = Date.now();
    function walk(path, a, b) {
      if (Array.isArray(a)) {
        if (!a.length || !isPlainObj(a[0]) || a[0].id === undefined) return;
        var keep = {};
        (Array.isArray(b) ? b : []).forEach(function (x) { if (isPlainObj(x) && x.id !== undefined) keep[x.id] = 1; });
        a.forEach(function (x) {
          if (!isPlainObj(x) || x.id === undefined) return;
          if (keep[x.id]) return;
          tombs[path] = tombs[path] || {};
          if (!tombs[path][x.id]) { tombs[path][x.id] = now; n++; }
        });
        return;
      }
      if (isPlainObj(a)) {
        var bObj = isPlainObj(b) ? b : {};
        Object.keys(a).forEach(function (k) { walk(path + '.' + k, a[k], bObj[k]); });
      }
    }
    Object.keys(oldP).forEach(function (k) {
      if (k === LS_DEL || k === LS_CONF) return;
      var a, b;
      try { a = JSON.parse(oldP[k]); } catch (e) { return; }
      try { b = JSON.parse(newP[k] || 'null'); } catch (e) { b = null; }
      walk(k, a, b);
    });
    var cutoff = now - 60 * 24 * 3600 * 1000;
    Object.keys(tombs).forEach(function (k) {
      var ids = Object.keys(tombs[k]).filter(function (id) { return tombs[k][id] > cutoff; });
      if (!ids.length) { delete tombs[k]; return; }
      var o = {};
      ids.slice(-500).forEach(function (id) { o[id] = tombs[k][id]; });
      tombs[k] = o;
    });
    if (n) jset(LS_DEL, JSON.stringify(tombs));
    return n;
  }

  function writeDoc(s, precondition, retries) {
    diffDeletes(lastSnap, collect());
    var cur = collect();
    return sealData(S.dek, cur).then(function (blob) {
      var b = blob.ct, n = Math.max(1, Math.ceil(b.length / CHUNK)), jobs = [], i;
      for (i = 0; i < n; i++) {
        (function (idx, part) { jobs.push(fsPatch(chunkPath(idx), { b: sv(part) }, s.idToken)); })(i, b.slice(i * CHUNK, (i + 1) * CHUNK));
      }
      return Promise.all(jobs).then(function () {
        var at = Date.now();
        var fields = {
          iv: sv(blob.iv), n: iv(n), ver: iv(S.derived ? 3 : 2), at: iv(at), size: iv(b.length), app: sv(APP),
          chIv: sv(S.chain ? S.chain.iv : ''), chCt: sv(S.chain ? S.chain.ct : ''),
          salt: sv(S.salt), wrapIv: sv(S.wrap.iv), wrapCt: sv(S.wrap.ct),
          rIv: sv(S.rec ? S.rec.iv : ''), rCt: sv(S.rec ? S.rec.ct : '')
        };
        return fsPatch(metaPath(), fields, s.idToken, precondition).then(function (res) {
          jset(LS_LAST, String((res && Date.parse(res.updateTime || '')) || at));
          lastSnap = cur;
          noteErr('');
          return pruneChunks(s, n);
        }).then(function () { return { ok: true, at: at }; },
          function (e) {
            /* حد كتب في نفس اللحظة: ندمج ونجرب تاني مرة واحدة */
            if (retries > 0 && /409|412|FAILED_PRECONDITION|ABORTED/.test(String(e && e.message))) {
              return fsGet(metaPath(), s.idToken).then(function (doc) {
                if (!doc) return { err: 'net' };
                return pullDoc(s, doc, true, true).then(function () { return writeDoc(s, doc.updateTime, retries - 1); });
              });
            }
            throw e;
          });
      });
    });
  }

  var LS_KEYBAD = IS_STUDY ? 'sc-acct-keybad' : 'lh-acct-keybad';
  function markKey() { jset(LS_KEYBAD, '1'); }
  function clearKey() { jdel(LS_KEYBAD); }
  function keyBad() { return jget(LS_KEYBAD) === '1'; }

  /* الجهاز ده عنده مفتاح مختلف عن اللي على السيرفر (حصل لما اتنين دخلوا في نفس الوقت
     وأول واحد فيهم عمل مفتاح لوحده). بناخد مفتاح السيرفر بكلمة السر — مرة واحدة بس. */
  /* لو كلمة السر لسه في الذاكرة من الدخول، بنظبط المفتاح لوحده من غير ما نسأل */
  function autoHeal() {
    /* متوقف مؤقتاً: مفيش أي حاجة تلقائية بتسأل أو بتصلّح من غير ما تدوس بنفسها */
    return Promise.resolve({ skipped: true });
    /* eslint-disable no-unreachable */
    if (!keyBad() || !sessionPass) return Promise.resolve({ skipped: true });
    return adoptKey(sessionPass);
  }

  /* ترقية جهاز عنده المفتاح القديم: نشتق مفتاح جديد من كلمة السر، ونلفه بالقديم
     عشان كود الاستعادة يفضل شغال، ونرفع البيانات مشفرة بالمفتاح الجديد. */
  function upgradeKey(password, saltB, oldDek) {
    return deriveDek(password, saltB).then(function (newDek) {
      return rawWrap(oldDek, newDek).then(function (chain) {
        return wrapKey(newDek, password, saltB).then(function (w) {
          S.dek = newDek; S.derived = true; S.wrap = w; S.chain = chain;
          setSession(S);
          return push();
        });
      });
    });
  }

  function adoptKey(password) {
    if (!S) return Promise.resolve({ err: 'nosession' });
    return ensureToken().then(function (s) {
      return fsGet(metaPath(), s.idToken).then(function (doc) {
        if (!doc) return { err: 'empty' };
        var saltB;
        try { saltB = unb64(fv(doc, 'salt') || ''); } catch (e) { return { err: 'bad' }; }
        var wrapped = { iv: fv(doc, 'wrapIv'), ct: fv(doc, 'wrapCt') };
        var dverA = fv(doc, 'ver') || 2;
        if (dverA >= 3) {
          return deriveDek(String(password || ''), saltB).then(function (dekRaw) {
            S.dek = dekRaw; S.salt = b64(saltB); S.derived = true;
            if (fv(doc, 'chCt')) S.chain = { iv: fv(doc, 'chIv'), ct: fv(doc, 'chCt') };
            var savedA = setSession(S);
            clearKey();
            return pullDoc(s, doc, true, true).then(function (r) {
              return push().then(function (w) {
                return { ok: true, applied: (r && r.applied) || 0, pushed: !!(w && w.ok), saved: savedA };
              });
            });
          }, function () { return { err: 'badpass' }; });
        }
        return unwrapKey(wrapped, String(password || ''), saltB).then(function (dekRaw) {
          S.dek = dekRaw;
          S.salt = b64(saltB);
          S.wrap = wrapped;
          if (fv(doc, 'rCt')) S.rec = { iv: fv(doc, 'rIv'), ct: fv(doc, 'rCt') };
          var saved = setSession(S);
          clearKey();
          return pullDoc(s, doc, true, true).then(function (r) {
            return push().then(function (w) {
              return { ok: true, applied: (r && r.applied) || 0, pushed: !!(w && w.ok), saved: saved };
            });
          });
        }, function () { return { err: 'badpass' }; });
      });
    }).catch(function (e) {
      var m = String(e && e.message || e);
      var c2 = /401|403/.test(m) ? 'auth' : 'net'; noteErr(c2); return { err: c2 };
    });
  }

  function afterMergeRefresh() {
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    refreshApp();
  }

  function pruneChunks(s, n) {
    return fsGet(metaPath() + '/chunks', s.idToken).catch(function () { return null; }).then(function (list) {
      if (!list || !list.documents) return;
      var extra = list.documents.filter(function (d) { return parseInt(String(d.name).split('/').pop(), 10) >= n; });
      return Promise.all(extra.map(function (d) {
        return fsDelete(String(d.name).replace('https://firestore.googleapis.com/v1/', ''), s.idToken);
      }));
    });
  }

  function pullDoc(s, doc, force, silent) {
    var at = stampOf(doc);
    var last = parseInt(jget(LS_LAST) || '0', 10);
    if (!force && at <= last) return Promise.resolve({ same: true, at: at });
    var n = fv(doc, 'n') || 1, ivv = fv(doc, 'iv'), jobs = [], i;
    for (i = 0; i < n; i++) jobs.push(fsGet(chunkPath(i), s.idToken));
    return Promise.all(jobs).then(function (docs) {
      var b = docs.map(function (d) { return d ? (fv(d, 'b') || '') : ''; }).join('');
      return openData(S.dek, { iv: ivv, ct: b }).then(function (remote) {
        var applied = mergeInto(remote);
        jset(LS_LAST, String(at));
        noteErr('');
        if (applied > 0 && !quiet && !silent) refreshApp();
        return { applied: applied, at: at };
      }, function () { markKey(); return { err: 'key' }; });
    });
  }

  var quiet = false;
  function pull(force) {
    if (safeNow()) return Promise.resolve({ err: 'safe' });
    if (!S || !S.dek) return Promise.resolve({ err: 'nosession' });
    return ensureToken().then(function (s) {
      return fsGet(metaPath(), s.idToken).then(function (doc) {
        if (!doc) return { empty: true };
        if (fv(doc, 'salt') && S.salt && fv(doc, 'salt') !== S.salt) { markKey(); return { err: 'key' }; }
        return pullDoc(s, doc, force);
      });
    }).catch(function (e) {
      var m = String(e && e.message || e);
      var c = /401|403/.test(m) ? 'auth' : 'net'; noteErr(c); return { err: c, detail: m };
    });
  }

  /* كل شوية بنبص: لو جهاز تاني كتب حاجة، بنجيبها ونحدّث الشاشة.
     مش بنعمل refresh لو فيه خانة بتتكتب، عشان مفيش حاجة تتلخبط وهي بتكتب. */
  function autoPull() {
    if (!S || !S.dek) return;
    if (document.hidden) return;
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    pull(false);
  }
  function startWatch() {
    if (!S || !S.dek) return;
    setInterval(autoPull, 45000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(autoPull, 1200); });
    window.addEventListener('focus', function () { setTimeout(autoPull, 1200); });
    window.addEventListener('online', function () { setTimeout(autoPull, 800); });
  }

  function schedule() {
    if (!S || !S.dek) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; push(); }, 2500);
  }
  /* أي كتابة في localStorage من التطبيق بتفعّل الرفع بعد شوية */
  (function hook() {
    try {
      var orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        var r = orig.apply(this, arguments);
        try {
          if (k !== LS_SESSION && k !== LS_LAST && k !== LS_CONF && k !== 'lh-token' && k !== 'lh-pass' && k !== 'lh-syncbad') {
            if (IS_STUDY ? (k.indexOf('sc:') === 0) : (k.indexOf('lh') === 0)) schedule();
          }
        } catch (e) { }
        return r;
      };
    } catch (e) { }
  })();

  /* ------------------------------------------------------------------ migration */
  /* من الجهاز ده: بيانات المتصفح بتطلع مع أول دخول. ولو فيه عبارة قديمة محفوظة
     والتوكن القديم لسه على الجهاز، بنجيب الملف المشفّر القديم من GitHub ونفكّه
     ونضمّه — من غير ما نمسح حاجة على المستودع. */
  function migrateOld() {
    var pass = jget('lh-pass'), tok = jget('lh-token');
    if (!pass || !tok) return Promise.resolve({ skipped: true });
    return fetch('https://api.github.com/repos/saraoraalex-debug/life-dashboard-sync/contents/' + (IS_STUDY ? 'study.json' : 'data.json'),
      { headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (f) {
        if (!f || !f.content) return { skipped: true };
        var blob = JSON.parse(dec(unb64(String(f.content).replace(/\s/g, ''))));
        var salt = enc('lh-sync-v1');
        return crypto.subtle.importKey('raw', enc(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
          return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' },
            base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        }).then(function (k) {
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, k, unb64(blob.ct));
        }).then(function (pt) {
          var old = JSON.parse(dec(pt));
          var applied = mergeInto(old);
          return { applied: applied };
        });
      }).catch(function () { return { skipped: true }; });
  }

  /* ----------------------------------------------------------------------- API */
  window.LHAcct = {
    app: APP,
    session: function () { return S; },
    isOn: function () { return !!(S && S.dek); },
    email: function () { return S ? S.email : ''; },
    /* إنشاء حساب جديد */
    create: function (email, password) {
      email = String(email || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return Promise.resolve({ err: 'bademail' });
      if (String(password || '').length < 8) return Promise.resolve({ err: 'weak' });
      sessionPass = password;
      return signUp(email, password).then(function (r) {
        if (r.err) return r;
        var salt = rand(16);
        return deriveDek(password, salt).then(function (dek) { return wrapKey(dek, password, salt).then(function (wrap) {
          var rc = recoveryCode();
          return wrapKey(dek, normRecovery(rc), salt).then(function (rec) {
            S = {
              uid: r.d.localId, email: r.d.email, idToken: r.d.idToken, refreshToken: r.d.refreshToken,
              exp: Date.now() + 3600000, salt: b64(salt), dek: dek, wrap: wrap, rec: rec, created: Date.now()
            };
            S.derived = true;
            setSession(S);
            return migrateOld().then(function (m) {
              return push().then(function (p) {
                return { ok: true, recovery: rc, migrated: (m && m.applied) || 0, pushed: !!(p && p.ok) };
              });
            });
          });
        });
        });
      });
    },
    /* دخول */
    login: function (email, password, recovery) {
      email = String(email || '').trim();
      sessionPass = password;
      return signIn(email, password).then(function (r) {
        if (r.err) return r;
        return fsGet('u/' + r.d.localId + '/apps/' + APP, r.d.idToken).then(function (doc) {
          if (!doc) {
            /* حساب موجود بس مالوش بيانات لهذا التطبيق: نبدأ من بيانات الجهاز */
            var salt = rand(16), dek = rand(32);
            return wrapKey(dek, password, salt).then(function (wrap) {
              var rc = recoveryCode();
              return wrapKey(dek, normRecovery(rc), salt).then(function (recw) {
                S = {
                  uid: r.d.localId, email: r.d.email, idToken: r.d.idToken, refreshToken: r.d.refreshToken,
                  exp: Date.now() + 3600000, salt: b64(salt), dek: dek, wrap: wrap, rec: recw
                };
                setSession(S);
                return push().then(function () { return { ok: true, fresh: true, recovery: rc }; });
              });
            });
          }
          var saltB = unb64(fv(doc, 'salt') || ''), wrapped = { iv: fv(doc, 'wrapIv'), ct: fv(doc, 'wrapCt') };
          var recW = fv(doc, 'rCt') ? { iv: fv(doc, 'rIv'), ct: fv(doc, 'rCt') } : null;
          var chW = fv(doc, 'chCt') ? { iv: fv(doc, 'chIv'), ct: fv(doc, 'chCt') } : null;
          var dver = fv(doc, 'ver') || 2;
          function finish(dekRaw, how) {
            quiet = true;
            var derivedNow = (how === 'derived' || how === 'chain');
            S = {
              uid: r.d.localId, email: r.d.email, idToken: r.d.idToken, refreshToken: r.d.refreshToken,
              exp: Date.now() + 3600000, salt: b64(saltB), dek: dekRaw, wrap: wrapped, rec: recW,
              chain: chW || null, derived: derivedNow
            };
            setSession(S);
            return pull(true).then(function (p) {
              return { ok: true, how: how, applied: (p && p.applied) || 0, empty: !!(p && p.empty) };
            });
          }
          if (dver >= 3) {
            /* المفتاح بيتولّد من كلمة السر: نفس الكلمة = نفس المفتاح على أي جهاز */
            return deriveDek(password, saltB).then(function (dekRaw) {
              return finish(dekRaw, 'derived');
            }, function () { return { err: 'net' }; });
          }
          return unwrapKey(wrapped, password, saltB).then(function (dekRaw) {
            return finish(dekRaw, 'pass').then(function (res) {
              if (!res || !res.ok) return res;
              /* ترقية تلقائية: نعيد تشفير البيانات بالمفتاح المشتق من كلمة السر */
              return upgradeKey(password, saltB, dekRaw).then(function (u) {
                res.upgraded = !!(u && u.ok);
                return res;
              }, function () { return res; });
            });
          }, function () {
            if (recovery && recW) {
              return unwrapKey(recW, normRecovery(recovery), saltB).then(function (dekRaw) {
                if (!chW) return finish(dekRaw, 'recovery');
                return rawUnwrap(dekRaw, chW).then(function (cur) { return finish(cur, 'chain'); },
                  function () { return finish(dekRaw, 'recovery'); });
              }, function () { return { err: 'badrecovery' }; });
            }
            return { err: 'needrecovery' };
          });
        });
      });
    },
    logout: function () { setSession(null); S = null; },
    /* تغيير كلمة السر: بيعيد لف المفتاح بكلمة السر الجديدة — البيانات نفسها مش بتتشفر من جديد */
    changePassword: function (oldPass, newPass) {
      if (!S) return Promise.resolve({ err: 'nosession' });
      if (String(newPass || '').length < 8) return Promise.resolve({ err: 'weak' });
      var saltB = unb64(S.salt);
      return unwrapKey(S.wrap, oldPass, saltB).then(function (dekRaw) {
        return ensureToken().then(function (s) {
          return changePassword(s.idToken, newPass).then(function (r) {
            if (r.err) return r;
            S.idToken = r.d.idToken || s.idToken; S.refreshToken = r.d.refreshToken || s.refreshToken;
            S.exp = Date.now() + 3600000;
            return wrapKey(dekRaw, newPass, saltB).then(function (w) {
              S.wrap = w; setSession(S);
              return push().then(function () { return { ok: true }; });
            });
          });
        });
      }, function () { return { err: 'badpass' }; });
    },
    /* كود استعادة جديد */
    newRecovery: function (password) {
      if (!S) return Promise.resolve({ err: 'nosession' });
      var saltB = unb64(S.salt);
      return unwrapKey(S.wrap, password, saltB).then(function (dekRaw) {
        var rc = recoveryCode();
        return wrapKey(dekRaw, normRecovery(rc), saltB).then(function (w) {
          S.rec = w; setSession(S);
          return push().then(function () { return { ok: true, recovery: rc }; });
        });
      }, function () { return { err: 'badpass' }; });
    },
    sendReset: function (email) { return resetEmail(String(email || '').trim()); },
    wipe: function () {
      if (!S) return Promise.resolve({ err: 'nosession' });
      return ensureToken().then(function (s) {
        return fsGet(metaPath() + '/chunks', s.idToken).catch(function () { return null; }).then(function (list) {
          var jobs = [fsDelete(metaPath(), s.idToken)];
          if (list && list.documents) {
            list.documents.forEach(function (d) {
              jobs.push(fsDelete(String(d.name).replace('https://firestore.googleapis.com/v1/', ''), s.idToken));
            });
          }
          return Promise.all(jobs);
        }).then(function () { return deleteAccount(s.idToken); }).then(function () {
          setSession(null); S = null; return { ok: true };
        });
      });
    },
    push: push,
    pull: pull,
    safe: function () { return safeNow(); },
    tombs: function () { try { return JSON.parse(jget(LS_DEL) || '{}'); } catch (e) { return {}; } },
    _merge: function (loc, rem, key) { tombs = {}; return deepMerge(loc, rem, key || 'k'); },
    _mergeTomb: function (loc, rem, key, t) { tombs = t || {}; return deepMerge(loc, rem, key || 'k'); },
    exportPayload: function () {
      var data = collect();
      var out = { exported: new Date().toISOString(), app: APP, email: (S && S.email) || '', keys: Object.keys(data).length, data: data };
      return JSON.stringify(out);
    },
    adoptKey: adoptKey,
    autoHeal: autoHeal,
    keyBad: keyBad,
    clearKey: clearKey,
    schedule: schedule,
    hasLocal: hasLocal,
    lastSync: function () { return parseInt(jget(LS_LAST) || '0', 10); },
    lastErr: function () {
      var v = null; try { v = jget(LS_ERR); } catch (e) { }
      if (!v) return null;
      var p = String(v).split('|');
      return { code: p[0], at: parseInt(p[1] || '0', 10) };
    },
    persistOk: function () { return persistOk; },
    sessionOk: function () { try { var j = jget(LS_SESSION); if (!j) return false; var o = JSON.parse(j); return !!(o && o.dek && o.salt && o.email); } catch (e) { return false; } },
    conflicts: function () { try { return JSON.parse(jget(LS_CONF) || '[]'); } catch (e) { return []; } },
    clearConflicts: function () { jdel(LS_CONF); },
    /* تشغيل تلقائي عند فتح الصفحة */
    boot: function () {
      if (!S || !S.dek) return Promise.resolve({ off: true });
      startWatch();
      return pull(true).then(function (r) {
        if (r && r.err === 'key' && sessionPass) return autoHeal().then(function () { return pull(true); });
        if (r && !r.err) clearKey();
        return r;
      });
    }
  };
})();
