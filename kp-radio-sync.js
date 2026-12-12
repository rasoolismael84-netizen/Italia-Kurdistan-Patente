/* Kurdistan patente — Supabase radio synchronization only. TV code/data are untouched. */
(function () {
  'use strict';
  var cfg = window.KP_SUPABASE_CONFIG;
  if (!window.supabase || !cfg || !cfg.url || !cfg.publishableKey) return;
  var db = window.kpSupabaseClient || (window.kpSupabaseClient = window.supabase.createClient(cfg.url, cfg.publishableKey));
  var syncing = false;
  function msg(id, text) { var e = document.getElementById(id); if (e) e.textContent = text; }
  function radioRows(rows) {
    return (rows || []).map(function (r) {
      return { id: 'kp-radio-' + r.channel_number, _kpRemoteId: r.id, _kpRemoteNumber: r.channel_number,
        name: r.name, cat: r.category || 'ڕادیۆ', lang: r.language_group || '', url: r.stream_url || '' };
    });
  }
  async function adminCheck() {
    var s = await db.auth.getSession();
    if (!s.data || !s.data.session) throw new Error('سەرەتا بە هەژماری بەڕێوەبەر بچۆ ژوورەوە.');
    var a = await db.rpc('kp_is_admin');
    if (a.error || a.data !== true) throw new Error('دەسەڵاتی بەڕێوەبەر پشتڕاست نەکرایەوە.');
    return s.data.session.user;
  }
  async function loadRadios() {
    if (syncing || !Array.isArray(window.RADIO)) return;
    syncing = true;
    try {
      var result = await db.from('kp_channels').select('id,channel_number,name,language_group,category,stream_url,is_active')
        .eq('channel_type', 'radio').eq('is_active', true).order('channel_number');
      if (result.error) throw result.error;
      if (result.data && result.data.length) {
        var remote = radioRows(result.data);
        // Replace the page's radio list only; no TV array or TV rendering is touched.
        window.RADIO.splice(0, window.RADIO.length);
        Array.prototype.push.apply(window.RADIO, remote);
        if (typeof window.renderRadio === 'function') window.renderRadio();
        if (typeof window.populateSourceSelectors === 'function') window.populateSourceSelectors();
      }
    } catch (e) { console.warn('Radio sync:', e.message || e); }
    finally { syncing = false; }
  }
  window.addRadio = async function () {
    var nameEl = document.getElementById('newRadioName'), urlEl = document.getElementById('newRadioUrl');
    var name = (nameEl && nameEl.value || '').trim(), url = (urlEl && urlEl.value || '').trim();
    if (!name) { msg('addRadioMsg', 'ناوی ڕادیۆ بنووسە.'); return; }
    if (!/^https:\/\//i.test(url)) { msg('addRadioMsg', 'لینکی HTTPS ـی ڕاستەقینە بنووسە.'); return; }
    try {
      var user = await adminCheck();
      var max = await db.from('kp_channels').select('channel_number').eq('channel_type','radio').order('channel_number',{ascending:false}).limit(1).maybeSingle();
      if (max.error) throw max.error;
      var number = Math.max(38, Number(max.data && max.data.channel_number || 0)) + 1;
      if (number > 100) throw new Error('ژمارەی ڕادیۆ گەیشتووەتە سنووری ١٠٠ کەناڵ.');
      var ins = await db.from('kp_channels').insert({channel_type:'radio',channel_number:number,name:name,language_group:'کوردی',category:'ڕادیۆ',stream_url:url,is_active:true,created_by:user.id});
      if (ins.error) throw ins.error;
      if (nameEl) nameEl.value=''; if (urlEl) urlEl.value='';
      msg('addRadioMsg', 'ڕادیۆ لە Supabase پاشەکەوت کرا.'); await loadRadios();
    } catch (e) { msg('addRadioMsg', e.message || String(e)); }
  };
  window.saveRadioSource = async function () {
    var select = document.getElementById('radioSourceSelect'), input = document.getElementById('radioSourceUrl');
    var idx = Number(select && select.value), radio = window.RADIO[idx], url = (input && input.value || '').trim();
    if (!radio) return;
    if (!/^https:\/\//i.test(url)) { msg('radioSourceMsg','تکایە لینکی HTTPS بنووسە.'); return; }
    try {
      await adminCheck();
      if (!radio._kpRemoteId) throw new Error('ئەم کەناڵە لە Supabase تۆمار نەکراوە؛ SQL ـی بنەڕەتی ڕادیۆ جێبەجێ بکە.');
      var up = await db.from('kp_channels').update({stream_url:url}).eq('id',radio._kpRemoteId).eq('channel_type','radio');
      if (up.error) throw up.error;
      radio.url = url; msg('radioSourceMsg','لینکی '+radio.name+' لە Supabase نوێ کرایەوە.');
      if (typeof window.renderRadio === 'function') window.renderRadio();
    } catch (e) { msg('radioSourceMsg',e.message || String(e)); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadRadios, {once:true});
  else loadRadios();
})();
