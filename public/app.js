/* Candian Pro — sistema de orçamentos (front-end) */
const S = { me: null, cat: null, cfg: null };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (v) => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v) => ((+v || 0) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
const full = () => S.me && S.me.plano === 'completo';
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); };

const ICON = {
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-4a3 3 0 0 0-3 3"/><path d="M20 4v14h-6"/>',
  home: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M10 21v-6h4v6"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
  out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
  wa: '<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2.2-1.1-1 .9a5 5 0 0 1-2.5-2.5l.9-1-1.1-2.2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  box: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  pix: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
function logoSVG(nome, claro) {
  // marca Candian Pro: o "C" duplo da Candian (verde e limão) + nome + selo PRO
  const n = (nome || 'Candian Pro').trim();
  const pro = /\spro$/i.test(n);
  const base = pro ? n.replace(/\s*pro$/i, '') : n;
  const cor = claro ? '#FFFFFF' : '#1F2B25';
  const anel = claro ? '#FFFFFF' : '#1E4D2F';
  const txt = base.toUpperCase();
  const tw = Math.round(txt.length * 18.6);
  const w = 46 + tw + (pro ? 58 : 4);
  return `<svg viewBox="0 0 ${w} 40" role="img" aria-label="${esc(n)}">
    <g transform="translate(0 1) scale(.38)"><path d="M76.2 22.03L67.37 17.33A37 37 0 1 0 69.61 81.38" fill="none" stroke="${anel}" stroke-width="10.5"/><path d="M62.53 35.06A19.5 19.5 0 1 0 56.03 68.55L78.85 61.13" fill="none" stroke="#9BCB3B" stroke-width="10.5"/></g>
    <text x="44" y="28.5" font-family="Montserrat,system-ui,sans-serif" font-weight="800" font-size="23" letter-spacing="1" fill="${cor}">${esc(txt)}</text>
    ${pro ? `<rect x="${48 + tw}" y="9.5" width="50" height="21" rx="10.5" fill="#9BCB3B"/><text x="${73 + tw}" y="24.6" text-anchor="middle" font-family="Montserrat,system-ui,sans-serif" font-weight="800" font-size="12.5" letter-spacing="1.6" fill="#0E2A18">PRO</text>` : ''}</svg>`;
}

async function api(url, opts = {}) {
  if (window.DemoAPI) return window.DemoAPI.handle(url, opts);
  const r = await fetch(url, { method: opts.method || 'GET', headers: { 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined, credentials: 'same-origin' });
  let d = {};
  try { d = await r.json(); } catch {}
  if (r.status === 401 && !url.includes('/login') && !url.includes('/api/me') && S.me) { S.me = null; render(); throw new Error(d.erro || 'Faça login'); }
  if (!r.ok) { const e = new Error(d.erro || 'Erro'); e.upgrade = d.upgrade; throw e; }
  return d;
}

function aplicaMarca() {
  const cor = (S.me && S.me.perfil && S.me.perfil.cor) || '#1E6B45';
  document.documentElement.style.setProperty('--brand', cor);
  document.title = (S.me && S.me.perfil && S.me.perfil.empresa) ? `${S.me.perfil.empresa} · ${S.me.appNome}` : (S.cfg ? S.cfg.appNome : 'Candian Pro');
}

// ---------------- roteamento ----------------
const rotas = {
  '': telaOrcamentos, orcamentos: telaOrcamentos, novo: telaEditor, orcamento: telaEditor,
  servicos: telaServicos, custos: telaCustos, cardapio: telaCardapio, empresa: telaEmpresa,
  tutoriais: telaTutoriais, upgrade: telaUpgrade, admin: telaAdmin, lista: telaLista, desistentes: telaDesistentes,
  clientes: telaClientes, resultados: telaResultados, boasvindas: telaBoasVindas,
};
const tokenPublico = () => { const m = location.pathname.match(/^\/p\/([\w-]+)/) || location.hash.match(/^#\/p\/([\w-]+)/); return m && m[1]; };
window.addEventListener('hashchange', render);

async function boot() {
  if (!window.DemoAPI && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.instalar = e; const b = $('#instalar'); if (b) b.hidden = false; });
  S.cfg = await api('/api/config').catch(() => ({ appNome: 'Candian Pro' }));
  // compra de upgrade em outra aba: ao voltar, recarrega o plano
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !S.me || window.DemoAPI) return;
    try {
      const me = await api('/api/me');
      const mudou = me.plano !== S.me.plano || me.cardapio !== S.me.cardapio;
      S.me = me;
      if (mudou) { S.cat = null; toast('Novas funções liberadas ✓'); render(); }
    } catch {}
  });

  if (tokenPublico() && !window.DemoAPI) return render();
  const ac = location.pathname.match(/^\/acesso\/([\w-]+)/);
  if (ac && !window.DemoAPI) return telaAcesso(ac[1]);
  try { S.me = await api('/api/me'); } catch { S.me = null; }
  render();
}

async function render() {
  const tk = tokenPublico();
  if (tk) return telaPublica(tk);
  document.body.classList.remove('publica');
  document.querySelectorAll('.modal-bg').forEach((m) => m.remove());
  aplicaMarca();
  if (window.DemoAPI) document.body.classList.add('demo-on');
  if (!S.me) return telaLogin();
  if (!S.cat) S.cat = await api('/api/catalogo');
  S.cat.ajuste = +((S.me.perfil || {}).ajuste) || 0;
  const [rota, arg] = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
  if (!window.DemoAPI && !(S.me.perfil || {}).onboarding && !S.pulouOnb && rota !== 'boasvindas') { location.hash = '#/boasvindas'; return; }
  const fn = rotas[rota] || telaOrcamentos;
  $('#app').innerHTML = shell(rota || 'orcamentos');
  const fecha = () => { document.body.classList.remove('nav-open'); $('#menu').setAttribute('aria-expanded', 'false'); };
  $('#menu').onclick = () => { const a = document.body.classList.toggle('nav-open'); $('#menu').setAttribute('aria-expanded', a ? 'true' : 'false'); };
  $('#scrim').onclick = fecha;
  $$('#nav a').forEach((a) => a.addEventListener('click', fecha));
  window.scrollTo(0, 0);
  const ins = $('#instalar'); if (ins) ins.onclick = async () => { if (!S.instalar) return; S.instalar.prompt(); await S.instalar.userChoice.catch(() => {}); S.instalar = null; ins.hidden = true; };
  $('#sair').onclick = async () => { await api('/api/logout', { method: 'POST' }); S.me = null; S.cat = null; location.hash = ''; render(); };
  await fn($('#main'), arg);
}

function shell(ativo) {
  const p = S.me.perfil || {};
  const lk = (r, icon, txt, trava) => `<a href="#/${r}" class="${ativo === r || (ativo === 'orcamento' && r === 'orcamentos') ? 'on' : ''}">${ic(icon)}<span>${txt}</span>${trava ? ic('lock', 'lock') : ''}</a>`;
  const tudo = full() && S.me.cardapio;
  const ini = (p.empresa || S.me.nome || '?').trim().charAt(0).toUpperCase();
  return `${window.DemoAPI ? window.DemoAPI.barra() : ''}<header class="topbar"><button class="menu-btn" id="menu" aria-label="Abrir menu" aria-expanded="false"><span></span><span></span><span></span></button>${logoSVG(S.me.appNome, true)}<a class="btn sm mark" href="#/novo">Novo</a></header><div class="shell"><div class="scrim" id="scrim"></div><nav class="side" id="nav">
    <div class="prod">${logoSVG(S.me.appNome, true)}</div>
    <div class="ws">${p.logo ? `<img src="${esc(p.logo)}" alt="">` : `<div class="ini">${esc(ini)}</div>`}<div><b>${esc(p.empresa || 'Sua empresa')}</b><span>${full() ? 'Plano completo' : 'Plano básico'}${S.me.cardapio ? ' · Cardápio' : ''}</span></div></div>
    ${lk('orcamentos', 'doc', 'Orçamentos')}
    ${lk('novo', 'plus', 'Novo orçamento')}
    ${lk('clientes', 'users', 'Clientes')}
    ${lk('resultados', 'chart', 'Resultados', !full())}
    ${lk('servicos', 'list', 'Serviços e preços')}
    ${lk('custos', 'pen', 'Custos e taxas', !full())}
    ${lk('cardapio', 'book', 'Cardápio de serviços', !S.me.cardapio)}
    ${S.me.manual ? `<a href="/api/manual" download>${ic('book')}<span>Manual de Serviços (PDF)</span></a>` : ''}
    ${lk('empresa', 'home', 'Minha empresa')}
    ${lk('tutoriais', 'play', 'Tutoriais')}
    ${tudo ? '' : `<a href="#/upgrade" class="up ${ativo === 'upgrade' ? 'on' : ''}">${ic('star')}<span>Desbloquear tudo</span></a>`}
    ${S.me.admin ? lk('admin', 'gear', 'Admin') : ''}
    ${S.me.admin ? lk('desistentes', 'phone', 'Checkout: quem não finalizou') : ''}
    ${S.me.admin ? lk('lista', 'users', 'Lista de espera do curso') : ''}
    ${S.me.painel ? `<a href="/painel/">${ic('chart')}<span>Painel financeiro</span></a>` : ''}
    <a href="javascript:void 0" id="instalar" ${S.instalar ? '' : 'hidden'}>${ic('phone')}<span>Instalar no celular</span></a>
    <div class="spacer"></div>
    <a href="javascript:void 0" id="sair">${ic('out')}<span>Sair</span></a>
  </nav><main class="main" id="main"></main></div>`;
}

function bloqueio(titulo, texto) {
  return `<div class="locked"><div class="blur">
      <div class="margem"><div>Custo do serviço<b>R$ 1.240,00</b></div><div>Taxas<b>R$ 380,00</b></div><div>Margem<b>R$ 3.760,00</b></div><div>Margem %<b>75,2%</b></div></div>
    </div><div class="cta"><b>${esc(titulo)}</b><span class="small">${esc(texto)}</span><a class="btn sm" href="#/upgrade">Desbloquear</a></div></div>`;
}

// ---------------- login / cadastro ----------------
function telaLogin(modoInicial) {
  let modo = modoInicial || 'login';
  const sup = S.cfg && S.cfg.suporte ? `https://wa.me/${S.cfg.suporte}` : '';
  const draw = (aviso) => {
    const tit = { login: 'Entrar na sua conta', primeiro: 'Primeiro acesso', esqueci: 'Esqueci minha senha', cad: 'Criar sua conta' }[modo];
    const sub = { login: 'Use o e-mail da compra e a senha que você criou.', primeiro: 'Comprou agora? Digite o e-mail usado na compra para criar sua senha.', esqueci: 'Digite o e-mail da sua conta. Enviamos um link para você criar uma nova senha.', cad: 'Use o código que chegou após a compra.' }[modo];
    $('#app').innerHTML = `<div class="auth">
      <section class="hero"><div>${logoSVG(S.cfg.appNome, true)}</div>
        <div><h1>O orçamento com a experiência da Candian.</h1>
        <p>A tabela de quem já regularizou mais de 4.000 imóveis: 95 serviços de regularização, topografia, projetos e cartório com preço pronto.</p>
        <p class="trecho">Proposta com a sua marca, enviada pelo WhatsApp, e o lucro de cada orçamento antes de enviar.</p></div>
        <p class="small" style="color:#9FC2AE">Candian Imóveis, Ubá-MG. 14 anos em campo.</p></section>
      <section class="side-form"><div class="box">
      <h2>${tit}</h2><p class="sub" style="margin:0">${sub}</p>
      <div class="tabs"><button data-m="login" class="${modo === 'login' || modo === 'esqueci' ? 'on' : ''}">Entrar</button><button data-m="primeiro" class="${modo === 'primeiro' ? 'on' : ''}">Primeiro acesso</button>${S.cfg.cadastroComCodigo ? `<button data-m="cad" class="${modo === 'cad' ? 'on' : ''}">Com código</button>` : ''}</div>
      ${aviso ? `<div class="aviso-auth">${aviso}</div>` : ''}
      <form id="f">
        ${modo === 'cad' ? `<div class="field"><label>Seu nome</label><input name="nome" required></div>` : ''}
        <div class="field"><label>E-mail${modo === 'primeiro' ? ' usado na compra' : ''}</label><input name="email" type="email" required autocomplete="email" value="${esc(S.emailAuth || '')}"></div>
        ${modo === 'login' || modo === 'cad' ? `<div class="field"><label>Senha</label><input name="senha" type="password" required minlength="6" autocomplete="${modo === 'login' ? 'current-password' : 'new-password'}"></div>` : ''}
        ${modo === 'cad' ? `<div class="field"><label>Código de acesso</label><input name="codigo" required></div>` : ''}
        ${S.pedeFone && (modo === 'primeiro' || modo === 'esqueci') ? `<div class="field"><label>Últimos 4 dígitos do celular usado na compra</label><input name="fone4" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required autocomplete="off"></div>` : ''}
        <div class="err" id="err"></div>
        <button class="btn" style="width:100%">${{ login: 'Entrar', primeiro: 'Criar minha senha', esqueci: 'Receber link', cad: 'Criar minha conta' }[modo]}</button>
        ${modo === 'login' ? '<p class="small" style="text-align:center;margin:14px 0 0"><a href="javascript:void 0" id="esq">Esqueci minha senha</a></p>' : ''}
        ${modo === 'esqueci' ? '<p class="small" style="text-align:center;margin:14px 0 0"><a href="javascript:void 0" id="volta">Voltar para entrar</a></p>' : ''}
      </form></div></section></div>`;
    $$('.tabs button').forEach((b) => (b.onclick = () => { modo = b.dataset.m; draw(); }));
    const es = $('#esq'); if (es) es.onclick = () => { S.emailAuth = $('[name=email]').value; modo = 'esqueci'; draw(); };
    const vo = $('#volta'); if (vo) vo.onclick = () => { modo = 'login'; draw(); };
    $('#f').onsubmit = async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.target));
      S.emailAuth = body.email;
      const bt = $('#f .btn'); bt.disabled = true;
      try {
        if (modo === 'primeiro' || modo === 'esqueci') {
          const r = await api('/api/acesso/solicitar', { method: 'POST', body: { email: body.email, fone4: body.fone4 } });
          if (r.motivo === 'confirmar_fone') { S.pedeFone = true; return draw('Para sua segurança, confirme os 4 últimos dígitos do celular que você informou na compra.'); }
          if (r.token) { location.href = '/acesso/' + r.token; return; }
          if (r.enviado) return draw(`<b>Pronto! Enviamos um link para ${esc(body.email)}.</b><br>Abra o e-mail (confira também o spam e a aba Promoções) e toque em "Criar senha".`);
          const msgs = {
            sem_compra: `Ainda não encontramos uma compra com este e-mail. Confira se é o mesmo e-mail usado na compra. Se você acabou de pagar, espere 2 minutos e tente de novo.${sup ? ` <a href="${sup}" target="_blank" rel="noopener">Falar com o suporte</a>` : ''}`,
            ja_ativado: `Esta conta já tem senha. Entre pela aba "Entrar".${sup ? ` Esqueceu a senha? <a href="${sup}" target="_blank" rel="noopener">Peça um link novo ao suporte</a>.` : ''}`,
            bloqueado: `Este acesso está suspenso.${sup ? ` <a href="${sup}" target="_blank" rel="noopener">Falar com o suporte</a>` : ''}`,
            fone_errado: `Os dígitos não conferem com o celular da compra. Confira e tente de novo.${sup ? ` <a href="${sup}" target="_blank" rel="noopener">Falar com o suporte</a>` : ''}`,
            falha_email: `Não conseguimos enviar o e-mail agora. Tente em alguns minutos.${sup ? ` <a href="${sup}" target="_blank" rel="noopener">Falar com o suporte</a>` : ''}`,
          };
          return draw(msgs[r.motivo] || 'Não foi possível continuar.');
        }
        await api(modo === 'login' ? '/api/login' : '/api/cadastro', { method: 'POST', body });
        S.me = await api('/api/me'); S.cat = null;
        location.hash = !(S.me.perfil || {}).onboarding ? '#/boasvindas' : S.me.perfil.empresa ? '#/orcamentos' : '#/empresa';
        render();
      } catch (er) {
        bt.disabled = false;
        if (/Primeiro acesso/.test(er.message)) { modo = 'primeiro'; return draw(er.message); }
        $('#err').textContent = er.message;
      }
    };
  };
  draw();
}

