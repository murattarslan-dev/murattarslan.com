/* Yazi sayfasi: okuma ilerlemesi, icindekiler, kod kopyalama ve etkilesimli akis diyagramlari. */
(function () {
  'use strict';
  var prose = document.querySelector('.prose');
  if (!prose) return;

  /* --- Okuma ilerleme cubugu --- */
  var bar = document.createElement('div');
  bar.className = 'read-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var ticking = false;
  function progress() {
    var r = prose.getBoundingClientRect();
    var total = r.height - window.innerHeight * 0.6;
    var done = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
    bar.style.transform = 'scaleX(' + done + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(progress); }
  }, { passive: true });
  progress();

  /* --- Icindekiler (en az 3 ara baslik varsa) --- */
  var heads = Array.prototype.slice.call(prose.querySelectorAll('h2[id]'));
  if (heads.length >= 3) {
    var nav = document.createElement('details');
    nav.className = 'toc';
    if (window.matchMedia('(min-width: 761px)').matches) nav.open = true;
    var sum = document.createElement('summary');
    sum.textContent = 'İçindekiler';
    nav.appendChild(sum);
    var ol = document.createElement('ol');
    heads.forEach(function (h) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      li.appendChild(a);
      ol.appendChild(li);
    });
    nav.appendChild(ol);
    prose.insertBefore(nav, prose.firstChild);
  }

  /* --- Kod bloklarina kopyala dugmesi --- */
  prose.querySelectorAll('pre').forEach(function (pre) {
    if (pre.closest('.flow')) return;
    var wrap = pre.parentElement.classList.contains('highlight') ? pre.parentElement : pre;
    wrap.classList.add('has-copy');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy';
    btn.textContent = 'Kopyala';
    btn.setAttribute('aria-label', 'Kodu kopyala');
    btn.addEventListener('click', function () {
      var text = pre.innerText;
      var done = function () {
        btn.textContent = 'Kopyalandı';
        setTimeout(function () { btn.textContent = 'Kopyala'; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done);
    });
    wrap.appendChild(btn);
  });

  /* --- Etkilesimli akis diyagrami --- */
  prose.querySelectorAll('.flow').forEach(function (flow) {
    var steps = Array.prototype.slice.call(flow.querySelectorAll('.flow-step'));
    var details = Array.prototype.slice.call(flow.querySelectorAll('.flow-detail'));
    flow.classList.add('js');
    function select(i) {
      steps.forEach(function (s, k) {
        s.setAttribute('aria-expanded', k === i ? 'true' : 'false');
        s.classList.toggle('active', k === i);
      });
      details.forEach(function (d, k) { d.hidden = k !== i; });
    }
    steps.forEach(function (s, i) {
      s.addEventListener('click', function () { select(i); });
      s.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : -9;
        if (n >= 0 && n < steps.length) { e.preventDefault(); steps[n].focus(); select(n); }
      });
    });
    select(0);
  });
})();
