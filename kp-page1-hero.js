/* Kurdistan Patente - Shared Page 1 Image / GIF */
(function () {
  'use strict';

  var cfg = window.KP_SUPABASE_CONFIG;

  if (!window.supabase || !cfg || !cfg.url || !cfg.publishableKey) {
    console.error('Supabase config is missing.');
    return;
  }

  var db = window.kpSupabaseClient ||
    (window.kpSupabaseClient = window.supabase.createClient(
      cfg.url,
      cfg.publishableKey
    ));

  var BUCKET = 'kp-page1-media';

  function safeHttps(url) {
    try {
      var u = new URL(url);
      return u.protocol === 'https:' ? u.href : '';
    } catch (e) {
      return '';
    }
  }

  // وێنەی هاوبەش بۆ هەموو بەکارهێنەران
  async function loadHeroImage() {
    var result = await db
      .from('kp_page1_hero')
      .select('image_url')
      .eq('id', true)
      .maybeSingle();

    if (result.error) {
      console.warn('Hero image:', result.error.message);
      return;
    }

    if (!result.data || !result.data.image_url) return;

    var img = document.querySelector('.kurdistan-flag-canvas img');
    if (!img) return;

    var url = safeHttps(result.data.image_url);
    if (url) {
      img.src = url;
    }
  }

  // زیادکردنی بەشی ئەپلۆدکردن بۆ بەڕێوەبەر
  function installAdminUploader() {
    var panel = document.getElementById('adminPanel');

    if (!panel || document.getElementById('kpHeroUploader')) return;

    var card = document.createElement('div');
    card.id = 'kpHeroUploader';
    card.className = 'admin-card';
    card.style.cssText =
      'border:1px solid #d6b85c;padding:15px;margin:12px 0;border-radius:12px';

    card.innerHTML = `
      <h3>🖼️ گۆڕینی وێنەی سەرەکی پەڕەی یەکەم</h3>
      <p>وێنە یان GIF هەڵبژێرە؛ بۆ هەموو بەکارهێنەران نوێ دەبێتەوە.</p>
      <input id="kpHeroFile" type="file" accept="image/*">
      <button class="btn" type="button" id="kpHeroUploadBtn">
        ئەپلۆدکردن و پاشەکەوتکردن
      </button>
      <p id="kpHeroUploadStatus" role="status"></p>
    `;

    panel.appendChild(card);

    document.getElementById('kpHeroUploadBtn')
      .addEventListener('click', uploadHeroImage);
  }

  async function uploadHeroImage() {
    var input = document.getElementById('kpHeroFile');
    var status = document.getElementById('kpHeroUploadStatus');
    var button = document.getElementById('kpHeroUploadBtn');
    var file = input && input.files && input.files[0];

    if (!file) {
      status.textContent = 'تکایە وێنە یان GIF هەڵبژێرە.';
      return;
    }

    if (!file.type.startsWith('image/')) {
      status.textContent = 'تەنها فایلی وێنە و GIF قبوڵە.';
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      status.textContent = 'قەبارەی فایل نابێت لە ٢٠ MB زیاتر بێت.';
      return;
    }

    button.disabled = true;
    status.textContent = 'تکایە چاوەڕێ بکە...';

    try {
      var sessionResult = await db.auth.getSession();
      var session = sessionResult.data && sessionResult.data.session;

      if (!session) {
        throw new Error('سەرەتا وەک بەڕێوەبەر بچۆ ژوورەوە.');
      }

      var adminResult = await db.rpc('kp_is_admin');

      if (adminResult.error || adminResult.data !== true) {
        throw new Error('تەنها بەڕێوەبەر دەتوانێت وێنە بگۆڕێت.');
      }

      var extension = (file.name.split('.').pop() || 'jpg')
        .toLowerCase().replace(/[^a-z0-9]/g, '');

      var path = 'hero/page1-' + Date.now() + '.' + extension;

      var uploadResult = await db.storage
        .from(BUCKET)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

      if (uploadResult.error) throw uploadResult.error;

      var publicResult = db.storage
        .from(BUCKET)
        .getPublicUrl(path);

      var imageUrl = publicResult.data.publicUrl;

      var saveResult = await db
        .from('kp_page1_hero')
        .upsert({
          id: true,
          image_url: imageUrl,
          storage_path: path,
          updated_at: new Date().toISOString(),
          updated_by: session.user.id
        }, {
          onConflict: 'id'
        });

      if (saveResult.error) throw saveResult.error;

      status.textContent = '✅ وێنەکە بە سەرکەوتوویی پاشەکەوت کرا.';
      await loadHeroImage();

    } catch (error) {
      status.textContent = '❌ ' + (error.message || 'هەڵەیەک ڕوویدا.');
    } finally {
      button.disabled = false;
    }
  }

  function start() {
    loadHeroImage();

    var observer = new MutationObserver(function () {
      var panel = document.getElementById('adminPanel');

      if (panel && panel.style.display !== 'none') {
        installAdminUploader();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style']
    });

    installAdminUploader();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