// ---------------- criar senha (link do e-mail ou do suporte) ----------------
async function telaAcesso(tk) {
  const app = $('#app');
  let d;
  try { d = await api('/api/acesso/' + encodeURIComponent(tk)); }
  catch (e) { history.replaceState(null, '', '/'); return telaLogin('primeiro'), setTimeout(() => { const er = $('#err'); if (er) er.textContent = e.message; }, 0); }
  app.innerHTML = `<div class="auth">
    <section class="hero"><div>${logoSVG(S.cfg.appNome, true)}</div>
      <div><h1>${d.novo ? 'Seu acesso chegou.' : 'Crie uma nova senha.'}</h1><p>${d.novo ? 'Falta só criar a sua senha. Depois é entrar e fazer o primeiro orçamento.' : 'Escolha uma senha nova para entrar no Candian Pro.'}</p></div>
      <p class="small" style="color:#9FC2AE">Candian Imóveis, Ubá-MG. 14 anos em campo.</p></section>
    <section class="side-form"><div class="box"><h2>${d.novo ? 'Criar minha senha' : 'Nova senha'}</h2><p class="sub" style="margin:0 0 18px">Conta: <b>${esc(d.email)}</b></p>
      <form id="f">
        ${d.novo ? `<div class="field"><label>Seu nome</label><input name="nome" value="${esc(d.nome || '')}" required></div>` : ''}
        <div class="field"><label>Senha (mínimo 6 caracteres)</label><input name="senha" type="password" minlength="6" required autocomplete="new-password"></div>
        <div class="field"><label>Repita a senha</label><input name="senha2" type="password" minlength="6" required autocomplete="new-password"></div>
        <div class="err" id="err"></div><button class="btn" style="width:100%">${d.novo ? 'Criar senha e entrar' : 'Salvar e entrar'}</button>
      </form></div></section></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.target));
    if (b.senha !== b.senha2) { $('#err').textContent = 'As duas senhas não são iguais.'; return; }
    try {
      await api('/api/acesso/' + encodeURIComponent(tk), { method: 'POST', body: { senha: b.senha, nome: b.nome } });
      S.me = await api('/api/me'); S.cat = null;
      history.replaceState(null, '', '/' + (!(S.me.perfil || {}).onboarding ? '#/boasvindas' : '#/orcamentos'));
      toast('Senha criada ✓'); render();
    } catch (er) { $('#err').textContent = er.message; }
  };
}

// ---------------- lista de orçamentos ----------------
const STATUS_TXT = { rascunho: 'Rascunho', enviado: 'Enviado', visto: 'Visto pelo cliente', negociando: 'Em negociação', fechado: 'Fechado', perdido: 'Perdido' };
const MOTIVOS = ['Achou caro', 'Fechou com outro', 'Desistiu do serviço', 'Não respondeu', 'Vai fazer depois', 'Outro'];
const diasDesde = (d) => d ? (Date.now() - new Date(d).getTime()) / 864e5 : Infinity;
const quando = (d) => { if (!d) return ''; const h = (Date.now() - new Date(d).getTime()) / 36e5; if (h < 1) return 'agora há pouco'; if (h < 24) return `há ${Math.floor(h)}h`; const dd = Math.floor(h / 24); return dd === 1 ? 'ontem' : `há ${dd} dias`; };
const statusDe = (o) => (o.acomp && o.acomp.status) || 'rascunho';
function precisaRetorno(o) {
  const a = o.acomp || {}, st = statusDe(o);
  if (!['enviado', 'visto', 'negociando'].includes(st)) return false;
  return diasDesde(a.ultimoRetorno || a.ultimoEnvio || a.enviadoEm) >= 3;
}
function badge(o) {
  const a = o.acomp || {}, st = statusDe(o), v = (a.vistos || []).length;
  return `<span class="st st-${st}">${esc(STATUS_TXT[st])}</span>${v ? `<span class="small muted vis">${ic('eye')} ${v}x, ${quando(a.vistos[v - 1])}</span>` : ''}${st === 'perdido' && a.motivo ? `<span class="small muted">${esc(a.motivo)}</span>` : ''}`;
}

async function telaOrcamentos(el) {
  const lista = await api('/api/orcamentos');
  const lim = !full() ? `<span class="pill ${lista.length >= S.me.limiteBasico ? 'warn' : ''}">${lista.length}/${S.me.limiteBasico} orçamentos salvos</span>` : '';
  const totalOrc = lista.reduce((t, o) => t + (+o.total || 0), 0);
  const fechados = lista.filter((o) => statusDe(o) === 'fechado');
  const retornos = lista.filter(precisaRetorno);
  el.innerHTML = `<div class="between"><div><h1>Orçamentos</h1><p class="sub">Tudo o que você já orçou, em um lugar.</p></div><div class="row">${lim}<a class="btn" href="#/novo">${ic('plus')} Novo orçamento</a></div></div>
  ${lista.length ? `<div class="kpis"><div class="kpi"><span>Orçamentos</span><b>${lista.length}</b></div><div class="kpi"><span>Valor orçado</span><b>${brl(totalOrc)}</b></div><div class="kpi"><span>${full() ? 'Fechado' : 'Ticket médio'}</span><b>${full() ? brl(fechados.reduce((t, o) => t + (+o.total || 0), 0)) : brl(totalOrc / lista.length)}</b></div></div>` : ''}
  ${retornos.length ? (full() ? `<div class="card aviso"><div class="between"><h2 style="margin:0">${ic('bell')} Hora de retornar</h2><span class="small muted">Sem resposta há 3 dias ou mais</span></div>
      ${retornos.map((o) => `<div class="ret"><div><b>${esc(o.cliente || 'Cliente')}</b> <span class="small muted">${brl(o.total)} · enviado ${quando((o.acomp || {}).ultimoEnvio || (o.acomp || {}).enviadoEm)}${(o.acomp.vistos || []).length ? ', já viu a proposta' : ', ainda não abriu'}</span></div><button class="btn sm" data-ret="${o.id}">${ic('wa')} Mandar retorno</button></div>`).join('')}</div>`
    : `<div class="card aviso"><div class="between"><span>${ic('bell')} <b>${retornos.length} ${retornos.length > 1 ? 'clientes estão' : 'cliente está'} sem resposta há 3 dias ou mais.</b> <span class="small muted">Lembretes de retorno com mensagem pronta: versão completa.</span></span><a class="btn sm sec" href="#/upgrade">Ver</a></div></div>`) : ''}
  <div class="card">${lista.length ? `<table class="t stack"><tr><th>Cliente</th><th>Situação</th><th class="num">Valor</th><th>Atualizado</th><th></th></tr>
    ${lista.map((o) => `<tr><td data-l="Cliente"><b>${esc(o.cliente || '—')}</b><div class="small muted">${esc(o.numero)}${o.descricao ? ' · ' + esc(o.descricao) : ''}</div></td>
      <td data-l="Situação"><div class="stbox">${full() ? `<select class="stsel" data-st="${o.id}">${Object.entries(STATUS_TXT).map(([k, t]) => `<option value="${k}" ${statusDe(o) === k ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}${badge(o)}</div></td>
      <td class="num" data-l="Valor">${brl(o.total)}</td><td data-l="Atualizado">${new Date(o.atualizado_em).toLocaleDateString('pt-BR')}</td>
      <td class="num acoes"><a class="btn sm sec" href="#/orcamento/${o.id}">Abrir</a> <button class="btn sm" data-env="${o.id}">${ic('send')} Enviar</button> <button class="btn sm sec" data-dup="${o.id}">Duplicar</button> <button class="btn sm danger" data-del="${o.id}">Excluir</button></td></tr>`).join('')}
  </table>` : `<div class="empty">Nenhum orçamento ainda.<br><br><a class="btn" href="#/novo">Criar o primeiro orçamento</a></div>`}</div>`;
  $$('[data-del]', el).forEach((b) => (b.onclick = async () => { if (!(await confirmar('Excluir este orçamento?'))) return; await api('/api/orcamentos/' + b.dataset.del, { method: 'DELETE' }); render(); }));
  $$('[data-dup]', el).forEach((b) => (b.onclick = async () => {
    try {
      const o = await api('/api/orcamentos/' + b.dataset.dup);
      const r = await api('/api/orcamentos', { method: 'POST', body: { dados: o.dados, total: o.total } });
      location.hash = '#/orcamento/' + r.id;
    } catch (e) { toast(e.message); if (e.upgrade) location.hash = '#/upgrade'; }
  }));
  const abre = async (id, tipo) => { const o = await api('/api/orcamentos/' + id); enviarProposta(+id, o.dados, tipo, () => render()); };
  $$('[data-env]', el).forEach((b) => (b.onclick = () => abre(b.dataset.env, 'envio')));
  $$('[data-ret]', el).forEach((b) => (b.onclick = () => abre(b.dataset.ret, 'retorno')));
  $$('[data-st]', el).forEach((sel) => (sel.onchange = async () => {
    let motivo;
    if (sel.value === 'perdido') { motivo = await escolher('Por que esse orçamento foi perdido?', MOTIVOS); if (!motivo) { render(); return; } }
    try { await api(`/api/orcamentos/${sel.dataset.st}/status`, { method: 'PUT', body: { status: sel.value, motivo } }); toast('Situação atualizada'); render(); } catch (e) { toast(e.message); }
  }));
}

// ---------------- envio da proposta (WhatsApp, e-mail, link) ----------------
function linkPublico(token) {
  if (window.DemoAPI) return location.href.split('#')[0] + '#/p/' + token;
  return location.origin + '/p/' + token;
}
async function enviarProposta(oid, orc, tipo = 'envio', depois) {
  let lk;
  try { lk = await api(`/api/orcamentos/${oid}/link`, { method: 'POST' }); } catch (e) { toast(e.message); return; }
  const url = linkPublico(lk.token);
  const p = S.me.perfil || {}, c = orc.cliente || {};
  const prim = (c.nome || '').trim().split(' ')[0];
  const quem = (orc.vendedor && orc.vendedor.nome) || p.responsavel || S.me.nome || '';
  const txt = tipo === 'retorno'
    ? `Olá${prim ? ', ' + prim : ''}! Tudo bem? Aqui é ${quem}${p.empresa ? ', da ' + p.empresa : ''}. Passando para saber se você conseguiu ver a proposta${c.descricao ? ' de ' + c.descricao.toLowerCase() : ''}. Ficou alguma dúvida? Posso te explicar por aqui.\n\n${url}`
    : `Olá${prim ? ', ' + prim : ''}! Aqui é ${quem}${p.empresa ? ', da ' + p.empresa : ''}. Segue a sua proposta${c.descricao ? ' de ' + c.descricao.toLowerCase() : ''}, com os serviços, prazos e formas de pagamento:\n\n${url}\n\nQualquer dúvida, é só me chamar.`;
  const tel = String(c.telefone || '').replace(/\D/g, '');
  const fone = tel ? (tel.length <= 11 ? '55' + tel : tel) : '';
  const m = modal(`<div class="between" style="margin-bottom:10px"><h2 style="margin:0">${tipo === 'retorno' ? 'Mandar retorno ao cliente' : 'Enviar proposta ao cliente'}</h2><button class="btn sm sec" data-x>Fechar</button></div>
    <p class="small muted" style="margin:0 0 12px">O cliente recebe um link com a proposta completa, com a sua marca. Ele abre no celular, sem baixar nada${full() ? ', e pode aceitar ali mesmo' : ''}. Você é avisado quando ele abrir.</p>
    <label>Mensagem</label><textarea id="msg" style="min-height:150px">${esc(txt)}</textarea>
    <div class="envios">
      <a class="btn" id="wa" target="_blank" rel="noopener">${ic('wa')} WhatsApp${tel ? '' : ' (escolher contato)'}</a>
      <a class="btn sec" id="em">${ic('mail')} E-mail</a>
      <button class="btn sec" id="cp">${ic('link')} Copiar link</button>
      <a class="btn sec" id="ver" ${window.DemoAPI ? '' : 'target="_blank" rel="noopener"'}>${ic('eye')} Ver como o cliente</a>
    </div>
    <p class="small muted" style="margin:12px 0 0">O e-mail abre no seu aplicativo de e-mail, já preenchido.</p>`);
  m.firstChild.style.maxWidth = '640px';
  const msg = () => $('#msg', m).value;
  const marca = (canal) => api(`/api/orcamentos/${oid}/enviado`, { method: 'POST', body: { canal: tipo === 'retorno' ? 'retorno' : canal } }).catch(() => {});
  const atual = () => {
    $('#wa', m).href = `https://wa.me/${fone}?text=${encodeURIComponent(msg())}`;
    $('#em', m).href = `mailto:?subject=${encodeURIComponent(`Proposta ${orc.numero ? 'nº ' + orc.numero + ' ' : ''}${p.empresa ? '· ' + p.empresa : ''}`.trim())}&body=${encodeURIComponent(msg())}`;
    $('#ver', m).href = window.DemoAPI ? `#/p/${lk.token}?previa` : `${url}?previa=1`;
  };
  atual(); $('#msg', m).oninput = atual;
  $('#wa', m).onclick = () => { marca('whatsapp'); setTimeout(() => { m.remove(); depois && depois(); }, 300); };
  $('#em', m).onclick = () => { marca('email'); setTimeout(() => { m.remove(); depois && depois(); }, 300); };
  $('#cp', m).onclick = async () => { try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } marca('link'); toast('Link copiado ✓'); };
  $('#ver', m).onclick = () => { if (window.DemoAPI) m.remove(); };
  $('[data-x]', m).onclick = () => m.remove();
}

function escolher(msg, opcoes) {
  return new Promise((ok) => {
    const m = modal(`<label>${esc(msg)}</label><select id="esc" style="margin-bottom:16px">${opcoes.map((o) => `<option>${esc(o)}</option>`).join('')}</select><div class="row end"><button class="btn sec" data-n>Cancelar</button><button class="btn" data-s>Confirmar</button></div>`);
    $('[data-n]', m).onclick = () => { m.remove(); ok(null); };
    $('[data-s]', m).onclick = () => { const v = $('#esc', m).value; m.remove(); ok(v); };
  });
}

