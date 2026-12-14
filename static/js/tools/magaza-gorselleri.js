/* Magaza gorseli kirpici: Google Play ve App Store medya alanlari icin hedef boyutta kirpar. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$;

  /* Dikey boyutlardan yatay karsiliklari da uretir. */
  function both(list) {
    var out = [];
    list.forEach(function (s) { out.push([s[0], s[1], 'dikey']); });
    list.forEach(function (s) { out.push([s[1], s[0], 'yatay']); });
    return out;
  }

  // Olculer: App Store Connect ve Play Console yardim sayfalari, Aralik 2026.
  var STORES = {
    play: [
      { id: 'icon', name: 'Uygulama ikonu', sizes: [[512, 512]], alpha: true,
        note: '32 bit PNG, saydamlık olabilir, en fazla 1024 KB.' },
      { id: 'feature', name: 'Öne çıkan görsel', sizes: [[1024, 500]],
        note: 'Zorunlu. JPEG ya da saydamlıksız PNG. Önemli öğeleri ortada tut; kenarlar bazı yüzeylerde kesilebilir.' },
      { id: 'phone', name: 'Telefon ekran görüntüsü', sizes: [[1080, 1920, 'dikey 9:16'], [1080, 2400, 'dikey 20:9'], [1920, 1080, 'yatay 16:9'], [2400, 1080, 'yatay 20:9']],
        note: '2 ile 8 adet. Her kenar 320 ile 3840 px arası; uzun kenar kısa kenarın en fazla 2,3 katı olabilir.' },
      { id: 'tablet7', name: '7 inç tablet ekran görüntüsü', sizes: [[1080, 1920, 'dikey 9:16'], [1920, 1080, 'yatay 16:9'], [2160, 3840, 'dikey 9:16'], [3840, 2160, 'yatay 16:9']],
        note: 'En az 4 adet. Her kenar 1080 ile 7680 px arası, 9:16 ya da 16:9.' },
      { id: 'tablet10', name: '10 inç tablet ekran görüntüsü', sizes: [[1080, 1920, 'dikey 9:16'], [1920, 1080, 'yatay 16:9'], [2160, 3840, 'dikey 9:16'], [3840, 2160, 'yatay 16:9']],
        note: 'En az 4 adet. Her kenar 1080 ile 7680 px arası, 9:16 ya da 16:9.' },
      { id: 'chromebook', name: 'Chromebook ekran görüntüsü', sizes: [[1920, 1080, 'yatay 16:9'], [3840, 2160, 'yatay 16:9'], [1080, 1920, 'dikey 9:16']],
        note: 'En az 4 adet. Her kenar 1080 ile 7680 px arası, 16:9 ya da 9:16.' },
      { id: 'xr', name: 'Android XR ekran görüntüsü', sizes: [[3840, 2400, 'önerilen'], [1920, 1200, 'en küçük']],
        note: '4 ile 8 adet, 8:5 oranında, her biri en fazla 8 MB.' },
      { id: 'wear', name: 'Wear OS ekran görüntüsü', sizes: [[384, 384, 'en küçük'], [768, 768], [1080, 1080]],
        note: '1:1 oranında. Cihaz çerçevesi, saydam arka plan ya da maske kullanma; yalnızca uygulama arayüzü görünsün.' },
      { id: 'tv', name: 'Android TV ekran görüntüsü', sizes: [[1920, 1080], [3840, 2160]],
        note: 'TV uygulamaları için en az 1 adet zorunlu. Play net ölçü vermiyor; TV ekranının 16:9 oranı kullanılır.' },
      { id: 'tvbanner', name: 'Android TV banner', sizes: [[1280, 720]],
        note: 'TV uygulamaları için zorunlu. JPEG ya da saydamlıksız PNG.' },
      { id: 'auto', name: 'Android Automotive ekran görüntüsü', sizes: [[800, 1280, 'dikey'], [1024, 768, 'yatay']],
        note: 'Gerekiyorsa en az 2 dikey ve 2 yatay. Belirli bir araç değil, genel sistem arayüzü görünmeli.' }
    ],
    apple: [
      { id: 'di-medium', name: 'iPhone, Dynamic Island orta ekran (zorunlu)', sizes: both([[1206, 2622], [1179, 2556]]),
        note: 'iPhone uygulamaları için zorunlu. Örnek: iPhone 17, iPhone 17 Pro.' },
      { id: 'di-large', name: 'iPhone, Dynamic Island büyük ekran (6.9")', sizes: both([[1320, 2868], [1290, 2796], [1260, 2736]]),
        note: 'İsteğe bağlı. Yüklenmezse Face ID büyük ekran görüntüleri kullanılır.' },
      { id: 'fid-large', name: 'iPhone, Face ID büyük ekran (6.5")', sizes: both([[1284, 2778], [1242, 2688]]),
        note: 'Dynamic Island büyük ekran görüntüsü yüklenmediyse zorunlu.' },
      { id: 'fid-medium', name: 'iPhone, Face ID orta ekran', sizes: both([[1170, 2532], [1125, 2436], [1080, 2340]]),
        note: 'İsteğe bağlı. Yüklenmezse Dynamic Island orta ekran görüntüleri kullanılır.' },
      { id: 'home-large', name: 'iPhone, ana ekran düğmeli büyük (5.5")', sizes: both([[1242, 2208]]),
        note: 'İsteğe bağlı.' },
      { id: 'home-medium', name: 'iPhone, ana ekran düğmeli orta (4.7")', sizes: both([[750, 1334]]),
        note: 'İsteğe bağlı.' },
      { id: 'home-4', name: 'iPhone, ana ekran düğmeli 4"', sizes: [[640, 1136, 'dikey'], [640, 1096, 'dikey, durum çubuksuz'], [1136, 640, 'yatay'], [1136, 600, 'yatay, durum çubuksuz']],
        note: 'İsteğe bağlı.' },
      { id: 'home-35', name: 'iPhone, ana ekran düğmeli 3.5"', sizes: [[640, 960, 'dikey'], [640, 920, 'dikey, durum çubuksuz'], [960, 640, 'yatay'], [960, 600, 'yatay, durum çubuksuz']],
        note: 'İsteğe bağlı.' },
      { id: 'duo-outer', name: 'iPhone Duo, dış ekran', sizes: both([[1398, 2034]]),
        note: 'Şu an isteğe bağlı. Nisan 2027\'den itibaren iOS 27.1 SDK ile derlenen uygulamalar için zorunlu olacak.' },
      { id: 'duo-inner', name: 'iPhone Duo, iç ekran', sizes: both([[2007, 2853]]),
        note: 'Şu an isteğe bağlı. Nisan 2027\'den itibaren iOS 27.1 SDK ile derlenen uygulamalar için zorunlu olacak.' },
      { id: 'ipad13', name: 'iPad 13" (iPad destekleniyorsa zorunlu)', sizes: both([[2064, 2752], [2048, 2732]]),
        note: 'iPad\'de çalışan uygulamalar için zorunlu.' },
      { id: 'ipad129', name: 'iPad 12.9"', sizes: both([[2048, 2732]]), note: 'İsteğe bağlı.' },
      { id: 'ipad11', name: 'iPad 11"', sizes: both([[1668, 2420], [1668, 2388], [1640, 2360], [1512, 2316], [1488, 2266]]), note: 'İsteğe bağlı.' },
      { id: 'ipad105', name: 'iPad 10.5"', sizes: both([[1668, 2224]]), note: 'İsteğe bağlı.' },
      { id: 'ipad97', name: 'iPad 9.7"', sizes: [[1536, 2048, 'dikey'], [1536, 2008, 'dikey, durum çubuksuz'], [2048, 1536, 'yatay'], [2048, 1496, 'yatay, durum çubuksuz'],
        [768, 1024, 'dikey'], [768, 1004, 'dikey, durum çubuksuz'], [1024, 768, 'yatay'], [1024, 748, 'yatay, durum çubuksuz']], note: 'İsteğe bağlı.' },
      { id: 'mac', name: 'Mac', sizes: [[2880, 1800], [2560, 1600], [1440, 900], [1280, 800]], note: 'Mac uygulamaları için zorunlu. 16:10 oranı.' },
      { id: 'tv', name: 'Apple TV', sizes: [[3840, 2160], [1920, 1080]], note: 'Apple TV uygulamaları için zorunlu.' },
      { id: 'vision', name: 'Apple Vision Pro', sizes: [[3840, 2160]], note: 'Vision Pro uygulamaları için.' },
      { id: 'watch', name: 'Apple Watch', sizes: [[422, 514, 'Ultra 4, Ultra 3'], [410, 502, 'Ultra 2, Ultra'], [416, 496, 'Series 12, 11, 10'],
        [396, 484, 'Series 9, 8, 7'], [368, 448, 'Series 6, 5, 4, SE'], [312, 390, 'Series 3, 2, 1']], note: 'Watch uygulamaları için.' }
    ]
  };

  var state = { store: 'play', field: null, size: null, img: null, mode: 'cover', zoom: 1, ox: 0, oy: 0 };
  var view = $('#view'), ctx = view.getContext('2d');

  function fillFields() {
    var sel = $('#field');
    sel.textContent = '';
    STORES[state.store].forEach(function (f, i) {
      var o = document.createElement('option');
      o.value = i; o.textContent = f.name;
      sel.appendChild(o);
    });
    // Ekran goruntusu alanini varsayilan sec
    sel.value = state.store === 'play' ? 2 : 0;
    pickField();
  }

  function pickField() {
    state.field = STORES[state.store][+$('#field').value];
    var sel = $('#size');
    sel.textContent = '';
    state.field.sizes.forEach(function (s, i) {
      var o = document.createElement('option');
      o.value = i; o.textContent = s[0] + ' × ' + s[1] + (s[2] ? ' (' + s[2] + ')' : '');
      sel.appendChild(o);
    });
    $('#fieldNote').textContent = state.field.note || '';
    pickSize();
  }

  function pickSize() {
    var s = state.field.sizes[+$('#size').value];
    state.size = { w: s[0], h: s[1], label: s[2] || '' };
    $('#fmt').disabled = false;
    if (state.field.alpha) { $('#fmt').value = 'png'; }
    resetView();
  }

  function bgColor() {
    var v = $('#bgText').value.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map(function (c) { return c + c; }).join('');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v : '#ffffff';
  }

  /* Gorselin hedef tuvaldeki yerlesimi: olcek ve sol ust kose (hedef piksel cinsinden). */
  function layout(W, H) {
    var iw = state.img.naturalWidth, ih = state.img.naturalHeight;
    var base = state.mode === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
    var s = base * state.zoom;
    var dw = iw * s, dh = ih * s;
    var x = (W - dw) / 2 + state.ox * W, y = (H - dh) / 2 + state.oy * H;
    if (state.mode === 'cover') { // bosluk kalmasin
      x = Math.min(0, Math.max(W - dw, x));
      y = Math.min(0, Math.max(H - dh, y));
    }
    return { x: x, y: y, w: dw, h: dh, s: s };
  }

  function paint(c, g, W, H, transparent) {
    g.clearRect(0, 0, W, H);
    if (!transparent) { g.fillStyle = bgColor(); g.fillRect(0, 0, W, H); }
    var L = layout(W, H);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(state.img, L.x, L.y, L.w, L.h);
    return L;
  }

  function render() {
    if (!state.img) return;
    var stage = $('#stage');
    var maxW = Math.min(stage.clientWidth || 600, 640), maxH = 460;
    var r = state.size.w / state.size.h;
    var vw = maxW, vh = vw / r;
    if (vh > maxH) { vh = maxH; vw = vh * r; }
    var dpr = window.devicePixelRatio || 1;
    view.style.width = Math.round(vw) + 'px';
    view.style.height = Math.round(vh) + 'px';
    view.width = Math.round(vw * dpr); view.height = Math.round(vh * dpr);
    paint(view, ctx, view.width, view.height, state.field.alpha);

    // Buyutme uyarisi: hedefte kullanilan kaynak piksel sayisi hedeften azsa
    var L = layout(state.size.w, state.size.h);
    var warn = $('#warn');
    if (L.s > 1.05) {
      warn.textContent = 'Görsel yaklaşık ' + L.s.toFixed(1) + ' kat büyütülüyor; sonuç bulanık görünebilir. Daha yüksek çözünürlüklü bir kaynak kullanmayı düşün.';
      warn.hidden = false;
    } else { warn.hidden = true; }
    $('#outInfo').textContent = state.size.w + ' × ' + state.size.h + ' px';
    $('#zoomVal').textContent = '%' + Math.round(state.zoom * 100);
  }

  function resetView() { state.zoom = 1; state.ox = 0; state.oy = 0; $('#zoom').value = 100; render(); }

  function load(file) {
    var err = $('#err');
    err.hidden = true;
    if (!file || !/^image\//.test(file.type)) { err.textContent = 'Lütfen bir görsel dosyası seç.'; err.hidden = false; return; }
    var img = new Image();
    img.onload = function () {
      state.img = img;
      $('#editor').hidden = false;
      $('#drop').classList.add('compact');
      resetView();
    };
    img.onerror = function () { err.textContent = 'Görsel açılamadı.'; err.hidden = false; };
    img.src = URL.createObjectURL(file);
  }

  function download() {
    if (!state.img) return;
    var W = state.size.w, H = state.size.h;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    var fmt = $('#fmt').value;
    paint(c, g, W, H, state.field.alpha && fmt === 'png');
    var name = (state.store === 'play' ? 'google-play-' : 'app-store-') + state.field.id + '-' + W + 'x' + H + (fmt === 'png' ? '.png' : '.jpg');
    var opaquePng = fmt === 'png' && !state.field.alpha && T.canRgbPng();
    var make = opaquePng ? T.rgbPng(c) : new Promise(function (res) { c.toBlob(res, fmt === 'png' ? 'image/png' : 'image/jpeg', 0.92); });
    make.then(function (b) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      var kb = Math.round(b.size / 1024);
      var limit = state.field.id === 'icon' && state.store === 'play' && kb > 1024 ? ' Play ikon sınırı 1024 KB, dosya büyük.' : '';
      $('#outInfo').textContent = W + ' × ' + H + ' px, ' + kb + ' KB indirildi.' + limit;
    });
  }

  /* --- Surukleme --- */
  var drag = null;
  view.addEventListener('pointerdown', function (e) {
    if (!state.img) return;
    drag = { x: e.clientX, y: e.clientY, ox: state.ox, oy: state.oy };
    view.setPointerCapture(e.pointerId);
    view.classList.add('dragging');
  });
  view.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var r = view.getBoundingClientRect();
    state.ox = drag.ox + (e.clientX - drag.x) / r.width;
    state.oy = drag.oy + (e.clientY - drag.y) / r.height;
    // kirpma modunda sinirlari layout uyguluyor; offset'i de sinira cek
    if (state.mode === 'cover') {
      var W = state.size.w, H = state.size.h, L = layout(W, H);
      var mx = (L.w - W) / (2 * W), my = (L.h - H) / (2 * H);
      state.ox = Math.max(-mx, Math.min(mx, state.ox));
      state.oy = Math.max(-my, Math.min(my, state.oy));
    }
    render();
  });
  ['pointerup', 'pointercancel'].forEach(function (t) {
    view.addEventListener(t, function () { drag = null; view.classList.remove('dragging'); });
  });
  view.addEventListener('wheel', function (e) {
    if (!state.img) return;
    e.preventDefault();
    var z = Math.max(100, Math.min(400, +$('#zoom').value - Math.sign(e.deltaY) * 10));
    $('#zoom').value = z; state.zoom = z / 100; render();
  }, { passive: false });

  /* --- Kontroller --- */
  document.querySelectorAll('[data-store]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.store = b.dataset.store;
      document.querySelectorAll('[data-store]').forEach(function (x) {
        x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false');
      });
      fillFields();
    });
  });
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.mode = b.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(function (x) {
        x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b ? 'true' : 'false');
      });
      resetView();
    });
  });
  $('#field').addEventListener('change', pickField);
  $('#size').addEventListener('change', pickSize);
  $('#zoom').addEventListener('input', function () { state.zoom = this.value / 100; render(); });
  $('#center').addEventListener('click', resetView);
  $('#bg').addEventListener('input', function () { $('#bgText').value = this.value.toUpperCase(); render(); });
  $('#bgText').addEventListener('input', function () { $('#bg').value = bgColor(); render(); });
  $('#download').addEventListener('click', download);
  $('#file').addEventListener('change', function (e) { load(e.target.files[0]); e.target.value = ''; });
  var drop = $('#drop');
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { load(e.dataTransfer.files[0]); });
  window.addEventListener('resize', render);

  fillFields();
})();
