/* Kurdistan Patente - Shared Ads Renderer */
(function () {
  'use strict';

  var cfg = window.KP_SUPABASE_CONFIG;
  if (!window.supabase || !cfg || !cfg.url || !cfg.publishableKey) {
    console.warn('Supabase configuration is missing.');
    return;
  }

  var db = window.kpSupabaseClient ||
    (window.kpSupabaseClient = window.supabase.createClient(
      cfg.url,
      cfg.publishableKey
    ));

  function safeHttps(value) {
    try {
      var u = new URL(value);
      return u.protocol === 'https:' ? u.href : '';
    } catch (_) {
      return '';
    }
  }

  // Normalize WhatsApp number, including Italian mobile numbers.
  function normalizeWhatsApp(number) {
    var digits = String(number || '').replace(/\D/g, '');

    if (digits.indexOf('00') === 0) {
      digits = digits.substring(2);
    }

    // Italian mobile number entered without country code.
    if (digits.length === 10 && digits.charAt(0) === '3') {
      digits = '39' + digits;
    }

    return digits;
  }

  function renderAdWhatsapp(number) {
    var digits = normalizeWhatsApp(number);
    var existing = document.getElementById('kpAdWhatsappRequest');

    if (!digits || digits.length < 8 || digits.length > 15) {
      if (existing) existing.remove();
      return;
    }

    var host = document.getElementById('adBigPage') ||
      document.getElementById('adScreenTitle');

    if (!host) return;

    var box = existing || document.createElement('div');
    box.id = 'kpAdWhatsappRequest';

    box.style.cssText =
      'margin:14px auto;padding:14px;' +
      'border:1px solid #d6b85c;border-radius:14px;' +
      'background:#111827;color:#f8fafc;' +
      'text-align:center;max-width:760px;';

    box.innerHTML =
      '<div style="font-weight:800;margin-bottom:8px">' +
      '📢 دەتەوێت ڕیکلام بکەیت؟</div>' +
      '<div style="margin-bottom:10px">' +
      'بۆ داوای نرخەکانی ڕیکلام لە ڕێگەی واتسئاپ پەیوەندیمان پێوە بکە.' +
      '</div>' +
      '<a id="kpAdWhatsappLink" target="_blank" ' +
      'rel="noopener noreferrer" ' +
      'style="display:inline-block;padding:10px 18px;' +
      'border-radius:10px;background:#d6b85c;color:#111827;' +
      'font-weight:800;text-decoration:none">' +
      'داوای نرخەکانی ڕیکلام لە WhatsApp</a>';

    var link = box.querySelector('#kpAdWhatsappLink');

    link.href =
      'https://wa.me/' + digits +
      '?text=' + encodeURIComponent(
        'سڵاو، دەمەوێت زانیاری و نرخی ڕیکلام لە Kurdistan patente وەربگرم.'
      );

    if (!existing) {
      host.parentNode.insertBefore(box, host.nextSibling);
    }
  }

  async function load() {
    try {
      // Load advertisement images and links.
      var ads = await db
        .from('kp_page1_ads')
        .select('slot,image_url,target_url')
        .order('slot');

      if (ads.error) throw ads.error;

      (ads.data || []).forEach(function (row) {
        var slot = Number(row.slot);

        if (
          slot < 1 ||
          slot > 5 ||
          !window.adsData ||
          !window.adsData[slot - 1]
        ) return;

        window.adsData[slot - 1].img =
          safeHttps(row.image_url || '');

        window.adsData[slot - 1].targetUrl =
          safeHttps(row.target_url || '');

        window.adsData[slot - 1].desc = 'ڕێکلام ' + slot;
      });

      if (typeof window.showAd === 'function') {
        window.showAd(window.currentAd || 0);
      }

      // Load shared gallery images.
      var gallery = await db
        .from('kp_page1_gallery')
        .select('gallery_no,image_url')
        .order('created_at');

      if (gallery.error) throw gallery.error;

      if (window.galleryData) {
        window.galleryData[1] = (gallery.data || [])
          .filter(function (x) {
            return Number(x.gallery_no) === 1;
          })
          .map(function (x) {
            return safeHttps(x.image_url);
          })
          .filter(Boolean);

        window.galleryData[2] = (gallery.data || [])
          .filter(function (x) {
            return Number(x.gallery_no) === 2;
          })
          .map(function (x) {
            return safeHttps(x.image_url);
          })
          .filter(Boolean);

        if (typeof window.refreshGalleryCount === 'function') {
          window.refreshGalleryCount(1);
          window.refreshGalleryCount(2);
        }

        var viewer = document.getElementById('galleryViewer');

        if (
          viewer &&
          viewer.style.display === 'block' &&
          typeof window.renderGalleryViewer === 'function'
        ) {
          window.renderGalleryViewer(
            Number(viewer.getAttribute('data-gallery-number') || 1)
          );
        }
      }

      // Load video and WhatsApp settings.
      var setting = await db
        .from('kp_page1_settings')
        .select('video_url,advertising_whatsapp_number')
        .eq('id', true)
        .maybeSingle();

      if (setting.error) throw setting.error;

      renderAdWhatsapp(
        setting.data &&
        setting.data.advertising_whatsapp_number || ''
      );

      var videoUrl = safeHttps(
        setting.data && setting.data.video_url || ''
      );

      var video = document.getElementById('mainAdVideo');

      if (video) {
        if (videoUrl) {
          video.src = videoUrl;
          video.load();
        } else {
          video.pause();
          video.removeAttribute('src');
          video.load();
        }
      }

    } catch (e) {
      console.warn(
        'Kurdistan patente ads loading error:',
        e && e.message ? e.message : e
      );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load, { once: true });
  } else {
    load();
  }

})();
