
(function(){
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var deckMQ = window.matchMedia('(min-width: 761px)');
  var cur = 0;

  // Grades de unidades (cada quadrado = um item real)
  document.querySelectorAll('[data-units]').forEach(function(el){
    var n = +el.dataset.units, on = +el.dataset.on, html = '';
    for (var i = 0; i < n; i++) html += '<i' + (i < on ? ' class="on"' : '') + '></i>';
    el.innerHTML = html;
  });

  // Seções na barra inferior
  var sectionNames = [];
  slides.forEach(function(s){
    var name = s.dataset.section;
    if (name && sectionNames.indexOf(name) === -1) sectionNames.push(name);
  });
  var secWrap = document.getElementById('sections');
  sectionNames.forEach(function(name){
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', function(){
      go(slides.findIndex(function(s){ return s.dataset.section === name; }));
    });
    secWrap.appendChild(b);
  });

  // Atalhos entre slides de um mesmo grupo (bases e dicionário do DW)
  var groups = {
    bases: [['base-oscar','The Oscar Award'],['base-imdb','Film Awards'],['base-tmdb','TMDB'],['base-demog','Demographics']],
    dd: [['dd-fatos','FIO · FIP'],['dd-dims','FLM · PSS'],['dd-outras','TMP · CAT · EVT']]
  };
  document.querySelectorAll('[data-jump-group]').forEach(function(wrap){
    var own = wrap.closest('.slide').id;
    groups[wrap.dataset.jumpGroup].forEach(function(pair){
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = pair[1];
      if (pair[0] === own) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function(){ go(indexOfId(pair[0])); });
      wrap.appendChild(b);
    });
  });

  // VisualizaÃ§Ã£o ampliada das imagens dos slides
  var lightbox = document.createElement('div');
  lightbox.className = 'image-lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Imagem ampliada');
  lightbox.setAttribute('aria-hidden', 'true');
  lightbox.innerHTML = '<div class="image-lightbox__toolbar">' +
    '<button type="button" data-action="out" aria-label="Diminuir zoom" title="Diminuir zoom">−</button>' +
    '<button type="button" data-action="reset" aria-label="Restaurar zoom" title="Restaurar zoom">Ajustar</button>' +
    '<button type="button" data-action="in" aria-label="Aumentar zoom" title="Aumentar zoom">+</button>' +
    '<button type="button" data-action="close" aria-label="Fechar imagem" title="Fechar (Esc)">×</button>' +
    '</div><div class="image-lightbox__viewport"><img alt=""></div>' +
    '<p class="image-lightbox__hint">Use a roda do mouse para zoom e arraste para explorar</p>';
  document.body.appendChild(lightbox);
  var zoomImage = lightbox.querySelector('img');
  var zoomLevel = 1, panX = 0, panY = 0, drag = null, returnFocus = null;
  function renderZoom(){
    zoomImage.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoomLevel + ')';
    lightbox.querySelector('[data-action="reset"]').textContent = Math.round(zoomLevel * 100) + '%';
  }
  function resetZoom(){ zoomLevel = 1; panX = 0; panY = 0; renderZoom(); }
  function closeImage(){
    if (!lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('image-lightbox-open');
    if (returnFocus) returnFocus.focus();
  }
  document.querySelectorAll('.figure .plate img').forEach(function(img){
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', (img.alt || 'Imagem') + ' — clicar para ampliar');
    img.addEventListener('click', function(){
      returnFocus = img;
      zoomImage.src = img.currentSrc || img.src;
      zoomImage.alt = img.alt;
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('image-lightbox-open');
      resetZoom();
      lightbox.querySelector('[data-action="close"]').focus();
    });
    img.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); }
    });
  });
  lightbox.addEventListener('click', function(e){
    var action = e.target.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'close') closeImage();
      if (action.dataset.action === 'in') { zoomLevel = Math.min(zoomLevel + .25, 5); renderZoom(); }
      if (action.dataset.action === 'out') { zoomLevel = Math.max(zoomLevel - .25, 1); if (zoomLevel === 1) panX = panY = 0; renderZoom(); }
      if (action.dataset.action === 'reset') resetZoom();
    } else if (e.target === lightbox || e.target.classList.contains('image-lightbox__viewport')) closeImage();
  });
  lightbox.addEventListener('wheel', function(e){
    if (!lightbox.classList.contains('is-open')) return;
    e.preventDefault();
    zoomLevel = Math.max(1, Math.min(5, zoomLevel + (e.deltaY < 0 ? .15 : -.15)));
    if (zoomLevel === 1) panX = panY = 0;
    renderZoom();
  }, {passive:false});
  zoomImage.addEventListener('pointerdown', function(e){
    if (zoomLevel <= 1) return;
    drag = {x:e.clientX, y:e.clientY, panX:panX, panY:panY};
    zoomImage.classList.add('is-dragging');
    zoomImage.setPointerCapture(e.pointerId);
  });
  zoomImage.addEventListener('pointermove', function(e){
    if (!drag) return;
    panX = drag.panX + e.clientX - drag.x;
    panY = drag.panY + e.clientY - drag.y;
    renderZoom();
  });
  zoomImage.addEventListener('pointerup', function(){ drag = null; zoomImage.classList.remove('is-dragging'); });

  function indexOfId(id){ return slides.findIndex(function(s){ return s.id === id; }); }

  var count = document.getElementById('count');
  var prev = document.getElementById('prev');
  var next = document.getElementById('next');

  function go(i, opts){
    if (i < 0 || i >= slides.length) return;
    slides[cur].classList.remove('is-active');
    cur = i;
    var s = slides[cur];
    s.classList.add('is-active');
    count.textContent = (cur + 1) + ' / ' + slides.length;
    prev.disabled = cur === 0;
    next.disabled = cur === slides.length - 1;
    var sec = s.dataset.section;
    Array.prototype.forEach.call(secWrap.children, function(b){
      b.setAttribute('aria-current', b.textContent === sec ? 'true' : 'false');
    });
    try { history.replaceState(null, '', '#' + s.id); } catch (e) {}
    if (!deckMQ.matches && !(opts && opts.silent)) s.scrollIntoView({block:'start'});
  }

  prev.addEventListener('click', function(){ go(cur - 1); });
  next.addEventListener('click', function(){ go(cur + 1); });

  document.addEventListener('keydown', function(e){
    if (lightbox.classList.contains('is-open')) {
      if (e.key === 'Escape') { closeImage(); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') { zoomLevel = Math.min(zoomLevel + .25, 5); renderZoom(); e.preventDefault(); }
      else if (e.key === '-') { zoomLevel = Math.max(zoomLevel - .25, 1); renderZoom(); e.preventDefault(); }
      return;
    }
    if (!deckMQ.matches || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, onControl = t && (t.tagName === 'BUTTON' || t.tagName === 'A');
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': go(cur + 1); e.preventDefault(); break;
      case 'ArrowLeft': case 'PageUp': go(cur - 1); e.preventDefault(); break;
      case ' ': if (!onControl) { go(e.shiftKey ? cur - 1 : cur + 1); e.preventDefault(); } break;
      case 'Home': go(0); e.preventDefault(); break;
      case 'End': go(slides.length - 1); e.preventDefault(); break;
      case 'f': case 'F':
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
        break;
    }
  });

  function start(data){
    var fromHash = indexOfId((location.hash || '').slice(1));
    var n = parseInt((location.hash || '').slice(1), 10);
    var i = fromHash >= 0 ? fromHash : (n > 0 ? n - 1 : (data && typeof data.cur === 'number' ? data.cur : 0));
    go(Math.min(Math.max(i, 0), slides.length - 1), {silent: true});
  }
  try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(function(){ return {cur: cur}; }); } catch (e) {}
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
  else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