// ---------------- editor de orçamento ----------------
async function telaEditor(el, id) {
  const p = S.me.perfil || {};
  const vend = (p.vendedores && p.vendedores.length) ? p.vendedores : [{ nome: p.responsavel || S.me.nome || '', telefone: p.telefone || '' }];
  let orc = { cliente: { tratamento: 'ao senhor' }, itens: [], pagamento: { boleto: 1, desconto: 0 }, taxasCliente: true, vendedor: vend[0] };
  let oid = id ? +id : null;
  let acomp = {};
  if (oid) { const o = await api('/api/orcamentos/' + oid); orc = o.dados; acomp = o.acomp || {}; }
  else if (S.prefill) { orc.cliente = { ...orc.cliente, ...S.prefill }; S.prefill = null; }
  const clientes = await api('/api/clientes').catch(() => []);
  if (!full()) { orc.taxasCliente = true; if (orc.pagamento) delete orc.pagamento.cartao; }
  else (orc.itens || []).forEach((it) => {
    if (!it.custos) it.custos = [{ descricao: 'Custo interno de execução (horas técnicas × R$/hora)', valor: S.cat.custo_hora, qtd: it.hto || 0, tipo: 'interno', auto: true }];
    if (!it.taxas) { const sv = S.cat.servicos.find((x) => x.cod === it.cod); it.taxas = sv ? Calc.taxasSugeridas(S.cat, sv, it.qtd) : []; }
  });
  orc.pagamento = orc.pagamento || { boleto: 1, desconto: 0 };

  const draw = () => {
    const r = Calc.resumo(orc, S.cat);
    const vis = (acomp.vistos || []).length;
    el.innerHTML = `<div class="between"><div><h1>${oid ? 'Orçamento ' + esc(orc.numero || '') : 'Novo orçamento'}</h1><p class="sub">${oid && acomp.status ? `${badge({ acomp })}${acomp.aceite ? ` <span class="small"><b>Aceito por ${esc(acomp.aceite.nome)}</b> em ${new Date(acomp.aceite.em).toLocaleString('pt-BR')}</span>` : ''}` : 'Preencha o cliente, adicione os serviços e envie a proposta.'}</p></div>
      <div class="row"><button class="btn sec" id="salvar">Salvar</button><button class="btn sec" id="pdf">PDF</button><button class="btn" id="enviar">${ic('send')} Enviar ao cliente</button></div></div>

    <div class="card"><h2>1. Cliente e serviço</h2>
      <div class="grid3">
        <div class="field"><label>Tratamento</label><select data-c="tratamento">${['ao senhor', 'à senhora', 'à empresa', 'ao Ilmo.', 'à Ilma.', 'para'].map((t) => `<option ${orc.cliente.tratamento === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field" style="grid-column:span 2"><label>Nome do cliente</label><input data-c="nome" list="cli-lista" autocomplete="off" value="${esc(orc.cliente.nome)}"><datalist id="cli-lista">${clientes.map((c) => `<option value="${esc(c.nome)}">${esc([c.telefone, c.cidade].filter(Boolean).join(' · '))}</option>`).join('')}</datalist></div>
      </div>
      <div class="grid3">
        <div class="field"><label>Telefone do cliente</label><input data-c="telefone" value="${esc(orc.cliente.telefone)}"></div>
        <div class="field"><label>Local do serviço</label><input data-c="local" value="${esc(orc.cliente.local)}"></div>
        <div class="field"><label>Cidade do serviço</label><input data-c="cidade" value="${esc(orc.cliente.cidade || p.cidade)}"></div>
      </div>
      <div class="grid2">
        <div class="field"><label>Descrição geral (ex.: Regularização e averbação de construção)</label><input data-c="descricao" value="${esc(orc.cliente.descricao)}"></div>
        <div class="field" style="grid-column:1/-1"><label>O caso do cliente <span class="muted" style="font-weight:400">(opcional, aparece na proposta)</span></label><textarea data-c="caso" style="min-height:64px" placeholder="Ex.: A casa foi ampliada sem aprovação e o cliente precisa da averbação para vender o imóvel.">${esc(orc.cliente.caso)}</textarea></div>
        <div class="field"><label>Vendedor</label><select id="vend">${vend.map((v, i) => `<option value="${i}" ${orc.vendedor && orc.vendedor.nome === v.nome ? 'selected' : ''}>${esc(v.nome || 'Vendedor')}</option>`).join('')}</select></div>
      </div>
      ${full() ? `<details class="extra"><summary class="small" style="cursor:pointer;font-weight:600">Dados do cliente para o contrato</summary><div class="grid2" style="margin-top:10px"><div class="field"><label>CPF ou CNPJ do cliente</label><input data-c="documento" value="${esc(orc.cliente.documento)}"></div><div class="field"><label>Endereço do cliente</label><input data-c="endereco" value="${esc(orc.cliente.endereco)}"></div></div></details>` : ''}
    </div>

    <div class="card"><div class="between"><h2>2. Serviços</h2>${full() ? `<label class="row small" style="margin:0"><input type="checkbox" id="taxcli" style="width:auto" ${orc.taxasCliente ? 'checked' : ''}> Taxas de cartório e órgãos por conta do cliente</label>` : ''}</div>
      <div class="buscarow"><div class="search field"><input id="busca" placeholder="Buscar serviço (ex.: usucapião, habite-se, desmembramento, levantamento...)" autocomplete="off"><div class="results" id="res" hidden></div></div><button class="btn sec" id="pacote">${ic('box')} Adicionar pacote</button></div>
      <div id="itens">${orc.itens.map((it, i) => itemHTML(it, i)).join('') || '<p class="muted small">Nenhum serviço adicionado.</p>'}</div>
    </div>

    <div class="card"><h2>3. Pagamento e total</h2>
      <div class="grid3">
        <div class="field"><label>Boleto sem juros</label><select id="boleto">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `<option value="${n}" ${+orc.pagamento.boleto === n ? 'selected' : ''}>${n}x de ${brl(r.total / n)}</option>`).join('')}</select></div>
        <div class="field"><label>Desconto à vista</label><select id="desc"><option value="0">Sem desconto</option>${(S.cat.descontos || [2, 3, 4, 5, 6, 7, 8, 9, 10]).map((d) => `<option value="${d}" ${+orc.pagamento.desconto === d ? 'selected' : ''}>${d}% → ${brl(r.total * (1 - d / 100))}</option>`).join('')}</select></div>
        <div class="field"><label>Cartão de crédito</label>${full() ? `<select id="cartao"><option value="">Não oferecer</option>${(S.cat.juros || []).map((j) => `<option value="${j.parcelas}" ${orc.pagamento.cartao && +orc.pagamento.cartao.parcelas === j.parcelas ? 'selected' : ''}>${j.parcelas}x</option>`).join('')}</select>` : `<a class="btn sec" style="width:100%" href="#/upgrade">Desbloquear calculadora do cartão</a>`}</div>
      </div>
      ${full() && orc.pagamento.cartao ? `<div class="field"><label>Juros do cartão</label><select id="modo"><option value="empresa" ${orc.pagamento.cartao.modo !== 'cliente' ? 'selected' : ''}>"Sem juros" para o cliente (você absorve a taxa)</option><option value="cliente" ${orc.pagamento.cartao.modo === 'cliente' ? 'selected' : ''}>Juros por conta do cliente</option></select></div>` : ''}
      <div class="totals">
        <div class="l"><span>Valor dos serviços</span><span class="big">${brl(r.total)}</span></div>
        <div class="l small muted"><span>Boleto</span><span>${r.boletoParcelas}x de ${brl(r.boletoValor)}</span></div>
        ${r.desconto ? `<div class="l small muted"><span>À vista (${r.desconto}% de desconto)</span><span>${brl(r.aVista)}</span></div>` : ''}
        ${r.cartaoParcelas ? `<div class="l small muted"><span>Cartão</span><span>${r.cartaoParcelas}x de ${brl(r.cartaoParcela)} · você recebe ${brl(r.cartaoLiquido)}</span></div>` : ''}
      </div>
      ${full() && r.total && r.desconto && r.margemAVista < 0 ? `<div class="alerta neg">${ic('bell')} <span><b>Cuidado: com ${r.desconto}% de desconto à vista, este orçamento dá prejuízo de ${brl(-r.margemAVista)}.</b> Reduza o desconto ou revise os preços.</span></div>`
        : full() && r.total && r.margemPct < 0.25 ? `<div class="alerta">${ic('bell')} <span><b>Margem baixa: ${pct(r.margemPct)}.</b> ${r.margem < 0 ? 'Este orçamento dá prejuízo.' : 'Confira custos e preços antes de enviar.'}</span></div>`
        : full() && r.total && r.desconto && r.margemAVistaPct < 0.25 ? `<div class="alerta">${ic('bell')} <span><b>Com o desconto à vista, a margem cai para ${pct(r.margemAVistaPct)}.</b> Avalie se vale a pena.</span></div>` : ''}
      ${full() ? `<div class="margem"><div>Custos do orçamento<b>${brl(r.custos)}</b></div><div>Taxas estimadas<b>${brl(r.taxas)}</b>${orc.taxasCliente ? '<span class="muted">pagas pelo cliente</span>' : ''}</div>${r.custoCartao ? `<div>Taxa do cartão<b>${brl(r.custoCartao)}</b></div>` : ''}<div class="${r.margem >= 0 ? 'lucro' : 'neg'}">Lucro bruto<b>${brl(r.margem)}</b></div><div>Margem<b>${pct(r.margemPct)}</b></div></div>`
        : bloqueio('Veja quanto você lucra neste orçamento', 'Custo, taxas e margem de cada serviço na versão completa.')}
    </div>
    <div class="card"><h2>4. Depois do sim</h2>
      ${full() ? `<div class="row"><button class="btn sec" id="contrato">${ic('pen')} Gerar contrato</button><button class="btn sec" id="recibo">${ic('pix')} Cobrar entrada e recibo</button></div><p class="small muted" style="margin:10px 0 0">O contrato sai preenchido com o cliente, os serviços, o valor e a forma de pagamento. A cobrança gera o Pix copia e cola com QR Code e o recibo em PDF.</p>`
        : `<div class="row between"><span class="small muted">Contrato preenchido automaticamente, cobrança da entrada por Pix com QR Code e recibo em PDF.</span><a class="btn sm sec" href="#/upgrade">${ic('lock')} Versão completa</a></div>`}
    </div>`;
    bind();
  };

  function itemHTML(it, i) {
    const u = Calc.UNIDADES[it.unidade] || Calc.UNIDADES.manual;
    const m = full() ? (() => { const c = Calc.custoItem(it, orc.taxasCliente); return { c, m: it.preco - c }; })() : null;
    return `<div class="item" data-i="${i}">
      <div class="head"><div><div class="nome">${esc(it.nome)}</div><div class="small muted">${esc(it.area || '')}${it.prazo ? ' · prazo ' + it.prazo + ' dias' : ''}</div></div><button class="btn sm danger" data-rm="${i}">Remover</button></div>
      <div class="grid3" style="margin-top:10px">
        ${it.unidade !== 'manual' ? `<div class="field"><label>${esc(u.rotulo)}</label><input type="number" step="any" min="0" data-q="${i}" value="${esc(it.qtd)}"></div>` : '<div></div>'}
        <div class="field"><label>Preço de venda (R$)</label><input type="number" step="0.01" min="0" data-p="${i}" value="${esc(it.preco)}"></div>
        <div class="field"><label>Prazo (dias)</label><input type="number" min="0" data-pz="${i}" value="${esc(it.prazo || '')}"></div>
      </div>
      <details><summary class="small muted" style="cursor:pointer">Texto que aparece na proposta</summary><textarea data-d="${i}" style="margin-top:6px">${esc(it.descricao)}</textarea></details>
      <details class="dica"><summary class="small" style="cursor:pointer">Dica de venda para este serviço</summary><p class="small">${esc(dicaDe(it.area))}</p></details>
      ${full() ? custosHTML(it, i) + `<div class="margem"><div>Custo<b>${brl(m.c)}</b></div><div class="${m.m >= 0 ? 'lucro' : 'neg'}">Lucro bruto<b>${brl(m.m)}</b></div><div>Margem<b>${pct(it.preco ? m.m / it.preco : 0)}</b></div></div>` : ''}
    </div>`;
  }

  function custosHTML(it, i) {
    const opts = (S.cat.custos || []).filter((c) => c.area.toLowerCase() === String(it.area).toLowerCase() || c.area === 'Engenharia');
    return `<details style="margin-top:8px" ${it._aberto ? 'open' : ''} data-det="${i}"><summary class="small" style="cursor:pointer;font-weight:600">Custos e taxas deste serviço</summary>
      <table class="t custos-tab small"><tr><th>Custo</th><th>Valor</th><th>Qtd</th><th class="num">Total</th><th></th></tr>
      ${(it.custos || []).map((c, k) => `<tr><td>${esc(c.descricao)}</td><td><input type="number" step="0.01" data-cv="${i}:${k}" value="${esc(c.valor)}"></td><td><input type="number" step="any" data-cq="${i}:${k}" value="${esc(c.qtd ?? 1)}"></td><td class="num">${brl((+c.valor || 0) * (c.qtd === undefined || c.qtd === '' ? 1 : +c.qtd))}</td><td>${c.auto ? '' : `<button class="btn sm danger" data-crm="${i}:${k}">×</button>`}</td></tr>`).join('')}
      ${(it.taxas || []).map((t, k) => `<tr><td>${esc(t.descricao)}</td><td><input type="number" step="0.01" data-tv="${i}:${k}" value="${esc(t.valor)}"></td><td>1</td><td class="num">${brl(t.valor)}</td><td><button class="btn sm danger" data-trm="${i}:${k}">×</button></td></tr>`).join('')}
      </table>
      <div class="row" style="margin-top:6px"><select data-cadd="${i}" style="max-width:340px"><option value="">+ Adicionar custo…</option>${opts.map((c, k) => `<option value="${k}">${esc(c.descricao)}${c.valor ? ' (' + brl(c.valor) + ')' : ''}</option>`).join('')}</select>
      <button class="btn sm sec" data-tadd="${i}">+ Taxa avulsa</button></div></details>`;
  }

  function coleta() {
    $$('[data-c]', el).forEach((x) => (orc.cliente[x.dataset.c] = x.value));
    const v = $('#vend', el); if (v) orc.vendedor = vend[+v.value];
  }

  function bind() {
    $$('[data-c]', el).forEach((x) => (x.oninput = () => (orc.cliente[x.dataset.c] = x.value)));
    const nm = $('[data-c="nome"]', el);
    nm.onchange = () => {
      const c = clientes.find((x) => x.nome.toLowerCase() === nm.value.trim().toLowerCase());
      if (!c) return;
      coleta(); ['telefone', 'cidade', 'tratamento', 'documento', 'endereco'].forEach((k) => { if (c[k] && !orc.cliente[k]) orc.cliente[k] = c[k]; });
      orc.cliente.nome = c.nome; draw(); toast('Dados do cliente preenchidos');
    };
    $('#pacote', el).onclick = () => adicionarPacote();
    $('#enviar', el).onclick = async () => { if (!orc.itens.length) return toast('Adicione pelo menos um serviço'); try { await salvar(true); } catch { return; } enviarProposta(oid, orc, 'envio', async () => { const o = await api('/api/orcamentos/' + oid); acomp = o.acomp || {}; draw(); }); };
    const ct = $('#contrato', el); if (ct) ct.onclick = async () => { if (!orc.itens.length) return toast('Adicione os serviços primeiro'); try { await salvar(true); } catch { return; } imprimirContrato(orc); };
    const rc = $('#recibo', el); if (rc) rc.onclick = async () => { if (!orc.itens.length) return toast('Adicione os serviços primeiro'); try { await salvar(true); } catch { return; } cobrarEntrada(orc); };
    $('#vend', el).onchange = (e) => (orc.vendedor = vend[+e.target.value]);
    const busca = $('#busca', el), res = $('#res', el);
    busca.oninput = () => {
      const t = busca.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (t.length < 2) { res.hidden = true; return; }
      const achou = S.cat.servicos.filter((s) => (s.nome + ' ' + s.area).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(t)).slice(0, 30);
      res.innerHTML = achou.map((s) => `<div data-add="${s.cod}">${esc(s.nome)}<br><small>${esc(s.area)} · ${esc((Calc.UNIDADES[s.unidade] || {}).rotulo || '')}</small></div>`).join('') || '<div class="muted">Nenhum serviço encontrado</div>';
      res.hidden = false;
      $$('[data-add]', res).forEach((d) => (d.onclick = () => {
        const s = S.cat.servicos.find((x) => x.cod === +d.dataset.add);
        coleta(); orc.itens.push(Calc.novoItem(S.cat, s, 0)); busca.value = ''; res.hidden = true; draw();
        const q = $(`[data-q="${orc.itens.length - 1}"]`, el); if (q) q.focus();
      }));
    };
    busca.onblur = () => setTimeout(() => (res.hidden = true), 200);
    const num = (sel, fn) => $$(sel, el).forEach((x) => (x.onchange = () => { coleta(); fn(x); draw(); }));
    num('[data-q]', (x) => { const it = orc.itens[+x.dataset.q]; it.qtd = +x.value || 0; Calc.recalcularItem(S.cat, it); });
    num('[data-p]', (x) => (orc.itens[+x.dataset.p].preco = +x.value || 0));
    num('[data-pz]', (x) => (orc.itens[+x.dataset.pz].prazo = +x.value || 0));
    $$('[data-d]', el).forEach((x) => (x.oninput = () => (orc.itens[+x.dataset.d].descricao = x.value)));
    $$('[data-rm]', el).forEach((b) => (b.onclick = () => { coleta(); orc.itens.splice(+b.dataset.rm, 1); draw(); }));
    $$('[data-det]', el).forEach((d) => (d.ontoggle = () => (orc.itens[+d.dataset.det]._aberto = d.open)));
    const par = (s) => s.split(':').map(Number);
    num('[data-cv]', (x) => { const [i, k] = par(x.dataset.cv); orc.itens[i].custos[k].valor = +x.value || 0; });
    num('[data-cq]', (x) => { const [i, k] = par(x.dataset.cq); orc.itens[i].custos[k].qtd = x.value === '' ? 1 : +x.value; });
    num('[data-tv]', (x) => { const [i, k] = par(x.dataset.tv); orc.itens[i].taxas[k].valor = +x.value || 0; });
    $$('[data-crm]', el).forEach((b) => (b.onclick = () => { const [i, k] = par(b.dataset.crm); coleta(); orc.itens[i].custos.splice(k, 1); draw(); }));
    $$('[data-trm]', el).forEach((b) => (b.onclick = () => { const [i, k] = par(b.dataset.trm); coleta(); orc.itens[i].taxas.splice(k, 1); draw(); }));
    $$('[data-cadd]', el).forEach((s) => (s.onchange = () => {
      if (s.value === '') return;
      const i = +s.dataset.cadd, it = orc.itens[i];
      const opts = (S.cat.custos || []).filter((c) => c.area.toLowerCase() === String(it.area).toLowerCase() || c.area === 'Engenharia');
      const c = opts[+s.value]; coleta();
      (c.tipo === 'taxa' ? it.taxas : it.custos).push(c.tipo === 'taxa' ? { descricao: c.descricao, valor: c.valor } : { descricao: c.descricao, valor: c.valor, qtd: 1, tipo: c.tipo });
      it._aberto = true; draw();
    }));
    $$('[data-tadd]', el).forEach((b) => (b.onclick = () => { coleta(); const it = orc.itens[+b.dataset.tadd]; it.taxas = it.taxas || []; it.taxas.push({ descricao: 'Taxa', valor: 0 }); it._aberto = true; draw(); }));
    const tc = $('#taxcli', el); if (tc) tc.onchange = () => { coleta(); orc.taxasCliente = tc.checked; draw(); };
    $('#boleto', el).onchange = (e) => { coleta(); orc.pagamento.boleto = +e.target.value; draw(); };
    $('#desc', el).onchange = (e) => { coleta(); orc.pagamento.desconto = +e.target.value; draw(); };
    const ca = $('#cartao', el); if (ca) ca.onchange = () => { coleta(); orc.pagamento.cartao = ca.value ? { parcelas: +ca.value, modo: (orc.pagamento.cartao && orc.pagamento.cartao.modo) || 'empresa' } : null; draw(); };
    const mo = $('#modo', el); if (mo) mo.onchange = () => { coleta(); orc.pagamento.cartao.modo = mo.value; draw(); };
    $('#salvar', el).onclick = () => salvar().catch(() => {});
    $('#pdf', el).onclick = async () => { try { await salvar(true); } catch { return; } imprimirProposta(orc); };
  }

  async function adicionarPacote() {
    const pacs = S.cat.pacotes || [];
    if (!pacs.length) return toast('Nenhum pacote disponível');
    const m = modal(`<div class="between" style="margin-bottom:12px"><h2 style="margin:0">Adicionar pacote</h2><button class="btn sm sec" data-x>Fechar</button></div>
      <p class="small muted" style="margin:0 0 12px">Os serviços que costumam andar juntos, prontos para o orçamento. Depois você ajusta item por item.</p>
      <div class="field"><label>Pacote</label><select id="pk">${pacs.map((k, i) => `<option value="${i}">${esc(k.nome)}</option>`).join('')}</select><div class="small muted" id="pkd" style="margin-top:6px"></div></div>
      <div class="grid2"><div class="field"><label>Área do imóvel (m²)</label><input id="pka" type="number" min="0" step="any"></div><div class="field"><label>Valor venal do imóvel (R$)</label><input id="pkv" type="number" min="0" step="any"></div></div>
      <div class="row end"><button class="btn" id="pkok">Adicionar ao orçamento</button></div>`);
    const desc = () => { const k = pacs[+$('#pk', m).value]; $('#pkd', m).textContent = k.descricao + ' (' + k.itens.length + ' serviços)'; };
    desc(); $('#pk', m).onchange = desc;
    $('[data-x]', m).onclick = () => m.remove();
    $('#pkok', m).onclick = () => {
      const k = pacs[+$('#pk', m).value], area = +$('#pka', m).value || 0, vv = +$('#pkv', m).value || 0;
      coleta();
      k.itens.forEach((cod) => {
        const sv = S.cat.servicos.find((x) => x.cod === cod); if (!sv) return;
        const q = sv.unidade === 'm2' || sv.unidade === 'm3' ? area : sv.unidade === 'valor_venal' ? vv : sv.unidade === 'unidade' ? 1 : 0;
        orc.itens.push(Calc.novoItem(S.cat, sv, q));
      });
      if (!orc.cliente.descricao) orc.cliente.descricao = k.nome;
      m.remove(); draw(); toast('Pacote adicionado ✓');
    };
  }

  async function salvar(silencioso) {
    coleta();
    const dados = JSON.parse(JSON.stringify(orc));
    dados.itens.forEach((i) => delete i._aberto);
    const rr = Calc.resumo(orc, S.cat);
    dados._res = { cartaoParcelas: rr.cartaoParcelas || 0, cartaoParcela: rr.cartaoParcela || 0, taxas: full() ? rr.taxas : 0 };
    const total = rr.total;
    try {
      if (oid) await api('/api/orcamentos/' + oid, { method: 'PUT', body: { dados, total } });
      else {
        const r = await api('/api/orcamentos', { method: 'POST', body: { dados, total } });
        oid = r.id; orc.numero = r.numero; history.replaceState(null, '', '#/orcamento/' + r.id);
      }
      if (!silencioso) toast('Orçamento salvo ✓');
      const t = $('h1', el); if (t) t.textContent = 'Orçamento ' + (orc.numero || '');
    } catch (e) {
      toast(e.message);
      if (e.upgrade) setTimeout(() => (location.hash = '#/upgrade'), 1200);
      throw e;
    }
  }
  draw();
}

function cabecalhoDoc(p) {
  return `<div class="dh"><div>${p.logo ? `<img src="${esc(p.logo)}" alt="">` : `<b style="font-size:16pt">${esc(p.empresa || '')}</b>`}</div>
    <div class="emp"><b>${esc(p.empresa || '')}</b>${[p.documento, p.telefone, p.email, p.site, p.endereco].filter(Boolean).map(esc).join('<br>')}</div></div>`;
}

// ---------------- proposta em formato de apresentação (link e PDF) ----------------
const MODELOS = { moderno: 'Moderno', classico: 'Clássico', executivo: 'Executivo' };
const DIF_PADRAO = ['Acompanhamos o processo do começo ao fim, até o documento final.', 'Responsabilidade técnica de profissional habilitado.', 'Você recebe notícias de cada etapa, sem precisar correr atrás.'];
const CHK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function propostaHTML(orc, e, opts = {}) {
  const r = Calc.resumo(orc, opts.cat || null), res = orc._res || {};
  const cartaoParcelas = r.cartaoParcelas || res.cartaoParcelas || 0, cartaoParcela = r.cartaoParcela || res.cartaoParcela || 0;
  const taxasEst = opts.cat ? r.taxas : res.taxas || 0;
  const c = orc.cliente || {}, v = orc.vendedor || {};
  const cor = /^#[0-9a-f]{6}$/i.test(e.cor || '') ? e.cor : '#1E6B45';
  const modelo = MODELOS[e.modelo] ? e.modelo : 'moderno';
  const base = opts.data ? new Date(opts.data) : new Date();
  const data = base.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const validade = new Date(base.getTime() + (+e.validade || 15) * 864e5).toLocaleDateString('pt-BR');
  const fotos = (e.fotos || []).filter(Boolean).slice(0, 3);
  const dest = (e.destaques || []).filter((d) => d && d.n);
  const difs = (e.diferenciais && e.diferenciais.length) ? e.diferenciais : DIF_PADRAO;
  const titulo = c.descricao || 'Proposta de prestação de serviços';
  const caso = c.caso || `${c.descricao ? `Você quer resolver ${esc(c.descricao.charAt(0).toLowerCase() + c.descricao.slice(1))}${c.local ? ', no imóvel em ' + esc(c.local) + (c.cidade ? ', ' + esc(c.cidade) : '') : ''}.` : 'Preparamos esta proposta para o seu imóvel.'} Abaixo está o caminho completo, com cada etapa, o prazo e o investimento.`;
  const itens = orc.itens || [];
  const nomeLimpo = (n) => esc(String(n || '').replace(/^[^-]+ - /, ''));
  const pags = [];
  if (r.desconto) pags.push(`<div class="pp-pag dest"><span>À vista</span><b>${brl(r.aVista)}</b><em>com ${r.desconto}% de desconto</em></div>`);
  pags.push(`<div class="pp-pag"><span>Boleto</span><b>${r.boletoParcelas > 1 ? r.boletoParcelas + 'x de ' + brl(r.boletoValor) : brl(r.total)}</b><em>${r.boletoParcelas > 1 ? 'sem juros' : 'em parcela única'}</em></div>`);
  if (cartaoParcelas) pags.push(`<div class="pp-pag"><span>Cartão de crédito</span><b>${cartaoParcelas}x de ${brl(cartaoParcela)}</b><em>${orc.pagamento && orc.pagamento.cartao && orc.pagamento.cartao.modo === 'cliente' ? 'com juros da operadora' : 'sem juros'}</em></div>`);
  const contato = [e.telefone, e.email, e.site].filter(Boolean).map(esc).join(' &nbsp;|&nbsp; ');
  return `<div class="pp m-${modelo}${opts.pdf ? ' pdf' : ''}" style="--pc:${cor}">
  <section class="pp-capa"${fotos[0] && modelo !== 'classico' ? ` style="--foto:url('${fotos[0]}')"` : ''}><div class="pp-capa-in">
    <div class="pp-logo">${e.logo ? `<img src="${esc(e.logo)}" alt="${esc(e.empresa || '')}">` : `<b>${esc(e.empresa || '')}</b>`}</div>
    <div class="pp-capa-txt"><span class="pp-tag">Proposta comercial${orc.numero ? ' nº ' + esc(orc.numero) : ''}</span><h1>${esc(titulo)}</h1>
      <p>Preparada ${c.tratamento && c.tratamento.startsWith('à') ? 'para a senhora' : c.tratamento && c.tratamento.startsWith('ao') ? 'para o senhor' : 'para'} <b>${esc(c.nome || '')}</b></p>${c.local ? `<p class="pp-local">${esc(c.local)}${c.cidade ? ', ' + esc(c.cidade) : ''}</p>` : ''}</div>
    <div class="pp-capa-rod"><span>${esc(e.cidade || c.cidade || '')}${e.cidade || c.cidade ? ', ' : ''}${data}</span><span>Válida até ${validade}</span></div>
  </div></section>
  ${e.sobre || dest.length || fotos.length ? `<section class="pp-sec pp-sobre"><h2>Quem somos</h2>${e.sobre ? `<p class="pp-lead">${esc(e.sobre)}</p>` : ''}
    ${dest.length ? `<div class="pp-dest">${dest.map((d) => `<div><b>${esc(d.n)}</b><span>${esc(d.t)}</span></div>`).join('')}</div>` : ''}
    ${fotos.length ? `<div class="pp-fotos n${fotos.length}">${fotos.map((f) => `<img src="${f}" alt="">`).join('')}</div>` : ''}</section>` : ''}
  <section class="pp-sec pp-caso"><h2>O seu caso</h2><p class="pp-lead">${caso}</p></section>
  <section class="pp-sec pp-como"><h2>Como vamos fazer</h2><ol class="pp-etapas">${itens.map((it, i) => { const d = Calc.descricao(it.descricao, it.prazo, it.qtd, it.unidade); return `<li><span class="pp-n">${i + 1}</span><div><b>${nomeLimpo(it.nome)}</b>${d ? `<p>${esc(d)}</p>` : ''}${it.prazo && !/dias/.test(d) ? `<em>Prazo estimado: ${it.prazo} dias</em>` : ''}</div></li>`; }).join('')}</ol></section>
  <section class="pp-sec pp-inv"><h2>Investimento</h2>
    <table>${itens.map((it, i) => `<tr><td>${i + 1}. ${nomeLimpo(it.nome)}</td><td class="v">${brl(it.preco)}</td></tr>`).join('')}</table>
    <div class="pp-total"><span>Valor total</span><b>${brl(r.total)}</b></div>
    <h3>Formas de pagamento</h3><div class="pp-pags n${pags.length}">${pags.join('')}</div>
    ${orc.taxasCliente ? `<div class="pp-nota"><b>O que não está incluso</b><p>As taxas e emolumentos de cartório, prefeitura e demais órgãos públicos são pagos diretamente a eles${taxasEst ? `. Estimativa para este caso: ${brl(taxasEst)}` : ''}. Nós informamos cada valor antes de cada etapa.</p></div>` : ''}</section>
  <section class="pp-sec pp-por"><h2>Por que nos escolher</h2><ul class="pp-difs">${difs.map((d) => `<li><span>${CHK}</span>${esc(d)}</li>`).join('')}</ul></section>
  <section class="pp-sec pp-passos"><h2>Próximos passos</h2><ol>
    <li><span class="pp-n">1</span><div><b>Aceite a proposta</b><p>${opts.online && opts.podeAceitar ? 'Pelo botão desta página, em um toque.' : 'Pelo WhatsApp, por e-mail ou assinando abaixo.'}</p></div></li>
    <li><span class="pp-n">2</span><div><b>Envie os documentos</b><p>Passamos a lista do que é necessário para o seu caso.</p></div></li>
    <li><span class="pp-n">3</span><div><b>Começamos o trabalho</b><p>Você acompanha cada etapa até o documento final.</p></div></li></ol>
    ${opts.pdf ? `<div class="pp-assin"><div>${esc(e.empresa || '')}</div><div>${esc(c.nome || 'Cliente')}</div></div>` : ''}
    ${v.nome ? `<p class="pp-resp">Responsável por esta proposta: <b>${esc(v.nome)}</b>${v.telefone ? ', ' + esc(v.telefone) : ''}</p>` : ''}</section>
  <footer class="pp-rod"><b>${esc(e.empresa || '')}</b>${contato ? `<span>${contato}</span>` : ''}${e.endereco || e.documento ? `<span>${esc([e.endereco, e.documento].filter(Boolean).join(' · '))}</span>` : ''}${opts.feito ? '<em>Feito com Candian Pro</em>' : ''}</footer>
</div>`;
}
function docProposta(orc, p, opts = {}) { return propostaHTML(orc, p, { ...opts, pdf: true }); }
function imprimirProposta(orc) {
  $('#print-area').innerHTML = docProposta(orc, S.me.perfil || {}, { cat: full() ? S.cat : null });
  imprimir();
}

// ---------------- dicas de venda ----------------
const DICAS = {
  Engenharia: 'Explique que o levantamento e o projeto são a base de todo o processo: medida errada faz a prefeitura e o cartório devolverem tudo. Se o cliente achar caro, compare com o custo de refazer um processo indeferido. Mostrar o equipamento e o drone ajuda o cliente a enxergar o trabalho.',
  Prefeitura: 'O cliente não sabe que a prefeitura tem fila e exigências. Diga que você acompanha o processo até a aprovação e que o prazo conta a partir da entrega dos documentos. Isso evita cobrança por um atraso que não é seu.',
  CRI: 'Separe sempre o seu serviço das taxas do cartório. Informe uma estimativa dos emolumentos, mas deixe claro que eles são pagos direto ao cartório. Assim o seu preço não parece inflado.',
  CN: 'Escritura assusta pelo valor das taxas. Mostre que o seu trabalho é preparar tudo para o cliente ir ao cartório uma vez só, sem idas e vindas.',
  'Jurídico': 'Processos judiciais são longos. Combine pagamentos ligados às fases do processo e deixe por escrito o que está incluso e o que não está.',
  INCRA: 'Serviços rápidos e de valor baixo são uma ótima porta de entrada. Quem emite CCIR ou CAR hoje costuma precisar de georreferenciamento amanhã: anote e volte a falar com esse cliente.',
  'Receita Federal': 'Use serviços simples para começar o relacionamento. Entregue rápido e aproveite para perguntar se o imóvel está todo regularizado.',
  'Receita Estadual': 'Explique que o imposto é do Estado e o seu serviço é cuidar da guia e do processo. Separar os dois valores evita a sensação de preço alto.',
  Copasa: 'Documento simples, mas que trava aprovação. Ofereça junto com os serviços de prefeitura, como parte do pacote.',
  Bombeiros: 'AVCB envolve exigências técnicas. Combine que adequações na obra não estão no preço do projeto e deixe isso escrito na proposta.',
};
const dicaDe = (area) => DICAS[area] || 'Antes de mandar o preço, confirme com o cliente o que ele quer resolver. Proposta que fala da necessidade dele vende mais do que uma lista de serviços.';

// ---------------- proposta online (o cliente abre pelo link) ----------------
async function telaPublica(tk) {
  document.body.classList.add('publica');
  const previa = /previa/.test(location.search + location.hash);
  const app = $('#app');
  app.innerHTML = '<div class="pub-load">Carregando proposta…</div>';
  let d;
  try { d = await api(`/api/publico/${tk}${previa ? '?previa=1' : ''}`); } catch (e) { app.innerHTML = `<div class="pub-load">${esc(e.message || 'Proposta não encontrada')}</div>`; return; }
  const e = d.empresa || {}, orc = d.dados || {}, c = orc.cliente || {};
  const cor = /^#[0-9a-f]{6}$/i.test(e.cor || '') ? e.cor : '#1E6B45';
  document.documentElement.style.setProperty('--brand', cor);
  document.title = `Proposta ${d.numero} · ${e.empresa || ''}`;
  const r = Calc.resumo(orc, null);
  const res = orc._res || {};
  const validade = new Date(new Date(d.atualizadoEm || Date.now()).getTime() + (+e.validade || 15) * 864e5);
  const tel = String(e.telefone || '').replace(/\D/g, '');
  const wa = tel ? `https://wa.me/${tel.length <= 11 ? '55' + tel : tel}?text=${encodeURIComponent(`Olá! Vi a proposta nº ${d.numero} e gostaria de conversar.`)}` : '';
  const draw = () => {
    const ac = d.aceite;
    let pixHTML = '';
    if (ac && d.pix && d.pix.chave) {
      const valor = d.pix.entrada ? Math.round(r.total * d.pix.entrada) / 100 : 0;
      const code = Pix.payload({ chave: d.pix.chave, nome: d.pix.nome || e.empresa, cidade: d.pix.cidade || e.cidade, valor, txid: 'ORC' + String(d.numero).replace(/\D/g, '') });
      pixHTML = `<div class="pub-card pub-pix"><h3>${valor ? `Pague a entrada de ${brl(valor)} por Pix` : 'Pagamento por Pix'}</h3><div class="pixbox"><div class="qr">${Pix.qrSVG(code, 200)}</div><div><p class="small">Abra o app do seu banco, escolha Pix e leia o QR Code, ou use o código copia e cola:</p><textarea readonly id="pixc">${esc(code)}</textarea><button class="btn" id="cpix">Copiar código Pix</button></div></div></div>`;
    }
    app.innerHTML = `${window.DemoAPI ? `<div class="pub-demo">Você está vendo a proposta como o cliente vê. <a href="#/orcamentos">Voltar ao app</a></div>` : ''}${previa && !window.DemoAPI ? '<div class="pub-demo">Pré-visualização: esta visita não conta como visualização do cliente.</div>' : ''}
    ${ac ? `<div class="pub-faixa ok">${CHK}<span><b>Proposta aceita por ${esc(ac.nome)}</b> em ${new Date(ac.em).toLocaleString('pt-BR')}. ${e.empresa ? esc(e.empresa) + ' vai entrar em contato para os próximos passos.' : ''}</span></div>` : ''}
    ${pixHTML ? `<div class="pub-pixwrap">${pixHTML}</div>` : ''}
    ${propostaHTML(orc, e, { data: d.atualizadoEm, online: true, podeAceitar: d.podeAceitar && !ac, feito: true })}
    <div class="pub-barra" style="--pc:${cor}">
      <div class="pub-barra-in"><div class="pub-barra-v"><span>Valor da proposta</span><b>${brl(r.total)}</b></div>
      <div class="pub-barra-b">
        ${d.podeAceitar && !ac ? `<button class="btn" id="aceitar">Aceitar proposta</button>` : ''}
        ${wa ? `<a class="btn ${d.podeAceitar && !ac ? 'sec' : ''}" href="${esc(wa)}" target="_blank" rel="noopener">${ic('wa')} WhatsApp</a>` : ''}
        <button class="btn sec" id="baixar">PDF</button>
      </div></div>
    </div>`;
    const bx = $('#baixar'); if (bx) bx.onclick = () => { $('#print-area').innerHTML = docProposta(orc, e, { data: d.atualizadoEm }); imprimir(); };
    const cp = $('#cpix'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText($('#pixc').value); } catch { $('#pixc').select(); document.execCommand('copy'); } toast('Código Pix copiado ✓'); };
    const ok = $('#aceitar'); if (ok) ok.onclick = () => {
      const m = modal(`<h2 style="margin-top:0">Aceitar a proposta nº ${esc(d.numero)}</h2><p class="small muted" style="margin-top:0">Valor: <b>${brl(r.total)}</b>. Ao confirmar, ${esc(e.empresa || 'a empresa')} recebe o seu aceite com data e hora.</p>
        <div class="field"><label>Seu nome completo</label><input id="an" value="${esc(c.nome || '')}" autocomplete="name"></div>
        <label class="row small" style="margin:0 0 16px;font-weight:400"><input type="checkbox" id="ack" style="width:auto"> Li a proposta e concordo com os serviços, valores e condições.</label>
        <div class="err" id="aerr"></div><div class="row end"><button class="btn sec" data-n>Voltar</button><button class="btn" data-s>Confirmar aceite</button></div>`);
      $('[data-n]', m).onclick = () => m.remove();
      $('[data-s]', m).onclick = async () => {
        if (!$('#ack', m).checked) { $('#aerr', m).textContent = 'Marque a caixa para confirmar.'; return; }
        try { d = await api(`/api/publico/${tk}/aceite`, { method: 'POST', body: { nome: $('#an', m).value } }); m.remove(); draw(); window.scrollTo(0, 0); }
        catch (er) { $('#aerr', m).textContent = er.message; }
      };
    };
  };
  draw();
}

