/* Secure shared admin tools for Kurdistan patente. Requires 002_analytics_and_admin.sql. */
(function () {
  'use strict';
  var cfg = window.KP_SUPABASE_CONFIG;
  if (!window.supabase || !cfg || !cfg.url || !cfg.publishableKey) {
    window.unlockAdmin = function () {
      var m = document.getElementById('adminMsg');
      if (m) m.textContent = 'سیستەمی چوونەژوورەوەی پارێزراو بەردەست نییە؛ تکایە پەیوەندی Supabase بپشکنە.';
    };
    window.addEventListener('DOMContentLoaded', function () {
      var old = document.querySelector('#adminLogin input#secretInput, #adminLogin button[onclick="unlockAdmin()"]');
      if (old) old.style.display = 'none';
      var p = document.querySelector('#adminLogin p'); if (p) p.style.display = 'none';
      var m = document.getElementById('adminMsg'); if (m) m.textContent = 'چوونەژوورەوەی پارێزراو ئامادە نییە؛ پەیوەندی Supabase بپشکنە.';
    });
    return;
  }
  var db = window.kpSupabaseClient || (window.kpSupabaseClient = window.supabase.createClient(cfg.url, cfg.publishableKey));
  var status;
  var selectedVipDays = null;
  function say(id, msg, bad) { var el = document.getElementById(id); if (el) { el.textContent = msg; el.style.color = bad ? '#fca5a5' : '#86efac'; } }
  function panel() { return document.getElementById('adminPanel'); }
  function install() {
    var login = document.getElementById('adminLogin');
    if (login && !document.getElementById('kpAdminEmail')) {
      var box = document.createElement('div');
      box.innerHTML = '<div class="admin-card" style="border-color:#d6b85c"><h3>🔐 چوونەژوورەوەی پارێزراوی بەڕێوەبەر</h3><input id="kpAdminEmail" type="email" autocomplete="username" placeholder="ئیمەیڵی بەڕێوەبەر"/><input id="kpAdminPassword" type="password" autocomplete="current-password" placeholder="وشەی نهێنی Supabase"/><button class="btn" type="button" id="kpSecureAdminLogin">چوونەژوورەوەی پارێزراو</button><p id="kpSecureAdminMsg" role="status">پێویستە هەژماری بەڕێوەبەر لە Supabase دروست و لە kp_admin_users تۆمار کرابێت.</p></div>';
      login.appendChild(box);
      var old = login.querySelector('input#secretInput,button[onclick="unlockAdmin()"]');
      if (old) { old.style.display = 'none'; }
      var oldP = login.querySelector('p'); if (oldP) oldP.style.display = 'none';
      document.getElementById('kpSecureAdminLogin').addEventListener('click', secureLogin);
    }
    var p = panel();
    var legacyMedia = document.getElementById('page1MediaAdmin');
    if (legacyMedia) legacyMedia.style.display = 'none';
    if (p && !document.getElementById('kpAdminDashboard')) {
      var html = '<div class="admin-card" id="kpPage1HeroAdmin" style="border:2px solid #d6b85c;background:linear-gradient(145deg,#17243a,#0f172a)"><h3>🏳️ گۆڕینی وێنەی سەرەکیی Kurdistan Patente</h3><p style="color:#cbd5e1">وێنە یان وێنەی جووڵاو (GIF / WebP) هەڵبژێرە. دوای پاشەکەوتکردن بۆ هەموو بەکارهێنەران پیشان دەدرێت؛ چوارچێوەی چوار وەرزەکە ناگۆڕێت.</p><label>بارکردنی وێنەی نوێ (JPG / PNG / WebP / GIF — تا ٢٠ MB)</label><input id="kpHeroImageFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px"><button class="btn" type="button" id="kpUploadHeroImage">بارکردن و پیشاندانی وێنە</button><span id="kpHeroImageMsg" role="status"></span></div><img id="kpHeroImagePreview" alt="پێشبینینی وێنەی سەرەکی" style="display:none;max-width:100%;max-height:180px;object-fit:contain;border-radius:12px;margin-top:12px;border:1px solid #d6b85c"></div><div class="admin-card" id="kpPage1MediaAdmin" style="border:1px solid #d6b85c"><h3>🖼️ بەڕێوەبردنی پەڕەی ١ — ڕێکلام، لینک و ڤیدیۆ</h3><p style="color:#cbd5e1">ڕێکلام، ڤیدیۆ و وێنەکانی گەلەری لە Supabase پاشەکەوت دەکرێن و لە هەموو ئامێرەکاندا پیشان دەدرێن.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">' + [1,2,3,4,5].map(function(n){return '<div class="admin-card"><b>ڕێکلام '+n+'</b><label>ئەپلۆدکردنی وێنە</label><input type="file" accept="image/*" data-kp-ad="'+n+'"><label>یان لینکی وێنە</label><input type="url" id="kpAdImageUrl'+n+'" placeholder="https://...jpg"><label>لینکی بەستەری ڕێکلام</label><input type="url" id="kpAdTargetUrl'+n+'" placeholder="https://..."><button class="btn" type="button" data-kp-save-ad="'+n+'">پاشەکەوتکردنی ڕێکلام '+n+'</button></div>';}).join('') + '</div><div class="admin-card"><h4>🎬 ڤیدیۆی گەورەی پەڕەی یەکەم</h4><label>لینکی ڕاستەوخۆی ڤیدیۆ / Live (MP4 / HLS)</label><input id="kpAdVideoUrl" type="url" placeholder="https://...m3u8 یان .mp4"><button class="btn" type="button" id="kpSaveAdVideo">پاشەکەوتکردنی لینک</button><label>یان ئەپلۆدکردنی فایلە ڤیدیۆییەکە (تا ١٠٠ MB)</label><input id="kpAdVideoFile" type="file" accept="video/mp4,video/webm,video/quicktime"><button class="btn" type="button" id="kpUploadAdVideo">ئەپلۆدکردنی ڤیدیۆ</button><p id="kpVideoMsg"></p></div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"><label class="admin-card">گالێری ١ <input type="file" accept="image/*" data-kp-gallery="1"></label><label class="admin-card">گالێری ٢ <input type="file" accept="image/*" data-kp-gallery="2"></label></div><p id="kpMediaMsg"></p></div>' + '<div class="admin-card" id="kpAdWhatsappAdmin" style="border:1px solid #d6b85c"><h3>📱 ژمارەی واتسئاپی تایبەت بە ڕیکلام</h3><p>ئەم ژمارەیە تەنها بۆ داوای نرخەکانی ڕیکلام بەکاردێت.</p><label>ژمارە بە کۆدی وڵات، تەنها ژمارەکان</label><input id="kpAdWhatsappNumber" type="tel" inputmode="numeric" placeholder="393331234567"><button class="btn" type="button" id="kpSaveAdWhatsapp">پاشەکەوتکردنی ژمارە</button><p id="kpAdWhatsappMsg"></p></div>' + '<div class="admin-card" id="kpAdPricingAdmin" style="border:1px solid #d6b85c"><h3>💶 نرخی ڕێکلامەکان</h3><p>ئەم نرخانە تەنها بۆ بەڕێوەبەرە؛ ڕیکلامکەر بۆ داوای نرخ لە واتسئاپ پەیوەندی دەکات.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px"><label>وێنە — ٧ ڕۆژ (€)<input id="kpPriceImage7" type="number" min="0" step="0.01" value="10"></label><label>وێنە — ٣٠ ڕۆژ (€)<input id="kpPriceImage30" type="number" min="0" step="0.01" value="30"></label><label>ڤیدیۆ — ٧ ڕۆژ (€)<input id="kpPriceVideo7" type="number" min="0" step="0.01" value="20"></label><label>ڤیدیۆ — ٣٠ ڕۆژ (€)<input id="kpPriceVideo30" type="number" min="0" step="0.01" value="60"></label></div><button class="btn" type="button" id="kpSaveAdPrices">پاشەکەوتکردنی نرخەکان</button><p id="kpAdPricesMsg"></p></div>' + '<div class="admin-card" id="kpAdminDashboard" style="border:1px solid #d6b85c"><h3>📊 داشبۆردی گشتی — پێنج پەڕە</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px"><div class="admin-card"><b>کۆی سەردان</b><div id="kpTotalVisits">—</div></div><div class="admin-card"><b>سەردانی ئەمڕۆ</b><div id="kpTodayVisits">—</div></div><div class="admin-card"><b>ئۆنلاین</b><div id="kpOnline">—</div></div><div class="admin-card"><b>VIP ئۆنلاین</b><div id="kpVipOnline">—</div></div><div class="admin-card"><b>Free ئۆنلاین</b><div id="kpFreeOnline">—</div></div><div class="admin-card"><b>VIP چالاک</b><div id="kpVipActive">—</div></div></div><button class="btn" type="button" id="kpRefreshStats">نوێکردنەوەی ئامار</button><p id="kpStatsMsg"></p></div>' +
      '<div class="admin-card" id="kpVipAdmin" style="border:1px solid #d6b85c"><h3>🎟️ بەڕێوەبردنی کۆد و کاتی VIP</h3><p>پاکێجی کۆد هەڵبژێرە؛ کۆد بەپێی ماوەی پاکێج دروست دەکرێت.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px"><button class="btn" type="button" data-kp-vip-days="30">١ مانگ — €15</button><button class="btn" type="button" data-kp-vip-days="60">٢ مانگ — €25</button><button class="btn" type="button" data-kp-vip-days="90">٣ مانگ — €35</button><button class="btn" type="button" data-kp-vip-days="180">٦ مانگ — €55</button><button class="btn" type="button" data-kp-vip-days="365">١ ساڵ — €80</button><button class="btn" type="button" data-kp-vip-days="0">هەتاهەتایی — €110</button></div><p id="kpVipSelectedPackage">هیچ پاکێجێک هەڵنەبژێردراوە.</p><button class="btn" type="button" id="kpCreateVipCode" disabled>دروستکردنی کۆدی نوێ</button><p id="kpNewVipCode" dir="ltr" style="font-weight:900;letter-spacing:1px"></p><p id="kpVipCodeMsg"></p><h4>کۆدە دروستکراوەکان</h4><button class="btn" type="button" id="kpLoadVipCodes">بینینی کۆدەکان</button><div id="kpVipCodes" style="overflow-x:auto"></div><p id="kpVipCodesMsg"></p><h4>ئەندامانی VIP</h4><button class="btn" type="button" id="kpLoadVipMembers">بینینی لیستی VIP</button><div id="kpVipMembers" style="overflow-x:auto"></div><p id="kpVipMembersMsg"></p></div>';
      p.insertAdjacentHTML('afterbegin', html);
      document.getElementById('kpRefreshStats').addEventListener('click', loadStats);
      var heroInput=document.getElementById('kpHeroImageFile');
      if(heroInput) heroInput.addEventListener('change',function(){var f=heroInput.files&&heroInput.files[0];var preview=document.getElementById('kpHeroImagePreview');if(f&&preview){preview.src=URL.createObjectURL(f);preview.style.display='block';}});
      var heroButton=document.getElementById('kpUploadHeroImage');if(heroButton)heroButton.addEventListener('click',uploadHeroImage);
      loadHeroImageSettings();
      document.querySelectorAll('[data-kp-ad]').forEach(function(input){input.addEventListener('change',function(){uploadPage1Media('ad-'+input.dataset.kpAd,input.files&&input.files[0]);});});
      document.querySelectorAll('[data-kp-gallery]').forEach(function(input){input.addEventListener('change',function(){uploadPage1Gallery(Number(input.dataset.kpGallery),input.files&&input.files[0]);});});
      document.getElementById('kpSaveAdVideo').addEventListener('click',saveAdVideo);
      document.getElementById('kpUploadAdVideo').addEventListener('click',uploadAdVideo);
      document.querySelectorAll('[data-kp-save-ad]').forEach(function(b){b.addEventListener('click',function(){saveAdSettings(Number(b.dataset.kpSaveAd));});});
      loadAdSettings();
      document.getElementById('kpSaveAdPrices').addEventListener('click', saveAdPrices);
      loadAdPrices();
      document.getElementById('kpSaveAdWhatsapp').addEventListener('click', saveAdWhatsapp);
      document.querySelectorAll('[data-kp-vip-days]').forEach(function(b){b.addEventListener('click',function(){selectedVipDays=Number(b.dataset.kpVipDays);document.getElementById('kpVipSelectedPackage').textContent='پاکێجی هەڵبژێردراو: '+(selectedVipDays===0?'هەتاهەتایی':selectedVipDays+' ڕۆژ')+' — '+b.textContent;document.getElementById('kpCreateVipCode').disabled=false;});});
      document.getElementById('kpCreateVipCode').addEventListener('click', createCode);
      document.getElementById('kpLoadVipMembers').addEventListener('click', loadMembers);
      document.getElementById('kpLoadVipCodes').addEventListener('click', loadCodes);
    }
  }
  async function loadHeroImageSettings(){
    try{
      var r=await db.from('kp_page1_hero').select('image_url').eq('id',true).maybeSingle();
      if(r.error)throw r.error;
      var url=r.data&&r.data.image_url||'';
      var preview=document.getElementById('kpHeroImagePreview');
      var hero=document.getElementById('kpHeroImage');
      if(url){
        if(hero)hero.src=url;
        if(preview){preview.src=url;preview.style.display='block';}
      }
    } catch(e) {
      say('kpHeroImageMsg','بۆ چالاککردنی گۆڕینی وێنە، SQL ـی kp_page1_hero_setup.sql جێبەجێ بکە: '+(e.message||String(e)),true);
    }
  }
  async function uploadHeroImage(){
    try{
      await adminReady();
      var input=document.getElementById('kpHeroImageFile'),file=input&&input.files&&input.files[0];
      if(!file)throw new Error('سەرەتا وێنە یان GIF هەڵبژێرە.');
      if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw new Error('تەنها JPG، PNG، WebP یان GIF ڕێگەپێدراوە.');
      if(file.size>20*1024*1024)throw new Error('قەبارەی فایلەکە دەبێت لە ٢٠ MB کەمتر بێت.');
      say('kpHeroImageMsg','وێنەکە بار دەکرێت...',false);
      var ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');
      var path='hero/kp-hero-'+Date.now()+'.'+ext;
      var up=await db.storage.from('kp-page1-media').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
      if(up.error)throw up.error;
      var url=publicMediaUrl(path),u=await db.auth.getUser();
      var saved=await db.from('kp_page1_hero').upsert({id:true,image_url:url,storage_path:path,updated_at:new Date().toISOString(),updated_by:u.data.user.id},{onConflict:'id'});
      if(saved.error)throw saved.error;
      var img=document.getElementById('kpHeroImage');if(img){img.src=url;}
      var preview=document.getElementById('kpHeroImagePreview');if(preview){preview.src=url;preview.style.display='block';}
      say('kpHeroImageMsg','وێنەکە پاشەکەوت کرا و بۆ هەمووان نوێ دەبێتەوە. ✅',false);
    }catch(e){say('kpHeroImageMsg',e.message||String(e),true);}
  }
  function mediaDb() { return new Promise(function(resolve,reject){var req=indexedDB.open('kurdistan-patente-media',1);req.onupgradeneeded=function(){if(!req.result.objectStoreNames.contains('images'))req.result.createObjectStore('images',{keyPath:'id'});};req.onsuccess=function(){resolve(req.result);};req.onerror=function(){reject(req.error);};}); }
  function mediaPut(id,data){return mediaDb().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction('images','readwrite');tx.objectStore('images').put({id:id,data:data,updatedAt:Date.now()});tx.oncomplete=function(){resolve();};tx.onerror=function(){reject(tx.error);};});});}
  function mediaReadAll(){return mediaDb().then(function(db){return new Promise(function(resolve,reject){var q=db.transaction('images','readonly').objectStore('images').getAll();q.onsuccess=function(){resolve(q.result||[]);};q.onerror=function(){reject(q.error);};});});}
  function fileToData(file){return new Promise(function(resolve,reject){if(!file||!/^image\//.test(file.type)){reject(new Error('تەنها فایلێکی وێنە هەڵبژێرە.'));return;}if(file.size>8*1024*1024){reject(new Error('قەبارەی وێنەکە دەبێت کەمتر لە ٨ مێگابایت بێت.'));return;}var r=new FileReader();r.onload=function(){resolve(r.result);};r.onerror=function(){reject(new Error('خوێندنەوەی وێنەکە سەرکەوتوو نەبوو.'));};r.readAsDataURL(file);});}
  function publicMediaUrl(path){return db.storage.from('kp-page1-media').getPublicUrl(path).data.publicUrl;}
  async function saveAdSettings(slot, uploadedUrl){try{await adminReady();var imageEl=document.getElementById('kpAdImageUrl'+slot),targetEl=document.getElementById('kpAdTargetUrl'+slot);var imageUrl=uploadedUrl||((imageEl&&imageEl.value)||'').trim();var targetUrl=((targetEl&&targetEl.value)||'').trim();if(imageUrl&&!/^https:\/\//i.test(imageUrl))throw new Error('لینکی وێنە دەبێت بە https:// دەست پێ بکات.');if(targetUrl&&!/^https:\/\//i.test(targetUrl))throw new Error('لینکی ڕێکلام دەبێت بە https:// دەست پێ بکات.');var r=await db.from('kp_page1_ads').upsert({slot:slot,image_url:imageUrl||null,target_url:targetUrl||null,updated_at:new Date().toISOString(),updated_by:(await db.auth.getUser()).data.user.id},{onConflict:'slot'});if(r.error)throw r.error;if(imageEl)imageEl.value=imageUrl;say('kpMediaMsg','ڕێکلامی '+slot+' پاشەکەوت کرا.',false);}catch(e){say('kpMediaMsg',e.message||String(e),true);}}
  async function uploadPage1Media(id,file){if(!file)return;try{await adminReady();if(!/^image\//.test(file.type)||file.size>8*1024*1024)throw new Error('وێنە دەبێت لە ٨ MB بچووکتر بێت.');var slot=Number(String(id).replace('ad-',''));if(!Number.isInteger(slot)||slot<1||slot>5)throw new Error('ژمارەی ڕێکلام نادروستە.');var ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');var path='ads/ad-'+slot+'-'+Date.now()+'.'+ext;var up=await db.storage.from('kp-page1-media').upload(path,file,{upsert:true,contentType:file.type});if(up.error)throw up.error;await saveAdSettings(slot,publicMediaUrl(path));}catch(e){say('kpMediaMsg',e.message||String(e),true);}}
  async function loadAdSettings(){try{var r=await db.from('kp_page1_ads').select('slot,image_url,target_url');if(r.error)throw r.error;(r.data||[]).forEach(function(x){var i=document.getElementById('kpAdImageUrl'+x.slot),t=document.getElementById('kpAdTargetUrl'+x.slot);if(i)i.value=x.image_url||'';if(t)t.value=x.target_url||'';});var v=await db.from('kp_page1_settings').select('video_url,advertising_whatsapp_number').eq('id',true).maybeSingle();if(!v.error){var e=document.getElementById('kpAdVideoUrl');if(e)e.value=v.data&&v.data.video_url||'';var w=document.getElementById('kpAdWhatsappNumber');if(w)w.value=v.data&&v.data.advertising_whatsapp_number||'';}}catch(e){say('kpMediaMsg','پێویستە SQL ـەکانی 003_page1_ads_storage.sql و 005_ad_whatsapp_contact.sql جێبەجێ بکرێن: '+(e.message||String(e)),true);}}
  async function saveAdVideo(){try{await adminReady();var e=document.getElementById('kpAdVideoUrl'),url=(e&&e.value||'').trim();if(url&&!/^https:\/\//i.test(url))throw new Error('لینکی ڤیدیۆ دەبێت بە https:// دەست پێ بکات.');var u=await db.auth.getUser();var r=await db.from('kp_page1_settings').upsert({id:true,video_url:url||null,updated_at:new Date().toISOString(),updated_by:u.data.user.id},{onConflict:'id'});if(r.error)throw r.error;say('kpVideoMsg','لینکی ڤیدیۆ پاشەکەوت کرا.',false);}catch(e){say('kpVideoMsg',e.message||String(e),true);}}
  async function uploadAdVideo(){try{await adminReady();var input=document.getElementById('kpAdVideoFile'),file=input&&input.files&&input.files[0];if(!file)throw new Error('سەرەتا فایلێکی ڤیدیۆ هەڵبژێرە.');if(!/^video\/(mp4|webm|quicktime)$/.test(file.type)||file.size>100*1024*1024)throw new Error('تەنها MP4 / WebM / MOV تا ١٠٠ MB ڕێگەپێدراوە.');say('kpVideoMsg','ڤیدیۆکە بار دەکرێت...',false);var ext=(file.name.split('.').pop()||'mp4').toLowerCase().replace(/[^a-z0-9]/g,'');var path='videos/page1-'+Date.now()+'.'+ext;var up=await db.storage.from('kp-page1-media').upload(path,file,{upsert:true,contentType:file.type});if(up.error)throw up.error;var url=publicMediaUrl(path),e=document.getElementById('kpAdVideoUrl');if(e)e.value=url;await saveAdVideo();}catch(e){say('kpVideoMsg',e.message||String(e),true);}}
  async function uploadPage1Gallery(n,file){if(!file)return;try{await adminReady();if(![1,2].includes(n))throw new Error('ژمارەی گەلەری نادروستە.');if(!/^image\//.test(file.type)||file.size>8*1024*1024)throw new Error('وێنە دەبێت لە ٨ MB بچووکتر بێت.');var count=await db.from('kp_page1_gallery').select('id',{count:'exact',head:true}).eq('gallery_no',n);if(count.error)throw count.error;if((count.count||0)>=50)throw new Error('گالێری '+n+' گەیشتووەتە ٥٠ وێنە.');var ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');var path='gallery/'+n+'/gallery-'+Date.now()+'.'+ext;var up=await db.storage.from('kp-page1-media').upload(path,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;var url=publicMediaUrl(path);var user=await db.auth.getUser();var row=await db.from('kp_page1_gallery').insert({gallery_no:n,image_url:url,storage_path:path,created_by:user.data.user.id});if(row.error)throw row.error;say('kpMediaMsg','وێنە بۆ گالێری '+n+' لە Supabase پاشەکەوت کرا.',false);}catch(e){say('kpMediaMsg',e.message||String(e),true);}}
  async function saveAdWhatsapp(){try{await adminReady();var el=document.getElementById('kpAdWhatsappNumber'),number=(el&&el.value||'').replace(/\D/g,'');if(number.length<8||number.length>15)throw new Error('ژمارەکە بە کۆدی وڵات بنووسە؛ لە ٨ تا ١٥ ژمارە.');var u=await db.auth.getUser();var r=await db.from('kp_page1_settings').upsert({id:true,advertising_whatsapp_number:number,updated_at:new Date().toISOString(),updated_by:u.data.user.id},{onConflict:'id'});if(r.error)throw r.error;if(el)el.value=number;say('kpAdWhatsappMsg','ژمارەی واتسئاپی ڕیکلام پاشەکەوت کرا.',false);}catch(e){say('kpAdWhatsappMsg',e.message||String(e),true);}}
  async function loadAdPrices(){try{var r=await db.from('kp_ad_pricing').select('media_type,days,price_eur');if(r.error)throw r.error;(r.data||[]).forEach(function(x){var id='kpPrice'+(x.media_type==='image'?'Image':'Video')+x.days;var el=document.getElementById(id);if(el)el.value=Number(x.price_eur).toFixed(2);});}catch(e){say('kpAdPricesMsg','نرخەکان هێشتا لە Supabase دامەزراون نییە؛ SQL ـی 004 جێبەجێ بکە.',true);}}
  async function saveAdPrices(){try{await adminReady();var items=[['image',7,'kpPriceImage7'],['image',30,'kpPriceImage30'],['video',7,'kpPriceVideo7'],['video',30,'kpPriceVideo30']].map(function(x){var el=document.getElementById(x[2]),price=Number(el&&el.value);if(!Number.isFinite(price)||price<0||price>100000)throw new Error('نرخ دەبێت لە ٠ تا ١٠٠٠٠٠ یۆرۆ بێت.');return {media_type:x[0],days:x[1],price_eur:price,updated_at:new Date().toISOString(),updated_by:null};});var u=await db.auth.getUser();items.forEach(function(x){x.updated_by=u.data.user.id;});var r=await db.from('kp_ad_pricing').upsert(items,{onConflict:'media_type,days'});if(r.error)throw r.error;say('kpAdPricesMsg','نرخەکانی ڕێکلام پاشەکەوت کران.',false);}catch(e){say('kpAdPricesMsg',e.message||String(e),true);}}

  async function secureLogin() {
    var email = (document.getElementById('kpAdminEmail') || {}).value || '';
    var password = (document.getElementById('kpAdminPassword') || {}).value || '';
    say('kpSecureAdminMsg', 'چاوەڕێ بکە...', false);
    var r = await db.auth.signInWithPassword({ email: email.trim(), password: password });
    if (r.error) { say('kpSecureAdminMsg', 'چوونەژوورەوە سەرکەوتوو نەبوو: ' + r.error.message, true); return; }
    var check = await db.rpc('kp_is_admin');
    if (check.error || check.data !== true) { await db.auth.signOut(); say('kpSecureAdminMsg', 'ئەم هەژمارە دەسەڵاتی بەڕێوەبەری نییە.', true); return; }
    var login = document.getElementById('adminLogin'); if (login) login.style.display = 'none';
    var p = panel(); if (p) p.style.display = 'block';
    say('kpSecureAdminMsg', 'چوونەژوورەوە سەرکەوتوو بوو.', false);
    loadStats(); loadMembers(); loadAdSettings(); loadAdPrices();
  }
  async function restoreAdminSession() {
    try {
      var s = await db.auth.getSession();
      if (!s.data || !s.data.session) return;
      var a = await db.rpc('kp_is_admin');
      if (a.error || a.data !== true) { await db.auth.signOut(); return; }
      var login = document.getElementById('adminLogin'); if (login) login.style.display = 'none';
      var p = panel(); if (p) p.style.display = 'block';
      say('kpSecureAdminMsg', 'دانیشتنی بەڕێوەبەر گەڕێندرایەوە.', false);
      loadStats(); loadMembers(); loadAdSettings(); loadAdPrices();
    } catch (e) { console.warn('Admin session restore:', e); }
  }
  async function adminReady() {
    var s = await db.auth.getSession();
    if (!s.data.session) throw new Error('سەرەتا بە هەژماری بەڕێوەبەر بچۆ ژوورەوە.');
    var a = await db.rpc('kp_is_admin');
    if (a.error || a.data !== true) throw new Error('دەسەڵاتی بەڕێوەبەر پشتڕاست نەکرایەوە.');
  }
  async function loadStats() {
    try { await adminReady(); var r = await db.rpc('kp_admin_get_analytics'); if (r.error) throw r.error; var d = r.data || {};
      [['kpTotalVisits','total_visits'],['kpTodayVisits','today_visits'],['kpOnline','online'],['kpVipOnline','vip_online'],['kpFreeOnline','free_online'],['kpVipActive','vip_active']].forEach(function(x){var e=document.getElementById(x[0]);if(e)e.textContent=Number(d[x[1]]||0).toLocaleString();});
      say('kpStatsMsg','ئامارەکان نوێ کرانەوە.',false);
    } catch(e) { say('kpStatsMsg',e.message||String(e),true); }
  }
  async function createCode() {
    try { await adminReady(); var days = selectedVipDays; if (days===null||!Number.isInteger(days)||days<0||days>3650) throw new Error('ماوە دەبێت ٠ (هەتاهەتایی) یان لە ١ تا ٣٦٥٠ ڕۆژ بێت.');
      var r = await db.rpc('kp_admin_create_vip_code',{p_days:days}); if(r.error) throw r.error;
      document.getElementById('kpNewVipCode').textContent = r.data || ''; say('kpVipCodeMsg',days===0?'کۆدی هەتاهەتایی دروست کرا.':'کۆد دروست کرا — '+days+' ڕۆژ.',false);
    } catch(e) { say('kpVipCodeMsg',e.message||String(e),true); }
  }
  async function loadCodes() {
    try { await adminReady(); var r=await db.rpc('kp_admin_list_vip_codes'); if(r.error) throw r.error; var rows=r.data||[]; var box=document.getElementById('kpVipCodes');
      box.innerHTML=rows.length?'<table style="width:100%;border-collapse:collapse"><thead><tr><th>کۆد</th><th>ڕۆژ</th><th>دۆخ</th><th>دروستکراوە</th></tr></thead><tbody>'+rows.map(function(x){return '<tr><td dir="ltr">'+String(x.code).replace(/[^A-Z0-9-]/g,'')+'</td><td>'+x.days+'</td><td>'+(x.used?'بەکارهاتوو':'ئامادە')+'</td><td>'+new Date(x.created_at).toLocaleDateString('it-IT')+'</td></tr>';}).join('')+'</tbody></table>':'هیچ کۆدێک نییە.'; say('kpVipCodesMsg','کۆی کۆدەکان: '+rows.length,false);
    } catch(e) { say('kpVipCodesMsg',e.message||String(e),true); }
  }
  async function loadMembers() {
    try { await adminReady(); var r=await db.rpc('kp_admin_list_vip_members'); if(r.error) throw r.error;
      var rows=r.data||[]; var html='<table style="width:100%;border-collapse:collapse"><thead><tr><th>ئیمەیڵ</th><th>دەستپێک</th><th>کۆتایی</th><th>ڕۆژ</th><th>کردار</th></tr></thead><tbody>';
      rows.forEach(function(x){var id=String(x.user_id);var esc=id.replace(/[^a-f0-9-]/gi,'');var extend=x.is_lifetime?'':'<button class="btn" type="button" data-kp-extend="'+esc+'">+30 ڕۆژ</button> ';html+='<tr><td>'+String(x.email||'هەژماری بێ ئیمەیڵ').replace(/[&<>"']/g,'')+'</td><td>'+new Date(x.started_at).toLocaleDateString('it-IT')+'</td><td>'+(x.is_lifetime?'هەتاهەتایی':(x.expires_at?new Date(x.expires_at).toLocaleDateString('it-IT'):'—'))+'</td><td>'+(x.is_lifetime?'∞':x.days_left)+'</td><td>'+extend+'<button class="btn" type="button" data-kp-revoke="'+esc+'">هەڵوەشاندنەوە</button></td></tr>';});
      html+='</tbody></table>'; var box=document.getElementById('kpVipMembers');box.innerHTML=rows.length?html:'هیچ ئەندامێکی VIPی تۆمارکراو نییە.';
      box.querySelectorAll('[data-kp-extend]').forEach(function(b){b.addEventListener('click',async function(){var q=await db.rpc('kp_admin_extend_vip',{p_user_id:b.dataset.kpExtend,p_days:30});if(q.error)say('kpVipMembersMsg',q.error.message,true);else{say('kpVipMembersMsg','٣٠ ڕۆژ زیاد کرا.',false);loadMembers();}});});
      box.querySelectorAll('[data-kp-revoke]').forEach(function(b){b.addEventListener('click',async function(){if(!confirm('دڵنیایت لە هەڵوەشاندنەوەی VIP؟'))return;var q=await db.rpc('kp_admin_revoke_vip',{p_user_id:b.dataset.kpRevoke});if(q.error)say('kpVipMembersMsg',q.error.message,true);else{say('kpVipMembersMsg','VIP هەڵوەشێندرایەوە.',false);loadMembers();loadStats();}});});
      say('kpVipMembersMsg','ژمارەی ئەندامان: '+rows.length,false);
    } catch(e) { say('kpVipMembersMsg',e.message||String(e),true); }
  }
  window.addEventListener('DOMContentLoaded', function(){ install(); restoreAdminSession(); });
  if (document.readyState !== 'loading') { install(); restoreAdminSession(); }
  window.unlockAdmin = secureLogin;
  window.lockAdmin = async function(){ await db.auth.signOut(); var l=document.getElementById('adminLogin');if(l)l.style.display='block';var p=panel();if(p)p.style.display='none'; };
  window.kpSecureAdminLogout = window.lockAdmin;
})();
