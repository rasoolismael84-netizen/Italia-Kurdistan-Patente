/* KP-VIP FIXED - ONLY KP + 8 HEX CODE. Old NAME-1M-1234 format is DELETED. */
(function () {
  'use strict';
  var cfg = window.KP_SUPABASE_CONFIG;
  if (!window.supabase || !cfg || !cfg.url || !cfg.publishableKey) {
    console.warn('KP-VIP: supabase-config.js not loaded before kp-vip.js');
    return;
  }
  var db = window.kpSupabaseClient || (window.kpSupabaseClient = window.supabase.createClient(cfg.url, cfg.publishableKey));

  async function ensureSession() {
    if (window.kpEnsureAuthSession) return window.kpEnsureAuthSession();
    var s = await db.auth.getSession();
    if (!s.data.session) {
      var a = await db.auth.signInAnonymously();
      if (a.error) throw a.error;
    }
  }

  function offerForDays(days, lifetime) {
    var offers = window.VIP_OFFERS || [];
    if (lifetime) return offers.find(function (o) { return o.id === 'LIFE'; }) || offers[offers.length - 1];
    return offers.find(function (o) { return Number(o.days) === Number(days); }) ||
      offers.find(function (o) { return Number(o.days) > 0 && Number(o.days) >= Number(days); }) || offers[0];
  }

  function showServerStatus(data) {
    var globalOpen = !!data.global_open;
    var lifetime = !!data.is_lifetime;
    var active = globalOpen || lifetime || !!data.active;
    if (!active) {
      localStorage.removeItem('kpatente_vip_active');
      if (typeof window.vipShowGate === 'function') window.vipShowGate();
      return;
    }
    var exp = data.expires_at ? new Date(data.expires_at).getTime() : null;
    var left = exp ? Math.max(0, Math.ceil((exp - Date.now()) / 86400000)) : 0;
    var off = offerForDays(left, lifetime);
    var act = {
      code: globalOpen ? 'GLOBAL' : (lifetime ? 'LIFETIME' : 'SUPABASE'),
      offerId: globalOpen || lifetime ? 'LIFE' : (off ? off.id : '1M'),
      name: 'VIP',
      startedAt: Date.now(),
      expiresAt: exp,
      globalOpen: globalOpen,
      isLifetime: lifetime
    };
    localStorage.setItem('kpatente_vip_active', JSON.stringify(act));
    if (typeof window.vipShowActive === 'function') window.vipShowActive(act);
  }

  /* THIS OVERWRITES the old inline vipUnlock() in page4.html.
     It MUST be loaded AFTER the inline script in page4.html, at the end of <body>. */
  window.vipUnlock = async function () {
    var inp = document.getElementById('vipCodeInput');
    var msg = document.getElementById('vipCodeMsg');
    // Normalize: remove spaces and dashes, uppercase. KP-1A2B-3C4D -> KP1A2B3C4D
    var code = (inp ? inp.value : '').trim().toUpperCase().replace(/[\s\-]/g, '');
    if (inp) inp.value = code;
    // OLD format detection - old code is deleted, tell user clearly
    if (/^[A-Z]+-(1M|2M|3M|6M|1Y|LIFE)-[0-9]{4}$/.test(code)) {
      if (msg) { msg.style.color = '#f87171'; msg.textContent = 'ئەم کۆدە کۆنە سڕاوەتەوە. کۆدی نوێ بەکاربهێنە (نموونە: KP1A2B3C4D).'; }
      return;
    }
    if (!/^KP[0-9A-F]{8}$/.test(code)) {
      if (msg) { msg.style.color = '#f87171'; msg.textContent = 'کۆدی دروست بنووسە (نموونە: KP1A2B3C4D).'; }
      return;
    }
    try {
      if (msg) { msg.style.color = '#facc15'; msg.textContent = 'کۆدەکە پشتڕاست دەکرێتەوە...'; }
      await ensureSession();
      var r = await db.rpc('kp_redeem_vip_code', { p_code: code });
      if (r.error) throw r.error;
      var d = r.data || {};
      // Server may return {ok:false, error:'...'} instead of throwing
      if (d.ok === false) throw new Error(d.error || d.message || 'کۆدەکە هەڵەیە.');
      var days = Number(d.days || 0);
      var lifetime = !!d.is_lifetime;
      var exp = d.expires_at ? new Date(d.expires_at).getTime() : null;
      var off = offerForDays(days, lifetime);
      var act = {
        code: code,
        offerId: lifetime ? 'LIFE' : (off ? off.id : '1M'),
        name: 'VIP',
        startedAt: Date.now(),
        expiresAt: exp,
        isLifetime: lifetime
      };
      localStorage.setItem('kpatente_vip_active', JSON.stringify(act));
      if (msg) { msg.style.color = '#22c55e'; msg.textContent = 'کۆد چالاک کرا و VIP کرایەوە ✅'; }
      if (typeof window.vipShowActive === 'function') window.vipShowActive(act);
    } catch (e) {
      if (msg) { msg.style.color = '#f87171'; msg.textContent = (e && e.message) || 'چالاککردنی VIP سەرکەوتوو نەبوو.'; }
    }
  };

  async function refresh() {
    try {
      await ensureSession();
      var r = await db.rpc('kp_get_vip_status');
      if (r.error) throw r.error;
      showServerStatus(r.data || {});
    } catch (e) {
      console.warn('VIP server validation is not ready:', e && e.message ? e.message : e);
      localStorage.removeItem('kpatente_vip_active');
      if (typeof window.vipShowGate === 'function') window.vipShowGate();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, { once: true });
  else refresh();
})();