// ---------------- contrato, cobrança e recibo (completo) ----------------
function extenso(v) {
  const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const ate999 = (n) => { if (n === 100) return 'cem'; const c = Math.floor(n / 100), r = n % 100, p = []; if (c) p.push(C[c]); if (r < 20) { if (r) p.push(U[r]); } else { const d = Math.floor(r / 10), u = r % 10; p.push(u ? D[d] + ' e ' + U[u] : D[d]); } return p.join(' e '); };
  const inteiro = (n) => {
    if (!n) return 'zero';
    const mi = Math.floor(n / 1e6), mil = Math.floor((n % 1e6) / 1000), r = n % 1000, p = [];
    if (mi) p.push(mi === 1 ? 'um milhão' : ate999(mi) + ' milhões');
    if (mil) p.push(mil === 1 ? 'mil' : ate999(mil) + ' mil');
    if (r) p.push(ate999(r));
    if (p.length > 1 && r && (r < 100 || r % 100 === 0)) return p.slice(0, -1).join(' ') + ' e ' + p[p.length - 1];
    return p.join(' ');
  };
  const n = Math.round((+v || 0) * 100), re = Math.floor(n / 100), ce = n % 100;
  let t = re ? inteiro(re) + (re === 1 ? ' real' : (re % 1e6 === 0 ? ' de reais' : ' reais')) : '';
  if (ce) t += (t ? ' e ' : '') + inteiro(ce) + (ce === 1 ? ' centavo' : ' centavos');
  return t || 'zero real';
}

function imprimirContrato(orc) {
  const p = S.me.perfil || {}, c = orc.cliente || {}, r = Calc.resumo(orc, S.cat);
  const linha = (v, n = 40) => v ? `<b>${esc(v)}</b>` : '_'.repeat(n);
  const data = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const formas = [r.desconto ? `à vista, por ${brl(r.aVista)} (${r.desconto}% de desconto)` : '', r.boletoParcelas > 1 ? `${r.boletoParcelas} parcelas de ${brl(r.boletoValor)} no boleto` : `${brl(r.total)} no boleto`, r.cartaoParcelas ? `${r.cartaoParcelas} parcelas de ${brl(r.cartaoParcela)} no cartão de crédito` : ''].filter(Boolean);
  const html = `<div class="doc contrato">${cabecalhoDoc(p)}
    <h2>Contrato de prestação de serviços técnicos</h2>
    <p><b>CONTRATADA:</b> ${linha(p.empresa)}, inscrita sob o nº ${linha(p.documento, 20)}, com endereço em ${linha(p.endereco)}${p.cidade ? ', ' + esc(p.cidade) : ''}.</p>
    <p><b>CONTRATANTE:</b> ${linha(c.nome)}, CPF/CNPJ ${linha(c.documento, 20)}, residente ou com sede em ${linha(c.endereco)}${c.telefone ? ', telefone ' + esc(c.telefone) : ''}.</p>
    <p>As partes acima ajustam o presente contrato, com base na proposta nº ${esc(orc.numero || '')}, nas cláusulas a seguir.</p>
    <h3>Cláusula 1 – Do objeto</h3>
    <p>A CONTRATADA prestará os seguintes serviços${c.local ? `, referentes ao imóvel localizado em ${esc(c.local)}${c.cidade ? ', ' + esc(c.cidade) : ''}` : ''}:</p>
    <ol>${(orc.itens || []).map((it) => `<li><b>${esc(it.nome)}</b>${it.prazo ? ` (prazo estimado de ${it.prazo} dias)` : ''} – ${brl(it.preco)}</li>`).join('')}</ol>
    <h3>Cláusula 2 – Dos prazos</h3>
    <p>Os prazos contam a partir da assinatura deste contrato e da entrega, pelo CONTRATANTE, de todos os documentos e informações necessários. O tempo de análise de prefeituras, cartórios e demais órgãos públicos não depende da CONTRATADA e não é considerado atraso.</p>
    <h3>Cláusula 3 – Do valor e da forma de pagamento</h3>
    <p>O valor total dos serviços é de <b>${brl(r.total)}</b> (${extenso(r.total)}). O CONTRATANTE escolhe uma das formas abaixo:</p>
    <ul class="formas">${formas.map((f) => `<li>( &nbsp; ) ${esc(f)}</li>`).join('')}</ul>
    ${orc.taxasCliente ? `<h3>Cláusula 4 – Das taxas e emolumentos</h3><p>As taxas, emolumentos e impostos cobrados por cartórios, prefeitura e demais órgãos públicos não estão incluídos no valor acima e são de responsabilidade do CONTRATANTE${full() && r.taxas ? `, estimados em ${brl(r.taxas)}` : ''}.</p>` : ''}
    <h3>Cláusula ${orc.taxasCliente ? 5 : 4} – Das obrigações</h3>
    <p>Cabe ao CONTRATANTE fornecer documentos e informações verdadeiras, permitir o acesso ao imóvel e efetuar os pagamentos nas datas combinadas. Cabe à CONTRATADA executar os serviços com técnica e zelo, emitir a responsabilidade técnica quando exigida e manter o CONTRATANTE informado sobre o andamento.</p>
    <h3>Cláusula ${orc.taxasCliente ? 6 : 5} – Da rescisão</h3>
    <p>Este contrato pode ser rescindido por qualquer das partes mediante aviso por escrito. Os serviços já executados até a data do aviso serão pagos proporcionalmente.</p>
    <h3>Cláusula ${orc.taxasCliente ? 7 : 6} – Do foro</h3>
    <p>Fica eleito o foro da comarca de ${linha(p.foro || p.cidade, 20)} para resolver qualquer questão deste contrato.</p>
    <p style="margin-top:22px">${esc(p.cidade || '')}${p.cidade ? ', ' : ''}${data}.</p>
    <div class="assin"><div>CONTRATADA<br>${esc(p.empresa || '')}</div><div>CONTRATANTE<br>${esc(c.nome || '')}</div></div>
    <div class="assin"><div>Testemunha 1<br>Nome e CPF</div><div>Testemunha 2<br>Nome e CPF</div></div>
  </div>`;
  confirmar('Este contrato é um modelo de referência preenchido com os dados do orçamento. Revise com o seu advogado antes de usar. Continuar?').then((ok) => { if (!ok) return; $('#print-area').innerHTML = html; imprimir(); });
}

