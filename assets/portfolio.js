// Seção 03 — Portfólio. Todos os projetos ficam aqui.
// Para publicar uma imagem: salve o arquivo no caminho indicado e troque pronto:false por pronto:true.
// link = endereço do botão "Ver projeto". capa (opcional) = imagem própria da aba "Todos".
(() => {
  const P = 'assets/portfolio/';
  const PROJETOS = {
    landing: [
      { nome: 'Bendita Navalha', imagem: P + 'landing-pages/projeto-01.webp', pronto: true, link: '', alt: 'Notebook sobre um bloco de concreto exibindo a landing page da barbearia Bendita Navalha' },
      { nome: 'Viol Tattoo', imagem: P + 'landing-pages/projeto-02.webp', pronto: true, link: '', alt: 'Notebook sobre um bloco de concreto exibindo a landing page da Viol Tattoo' },
      { nome: 'Além do Ping', imagem: P + 'landing-pages/projeto-03.webp', pronto: true, link: '', alt: 'Notebook sobre um bloco de concreto exibindo a landing page do curso Além do Ping' },
    ],
    tratamento: [1, 2, 3].map((n) => ({
      nome: 'Nome a definir', antes: P + `tratamento/projeto-0${n}-antes.webp`, imagem: P + `tratamento/projeto-0${n}-depois.webp`,
      pronto: false, alt: `Tratamento de imagem, projeto ${n}`,
    })),
    publicidade: [1, 2, 3].map((n) => ({
      nome: 'Nome a definir', imagem: P + `publicidade/projeto-0${n}.webp`, pronto: false, alt: `Design publicitário, projeto ${n}`,
    })),
  };
  const NOMES = { landing: 'Landing Pages', tratamento: 'Tratamento de Imagens', publicidade: 'Design Publicitário' };

  const s = document.querySelector('.ga-pf');
  if (!s) return;
  const $ = (q) => s.querySelector(q);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const SETA = '<svg class="ga-pf-ne" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 14 14 4M6 4h8v8"/></svg>';
  const dois = (n) => String(n).padStart(2, '0');
  const foto = (p, src = p.imagem, alt = p.alt) => p.pronto ? `<img src="${src}" alt="${alt}" loading="lazy">` : '';
  const passo = (nome) => `<div class="ga-pf-pass">
      <button type="button" data-ir="-1" aria-label="${nome} anterior">←</button>
      <span aria-live="polite"></span>
      <button type="button" data-ir="1" aria-label="Próximo ${nome.toLowerCase()}">→</button></div>`;
  const contar = (painel, i, total) => {
    painel.querySelector('.ga-pf-pass span').textContent = `${dois(i + 1)} / ${dois(total)}`;
    painel.querySelector('[data-ir="-1"]').disabled = i === 0;
    painel.querySelector('[data-ir="1"]').disabled = i === total - 1;
  };

  // ---- landing pages: carrossel com rolagem nativa (swipe de graça) ----
  const lp = $('[data-painel="landing"]'), L = PROJETOS.landing;
  lp.innerHTML = `<div class="ga-pf-track">${L.map((p) => `<div class="ga-pf-slide"><div class="ga-pf-media">${foto(p)}</div></div>`).join('')}</div>
    <div class="ga-pf-bar"><h3></h3>${passo('Projeto')}<a class="ga-pf-ver" target="_blank" rel="noopener">Ver projeto${SETA}</a></div>`;
  const track = lp.querySelector('.ga-pf-track');
  let atual = 0;
  const salto = () => track.children[1] ? track.children[1].offsetLeft - track.children[0].offsetLeft : 1;
  const legenda = (i) => {
    atual = i;
    lp.querySelector('h3').textContent = L[i].nome;
    const a = lp.querySelector('.ga-pf-ver');
    if (L[i].link) { a.href = L[i].link; a.removeAttribute('aria-disabled'); }
    else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
    contar(lp, i, L.length);
  };
  const irSlide = (i, suave = true) => {
    i = Math.max(0, Math.min(L.length - 1, i));
    legenda(i);
    track.scrollTo({ left: i * salto(), behavior: suave && !calmo.matches ? 'smooth' : 'auto' });
  };
  let parou;
  track.addEventListener('scroll', () => {
    clearTimeout(parou);
    parou = setTimeout(() => { if (!arrasto) legenda(Math.round(track.scrollLeft / salto())); }, 90);
  }, { passive: true });
  let arrasto = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    e.preventDefault();
    arrasto = { x: e.clientX, left: track.scrollLeft, de: atual };
    track.classList.add('is-drag');
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', (e) => { if (arrasto) track.scrollLeft = arrasto.left - (e.clientX - arrasto.x); });
  const soltar = (e) => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.x, de = arrasto.de;
    arrasto = null;
    irSlide(Math.abs(dx) > 60 ? de - Math.sign(dx) : de);
    setTimeout(() => track.classList.remove('is-drag'), 450);
  };
  track.addEventListener('pointerup', soltar);
  track.addEventListener('pointercancel', soltar);
  lp.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) irSlide(atual + +b.dataset.ir); });
  legenda(0);

  // ---- tratamento: comparador antes/depois ----
  const tr = $('[data-painel="tratamento"]'), T = PROJETOS.tratamento;
  tr.innerHTML = `<div class="ga-pf-comp">
      <div class="ga-pf-media ga-pf-antes"></div><div class="ga-pf-media ga-pf-depois"></div>
      <b class="ga-pf-tag">Antes</b><b class="ga-pf-tag ga-pf-tag-d">Depois</b>
      <div class="ga-pf-linha"><span class="ga-pf-knob" role="slider" tabindex="0" aria-label="Comparar antes e depois" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M15 7l5 5-5 5"/></svg></span></div>
    </div>
    <div class="ga-pf-bar"><h3></h3>${passo('Comparador')}<p>Arraste para comparar ↔</p></div>`;
  const comp = tr.querySelector('.ga-pf-comp'), knob = tr.querySelector('.ga-pf-knob');
  let tAtual = 0, pos = 50;
  const corte = (v) => {
    pos = Math.max(0, Math.min(100, v));
    comp.style.setProperty('--p', pos + '%');
    knob.setAttribute('aria-valuenow', Math.round(pos));
  };
  const irComp = (i) => {
    tAtual = Math.max(0, Math.min(T.length - 1, i));
    const p = T[tAtual];
    tr.querySelector('.ga-pf-antes').innerHTML = foto(p, p.antes, p.alt + ', antes');
    tr.querySelector('.ga-pf-depois').innerHTML = foto(p, p.imagem, p.alt + ', depois');
    tr.querySelector('h3').textContent = p.nome;
    contar(tr, tAtual, T.length);
    corte(50);
  };
  const peloPonteiro = (e) => { const r = comp.getBoundingClientRect(); corte((e.clientX - r.left) / r.width * 100); };
  comp.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); comp.setPointerCapture(e.pointerId); peloPonteiro(e); knob.focus({ preventScroll: true }); });
  comp.addEventListener('pointermove', (e) => { if (comp.hasPointerCapture(e.pointerId)) peloPonteiro(e); });
  knob.addEventListener('keydown', (e) => {
    const v = { ArrowLeft: pos - 2, ArrowDown: pos - 2, ArrowRight: pos + 2, ArrowUp: pos + 2, PageDown: pos - 10, PageUp: pos + 10, Home: 0, End: 100 }[e.key];
    if (v !== undefined) { e.preventDefault(); corte(v); }
  });
  tr.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) irComp(tAtual + +b.dataset.ir); });
  irComp(0);

  // ---- design publicitário + tela cheia ----
  const ad = $('[data-painel="publicidade"]'), A = PROJETOS.publicidade;
  ad.innerHTML = `<div class="ga-pf-grid">${A.map((p, i) => `<button type="button" class="ga-pf-item" data-arte="${i}" aria-label="Ampliar ${p.alt}">
      <span class="ga-pf-media">${foto(p)}</span><span class="ga-pf-cap"><strong>${p.nome}</strong>${SETA}</span></button>`).join('')}</div>`;
  const luz = $('dialog');
  let aAtual = 0;
  const mostrar = (i) => {
    aAtual = (i + A.length) % A.length;
    luz.querySelector('.ga-pf-media').innerHTML = foto(A[aAtual]);
    luz.querySelector('h3').textContent = A[aAtual].nome;
    luz.querySelector('.ga-pf-pass span').textContent = `${dois(aAtual + 1)} / ${dois(A.length)}`;
  };
  const abrir = (i) => { mostrar(i); luz.showModal(); document.documentElement.style.overflow = 'hidden'; };
  luz.querySelector('.ga-pf-bar').insertAdjacentHTML('beforeend', passo('Projeto'));
  luz.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
  luz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b) mostrar(aAtual + +b.dataset.ir);
    else if (e.target === luz || e.target.closest('.ga-pf-x')) luz.close();
  });
  luz.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') mostrar(aAtual - 1); if (e.key === 'ArrowRight') mostrar(aAtual + 1); });
  ad.addEventListener('click', (e) => { const b = e.target.closest('[data-arte]'); if (b) abrir(+b.dataset.arte); });

  // ---- todos: intercala as três categorias ----
  const todos = [];
  for (let i = 0; i < Math.max(...Object.values(PROJETOS).map((l) => l.length)); i++)
    for (const [cat, lista] of Object.entries(PROJETOS)) if (lista[i]) todos.push({ cat, i, p: lista[i] });
  const geral = $('[data-painel="todos"]');
  geral.innerHTML = `<div class="ga-pf-grid">${todos.map(({ cat, i, p }) => `<button type="button" class="ga-pf-item" data-cat="${cat}" data-i="${i}">
      <span class="ga-pf-media">${p.capa ? `<img src="${p.capa}" alt="${p.alt}" loading="lazy">` : foto(p)}</span>
      <span class="ga-pf-cap"><strong>${p.nome}<small>${NOMES[cat]}</small></strong>${SETA}</span></button>`).join('')}</div>`;
  geral.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    const { cat } = b.dataset, i = +b.dataset.i;
    trocar(cat);
    if (cat === 'landing') irSlide(i, false);
    if (cat === 'tratamento') irComp(i);
    if (cat === 'publicidade') abrir(i);
    else $(`[data-aba="${cat}"]`).focus({ preventScroll: true });
    $('.ga-pf-abas').scrollIntoView({ block: 'nearest' });
  });

  // ---- categorias ----
  const abas = [...s.querySelectorAll('[data-aba]')], palco = $('.ga-pf-palco'), risco = $('.ga-pf-risco');
  let cat = 'landing';
  const sublinhar = () => {
    const a = $(`[data-aba="${cat}"]`);
    risco.style.width = a.offsetWidth + 'px';
    risco.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  function trocar(nova) {
    if (nova === cat) return;
    const antes = palco.offsetHeight;
    cat = nova;
    abas.forEach((a) => { const on = a.dataset.aba === cat; a.setAttribute('aria-selected', on); a.tabIndex = on ? 0 : -1; });
    s.querySelectorAll('[data-painel]').forEach((p) => { p.hidden = p.dataset.painel !== cat; });
    sublinhar();
    const aba = $(`[data-aba="${cat}"]`), faixa = aba.parentElement;
    faixa.scrollTo({ left: aba.offsetLeft - (faixa.clientWidth - aba.offsetWidth) / 2, behavior: 'smooth' });
    if (cat === 'landing') irSlide(atual, false);
    if (calmo.matches) return;
    // altura desliza junto com a entrada do conteúdo, sem pulo
    palco.style.height = 'auto';
    const depois = palco.offsetHeight;
    palco.style.height = antes + 'px';
    palco.offsetHeight;
    palco.style.height = depois + 'px';
    clearTimeout(trocar.t);
    trocar.t = setTimeout(() => { palco.style.height = ''; }, 380);
  }
  abas.forEach((a, k) => {
    a.addEventListener('click', () => trocar(a.dataset.aba));
    a.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = abas[(k + d + abas.length) % abas.length];
      n.focus(); trocar(n.dataset.aba);
    });
  });
  new ResizeObserver(() => { sublinhar(); if (cat === 'landing') irSlide(atual, false); }).observe(palco.parentElement);
  document.fonts.ready.then(sublinhar);
})();
