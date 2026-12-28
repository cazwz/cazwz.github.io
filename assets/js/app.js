/*
 * Monta o site a partir do manifest.json (gerado automaticamente das pastas).
 * Rotas:  #/  ·  #/3d  ·  #/3d/nome-do-projeto  ·  #/contato
 */
(() => {
  'use strict';

  const main = document.getElementById('conteudo');
  const menu = document.querySelector('.menu');
  const marca = document.querySelector('.marca');
  const rodape = document.querySelector('.rodape');
  let dados = null;

  /* ---------- utilidades ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const isFoto = (cat) => /^(foto|fotos|photo|fotografia)$/.test(cat.slug);
  const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temHover = matchMedia('(hover: hover)').matches;

  function embedUrl(m, autoplay) {
    const ap = autoplay ? 1 : 0;
    if (m.tipo === 'youtube') return `https://www.youtube-nocookie.com/embed/${m.id}?autoplay=${ap}&rel=0&modestbranding=1&playsinline=1`;
    if (m.tipo === 'vimeo') return `https://player.vimeo.com/video/${m.id}?${m.hash ? `h=${m.hash}&` : ''}autoplay=${ap}&title=0&byline=0&portrait=0&dnt=1`;
    return m.src;
  }
  function thumbDoLink(m) {
    if (m.tipo === 'youtube') return `https://i.ytimg.com/vi/${m.id}/maxresdefault.jpg`;
    if (m.tipo === 'vimeo') return `https://vumbnail.com/${m.id}.jpg`;
    return null;
  }
  function imgTag(m, sizes, extra = '') {
    const src = m.thumb || m.src;
    const srcset = m.thumb && m.large ? `srcset="${esc(m.thumb)} 800w, ${esc(m.large)} 2000w" sizes="${sizes}"` : '';
    const dim = m.w && m.h ? `width="${m.w}" height="${m.h}"` : '';
    return `<img src="${esc(src)}" ${srcset} ${dim} alt="${esc(m.alt || '')}" loading="lazy" decoding="async" ${extra}>`;
  }

  /* ---------- moldura (menu, rodapé) ---------- */
  function montarMoldura() {
    const s = dados.site;
    marca.textContent = s.marca;
    marca.setAttribute('aria-label', `${s.marca}: início`);
    menu.innerHTML = dados.categorias.map((c) =>
      `<a href="#/${c.slug}" data-rota="${c.slug}">${esc(c.titulo.toLowerCase())}</a>`
    ).join('') + `<a href="#/contato" data-rota="contato">contato</a>`;
    rodape.innerHTML = `
      <span>${esc(s.nome)}${s.cidade ? `, ${esc(s.cidade)}` : ''} © ${new Date().getFullYear()}</span>
      ${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}`;
  }

  function marcarMenu(rota) {
    menu.querySelectorAll('a').forEach((a) => {
      if (a.dataset.rota === rota) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* ---------- home: índice de todos os trabalhos ---------- */
  function capaUrl(p, grande) {
    const c = p.capa;
    if (!c || c.tipo !== 'imagem') return null;
    return grande ? (c.large || c.src) : (c.thumb || c.src);
  }

  function paginaHome() {
    document.body.classList.add('na-home');
    document.title = `${dados.site.nome} — ${dados.site.descricao || 'Portfólio'}`;
    const todos = dados.categorias.flatMap((c) => c.projetos.map((p) => ({ c, p })))
      .sort((a, b) => String(b.p.ano || '').localeCompare(String(a.p.ano || '')) || a.p.titulo.localeCompare(b.p.titulo, 'pt-BR'));
    const linhas = todos.map(({ c, p }) => {
      const mini = capaUrl(p, false);
      return `
        <li><a href="#/${c.slug}/${p.slug}" data-capa="${esc(capaUrl(p, true) || '')}">
          ${mini ? `<img class="mini" src="${esc(mini)}" alt="" loading="lazy" decoding="async">` : '<span class="mini vazio"></span>'}
          <span class="ano">${esc(p.ano || '')}</span>
          <span class="nome">${esc(p.titulo)}</span>
          <span class="cat">${esc(c.titulo.toLowerCase())}</span>
        </a></li>`;
    }).join('');
    main.innerHTML = `
      <div class="pagina">
        <h1 class="oculto">${esc(dados.site.nome)}</h1>
        ${dados.site.descricao ? `<p class="abertura largo">${esc(dados.site.descricao)}</p>` : ''}
        <ul class="indice" aria-label="Todos os trabalhos">${linhas}</ul>
      </div>
      <img class="revelar" alt="" aria-hidden="true">`;
    ligarRevelar();
  }

  // a capa do projeto acompanha o mouse enquanto ele passa pelo índice
  function ligarRevelar() {
    const img = main.querySelector('.revelar');
    if (!img || !temHover) return;
    let x = 0, y = 0, cx = 0, cy = 0, rodando = false;
    const mover = () => {
      cx += (x - cx) * (reduzMovimento ? 1 : 0.18);
      cy += (y - cy) * (reduzMovimento ? 1 : 0.18);
      const w = img.offsetWidth, h = img.offsetHeight;
      const left = Math.min(Math.max(cx + 64, 8), innerWidth - w - 8);
      const top = Math.min(Math.max(cy - h / 2, 8), innerHeight - h - 8);
      img.style.transform = `translate(${left}px, ${top}px)`;
      if (Math.abs(x - cx) > .5 || Math.abs(y - cy) > .5) requestAnimationFrame(mover); else rodando = false;
    };
    main.querySelectorAll('.indice a').forEach((a) => {
      const entrar = (e) => {
        const capa = a.dataset.capa;
        if (!capa) { img.classList.remove('ativo'); return; }
        if (img.getAttribute('src') !== capa) img.src = capa;
        img.classList.add('ativo');
        if (e && e.clientX) { x = e.clientX; y = e.clientY; if (!cx) { cx = x; cy = y; } }
      };
      a.addEventListener('mouseenter', entrar);
      a.addEventListener('mouseleave', () => img.classList.remove('ativo'));
    });
    main.addEventListener('mousemove', (e) => {
      x = e.clientX; y = e.clientY;
      if (!rodando) { rodando = true; requestAnimationFrame(mover); }
    });
  }

  /* ---------- reel ---------- */
  function reelHtml(cat) {
    const r = cat.reel;
    if (!r) return '';
    const etiqueta = '';
    if (r.tipo === 'video') {
      return `<section class="reel" aria-label="Reel">${etiqueta}
        <video src="${esc(r.src)}" ${r.poster ? `poster="${esc(r.poster)}"` : ''} ${reduzMovimento ? '' : 'autoplay'} muted loop playsinline preload="metadata"></video>
        <button class="reel-som" type="button">ativar som</button></section>`;
    }
    if (r.tipo === 'iframe') {
      return `<section class="reel" aria-label="Reel">
        <iframe src="${esc(r.src)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy" title="Reel"></iframe></section>`;
    }
    const poster = r.poster || thumbDoLink(r);
    return `<section class="reel" aria-label="Reel">${etiqueta}
      <button class="reel-play" type="button" data-embed="${esc(embedUrl(r, true))}">
        ${poster ? `<img src="${esc(poster)}" alt="" onerror="if(this.src.includes('maxresdefault'))this.src=this.src.replace('maxresdefault','hqdefault')">` : ''}
        <span class="botao">assistir ao reel</span>
      </button></section>`;
  }

  function ligarReel() {
    const play = main.querySelector('.reel-play');
    if (play) play.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = play.dataset.embed;
      f.allow = 'autoplay; fullscreen; picture-in-picture';
      f.allowFullscreen = true;
      f.title = 'Reel';
      play.replaceWith(f);
      main.querySelector('.reel-etiqueta')?.remove();
    });
    const som = main.querySelector('.reel-som');
    if (som) som.addEventListener('click', () => {
      const v = som.parentElement.querySelector('video');
      v.muted = !v.muted;
      if (!v.muted) { v.currentTime = 0; v.controls = true; v.play(); }
      som.textContent = v.muted ? 'ativar som' : 'silenciar';
    });
  }

  /* ---------- categoria ---------- */
  function capaHtml(p) {
    const c = p.capa;
    if (c && c.tipo === 'imagem') return imgTag(c, '(max-width: 520px) 100vw, (max-width: 900px) 50vw, 33vw', `onerror="if(this.src.includes('maxresdefault'))this.src=this.src.replace('maxresdefault','hqdefault')"`);
    if (c && c.tipo === 'video') return `<video src="${esc(c.src)}#t=0.5" muted playsinline preload="metadata"></video>`;
    return `<span class="sem-capa">${esc(p.titulo)}</span>`;
  }

  const lerTamanho = () => { try { return localStorage.getItem('grade') || 'm'; } catch (_) { return 'm'; } };
  const salvarTamanho = (t) => { try { localStorage.setItem('grade', t); } catch (_) { /* sem armazenamento */ } };

  function paginaCategoria(cat) {
    document.title = `${cat.titulo} — ${dados.site.nome}`;
    const cartoes = cat.projetos.map((p) => `
      <li class="cartao">
        <a href="#/${cat.slug}/${p.slug}">
          <div class="quadro">${capaHtml(p)}</div>
          <div class="legenda"><h3>${esc(p.titulo)}</h3>${p.ano ? `<span class="ano">${esc(p.ano)}</span>` : ''}</div>
        </a>
      </li>`).join('');
    const tam = lerTamanho();
    const botoes = [['p', 'pequeno'], ['m', 'médio'], ['g', 'grande']].map(([v, nome]) =>
      `<button type="button" data-t="${v}" aria-pressed="${v === tam}" aria-label="Miniaturas em tamanho ${nome}">${v}</button>`).join('');

    main.innerHTML = `
      <div class="pagina">
        <header class="cat-cabeca">
          <h1 class="largo">${esc(cat.titulo.toLowerCase())}</h1>
          <div class="intro">${cat.descricao}</div>
        </header>
        ${reelHtml(cat)}
        ${cat.projetos.length ? `
          <div class="barra-grade"><span>${plural(cat.projetos.length, 'projeto', 'projetos')}</span><span class="tamanhos" role="group" aria-label="Tamanho das miniaturas">${botoes}</span></div>
          <ul class="grade" data-tamanho="${tam}">${cartoes}</ul>`
          : `<p class="vazio">Nenhum projeto aqui ainda. Crie uma pasta dentro de <code>conteudo/${esc(cat.slug)}/</code> com suas imagens ou vídeos e publique.</p>`}
      </div>`;
    ligarReel();
    const grade = main.querySelector('.grade');
    main.querySelectorAll('.tamanhos button').forEach((b) => b.addEventListener('click', () => {
      grade.dataset.tamanho = b.dataset.t;
      salvarTamanho(b.dataset.t);
      main.querySelectorAll('.tamanhos button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    }));
  }

  /* ---------- projeto ---------- */
  function playerHtml(m) {
    if (m.tipo === 'video') {
      return `<div class="player"><video src="${esc(m.src)}" ${m.poster ? `poster="${esc(m.poster)}"` : ''} controls playsinline preload="metadata"></video></div>`;
    }
    return `<div class="player"><iframe src="${esc(embedUrl(m, false))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy" title="Vídeo"></iframe></div>`;
  }

  let galeriaAtual = [];

  function paginaProjeto(cat, p) {
    document.title = `${p.titulo} — ${dados.site.nome}`;
    const videos = p.midia.filter((m) => m.tipo !== 'imagem');
    const imagens = p.midia.filter((m) => m.tipo === 'imagem')
      .map((m, i) => (/[a-z]{3}/i.test(m.alt || '') ? m : { ...m, alt: `${p.titulo}, imagem ${i + 1}` }));
    galeriaAtual = imagens;

    const horizontais = videos.filter((m) => !m.vertical).map(playerHtml).join('');
    const verticais = videos.filter((m) => m.vertical);
    const total = String(imagens.length).padStart(2, '0');
    const pranchas = imagens.map((m, i) => `
      <figure class="prancha">
        <button type="button" data-i="${i}" aria-label="Ampliar imagem ${i + 1}">${imgTag(m, '(max-width: 900px) 100vw, 66vw')}</button>
        ${imagens.length > 1 ? `<figcaption>${String(i + 1).padStart(2, '0')} / ${total}</figcaption>` : ''}
      </figure>`).join('');

    const ficha = [
      ['Ano', p.ano], ['Tipo', p.tipo], ['Cliente', p.cliente], ['Função', p.funcao],
      ['Ferramentas', p.ferramentas && p.ferramentas.join(', ')],
    ].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');

    const lista = cat.projetos;
    const i = lista.indexOf(p);
    const ant = lista[(i - 1 + lista.length) % lista.length];
    const prox = lista[(i + 1) % lista.length];
    const navegacao = lista.length > 1 ? `
      <nav class="proj-nav" aria-label="Outros projetos">
        <a href="#/${cat.slug}/${ant.slug}">anterior</a>
        <a href="#/${cat.slug}/${prox.slug}">próximo: ${esc(prox.titulo)}</a>
      </nav>` : '';

    main.innerHTML = `
      <article class="pagina projeto">
        <div class="proj-texto">
          <a class="voltar" href="#/${cat.slug}">${esc(cat.titulo.toLowerCase())}</a>
          <h1 class="largo">${esc(p.titulo)}</h1>
          ${ficha ? `<dl class="ficha">${ficha}</dl>` : ''}
          ${p.descricao ? `<div class="descricao">${p.descricao}</div>` : ''}
          ${p.links && p.links.length ? `<p class="links">${p.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.texto)}</a>`).join('')}</p>` : ''}
          ${navegacao}
        </div>
        <div class="midias">
          ${horizontais}
          ${verticais.length ? `<div class="verticais">${verticais.map(playerHtml).join('')}</div>` : ''}
          ${pranchas}
        </div>
      </article>`;

    main.querySelectorAll('.prancha button').forEach((b) => b.addEventListener('click', () => abrirLightbox(+b.dataset.i)));
  }

  /* ---------- contato ---------- */
  function paginaContato() {
    const s = dados.site;
    document.title = `Contato — ${s.nome}`;
    const redes = s.redes.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nome)}</a><span>${esc(r.texto)}</span></li>`).join('');
    main.innerHTML = `
      <div class="pagina contato">
        <h1 class="largo">contato</h1>
        ${s.email ? `<a class="email" href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}
        <div class="contato-grade">
          ${s.sobre ? `<section class="sobre"><h2>Sobre</h2>${s.sobre}</section>` : ''}
          <section>
            <h2>Onde me encontrar</h2>
            <ul>
              ${redes}
              ${s.telefone ? `<li><a href="https://wa.me/${esc(s.telefone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a><span>${esc(s.telefone)}</span></li>` : ''}
            </ul>
          </section>
        </div>
      </div>`;
  }

  /* ---------- lightbox ---------- */
  const lb = document.querySelector('.lightbox');
  const lbImg = lb.querySelector('img');
  let lbIndice = 0;
  function mostrarLightbox() {
    const m = galeriaAtual[lbIndice];
    lbImg.src = m.large || m.src;
    lbImg.alt = m.alt || '';
    lb.querySelector('.lb-contador').textContent = `${lbIndice + 1} / ${galeriaAtual.length}`;
    const varias = galeriaAtual.length > 1;
    lb.querySelector('.lb-ant').hidden = !varias;
    lb.querySelector('.lb-prox').hidden = !varias;
  }
  function abrirLightbox(i) { lbIndice = i; mostrarLightbox(); lb.showModal(); }
  const passo = (d) => { lbIndice = (lbIndice + d + galeriaAtual.length) % galeriaAtual.length; mostrarLightbox(); };
  lb.querySelector('.lb-fechar').addEventListener('click', () => lb.close());
  lb.querySelector('.lb-ant').addEventListener('click', () => passo(-1));
  lb.querySelector('.lb-prox').addEventListener('click', () => passo(1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lbImg.addEventListener('click', () => { if (galeriaAtual.length > 1) passo(1); else lb.close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') passo(-1);
    if (e.key === 'ArrowRight') passo(1);
  });
  let toqueX = null;
  lb.addEventListener('touchstart', (e) => { toqueX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (toqueX === null) return;
    const dx = e.changedTouches[0].clientX - toqueX;
    if (Math.abs(dx) > 50) passo(dx < 0 ? 1 : -1);
    toqueX = null;
  });

  /* ---------- roteador ---------- */
  function rotear() {
    if (lb.open) lb.close();
    document.body.classList.remove('na-home');
    const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    const [a, b] = partes;
    marcarMenu(a || '');
    window.scrollTo(0, 0);

    if (!a) return paginaHome();
    if (a === 'contato') return paginaContato();
    const cat = dados.categorias.find((c) => c.slug === a);
    if (cat && !b) return paginaCategoria(cat);
    const proj = cat && cat.projetos.find((p) => p.slug === b);
    if (proj) return paginaProjeto(cat, proj);

    document.title = `Página não encontrada — ${dados.site.nome}`;
    main.innerHTML = `<div class="aviso"><h1>Essa página não existe</h1><p>O projeto pode ter sido renomeado ou removido. <a href="#/">Voltar ao início</a>.</p></div>`;
  }

  async function iniciar() {
    try {
      const r = await fetch('manifest.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      dados = await r.json();
    } catch (e) {
      main.innerHTML = `<div class="aviso"><h1>O site ainda não foi montado</h1>
        <p>O arquivo <code>manifest.json</code> não foi encontrado. Ele é criado automaticamente pelo GitHub ao publicar.</p>
        <p>No GitHub: <strong>Settings → Pages → Source</strong> precisa estar em <strong>GitHub Actions</strong>.
        No computador: rode <code>npm run preview</code> e abra <code>http://localhost:8080</code> (abrir o index.html direto não funciona).</p></div>`;
      return;
    }
    montarMoldura();
    window.addEventListener('hashchange', rotear);
    rotear();
    main.focus({ preventScroll: true });
  }

  iniciar();
})();