function cobrarEntrada(orc) {
  const p = S.me.perfil || {}, c = orc.cliente || {}, r = Calc.resumo(orc, S.cat);
  const ent = +p.entrada || 0;
  const m = modal(`<div class="between" style="margin-bottom:10px"><h2 style="margin:0">Cobrar entrada e emitir recibo</h2><button class="btn sm sec" data-x>Fechar</button></div>
    <div class="grid2"><div class="field"><label>Valor (R$)</label><input id="rv" type="number" step="0.01" value="${(ent ? r.total * ent / 100 : r.total).toFixed(2)}"></div>
    <div class="field"><label>Forma de pagamento</label><select id="rf"><option>Pix</option><option>Transferência</option><option>Dinheiro</option><option>Cartão</option><option>Boleto</option></select></div></div>
    <div class="field"><label>Referente a</label><input id="rr" value="${esc(`${ent ? 'Entrada de ' + ent + '% da' : 'Pagamento da'} proposta nº ${orc.numero || ''}${c.descricao ? ' (' + c.descricao + ')' : ''}`)}"></div>
    <div id="pixarea"></div>
    <div class="row end" style="margin-top:10px"><button class="btn sec" id="gpix">${ic('pix')} Gerar Pix</button><button class="btn" id="grec">Gerar recibo</button></div>`);
  m.firstChild.style.maxWidth = '620px';
  $('[data-x]', m).onclick = () => m.remove();
  $('#gpix', m).onclick = () => {
    const px = p.pix || {};
    if (!px.chave) { $('#pixarea', m).innerHTML = `<p class="alerta">Cadastre a sua chave Pix em <a href="#/empresa">Minha empresa</a> para gerar a cobrança.</p>`; return; }
    const valor = +$('#rv', m).value || 0;
    const code = Pix.payload({ chave: px.chave, nome: px.nome || p.empresa, cidade: px.cidade || p.cidade, valor, txid: 'ORC' + String(orc.numero || '').replace(/\D/g, '') });
    const tel = String(c.telefone || '').replace(/\D/g, '');
    const msg = `Olá${c.nome ? ', ' + c.nome.split(' ')[0] : ''}! Segue o Pix de ${brl(valor)} referente à ${$('#rr', m).value.charAt(0).toLowerCase() + $('#rr', m).value.slice(1)}. É só copiar o código abaixo e colar no app do seu banco, na opção Pix copia e cola:\n\n${code}`;
    $('#pixarea', m).innerHTML = `<div class="pixbox"><div class="qr">${Pix.qrSVG(code, 170)}</div><div><label>Pix copia e cola</label><textarea readonly id="pc" style="min-height:90px">${esc(code)}</textarea><div class="row"><button class="btn sm sec" id="cpc">Copiar código</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${tel ? (tel.length <= 11 ? '55' + tel : tel) : ''}?text=${encodeURIComponent(msg)}">${ic('wa')} Mandar no WhatsApp</a></div></div></div>`;
    $('#cpc', m).onclick = async () => { try { await navigator.clipboard.writeText(code); } catch { $('#pc', m).select(); document.execCommand('copy'); } toast('Código copiado ✓'); };
  };
  $('#grec', m).onclick = () => {
    const valor = +$('#rv', m).value || 0;
    const data = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    $('#print-area').innerHTML = `<div class="doc recibo">${cabecalhoDoc(p)}
      <div class="rec-top"><h2>Recibo</h2><div class="rec-v">${brl(valor)}</div></div>
      <p>Recebi(emos) de <b>${esc(c.nome || '')}</b>${c.documento ? ', CPF/CNPJ ' + esc(c.documento) : ''}, a quantia de <b>${brl(valor)}</b> (${esc(extenso(valor))}), referente a ${esc($('#rr', m).value)}, paga via ${esc($('#rf', m).value.toLowerCase())}.</p>
      <p>Para clareza, firmo(amos) o presente recibo.</p>
      <p style="margin-top:22px">${esc(p.cidade || '')}${p.cidade ? ', ' : ''}${data}.</p>
      <div class="assin"><div>${esc(p.empresa || '')}${p.documento ? '<br>' + esc(p.documento) : ''}</div></div>
    </div>`;
    m.remove(); imprimir();
  };
}

// ---------------- clientes ----------------
async function telaClientes(el) {
  const lista = await api('/api/clientes');
  let filtro = '';
  const draw = () => {
    const f = lista.filter((c) => (c.nome + ' ' + c.telefone + ' ' + c.cidade).toLowerCase().includes(filtro.toLowerCase()));
    $('#cl', el).innerHTML = f.length ? `<table class="t stack cli"><tr><th>Cliente</th><th>Contato</th><th class="num">Orçamentos</th><th class="num">Orçado</th>${full() ? '<th class="num">Fechado</th>' : ''}<th></th></tr>
      ${f.map((c, i) => { const tel = String(c.telefone || '').replace(/\D/g, ''); return `<tr><td data-l="Cliente"><b>${esc(c.nome)}</b><div class="small muted">${esc(c.cidade || '')}</div></td><td data-l="Contato">${esc(c.telefone || '—')}</td><td class="num" data-l="Orçamentos">${c.orcamentos.length}</td><td class="num" data-l="Orçado">${brl(c.total)}</td>${full() ? `<td class="num" data-l="Fechado">${brl(c.fechado)}</td>` : ''}
        <td class="num acoes"><button class="btn sm" data-novo="${lista.indexOf(c)}">${ic('plus')} Orçar</button> ${tel ? `<a class="btn sm sec" target="_blank" rel="noopener" href="https://wa.me/${tel.length <= 11 ? '55' + tel : tel}">${ic('wa')} WhatsApp</a>` : ''} <a class="btn sm sec" href="#/orcamento/${c.orcamentos[0].id}">Último</a></td></tr>`; }).join('')}</table>`
      : '<div class="empty">Seus clientes aparecem aqui assim que você salva o primeiro orçamento.</div>';
    $$('[data-novo]', el).forEach((b) => (b.onclick = () => { const c = lista[+b.dataset.novo]; S.prefill = { nome: c.nome, telefone: c.telefone, cidade: c.cidade, tratamento: c.tratamento || 'ao senhor', documento: c.documento, endereco: c.endereco }; location.hash = '#/novo'; }));
  };
  el.innerHTML = `<div class="between"><div><h1>Clientes</h1><p class="sub">Todo mundo que você já orçou, com o histórico de cada um.</p></div></div>
    <div class="card"><input id="fc" placeholder="Buscar por nome, telefone ou cidade" style="margin-bottom:14px"><div id="cl"></div></div>`;
  $('#fc', el).oninput = (e) => { filtro = e.target.value; draw(); };
  draw();
}

// ---------------- resultados (completo) ----------------
async function telaResultados(el) {
  if (!full()) {
    el.innerHTML = `<h1>Resultados</h1><p class="sub">Quanto você fechou, quanto perdeu e por quê.</p>
      <div class="card"><div class="locked" style="min-height:260px"><div class="blur"><div class="kpis"><div class="kpi"><span>Taxa de fechamento</span><b>38%</b></div><div class="kpi"><span>Fechado no mês</span><b>R$ 24.300</b></div><div class="kpi"><span>Em negociação</span><b>R$ 41.800</b></div></div><p>Motivos de perda: achou caro, fechou com outro...</p></div>
      <div class="cta"><b>Painel de resultados</b><span class="small">Taxa de fechamento, valor fechado no mês, propostas em negociação e os motivos das perdas.</span><a class="btn sm" href="#/upgrade">Desbloquear</a></div></div></div>`;
    return;
  }
  const lista = await api('/api/orcamentos');
  const st = (o) => statusDe(o), tot = (a) => a.reduce((t, o) => t + (+o.total || 0), 0);
  const enviados = lista.filter((o) => st(o) !== 'rascunho');
  const fech = lista.filter((o) => st(o) === 'fechado'), perd = lista.filter((o) => st(o) === 'perdido');
  const abertos = lista.filter((o) => ['enviado', 'visto', 'negociando'].includes(st(o)));
  const agora = new Date(), mes = (d) => d && new Date(d).getMonth() === agora.getMonth() && new Date(d).getFullYear() === agora.getFullYear();
  const fechMes = fech.filter((o) => mes(o.acomp.fechadoEm || o.atualizado_em));
  const vistos = enviados.filter((o) => (o.acomp.vistos || []).length);
  const decididos = fech.length + perd.length;
  const tempos = fech.filter((o) => o.acomp.enviadoEm && o.acomp.fechadoEm).map((o) => (new Date(o.acomp.fechadoEm) - new Date(o.acomp.enviadoEm)) / 864e5);
  const motivos = {}; perd.forEach((o) => { const k = o.acomp.motivo || 'Outro'; motivos[k] = (motivos[k] || 0) + 1; });
  const maxM = Math.max(1, ...Object.values(motivos));
  const funil = [['Orçados', lista.length], ['Enviados', enviados.length], ['Vistos pelo cliente', vistos.length], ['Fechados', fech.length]];
  el.innerHTML = `<h1>Resultados</h1><p class="sub">Quanto você fechou, quanto perdeu e por quê.</p>
    <div class="kpis k4"><div class="kpi"><span>Taxa de fechamento</span><b>${decididos ? Math.round(fech.length / decididos * 100) + '%' : '—'}</b><em>${fech.length} fechados de ${decididos} decididos</em></div>
      <div class="kpi"><span>Fechado no mês</span><b>${brl(tot(fechMes))}</b><em>${fechMes.length} orçamento(s)</em></div>
      <div class="kpi"><span>Em negociação</span><b>${brl(tot(abertos))}</b><em>${abertos.length} aguardando resposta</em></div>
      <div class="kpi"><span>Perdido</span><b>${brl(tot(perd))}</b><em>${perd.length} orçamento(s)</em></div></div>
    <div class="grid2">
      <div class="card"><h2>Caminho das propostas</h2>${funil.map(([t, n]) => `<div class="barra-l"><span>${t}</span><div class="trilho"><i style="width:${lista.length ? n / lista.length * 100 : 0}%"></i></div><b>${n}</b></div>`).join('')}
        <p class="small muted" style="margin:12px 0 0">${tempos.length ? `Em média, você fecha em ${Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length)} dia(s) depois de enviar.` : 'Envie as propostas pelo app para medir o tempo até o fechamento.'} Ticket médio fechado: ${fech.length ? brl(tot(fech) / fech.length) : '—'}.</p></div>
      <div class="card"><h2>Por que você perdeu</h2>${Object.keys(motivos).length ? Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="barra-l"><span>${esc(k)}</span><div class="trilho perd"><i style="width:${n / maxM * 100}%"></i></div><b>${n}</b></div>`).join('') + (motivos['Achou caro'] ? '<p class="small muted" style="margin:12px 0 0">Se "achou caro" lidera, revise como a proposta explica o valor antes de baixar o preço.</p>' : '') : '<p class="muted small">Quando marcar um orçamento como perdido, o motivo aparece aqui.</p>'}</div>
    </div>`;
}

// ---------------- boas-vindas (questionário) ----------------
function fundadorHTML() {
  return `<div class="fundador"><img src="/marca/rafael.jpg" alt="Rafael Candian"><div><span class="small muted">Quem criou o Candian Pro</span><h3>Rafael Candian</h3><p class="small">Fundador da Candian Imóveis, em Ubá-MG. São 14 anos em campo, mais de 4.000 imóveis regularizados e mais de 67.000 clientes atendidos. A tabela do Candian Pro é a mesma que a Candian usa para orçar.</p>
    <div class="row"><a class="btn sm" href="https://www.instagram.com/candianrafael/" target="_blank" rel="noopener">Seguir @candianrafael</a><a class="btn sm sec" href="https://www.instagram.com/candianimoveis/" target="_blank" rel="noopener">@candianimoveis</a></div></div></div>`;
}
function telaBoasVindas(el) {
  const o = (S.me.perfil || {}).onboarding || {};
  const CARGOS = ['Dono(a) de escritório de engenharia', 'Dono(a) de escritório de arquitetura', 'Dono(a) de empresa de topografia', 'Dono(a) de escritório de regularização', 'Engenheiro(a) autônomo(a)', 'Arquiteto(a) autônomo(a)', 'Topógrafo(a) autônomo(a)', 'Advogado(a)', 'Despachante', 'Corretor(a) de imóveis', 'Funcionário(a) de escritório', 'Outro'];
  const SERV = ['Regularização de imóveis', 'Usucapião', 'Topografia', 'Projetos de engenharia', 'Projetos de arquitetura', 'Georreferenciamento', 'Desmembramento e loteamento', 'Escrituras e cartório', 'Inventário e processos', 'Aprovação na prefeitura'];
  const sel = (id, ops, v) => `<select id="${id}"><option value="">Escolha</option>${ops.map((x) => `<option ${v === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  el.innerHTML = `<h1>Boas-vindas ao Candian Pro</h1><p class="sub">Responda em 1 minuto. Assim a gente entende o seu negócio e manda conteúdos que fazem sentido para você.</p>
    <div class="bv">
    <div class="card"><form id="f">
      <div class="grid2"><div class="field"><label>O que você é hoje?</label>${sel('cargo', CARGOS, o.cargo)}</div>
        <div class="field"><label>Tamanho da equipe</label>${sel('equipe', ['Só eu', '2 a 5 pessoas', '6 a 15 pessoas', 'Mais de 15 pessoas'], o.equipe)}</div></div>
      <label>Quais serviços você vende?</label>
      <div class="chips">${SERV.map((x) => `<label class="chip"><input type="checkbox" name="sv" value="${esc(x)}" ${(o.servicos || []).includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div>
      <div class="grid3" style="margin-top:16px"><div class="field" style="grid-column:span 2"><label>Cidade</label><input id="cidade" value="${esc(o.cidade || (S.me.perfil || {}).cidade || '')}"></div><div class="field"><label>Estado (UF)</label><input id="uf" maxlength="2" value="${esc(o.uf || '')}"></div></div>
      <div class="grid2"><div class="field"><label>Faturamento médio por mês</label>${sel('fat', ['Até R$ 10 mil', 'De R$ 10 mil a R$ 30 mil', 'De R$ 30 mil a R$ 100 mil', 'Mais de R$ 100 mil', 'Prefiro não dizer'], o.faturamento)}</div>
        <div class="field"><label>Sua maior dificuldade hoje</label>${sel('dif', ['Saber quanto cobrar', 'Fechar mais vendas', 'Conseguir mais clientes', 'Organizar o escritório e os processos', 'Montar uma equipe', 'Outra'], o.dificuldade)}</div></div>
      <div class="field"><label>Quer contar mais? (opcional)</label><textarea id="det" placeholder="Ex.: perco muitos clientes depois que mando o preço">${esc(o.detalhe || '')}</textarea></div>
      <div class="grid2"><div class="field"><label>WhatsApp</label><input id="wa" inputmode="tel" value="${esc(o.whatsapp || (S.me.perfil || {}).telefone || '')}"></div><div class="field"><label>Instagram (opcional)</label><input id="ig" placeholder="@seuperfil" value="${esc(o.instagram || '')}"></div></div>
      <label class="row small consent"><input type="checkbox" id="lgpd" style="width:auto" ${o.consentimento ? 'checked' : ''}> <span>Autorizo a Candian e Rafael Candian a usar essas informações para me enviar conteúdos, convites para eventos e ofertas por e-mail e WhatsApp. Posso cancelar quando quiser. Meus dados não serão vendidos ou repassados.</span></label>
      <div class="err" id="err"></div>
      <div class="row end" style="margin-top:14px">${o.respondidoEm ? '' : '<button type="button" class="btn sec" id="pular">Responder depois</button>'}<button class="btn">Salvar e começar</button></div>
    </form></div>
    <div>${fundadorHTML()}</div></div>`;
  const pl = $('#pular', el); if (pl) pl.onclick = () => { S.pulouOnb = true; location.hash = '#/orcamentos'; };
  $('#f', el).onsubmit = async (e) => {
    e.preventDefault();
    const body = { cargo: $('#cargo', el).value, equipe: $('#equipe', el).value, servicos: $$('[name="sv"]:checked', el).map((x) => x.value), cidade: $('#cidade', el).value, uf: $('#uf', el).value, faturamento: $('#fat', el).value, dificuldade: $('#dif', el).value, detalhe: $('#det', el).value, whatsapp: $('#wa', el).value, instagram: $('#ig', el).value, consentimento: $('#lgpd', el).checked };
    if (!body.cargo || !body.servicos.length) { $('#err', el).textContent = 'Escolha o que você é e pelo menos um serviço.'; return; }
    try { S.me.perfil = await api('/api/onboarding', { method: 'PUT', body }); toast('Obrigado! ✓'); location.hash = (S.me.perfil || {}).empresa ? '#/orcamentos' : '#/empresa'; } catch (er) { $('#err', el).textContent = er.message; }
  };
}

// ---------------- serviços e preços ----------------
async function telaServicos(el) {
  const areas = [...new Set(S.cat.servicos.map((s) => s.area))];
  let filtro = '', area = '';
  const draw = () => {
    const lista = S.cat.servicos.filter((s) => (!area || s.area === area) && s.nome.toLowerCase().includes(filtro.toLowerCase()));
    $('#lista', el).innerHTML = `<table class="t stack serv-t"><tr><th>Serviço</th><th>Área</th><th>Cobrança</th><th class="num">A partir de</th><th></th></tr>
      ${lista.map((s) => { const f = (S.cat.faixas[String(s.cod)] || [])[0]; return `<tr><td data-l="Cliente"><b>${esc(s.nome)}</b><div class="small muted so-mob">${esc(s.area)} · ${esc((Calc.UNIDADES[s.unidade] || {}).rotulo || '')}</div></td><td class="so-desk">${esc(s.area)}</td><td class="small so-desk">${esc((Calc.UNIDADES[s.unidade] || {}).rotulo || '')}</td><td class="num" data-l="Valor">${f ? brl(f.preco) : '<span class="muted">manual</span>'}</td><td class="num acoes"><button class="btn sm sec" data-ed="${s.cod}">Editar</button></td></tr>`; }).join('')}</table>`;
    $$('[data-ed]', el).forEach((b) => (b.onclick = () => editarServico(+b.dataset.ed)));
  };
  el.innerHTML = `<div class="between"><div><h1>Serviços e preços</h1><p class="sub">${S.cat.servicos.length} serviços prontos. Ajuste os preços para a sua região.</p></div>
    <div class="row"><button class="btn sec" id="novo">Novo serviço</button><button class="btn danger" id="rest">Restaurar padrão</button></div></div>
    <div class="card"><div class="grid2"><input id="f" placeholder="Filtrar por nome"><select id="a"><option value="">Todas as áreas</option>${areas.map((a) => `<option>${esc(a)}</option>`).join('')}</select></div><div id="lista" style="margin-top:14px"></div></div>`;
  $('#f', el).oninput = (e) => { filtro = e.target.value; draw(); };
  $('#a', el).onchange = (e) => { area = e.target.value; draw(); };
  $('#rest', el).onclick = async () => { if (!(await confirmar('Voltar todos os serviços, preços e custos para o padrão? Suas alterações serão perdidas.'))) return; await api('/api/catalogo/restaurar', { method: 'POST' }); S.cat = await api('/api/catalogo'); toast('Catálogo restaurado'); render(); };
  $('#novo', el).onclick = async () => {
    const nome = await perguntar('Nome do novo serviço'); if (!nome) return;
    const r = await api('/api/catalogo/servico', { method: 'POST', body: { nome, area: 'Outros', unidade: 'manual' } });
    S.cat = await api('/api/catalogo'); editarServico(r.cod);
  };
  draw();
}

function modal(html) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
  document.body.appendChild(bg);
  return bg;
}

function confirmar(msg) {
  return new Promise((ok) => {
    const m = modal(`<p style="font-size:17px;margin:0 0 18px">${esc(msg)}</p><div class="row end"><button class="btn sec" data-n>Cancelar</button><button class="btn" data-s>Confirmar</button></div>`);
    $('[data-n]', m).onclick = () => { m.remove(); ok(false); };
    $('[data-s]', m).onclick = () => { m.remove(); ok(true); };
  });
}
function perguntar(msg) {
  return new Promise((ok) => {
    const m = modal(`<label>${esc(msg)}</label><input id="pq" style="margin-bottom:16px"><div class="row end"><button class="btn sec" data-n>Cancelar</button><button class="btn" data-s>Continuar</button></div>`);
    $('#pq', m).focus();
    $('[data-n]', m).onclick = () => { m.remove(); ok(null); };
    $('[data-s]', m).onclick = () => { const v = $('#pq', m).value.trim(); m.remove(); ok(v || null); };
  });
}
function imprimir() {
  if (!window.DemoAPI) return setTimeout(() => window.print(), 300);
  const m = modal(`<div class="between" style="margin-bottom:14px"><b>Prévia do PDF</b><button class="btn sm sec" data-x>Fechar</button></div><div style="border:1px solid var(--line);border-radius:8px;padding:28px;max-height:70vh;overflow:auto">${$('#print-area').innerHTML}</div><p class="small muted" style="margin:12px 0 0">No sistema real, este botão abre a janela de impressão para salvar o PDF.</p>`);
  m.firstChild.style.maxWidth = '900px';
  $('[data-x]', m).onclick = () => m.remove();
}

function editarServico(cod) {
  const s = S.cat.servicos.find((x) => x.cod === cod);
  let faixas = JSON.parse(JSON.stringify(S.cat.faixas[String(cod)] || []));
  const m = modal('');
  const draw = () => {
    m.firstChild.innerHTML = `<h2 style="margin-top:0">Editar serviço</h2>
      <div class="field"><label>Nome</label><input id="sn" value="${esc(s.nome)}"></div>
      <div class="field"><label>Cobrança por</label><select id="su">${Object.entries(Calc.UNIDADES).map(([k, u]) => `<option value="${k}" ${s.unidade === k ? 'selected' : ''}>${u.rotulo}</option>`).join('')}</select></div>
      <div class="field"><label>Texto da proposta (use {prazo} para o prazo em dias e {area} para a área)</label><textarea id="sd" style="min-height:110px">${esc(s.descricao)}</textarea></div>
      <div class="field"><label>Passo a passo do cardápio <span class="muted" style="font-weight:400">(uma etapa por linha: Título: explicação)</span></label><textarea id="se" style="min-height:120px">${esc((s.etapas || []).map((e) => e.t + ': ' + e.d).join('\n'))}</textarea></div>
      <label>Faixas de preço</label>
      <table class="t custos-tab small"><tr><th>De</th><th>Até</th><th>Preço (R$)</th>${full() ? '<th>Horas técnicas</th>' : ''}<th>Prazo (dias)</th><th></th></tr>
        ${faixas.map((f, i) => `<tr><td><input type="number" step="any" data-k="inf" data-i="${i}" value="${f.inf}"></td><td><input type="number" step="any" data-k="sup" data-i="${i}" value="${f.sup}"></td><td><input type="number" step="0.01" data-k="preco" data-i="${i}" value="${f.preco}"></td>${full() ? `<td><input type="number" step="any" data-k="hto" data-i="${i}" value="${f.hto}"></td>` : ''}<td><input type="number" data-k="prazo" data-i="${i}" value="${f.prazo}"></td><td><button class="btn sm danger" data-x="${i}">×</button></td></tr>`).join('')}
      </table>
      <div class="row" style="margin:8px 0 16px"><button class="btn sm sec" id="addf">+ Faixa</button></div>
      <div class="row end"><button class="btn sec" id="cancel">Cancelar</button><button class="btn" id="ok">Salvar</button></div>`;
    $$('[data-k]', m).forEach((x) => (x.onchange = () => (faixas[+x.dataset.i][x.dataset.k] = +x.value)));
    $('#se', m).oninput = (e) => (s.etapas = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(':'); return i > 0 ? { t: l.slice(0, i).trim(), d: l.slice(i + 1).trim() } : { t: l, d: '' }; }));
    $$('[data-x]', m).forEach((b) => (b.onclick = () => { faixas.splice(+b.dataset.x, 1); draw(); }));
    $('#addf', m).onclick = () => { const u = faixas[faixas.length - 1]; faixas.push({ inf: u ? u.sup + 1 : 0, sup: u ? u.sup * 2 : 100, preco: u ? u.preco : 0, hto: u ? u.hto : 0, prazo: u ? u.prazo : 15 }); draw(); };
    $('#cancel', m).onclick = () => m.remove();
    $('#ok', m).onclick = async () => {
      const etapas = $('#se', m).value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(':'); return i > 0 ? { t: l.slice(0, i).trim(), d: l.slice(i + 1).trim() } : { t: l, d: '' }; });
      await api('/api/catalogo/servico/' + cod, { method: 'PUT', body: { nome: $('#sn', m).value, unidade: $('#su', m).value, descricao: $('#sd', m).value, faixas, etapas } });
      S.cat = await api('/api/catalogo'); m.remove(); toast('Serviço atualizado ✓'); render();
    };
  };
  draw();
}

// ---------------- custos e taxas (completo) ----------------
async function telaCustos(el) {
  if (!full()) {
    el.innerHTML = `<h1>Custos e taxas</h1><p class="sub">Descubra quanto cada serviço realmente deixa no seu bolso.</p>
      <div class="card">${bloqueio('Recurso da versão completa', 'Custo por hora técnica, custos de deslocamento, ART, taxas de cartório e prefeitura automáticas e calculadora do cartão.')}</div>`;
    return;
  }
  const c = JSON.parse(JSON.stringify(S.cat));
  const tab = (arr, cols, key) => `<table class="t custos-tab small"><tr>${cols.map((x) => `<th>${x[1]}</th>`).join('')}</tr>${arr.map((r, i) => `<tr>${cols.map(([k, , t]) => `<td><input ${t === 'n' ? 'type="number" step="any"' : ''} data-t="${key}" data-i="${i}" data-k="${k}" value="${esc(r[k])}"></td>`).join('')}</tr>`).join('')}</table>`;
  el.innerHTML = `<div class="between"><div><h1>Custos e taxas</h1><p class="sub">Esses valores alimentam a margem de cada orçamento.</p></div><button class="btn" id="salvar">Salvar</button></div>
    <div class="card"><h2>Custo da hora técnica</h2><div class="grid3"><div class="field"><label>R$ por hora técnica</label><input type="number" step="0.01" id="ch" value="${c.custo_hora}"></div></div><p class="small muted">Cada faixa de preço tem as horas técnicas do serviço. O custo interno é horas × este valor.</p></div>
    <div class="card"><h2>Custos operacionais</h2>${tab(c.custos, [['area', 'Área'], ['descricao', 'Descrição'], ['valor', 'Valor (R$)', 'n']], 'custos')}</div>
    <div class="card"><h2>Taxas do cartão de crédito</h2>${tab(c.juros, [['parcelas', 'Parcelas', 'n'], ['taxa_cliente', 'Taxa com juros p/ cliente (0,05 = 5%)', 'n'], ['taxa_empresa', 'Taxa da maquininha (0,05 = 5%)', 'n']], 'juros')}</div>
    <div class="card"><h2>Emolumentos – Registro de Imóveis (por valor venal)</h2><p class="small muted">Tabela de exemplo (MG). Ajuste conforme a tabela do seu estado.</p>${tab(c.emolumentos.cri.faixas, [['inf', 'De (R$)', 'n'], ['sup', 'Até (R$)', 'n'], ['valor', 'Emolumento (R$)', 'n']], 'cri')}</div>
    <div class="card"><h2>Emolumentos – Cartório de Notas (por valor venal)</h2>${tab(c.emolumentos.cn.faixas, [['inf', 'De (R$)', 'n'], ['sup', 'Até (R$)', 'n'], ['valor', 'Emolumento (R$)', 'n']], 'cn')}</div>`;
  const alvo = { custos: c.custos, juros: c.juros, cri: c.emolumentos.cri.faixas, cn: c.emolumentos.cn.faixas };
  $$('[data-t]', el).forEach((x) => (x.onchange = () => { const v = x.type === 'number' ? +x.value : x.value; alvo[x.dataset.t][+x.dataset.i][x.dataset.k] = v; }));
  $('#salvar', el).onclick = async () => {
    c.custo_hora = +$('#ch', el).value || 0;
    await api('/api/catalogo/config', { method: 'PUT', body: { custo_hora: c.custo_hora, custos: c.custos, juros: c.juros, emolumentos: c.emolumentos } });
    S.cat = await api('/api/catalogo'); toast('Custos salvos ✓');
  };
}

// ---------------- cardápio de serviços ----------------
async function telaCardapio(el) {
  if (!S.me.cardapio) {
    el.innerHTML = `<h1>Cardápio de Serviços</h1><p class="sub">Um catálogo pronto, com a sua marca, para mostrar ao cliente tudo o que você faz.</p>
      <div class="card"><div class="locked" style="min-height:220px"><div class="blur"><h2>Sumário</h2><p>1. Engenharia · 2. Prefeitura · 3. Registro de Imóveis · 4. Cartório de Notas · 5. Jurídico</p><p>Levantamento topográfico — Trata-se do levantamento topográfico de campo...</p><p>Projeto de usucapião — Se refere à elaboração do projeto...</p></div>
      <div class="cta"><b>95 serviços com o passo a passo de cada um</b><span class="small">Mostre ao cliente como o trabalho acontece, do primeiro contato à entrega. Com a sua marca, em PDF.</span><a class="btn" href="#/upgrade">Liberar por R$ ${esc(S.me.precos.cardapio)}</a></div></div></div>`;
    return;
  }
  const { servicos } = await api('/api/cardapio');
  const NOMES = { Engenharia: 'Engenharia e Topografia', Prefeitura: 'Prefeitura', CRI: 'Registro de Imóveis', CN: 'Cartório de Notas', 'Jurídico': 'Jurídico', INCRA: 'INCRA', 'Receita Federal': 'Receita Federal', 'Receita Estadual': 'Receita Estadual', Copasa: 'Saneamento', Bombeiros: 'Corpo de Bombeiros', Outros: 'Outros serviços' };
  const areas = [...new Set(servicos.map((s) => s.area))];
  const limpo = (n) => String(n || '').replace(/^[^-]+ - /, '');
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let comPreco = false, comEtapas = true, filtro = '';
  const etapasHTML = (s) => (s.etapas && s.etapas.length ? `<ol class="cd-etapas">${s.etapas.map((e) => `<li><div><b>${esc(e.t)}</b>${esc(e.d)}</div></li>`).join('')}</ol>` : '');
  const lista = () => {
    const f = servicos.filter((s) => !filtro || norm(s.nome + ' ' + s.area + ' ' + (NOMES[s.area] || '')).includes(norm(filtro)));
    const as = areas.filter((a) => f.some((s) => s.area === a));
    $('#cdl', el).innerHTML = as.length ? as.map((a, i) => `<details class="cd-area" ${filtro || i === 0 ? 'open' : ''}><summary>${esc(NOMES[a] || a)}<span>${f.filter((s) => s.area === a).length} serviços</span></summary>
      ${f.filter((s) => s.area === a).map((s) => `<div class="cd-serv"><h3>${esc(limpo(s.nome))}</h3><p>${esc(Calc.descricao(s.descricao, 0))}</p>${etapasHTML(s)}</div>`).join('')}</details>`).join('') : '<p class="muted">Nenhum serviço encontrado.</p>';
  };
  el.innerHTML = `<div class="between"><div><h1>Cardápio de Serviços</h1><p class="sub">${servicos.length} serviços com o passo a passo de cada um, para mostrar ao cliente como o trabalho acontece.</p></div>
    <div class="row"><button class="btn" id="pdf">Gerar PDF</button></div></div>
    <div class="card"><div class="cd-busca"><input id="cdf" placeholder="Buscar serviço (ex.: usucapião, habite-se, escritura)"><label class="row small" style="margin:0"><input type="checkbox" id="ce" style="width:auto" checked> Passo a passo no PDF</label><label class="row small" style="margin:0"><input type="checkbox" id="cp" style="width:auto"> Mostrar "a partir de R$"</label></div>
    <p class="small muted" style="margin:6px 0 0">Quer mudar um passo? Em <a href="#/servicos">Serviços e preços</a>, toque em Editar no serviço.</p><div id="cdl"></div></div>`;
  $('#cp', el).onchange = (e) => (comPreco = e.target.checked);
  $('#ce', el).onchange = (e) => (comEtapas = e.target.checked);
  $('#cdf', el).oninput = (e) => { filtro = e.target.value; lista(); };
  lista();
  $('#pdf', el).onclick = () => {
    const p = S.me.perfil || {};
    const precoMin = (cod) => { const f = (S.cat.faixas[String(cod)] || [])[0]; return f ? ` <span style="color:#5F7268;font-weight:400">— a partir de ${brl(f.preco)}</span>` : ''; };
    const etapasDoc = (s) => (comEtapas && s.etapas && s.etapas.length ? `<ol class="et">${s.etapas.map((e) => `<li><b>${esc(e.t)}.</b> ${esc(e.d)}</li>`).join('')}</ol>` : '');
    $('#print-area').innerHTML = `<div class="doc">
      <div class="capa">${p.logo ? `<img src="${esc(p.logo)}" alt="">` : ''}<h1>Cardápio de Serviços</h1><p style="font-size:14pt">${esc(p.empresa || '')}</p><p style="color:#5F7268">${[p.telefone, p.email, p.site].filter(Boolean).map(esc).join(' · ')}</p></div>
      <div class="sumario">${cabecalhoDoc(p)}<h2>Sumário</h2><ol>${areas.map((a) => `<li><b>${esc(NOMES[a] || a)}</b> — ${servicos.filter((s) => s.area === a).length} serviços</li>`).join('')}</ol>
        <p class="nota">Cada serviço traz o passo a passo, do primeiro contato à entrega. Solicite um orçamento personalizado para o seu imóvel.</p></div>
      ${areas.map((a) => `<div class="area">${cabecalhoDoc(p)}<h2>${esc(NOMES[a] || a)}</h2>${servicos.filter((s) => s.area === a).map((s) => `<div class="serv"><b>${esc(limpo(s.nome))}${comPreco ? precoMin(s.cod) : ''}</b><span>${esc(Calc.descricao(s.descricao, 0))}</span>${etapasDoc(s)}</div>`).join('')}</div>`).join('')}
      <div class="df">${esc(p.rodape || [p.empresa, p.telefone, p.email].filter(Boolean).join(' · '))}</div></div>`;
    imprimir();
  };
}

// ---------------- minha empresa ----------------
async function telaEmpresa(el) {
  const p = { ...(S.me.perfil || {}) };
  p.vendedores = p.vendedores && p.vendedores.length ? p.vendedores : [{ nome: p.responsavel || S.me.nome || '', telefone: p.telefone || '' }];
  p.pix = { chave: '', nome: '', cidade: '', ...(p.pix || {}) };
  p.fotos = (p.fotos || []).slice(0, 3);
  p.destaques = [0, 1, 2].map((i) => ({ n: '', t: '', ...((p.destaques || [])[i] || {}) }));
  p.modelo = MODELOS[p.modelo] ? p.modelo : 'moderno';
  const draw = () => {
    el.innerHTML = `<div class="between"><div><h1>Minha empresa</h1><p class="sub">Esses dados aparecem nas suas propostas e no cardápio.</p></div><button class="btn" id="salvar">Salvar</button></div>
    <div class="card"><h2>Identidade</h2>
      <div class="grid2"><div class="field"><label>Nome da empresa</label><input data-p="empresa" value="${esc(p.empresa)}"></div><div class="field"><label>CNPJ / CPF / registro profissional</label><input data-p="documento" value="${esc(p.documento)}"></div></div>
      <div class="grid3"><div class="field"><label>Logo (PNG ou JPG)</label><input type="file" id="logo" accept="image/png,image/jpeg,image/webp"></div>
        <div class="field"><label>Cor da marca</label><input type="color" data-p="cor" value="${esc(p.cor || '#1E6B45')}" style="height:42px"></div>
        <div class="field">${p.logo ? `<img src="${esc(p.logo)}" style="max-height:60px;max-width:180px"><br><button class="btn sm danger" id="rmlogo">Remover logo</button>` : '<span class="muted small">Sem logo</span>'}</div></div>
    </div>
    <div class="card"><h2>Contato</h2>
      <div class="grid3"><div class="field"><label>Responsável</label><input data-p="responsavel" value="${esc(p.responsavel)}"></div><div class="field"><label>Telefone / WhatsApp</label><input data-p="telefone" value="${esc(p.telefone)}"></div><div class="field"><label>E-mail</label><input data-p="email" value="${esc(p.email)}"></div></div>
      <div class="grid3"><div class="field"><label>Site / Instagram</label><input data-p="site" value="${esc(p.site)}"></div><div class="field"><label>Endereço</label><input data-p="endereco" value="${esc(p.endereco)}"></div><div class="field"><label>Cidade (aparece na data da proposta)</label><input data-p="cidade" value="${esc(p.cidade)}"></div></div>
    </div>
    <div class="card"><div class="between"><h2>Sua proposta</h2><button class="btn sm sec" id="verprop">${ic('eye')} Ver como fica</button></div>
      <p class="small muted" style="margin:-6px 0 14px">A proposta que o cliente recebe é uma apresentação com a sua marca: capa, quem somos, o caso dele, as etapas, o investimento, as formas de pagamento e os próximos passos.</p>
      <label>Modelo</label>
      <div class="modelos">${Object.entries(MODELOS).map(([k, t]) => `<button type="button" class="modelo ${p.modelo === k ? 'on' : ''}" data-mod="${k}"><span class="mini mini-${k}" style="--pc:${esc(p.cor || '#1E6B45')}"><i></i><i></i><i></i></span>${t}</button>`).join('')}</div>
      <div class="field" style="margin-top:16px"><label>Quem somos</label><textarea data-p="sobre" maxlength="1200" placeholder="Ex.: Há 10 anos regularizamos imóveis em Ubá e região, com topografia, projetos e acompanhamento até o cartório.">${esc(p.sobre)}</textarea></div>
      <label>Números de destaque <span class="muted" style="font-weight:400">(opcional)</span></label>
      <div class="grid3">${p.destaques.map((d, i) => `<div class="dest-ed"><input data-dn="${i}" maxlength="14" placeholder="${['14 anos', '+4.000', '+67 mil'][i]}" value="${esc(d.n)}"><input data-dt="${i}" maxlength="60" placeholder="${['de experiência', 'imóveis regularizados', 'clientes atendidos'][i]}" value="${esc(d.t)}"></div>`).join('')}</div>
      <div class="field" style="margin-top:16px"><label>Por que escolher você <span class="muted" style="font-weight:400">(um por linha, até 6)</span></label><textarea id="difs" placeholder="${esc(DIF_PADRAO.join('\n'))}">${esc((p.diferenciais || []).join('\n'))}</textarea></div>
      <label>Fotos da empresa ou de trabalhos <span class="muted" style="font-weight:400">(até 3)</span></label>
      <div class="fotos-ed">${p.fotos.map((f, i) => `<div class="fe"><img src="${f}" alt=""><button class="btn sm danger" data-rf="${i}">Remover</button></div>`).join('')}${p.fotos.length < 3 ? `<label class="fe add">${ic('plus')}<span>Adicionar foto</span><input type="file" id="foto" accept="image/png,image/jpeg,image/webp" hidden></label>` : ''}</div>
      <div class="grid2" style="margin-top:16px"><div class="field"><label>Validade da proposta (dias)</label><input type="number" data-p="validade" value="${esc(p.validade || 15)}"></div><div class="field"><label>Rodapé</label><input data-p="rodape" value="${esc(p.rodape)}" placeholder="Ex.: Empresa X · CREA 0000 · (00) 00000-0000"></div></div>
    </div>
    <div class="card"><h2>Preços da sua região</h2>
      <div class="grid3"><div class="field"><label>Ajuste sobre a tabela (%)</label><input type="number" step="1" data-p="ajuste" value="${esc(p.ajuste || 0)}"></div><div class="field" style="grid-column:span 2"><p class="small muted" style="margin:28px 0 0">Ex.: 15 deixa todos os serviços 15% mais caros; -10 deixa 10% mais baratos. Vale para os novos itens que você adicionar, sem mexer nos 95 serviços um por um.</p></div></div>
    </div>
    <div class="card"><div class="between"><h2>Recebimento e contrato</h2>${full() ? '' : '<a class="small" href="#/upgrade">Cobrança por Pix e contrato: versão completa</a>'}</div>
      <div class="grid3"><div class="field"><label>Chave Pix</label><input data-px="chave" value="${esc(p.pix.chave)}" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"></div><div class="field"><label>Nome do recebedor</label><input data-px="nome" maxlength="25" value="${esc(p.pix.nome)}"></div><div class="field"><label>Cidade do recebedor</label><input data-px="cidade" maxlength="15" value="${esc(p.pix.cidade)}"></div></div>
      <div class="grid3"><div class="field"><label>Entrada padrão (%)</label><input type="number" min="0" max="100" data-p="entrada" value="${esc(p.entrada || 0)}"></div><div class="field"><label>Foro do contrato (comarca)</label><input data-p="foro" value="${esc(p.foro || '')}" placeholder="${esc(p.cidade || 'Sua cidade')}"></div><div class="field"><p class="small muted" style="margin:28px 0 0">Telefone com 11 dígitos? Use +55 na chave Pix (ex.: +5532999990000).</p></div></div>
    </div>
    <div class="card"><div class="between"><h2>Vendedores</h2>${full() ? '<button class="btn sm sec" id="addv">+ Vendedor</button>' : '<a class="small" href="#/upgrade">Vários vendedores: versão completa</a>'}</div>
      ${p.vendedores.map((v, i) => `<div class="grid3"><div class="field"><label>Nome</label><input data-v="nome" data-i="${i}" value="${esc(v.nome)}"></div><div class="field"><label>Telefone</label><input data-v="telefone" data-i="${i}" value="${esc(v.telefone)}"></div><div class="field">${i ? `<label>&nbsp;</label><button class="btn sm danger" data-rv="${i}">Remover</button>` : ''}</div></div>`).join('')}
    </div>
    <div class="card"><h2>Senha</h2><div class="grid3"><input type="password" id="sa" placeholder="Senha atual"><input type="password" id="sn" placeholder="Nova senha"><button class="btn sec" id="trocar">Trocar senha</button></div></div>`;
    $$('[data-p]', el).forEach((x) => (x.oninput = () => (p[x.dataset.p] = x.value)));
    $$('[data-v]', el).forEach((x) => (x.oninput = () => (p.vendedores[+x.dataset.i][x.dataset.v] = x.value)));
    $$('[data-px]', el).forEach((x) => (x.oninput = () => (p.pix[x.dataset.px] = x.value)));
    $$('[data-rv]', el).forEach((b) => (b.onclick = () => { p.vendedores.splice(+b.dataset.rv, 1); draw(); }));
    const av = $('#addv', el); if (av) av.onclick = () => { p.vendedores.push({ nome: '', telefone: '' }); draw(); };
    const rl = $('#rmlogo', el); if (rl) rl.onclick = () => { p.logo = ''; draw(); };
    $$('[data-mod]', el).forEach((b) => (b.onclick = () => { p.modelo = b.dataset.mod; draw(); }));
    $$('[data-dn]', el).forEach((x) => (x.oninput = () => (p.destaques[+x.dataset.dn].n = x.value)));
    $$('[data-dt]', el).forEach((x) => (x.oninput = () => (p.destaques[+x.dataset.dt].t = x.value)));
    $('#difs', el).oninput = (e) => (p.diferenciais = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6));
    $$('[data-rf]', el).forEach((b) => (b.onclick = () => { p.fotos.splice(+b.dataset.rf, 1); draw(); }));
    const fi = $('#foto', el); if (fi) fi.onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1400 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        let q = 0.82, url = cv.toDataURL('image/jpeg', q);
        while (url.length > 850000 && q > 0.4) { q -= 0.1; url = cv.toDataURL('image/jpeg', q); }
        p.fotos.push(url); draw();
      };
      img.src = URL.createObjectURL(f);
    };
    $('#verprop', el).onclick = () => {
      const ex = S.cat.servicos.find((x) => x.cod === 6) || S.cat.servicos[0], ex2 = S.cat.servicos.find((x) => x.cod === 1) || S.cat.servicos[1];
      const orc = { numero: 'EXEMPLO', cliente: { tratamento: 'à senhora', nome: 'Maria da Silva', local: 'Rua das Flores, 120', cidade: p.cidade || '', descricao: 'Usucapião do terreno' }, itens: [Calc.novoItem(S.cat, ex2, 900), Calc.novoItem(S.cat, ex, 900)], pagamento: { boleto: 4, desconto: 5 }, taxasCliente: true, vendedor: p.vendedores[0] };
      const m = modal(`<div class="between" style="margin-bottom:12px"><h2 style="margin:0">Exemplo da sua proposta</h2><button class="btn sm sec" data-x>Fechar</button></div><div class="prev-prop">${propostaHTML(orc, { ...p, diferenciais: p.diferenciais, destaques: p.destaques.filter((d) => d.n) }, {})}</div>`);
      m.firstChild.style.maxWidth = '900px'; $('[data-x]', m).onclick = () => m.remove();
    };
    $('#logo', el).onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 600 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k;
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        p.logo = cv.toDataURL('image/png'); draw();
      };
      img.src = URL.createObjectURL(f);
    };
    $('#salvar', el).onclick = async () => {
      try { S.me.perfil = await api('/api/perfil', { method: 'PUT', body: { ...p, destaques: p.destaques.filter((d) => d.n) } }); S.cat.ajuste = +S.me.perfil.ajuste || 0; toast('Dados salvos ✓'); render(); } catch (er) { toast(er.message); }
    };
    $('#trocar', el).onclick = async () => {
      try { await api('/api/senha', { method: 'PUT', body: { atual: $('#sa', el).value, nova: $('#sn', el).value } }); toast('Senha alterada ✓'); } catch (er) { toast(er.message); }
    };
  };
  draw();
}

// ---------------- tutoriais ----------------
async function telaTutoriais(el) {
  const vids = await api('/api/tutoriais').catch(() => []);
  const grupos = [...new Set(vids.map((v) => v.grupo || 'Videoaulas'))];
  const play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg>';
  el.innerHTML = `<h1>Tutoriais</h1><p class="sub">Vídeos curtos, sem som, com o passo a passo de cada função.</p>
    ${fundadorHTML()}
    ${vids.length ? grupos.map((g) => `<h2 class="vgrupo">${esc(g)}</h2><div class="vgrid">${vids.map((v, i) => ((v.grupo || 'Videoaulas') === g ? `<button class="vcard" data-v="${i}"><span class="vcapa">${v.capa ? `<img src="${esc(v.capa)}" alt="" loading="lazy">` : ''}<i>${play}</i>${v.duracao ? `<em>${esc(v.duracao)}</em>` : ''}</span><span class="vinfo"><b>${esc(v.titulo)}</b><span>${esc(v.descricao || '')}</span></span></button>` : '')).join('')}</div>`).join('') : '<div class="card empty">As videoaulas estarão disponíveis em breve.</div>'}
    <div class="card" style="margin-top:22px"><h2>${ic('phone')} Use o Candian Pro como aplicativo</h2><p class="small" style="margin:0"><b>Android (Chrome):</b> abra o menu ⋮ e toque em "Instalar app" ou "Adicionar à tela inicial".<br><b>iPhone (Safari):</b> toque em Compartilhar e depois em "Adicionar à Tela de Início".<br>O ícone do Candian Pro aparece junto dos seus aplicativos.</p></div>`;
  const abre = (i) => {
    const v = vids[i], bg = document.createElement('div');
    bg.className = 'vplay'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-label', v.titulo);
    bg.innerHTML = `<video src="${esc(v.url)}" ${v.capa ? `poster="${esc(v.capa)}"` : ''} controls autoplay muted playsinline></video><div class="row"><button class="btn sec" data-x>Fechar</button>${vids[i + 1] ? '<button class="btn" data-p>Próximo vídeo</button>' : ''}</div>`;
    const fecha = () => { const x = $('video', bg); if (x) x.pause(); bg.remove(); document.removeEventListener('keydown', tecla); window.removeEventListener('hashchange', fecha); };
    const tecla = (e) => { if (e.key === 'Escape') fecha(); };
    document.addEventListener('keydown', tecla); window.addEventListener('hashchange', fecha);
    bg.onclick = (e) => { if (e.target === bg) fecha(); };
    $('[data-x]', bg).onclick = fecha;
    const px = $('[data-p]', bg); if (px) px.onclick = () => { fecha(); abre(i + 1); };
    document.body.appendChild(bg); $('[data-x]', bg).focus();
  };
  $$('[data-v]', el).forEach((b) => (b.onclick = () => abre(+b.dataset.v)));
}

// ---------------- upgrade ----------------
function telaUpgrade(el) {
  const pr = S.me.precos, ck = S.me.checkout;
  const link = (k) => (ck[k] ? `${ck[k]}${ck[k].includes('?') ? '&' : '?'}email=${encodeURIComponent(S.me.email)}` : '');
  const botao = (k, txt) => window.DemoAPI ? `<button class="btn" data-sim="${k}">${txt}</button>` : link(k) ? `<a class="btn" style="text-align:center;text-decoration:none" href="${esc(link(k))}" target="_blank" rel="noopener">${txt}</a>` : `<button class="btn" disabled>Pagamento em breve</button>`;
  const temC = !!full(), temD = !!S.me.cardapio; // quem já tem um dos dois não vê o combo: só falta o outro
  const RECURSOS = ['Custo, margem e lucro de cada orçamento', 'Alerta quando o desconto dá prejuízo', 'Cliente aceita a proposta pelo link', 'Situação de cada orçamento e motivo das perdas', 'Lembrete de retorno com mensagem pronta', 'Painel de resultados: fechado, perdido e taxa de fechamento', 'Contrato preenchido automaticamente', 'Cobrança da entrada por Pix e recibo em PDF', 'Taxas de cartório e prefeitura automáticas', 'Calculadora do cartão', 'Vários vendedores', 'Orçamentos ilimitados'];
  el.innerHTML = `<h1>Desbloqueie o sistema completo</h1><p class="sub">Pare de só orçar. Saiba quanto cada orçamento deixa no seu bolso.</p>
  <div class="cards${temC !== temD ? ' dois' : ''}">
    <div class="plan"><h3>Sistema Completo</h3><div class="price">R$ ${esc(pr.completo)}<small> pagamento único</small></div>
      <ul>${RECURSOS.map((r) => `<li>${r}</li>`).join('')}</ul>${temC ? '<div class="owned">✓ Você já tem</div>' : botao('completo', 'Quero o completo')}</div>
    ${temC !== temD ? '' : `<div class="plan best"><span class="tag">MAIS ESCOLHIDO</span><h3>Completo + Cardápio de Serviços</h3><div class="price">R$ ${esc(pr.combo)}<small> pagamento único</small></div>
      <ul>${RECURSOS.map((r) => `<li>${r}</li>`).join('')}<li><b>Cardápio com 95 serviços</b> e o passo a passo de cada um, com a sua marca</li></ul>${temC && temD ? '<div class="owned">✓ Você já tem</div>' : botao('combo', 'Quero tudo')}</div>`}
    <div class="plan"><h3>Cardápio de Serviços</h3><div class="price">R$ ${esc(pr.cardapio)}<small> pagamento único</small></div>
      <ul><li>95 serviços explicados para o cliente</li><li>Passo a passo de cada serviço, do primeiro contato à entrega</li><li>Organizado por área, com sumário</li><li>Com a sua logo, cores e contato</li><li>Exporta em PDF para enviar no WhatsApp</li></ul>${temD ? '<div class="owned">✓ Você já tem</div>' : botao('cardapio', 'Quero o cardápio')}</div>
  </div>${window.DemoAPI ? '<p class="small muted" style="margin-top:14px">Na demonstração, o botão libera o plano na hora. No sistema real, ele leva ao checkout.</p>' : `<div class="card aviso" style="margin-top:16px"><b>Use o mesmo e-mail da sua conta na compra: ${esc(S.me.email)}</b><p class="small muted" style="margin:6px 0 0">Assim que o pagamento for aprovado, as funções aparecem aqui sozinhas. Pagou no Pix ou cartão? Leva de 1 a 2 minutos. No boleto, até 3 dias úteis.${S.me.suporte ? ` Comprou com outro e-mail? <a href="https://wa.me/${esc(S.me.suporte)}" target="_blank" rel="noopener">Chame o suporte</a> que a gente libera.` : ''}</p></div>`}`;
  $$('[data-sim]', el).forEach((b) => (b.onclick = () => window.DemoAPI.comprar(b.dataset.sim)));
}

// ---------------- lista de espera do curso ----------------
async function telaLista(el) {
  if (!S.me.admin) return (el.innerHTML = '<p>Acesso negado.</p>');
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  let de = '', ate = '', busca = '';
  const fone = (w) => { const d = String(w || '').replace(/^55/, ''); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : w; };
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 + '%' : '—');
  async function carregar() {
    el.innerHTML = '<p class="muted">Carregando…</p>';
    const q = new URLSearchParams(); if (de) q.set('de', de); if (ate) q.set('ate', ate);
    const r = await api('/api/admin/lista?' + q);
    const f = (t) => (r.funil.find((x) => x.tipo === t) || { n: 0, pessoas: 0 });
    const vis = f('visita').pessoas, ck = f('checkout').pessoas, ld = r.leads.length, cp = f('candianpro').n, vd = f('video').pessoas;
    const draw = () => {
      const lista = r.leads.filter((l) => (l.nome + ' ' + l.whatsapp + ' ' + (l.email || '') + ' ' + (l.utm_content || '')).toLowerCase().includes(busca.toLowerCase()));
      el.innerHTML = `<div class="between"><div><h1>Lista de espera do curso</h1><p class="sub">Página <a href="/curso/" target="_blank" rel="noopener">/curso</a> · ${r.leads.length} pessoas na lista no período.</p></div><a class="btn sec" href="/api/admin/lista.csv" download>Baixar lista (CSV)</a></div>
      <div class="card"><div class="grid4">
        <div><label>De</label><input type="date" id="lde" value="${de}" max="${hoje}"></div>
        <div><label>Até</label><input type="date" id="late" value="${ate}" max="${hoje}"></div>
        <div style="align-self:end"><button class="btn sec" id="lhoje">Hoje</button> <button class="btn sec" id="ltudo">Tudo</button></div></div></div>
      <div class="card"><h2>Funil da página</h2><table class="t stack"><tr><th>Etapa</th><th class="num">Pessoas</th><th class="num">Conversão</th></tr>
        <tr><td data-l="Etapa">Visitaram a página</td><td class="num" data-l="Pessoas"><b>${vis}</b></td><td class="num" data-l="Conversão">—</td></tr>
        <tr><td data-l="Etapa">Deram play no vídeo</td><td class="num" data-l="Pessoas"><b>${vd}</b></td><td class="num" data-l="Conversão">${pct(vd, vis)} das visitas</td></tr>
        <tr><td data-l="Etapa">Clicaram em comprar (finalização de compra)</td><td class="num" data-l="Pessoas"><b>${ck}</b></td><td class="num" data-l="Conversão">${pct(ck, vis)} das visitas</td></tr>
        <tr><td data-l="Etapa">Entraram na lista</td><td class="num" data-l="Pessoas"><b>${ld}</b></td><td class="num" data-l="Conversão">${pct(ld, ck)} de quem clicou</td></tr>
        <tr><td data-l="Etapa">Clicaram no Candian Pro</td><td class="num" data-l="Pessoas"><b>${cp}</b></td><td class="num" data-l="Conversão">${pct(cp, ld)} da lista</td></tr></table>
        <p class="small muted" style="margin:10px 0 0">Contagem pelo navegador de cada pessoa. O custo por evento fica no Gerenciador de Anúncios.</p></div>
      <div class="card"><h2>Por anúncio</h2>${r.porAnuncio.length ? `<table class="t stack small"><tr><th>Campanha</th><th>Anúncio</th><th class="num">Visitas</th><th class="num">Cliques em comprar</th><th class="num">Lista</th></tr>
        ${r.porAnuncio.map((a) => `<tr><td data-l="Campanha">${esc(a.campanha)}</td><td data-l="Anúncio">${esc(a.anuncio)}</td><td class="num" data-l="Visitas">${a.visitas}</td><td class="num" data-l="Cliques">${a.checkouts}</td><td class="num" data-l="Lista"><b>${a.leads}</b></td></tr>`).join('')}</table>` : '<p class="small muted">Nenhuma visita registrada no período.</p>'}
        <p class="small muted" style="margin:10px 0 0">Vem das UTMs do link. Nos anúncios, use utm_campaign={{campaign.name}} e utm_content={{ad.name}}.</p></div>
      <div class="card"><div class="between"><h2 style="margin:0">Pessoas na lista</h2><input id="lbusca" placeholder="Buscar nome, WhatsApp ou anúncio" style="max-width:300px"></div>
        ${lista.length ? `<table class="t stack" style="margin-top:12px"><tr><th>Nome</th><th>WhatsApp</th><th>Área</th><th>Origem</th><th>Quando</th></tr>
        ${lista.map((l) => `<tr><td data-l="Nome"><b>${esc(l.nome)}</b>${l.email ? `<div class="small muted">${esc(l.email)}</div>` : ''}</td>
          <td data-l="WhatsApp"><a href="https://wa.me/${esc(l.whatsapp)}" target="_blank" rel="noopener">${esc(fone(l.whatsapp))}</a></td>
          <td class="small" data-l="Área">${esc(l.area || '—')}</td>
          <td class="small" data-l="Origem">${esc([l.utm_source, l.utm_campaign, l.utm_content].filter(Boolean).join(' · ') || 'direto')}</td>
          <td class="small" data-l="Quando">${new Date(l.criado_em).toLocaleString('pt-BR')}${l.vezes > 1 ? ` <span class="muted">(${l.vezes}x)</span>` : ''}</td></tr>`).join('')}</table>` : '<p class="small muted" style="margin-top:12px">Ninguém na lista ainda.</p>'}</div>`;
      $('#lbusca', el).value = busca;
      $('#lbusca', el).oninput = (e) => { busca = e.target.value; const p = e.target.selectionStart; draw(); const x = $('#lbusca', el); x.focus(); x.setSelectionRange(p, p); };
      $('#lde', el).onchange = (e) => { de = e.target.value; carregar(); };
      $('#late', el).onchange = (e) => { ate = e.target.value; carregar(); };
      $('#lhoje', el).onclick = () => { de = ate = hoje; carregar(); };
      $('#ltudo', el).onclick = () => { de = ate = ''; carregar(); };
    };
    draw();
  }
  await carregar();
}

// ---------------- pré-checkout: quem deixou os dados e não finalizou ----------------
async function telaDesistentes(el) {
  if (!S.me.admin) return (el.innerHTML = '<p>Acesso negado.</p>');
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  let de = hoje, ate = hoje, filtro = 'nao';
  const fone = (w) => { const d = String(w || '').replace(/^55/, ''); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : w; };
  const ha = (t) => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : new Date(t).toLocaleString('pt-BR'); };
  const msg = (l) => `Oi, ${String(l.nome).split(' ')[0]}! Aqui é da equipe do Candian Pro, a tabela de preços da Candian. Vi que você começou a garantir seu acesso e não chegou a finalizar. Ficou alguma dúvida ou deu algum problema no pagamento? Posso te ajudar por aqui.`;
  async function carregar() {
    el.innerHTML = '<p class="muted">Carregando…</p>';
    const q = new URLSearchParams(); if (de) q.set('de', de); if (ate) q.set('ate', ate);
    const { leads } = await api('/api/admin/checkout-leads?' + q);
    const draw = () => {
      const nao = leads.filter((l) => !l.comprou), sim = leads.filter((l) => l.comprou);
      const lista = filtro === 'nao' ? nao : filtro === 'sim' ? sim : leads;
      el.innerHTML = `<div><h1>Checkout: quem não finalizou</h1><p class="sub">Quem deixou nome, WhatsApp e e-mail antes de ir para a Kiwify. Chame no WhatsApp quem não comprou, de preferência nos primeiros 30 minutos.</p></div>
      <div class="card"><div class="grid4">
        <div><label>De</label><input type="date" id="dde" value="${de}" max="${hoje}"></div>
        <div><label>Até</label><input type="date" id="date" value="${ate}" max="${hoje}"></div>
        <div style="align-self:end"><button class="btn sec" id="dhoje">Hoje</button> <button class="btn sec" id="dtudo">Tudo</button></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
          <button class="btn ${filtro === 'nao' ? '' : 'sec'}" data-f="nao">Não compraram (${nao.length})</button>
          <button class="btn ${filtro === 'sim' ? '' : 'sec'}" data-f="sim">Compraram (${sim.length})</button>
          <button class="btn ${filtro === 'todos' ? '' : 'sec'}" data-f="todos">Todos (${leads.length})</button></div>
        <p class="small muted" style="margin:10px 0 0">${leads.length ? `${Math.round((sim.length / leads.length) * 100)}% de quem deixou os dados comprou no período.` : ''} "Comprou" é marcado quando chega o aviso de venda aprovada da Kiwify com o mesmo e-mail.</p></div>
      <div class="card">${lista.length ? `<table class="t stack"><tr><th>Nome</th><th>WhatsApp</th><th>Produto</th><th>Origem</th><th>Quando</th><th></th></tr>
        ${lista.map((l) => `<tr><td data-l="Nome"><b>${esc(l.nome)}</b><div class="small muted">${esc(l.email || '')}</div>${l.comprou ? '<span class="small" style="color:#1E6B45;font-weight:700">Comprou</span>' : ''}</td>
          <td data-l="WhatsApp"><a class="btn sm" href="https://wa.me/${esc(l.whatsapp)}?text=${encodeURIComponent(msg(l))}" target="_blank" rel="noopener" data-z="${l.id}">${esc(fone(l.whatsapp))}</a></td>
          <td class="small" data-l="Produto">${l.produto === 'pacote' ? 'Pacote R$ 129' : 'Candian Pro R$ 47'}</td>
          <td class="small" data-l="Origem">${esc([l.utm_campaign, l.utm_content].filter(Boolean).join(' · ') || l.utm_source || 'direto')}</td>
          <td class="small" data-l="Quando">${ha(l.atualizado_em)}${l.vezes > 1 ? ` <span class="muted">(${l.vezes}x)</span>` : ''}</td>
          <td data-l="Contato"><label class="small" style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" style="width:auto" data-c="${l.id}" ${l.contatado_em ? 'checked' : ''}> Chamado</label></td></tr>`).join('')}</table>`
        : `<p class="small muted">${filtro === 'nao' ? 'Ninguém pendente no período.' : 'Nada no período.'}</p>`}</div>`;
      $$('[data-f]', el).forEach((b) => (b.onclick = () => { filtro = b.dataset.f; draw(); }));
      $$('[data-c]', el).forEach((x) => (x.onchange = async () => { await api('/api/admin/checkout-leads/' + x.dataset.c, { method: 'PUT', body: { contatado: x.checked } }); const l = leads.find((y) => y.id === +x.dataset.c); l.contatado_em = x.checked ? new Date().toISOString() : null; }));
      $$('[data-z]', el).forEach((a) => a.addEventListener('click', async () => { const l = leads.find((y) => y.id === +a.dataset.z); if (l && !l.contatado_em) { l.contatado_em = new Date().toISOString(); await api('/api/admin/checkout-leads/' + l.id, { method: 'PUT', body: { contatado: true } }).catch(() => {}); draw(); } }));
      $('#dde', el).onchange = (e) => { de = e.target.value; carregar(); };
      $('#date', el).onchange = (e) => { ate = e.target.value; carregar(); };
      $('#dhoje', el).onclick = () => { de = ate = hoje; carregar(); };
      $('#dtudo', el).onclick = () => { de = ate = ''; carregar(); };
    };
    draw();
  }
  await carregar();
}

// ---------------- admin ----------------
async function telaAdmin(el) {
  if (!S.me.admin) return (el.innerHTML = '<p>Acesso negado.</p>');
  const [us, compras, info] = await Promise.all([api('/api/admin/usuarios'), api('/api/admin/compras').catch(() => []), api('/api/admin/info').catch(() => ({}))]);
  const resp = us.filter((u) => u.onboarding), cons = resp.filter((u) => u.onboarding.consentimento);
  let filtro = '';
  const ok = (v) => (v ? '<span class="st st-fechado">ok</span>' : '<span class="st st-perdido">falta</span>');
  const nProd = Object.keys(info.produtos || {}).length;
  const draw = () => {
    const f = us.filter((u) => (u.email + ' ' + (u.nome || '') + ' ' + (u.empresa || '')).toLowerCase().includes(filtro.toLowerCase()));
    el.innerHTML = `<div class="between"><div><h1>Admin</h1><p class="sub">${us.length} contas · ${us.filter((u) => u.plano === 'completo').length} no completo · ${us.filter((u) => u.cardapio).length} com cardápio · ${cons.length} autorizaram contato.</p></div><a class="btn sec" href="/api/admin/base.csv" download>Baixar base (CSV)</a></div>
    <div class="card"><h2>Integração com a Kiwify</h2>
      <div class="grid2"><div><label>URL do webhook (cole na Kiwify)</label><div class="row"><input id="wh" readonly value="${esc(info.webhook || '')}"><button class="btn sm sec" id="cpwh">Copiar</button></div></div>
      <div class="small" style="display:grid;gap:6px;margin-top:6px">
        <div>Token do webhook (KIWIFY_TOKEN): ${ok(info.kiwifyToken)}</div>
        <div>Produtos ligados (KIWIFY_PRODUTOS): ${nProd ? `<span class="st st-fechado">${nProd}</span> ${Object.entries(info.produtos).map(([k, v]) => `<code>${esc(k)}</code>→${esc(v)}`).join(' ')}` : '<span class="st st-negociando">pelo nome do produto</span>'}</div>
        <div>E-mail automático (Resend): ${info.email ? ok(true) : '<span class="st st-negociando">desligado</span> <span class="muted">o cliente cria a senha em "Primeiro acesso"</span>'}</div>
        <div>Links de upgrade: completo ${ok(info.checkout && info.checkout.completo)} combo ${ok(info.checkout && info.checkout.combo)} cardápio ${ok(info.checkout && info.checkout.cardapio)}</div>
      </div></div></div>
    <div class="card"><h2>Liberar acesso na mão</h2><p class="small muted" style="margin:-8px 0 12px">Para quem comprou com outro e-mail ou por fora da Kiwify. O sistema cria a conta (se precisar) e gera um link para o cliente criar a senha.</p><div class="grid4">
      <input id="ne" placeholder="E-mail do cliente"><input id="nn" placeholder="Nome">
      <select id="np"><option value="base">Básico</option><option value="completo">Completo</option><option value="combo">Completo + Cardápio</option><option value="cardapio">Só Cardápio</option><option value="manual">Só Manual</option><option value="pacote">Pacote completo</option></select>
      <button class="btn" id="criar">Liberar</button></div><div class="small" id="nres" style="margin-top:10px"></div></div>
    <div class="card"><div class="between"><h2 style="margin:0">Contas</h2><input id="fu" placeholder="Buscar e-mail, nome ou empresa" style="max-width:300px"></div>
      <table class="t stack" style="margin-top:12px"><tr><th>Conta</th><th>Perfil</th><th>Plano</th><th>Cardápio</th><th>Painel</th><th>Situação</th><th></th></tr>
      ${f.map((u) => `<tr><td data-l="Cliente"><b>${esc(u.email)}</b><div class="small muted">${esc([u.nome, u.empresa].filter(Boolean).join(' · '))} · desde ${new Date(u.criado_em).toLocaleDateString('pt-BR')}${u.senha_definida === false ? ' · <b style="color:#B26B00">ainda não criou a senha</b>' : ''}</div></td>
        <td class="small" data-l="Perfil">${u.onboarding ? esc([u.onboarding.cargo, u.onboarding.cidade, u.onboarding.dificuldade].filter(Boolean).join(' · ')) + (u.onboarding.consentimento ? '' : ' <span class="muted">(sem autorização)</span>') : '<span class="muted">não respondeu</span>'}</td>
        <td data-l="Plano"><select data-pl="${u.id}"><option value="basico" ${u.plano === 'basico' ? 'selected' : ''}>Básico</option><option value="completo" ${u.plano === 'completo' ? 'selected' : ''}>Completo</option></select></td>
        <td data-l="Cardápio"><input type="checkbox" style="width:auto" data-cd="${u.id}" ${u.cardapio ? 'checked' : ''}></td>
        <td data-l="Painel financeiro"><input type="checkbox" style="width:auto" data-pn="${u.id}" ${u.painel ? 'checked' : ''} title="Acesso ao painel financeiro"></td>
        <td data-l="Situação"><select data-stu="${u.id}"><option value="ativo" ${u.status !== 'bloqueado' ? 'selected' : ''}>Ativo</option><option value="bloqueado" ${u.status === 'bloqueado' ? 'selected' : ''}>Suspenso</option></select></td>
        <td class="num acoes"><button class="btn sm sec" data-lk="${u.id}">${ic('link')} Link de acesso</button></td></tr>`).join('')}</table></div>
    <div class="card"><h2>Últimos avisos da Kiwify</h2>${compras.length ? `<table class="t stack small"><tr><th>Quando</th><th>E-mail</th><th>Evento</th><th>Resultado</th></tr>${compras.slice(0, 60).map((c) => `<tr><td data-l="Atualizado">${new Date(c.criado_em).toLocaleString('pt-BR')}</td><td data-l="Cliente">${esc(c.email || '—')}<div class="muted">${esc(c.produtos || '')} · pedido ${esc(c.order_id || '')}</div></td><td data-l="Evento">${esc(c.evento)}</td><td data-l="Resultado">${esc(c.resultado)}</td></tr>`).join('')}</table>` : '<p class="small muted">Nenhum aviso recebido ainda. Na Kiwify, use "Testar webhook" para conferir a ligação.</p>'}</div>`;
    $('#fu', el).value = filtro; $('#fu', el).oninput = (e) => { filtro = e.target.value; const pos = e.target.selectionStart; draw(); const x = $('#fu', el); x.focus(); x.setSelectionRange(pos, pos); };
    $('#cpwh', el).onclick = () => copiar($('#wh', el).value);
    $$('[data-pl]', el).forEach((x) => (x.onchange = async () => { await api('/api/admin/usuarios/' + x.dataset.pl, { method: 'PUT', body: { plano: x.value } }); us.find((u) => u.id === +x.dataset.pl).plano = x.value; toast('Plano atualizado'); }));
    $$('[data-cd]', el).forEach((x) => (x.onchange = async () => { await api('/api/admin/usuarios/' + x.dataset.cd, { method: 'PUT', body: { cardapio: x.checked } }); us.find((u) => u.id === +x.dataset.cd).cardapio = x.checked; toast('Cardápio atualizado'); }));
    $$('[data-pn]', el).forEach((x) => (x.onchange = async () => { await api('/api/admin/usuarios/' + x.dataset.pn, { method: 'PUT', body: { painel: x.checked } }); us.find((u) => u.id === +x.dataset.pn).painel = x.checked; toast(x.checked ? 'Acesso ao painel liberado' : 'Acesso ao painel removido'); }));
    $$('[data-stu]', el).forEach((x) => (x.onchange = async () => { await api('/api/admin/usuarios/' + x.dataset.stu, { method: 'PUT', body: { status: x.value } }); us.find((u) => u.id === +x.dataset.stu).status = x.value; toast(x.value === 'bloqueado' ? 'Acesso suspenso' : 'Acesso reativado'); }));
    $$('[data-lk]', el).forEach((b) => (b.onclick = async () => { const r = await api(`/api/admin/usuarios/${b.dataset.lk}/link`, { method: 'POST' }); mostraLink(r.email, r.link, r.telefone); }));
    $('#criar', el).onclick = async () => {
      try {
        const r = await api('/api/admin/usuarios', { method: 'POST', body: { email: $('#ne', el).value, nome: $('#nn', el).value, produto: $('#np', el).value } });
        if (r.link) mostraLink(r.email, r.link, '');
        else toast(`Liberado para ${r.email} ✓`);
        setTimeout(() => render(), 400);
      } catch (er) { toast(er.message); }
    };
  };
  draw();
}
function copiar(txt) {
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); });
  toast('Copiado ✓');
}
function mostraLink(email, link, tel) {
  const msg = `Olá! Seu acesso ao Candian Pro está liberado. Toque no link para criar sua senha (vale por 7 dias):\n\n${link}\n\nDepois é só entrar com o e-mail ${email}.`;
  const t = String(tel || '').replace(/\D/g, '');
  const m = modal(`<div class="between" style="margin-bottom:10px"><h2 style="margin:0">Link de acesso</h2><button class="btn sm sec" data-x>Fechar</button></div>
    <p class="small muted" style="margin:0 0 10px">Mande para ${esc(email)}. Com ele, o cliente cria ou troca a senha. Vale por 7 dias e só funciona uma vez.</p>
    <textarea id="lkm" style="min-height:130px">${esc(msg)}</textarea>
    <div class="row end" style="margin-top:12px"><button class="btn sec" id="lkc">${ic('link')} Copiar mensagem</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${t ? (t.length <= 11 ? '55' + t : t) : ''}?text=${encodeURIComponent(msg)}">${ic('wa')} WhatsApp</a></div>`);
  $('[data-x]', m).onclick = () => m.remove();
  $('#lkc', m).onclick = () => copiar($('#lkm', m).value);
}

window.S = S; window.toast = toast;
boot();
