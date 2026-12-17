import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (s) => document.querySelector(s);
const brl = (v) => (v === null || v === undefined || isNaN(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const brl0 = (v) => (v === null || v === undefined || isNaN(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }));
const num = (v) => (v || 0).toLocaleString('pt-BR');
const pct = (v, d = 1) => (v === null || v === undefined || isNaN(v) ? '—' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: d }) + '%');
const x = (v) => (v === null || v === undefined || isNaN(v) ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + 'x');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cls = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const LANCAMENTO = '2026-12-16';

// datas no fuso de Brasília
const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
function periodo(p) {
  const h = hoje(), [a, m] = h.split('-').map(Number);
  if (p === 'hoje') return [h, h];
  if (p === 'ontem') return [soma(h, -1), soma(h, -1)];
  if (p === '7') return [soma(h, -6), h];
  if (p === '30') return [soma(h, -29), h];
  if (p === 'mes') return [`${h.slice(0, 7)}-01`, h];
  if (p === 'mespassado') { const pm = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; return [`${pm}-01`, soma(`${h.slice(0, 7)}-01`, -1)]; }
  return [LANCAMENTO, h];
}

const S = { de: null, ate: null, preset: 'hoje', dados: null, metrica3d: 'vendas', timer: null };
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2600); }
async function api(url, opt = {}) {
  const r = await fetch(url, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opt, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || 'Erro ' + r.status); e.status = r.status; throw e; }
  return j;
}

// ---------- filtros ----------
function aplicaPreset(p) {
  S.preset = p; [S.de, S.ate] = periodo(p);
  $('#de').value = S.de; $('#ate').value = S.ate;
  document.querySelectorAll('#chips button').forEach((b) => b.classList.toggle('on', b.dataset.p === p));
  carregar();
}
document.querySelectorAll('#chips button').forEach((b) => (b.onclick = () => aplicaPreset(b.dataset.p)));
['#de', '#ate'].forEach((s) => ($(s).onchange = () => {
  if (!$('#de').value || !$('#ate').value) return;
  S.de = $('#de').value; S.ate = $('#ate').value; S.preset = null;
  document.querySelectorAll('#chips button').forEach((b) => b.classList.remove('on'));
  carregar();
}));

// ---------- carregar ----------
async function carregar(silencioso) {
  if (!silencioso) $('#conteudo').classList.add('carregando');
  try {
    S.dados = await api(`/api/painel/dados?de=${S.de}&ate=${S.ate}`);
    render();
  } catch (e) {
    if (e.status === 401 || e.status === 403) return bloqueio(e.status);
    toast(e.message);
  } finally { $('#conteudo').classList.remove('carregando'); }
  clearTimeout(S.timer);
  if (S.ate >= hoje()) S.timer = setTimeout(() => carregar(true), 30000);
}
function bloqueio(st) {
  document.querySelector('.filtros').remove(); $('#aviso').remove(); document.querySelector('.acoes').innerHTML = '';
  $('#conteudo').outerHTML = `<div class="bloqueio card"><h2>${st === 401 ? 'Entre no Candian Pro' : 'Sem acesso ao painel'}</h2>
    <p class="nota">${st === 401 ? 'Faça login no app e volte para esta página.' : 'Peça ao administrador para liberar o painel financeiro na sua conta.'}</p>
    <a class="bt" href="/">${st === 401 ? 'Entrar' : 'Voltar ao app'}</a></div>`;
}

// ---------- render ----------
function render() {
  const d = S.dados, k = d.kpis, c = d.config;
  const um = d.periodo.de === d.periodo.ate;
  const quando = new Date(d.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const meta = d.meta.ultima ? `Meta às ${new Date(d.meta.ultima).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Meta sem sincronização';
  $('#vivo span').textContent = `Kiwify ao vivo · ${meta} · atualizado ${quando}`;

  // avisos
  let av = '';
  if (!d.meta.configurado) av = `<div class="alerta"><b>Gasto da Meta ainda não conectado.</b> As vendas já aparecem ao vivo. Para puxar o gasto das campanhas, adicione a variável <b>META_TOKEN</b> no app na Railway (token de usuário do sistema com permissão ads_read na conta ${esc(d.meta.conta)}).</div>`;
  else if (d.meta.erro) av = `<div class="alerta erro"><b>A Meta recusou a última sincronização:</b> ${esc(d.meta.erro)}</div>`;
  if (!c.imposto_venda && !c.imposto_meta && !(c.custos || []).length) av += `<div class="alerta">Os impostos e custos fixos ainda estão zerados, então o lucro líquido está igual ao lucro bruto. Preencha em <b>Ajustes</b>.</div>`;
  $('#aviso').innerHTML = av;

  // lucro
  const L = $('.lucro'); L.classList.toggle('neg', k.lucroLiquido < 0);
  $('#k-lucro').textContent = brl(k.lucroLiquido);
  $('#k-lucro-sub').innerHTML = `Margem de <b>${pct(k.margem)}</b> sobre o faturamento · ROI de <b>${pct(k.roi, 0)}</b>`;
  const linha = (a, b, t) => `<div class="${t ? 'tot' : ''}"><span>${a}</span><span>${b}</span></div>`;
  $('#conta').innerHTML = linha('Faturamento bruto', brl(k.bruto)) + linha('− Taxas da Kiwify', brl(k.taxa)) + linha('− Gasto em anúncios', brl(k.gasto))
    + (k.impMeta ? linha(`− Imposto do anúncio (${c.imposto_meta}%)`, brl(k.impMeta)) : '') + linha('= Lucro bruto', brl(k.lucroBruto), 1)
    + (k.impVenda ? linha(`− Imposto sobre vendas (${c.imposto_venda}%)`, brl(k.impVenda)) : '') + (k.fixos ? linha('− Custos fixos do período', brl(k.fixos)) : '')
    + linha('= Lucro líquido', brl(k.lucroLiquido), 1);

  $('#k-bruto').textContent = brl(k.bruto); $('#k-bruto-sub').textContent = `${num(k.pedidos)} itens vendidos · líquido Kiwify ${brl(k.liquido)}`;
  $('#k-inv').textContent = brl(k.investimento); $('#k-inv-sub').textContent = k.impMeta ? `${brl(k.gasto)} + ${brl(k.impMeta)} de imposto` : `gasto na Meta${d.meta.configurado ? '' : ' (não conectado)'}`;
  $('#k-roas').textContent = x(k.roas); $('#k-roas-sub').textContent = k.roas ? `cada R$ 1 em anúncio virou ${brl(k.roas)}` : 'faturamento ÷ gasto';

  const kc = (rot, val, sub) => `<div class="card"><span class="rot">${rot}</span><b>${val}</b><small>${sub || '&nbsp;'}</small></div>`;
  $('#kgrid').innerHTML = [
    kc('Vendas', num(k.vendas), `${num(k.clientes)} clientes`),
    kc('Custo por venda (CPA)', brl(k.cpa), 'investimento ÷ vendas'),
    kc('Ticket médio', brl(k.ticket), 'por cliente, com adicionais'),
    kc('Levaram adicionais', pct(k.adesao, 0), 'upgrade, cardápio e outros'),
    kc('Lucro bruto', `<span class="${cls(k.lucroBruto)}">${brl(k.lucroBruto)}</span>`, 'antes de impostos e fixos'),
    kc('Reembolsos', num(k.reembolsos), k.reembolsos ? brl(k.valorReembolsos) : 'nenhum no período'),
    kc('Taxas da Kiwify', brl(k.taxa), k.bruto ? pct(k.taxa / k.bruto) + ' do bruto' : ''),
    kc('Impostos', brl(k.impVenda + k.impMeta), 'vendas + anúncio'),
    kc('Custos fixos', brl(k.fixos), `${d.periodo.dias} dia${d.periodo.dias > 1 ? 's' : ''} no período`),
    kc('Pix e boletos em aberto', num(k.pendentes), 'gerados e não pagos'),
    kc('Compras vistas pela Meta', num(k.comprasMeta), `Kiwify registrou ${num(k.pedidos)} itens`),
    kc('Custo por clique no link', brl(k.cliquesLink ? k.gasto / k.cliquesLink : null), `${num(k.cliquesLink)} cliques`),
  ].join('');

  // funil
  const f = [['Impressões', k.impressoes], ['Cliques no link', k.cliquesLink], ['Visitas à página', k.lpv], ['Vendas', k.vendas], ['Clientes com adicional', Math.round((k.adesao || 0) * k.clientes)]];
  $('#funil').innerHTML = f.map(([r, v], i) => {
    const ant = i ? f[i - 1][1] : null; const taxa = ant ? v / ant : null;
    return `<div><span class="rot">${r}</span><b>${num(v)}</b><small>${i && ant ? pct(taxa, 2) + ' da etapa anterior' : '&nbsp;'}</small><span class="barra" style="width:${f[0][1] ? Math.max(3, (v / f[0][1]) * 100) : 0}%"></span></div>`;
  }).join('');

  graficoSerie(d, um);
  graficoHora(d);
  atualiza3d(d);
  tabelas(d);
  $('#rodape').textContent = `Período de ${new Date(d.periodo.de + 'T12:00').toLocaleDateString('pt-BR')} a ${new Date(d.periodo.ate + 'T12:00').toLocaleDateString('pt-BR')} · horário de Brasília · campanhas da Meta com "${d.meta.filtro}" no nome`;
}

// ---------- gráficos 2D ----------
Chart.defaults.color = '#93B3A2'; Chart.defaults.font.family = 'Manrope, system-ui, sans-serif'; Chart.defaults.font.weight = 600; Chart.defaults.borderColor = 'rgba(255,255,255,.06)';
const tooltip = { backgroundColor: 'rgba(7,31,20,.95)', borderColor: 'rgba(155,203,59,.5)', borderWidth: 1, padding: 10, titleFont: { family: 'Montserrat, system-ui, sans-serif', weight: 700 } };
let gSerie, gHora;
function graficoSerie(d, um) {
  const lbl = um ? d.horas.map((h) => `${h.hora}h`) : d.serie.map((s) => new Date(s.dia + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
  const bruto = um ? d.horas.map((h) => h.bruto) : d.serie.map((s) => s.bruto);
  const gasto = um ? d.horas.map((h) => h.gasto) : d.serie.map((s) => s.gasto);
  const lucro = um ? null : d.serie.map((s) => s.lucro);
  $('#t-serie').textContent = um ? 'Faturamento e gasto por hora do dia' : 'Faturamento, gasto e lucro por dia';
  $('#leg-serie').innerHTML = `<span><i style="background:#9BCB3B"></i>Faturamento</span><span><i style="background:#FF8A73"></i>Gasto</span>${um ? '' : '<span><i style="background:#F2C14E"></i>Lucro líquido</span>'}`;
  const ds = [
    { type: 'bar', label: 'Faturamento', data: bruto, backgroundColor: (ctx) => { const g = ctx.chart.ctx.createLinearGradient(0, ctx.chart.height, 0, 0); g.addColorStop(0, 'rgba(155,203,59,.25)'); g.addColorStop(1, '#9BCB3B'); return g; }, borderRadius: 6, order: 3 },
    { type: 'line', label: 'Gasto', data: gasto, borderColor: '#FF8A73', backgroundColor: '#FF8A73', tension: .35, pointRadius: um ? 0 : 3, borderWidth: 2.5, order: 1 },
  ];
  if (lucro) ds.push({ type: 'line', label: 'Lucro líquido', data: lucro, borderColor: '#F2C14E', backgroundColor: '#F2C14E', borderDash: [6, 4], tension: .35, pointRadius: 3, borderWidth: 2.5, order: 0 });
  const opt = { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { ...tooltip, callbacks: { label: (c) => ` ${c.dataset.label}: ${brl(c.parsed.y)}` } } }, scales: { y: { ticks: { callback: (v) => brl0(v) } }, x: { grid: { display: false } } } };
  if (gSerie) gSerie.destroy();
  gSerie = new Chart($('#c-serie'), { data: { labels: lbl, datasets: ds }, options: opt });
}
function graficoHora(d) {
  const h = d.horas; const max = Math.max(...h.map((x) => x.vendas));
  const pico = h.filter((x) => x.vendas === max && max > 0).map((x) => `${x.hora}h`);
  $('#pico').innerHTML = max ? `Pico: <b style="color:#9BCB3B">${pico.join(', ')}</b> com ${max} venda${max > 1 ? 's' : ''}.` : 'Ainda sem vendas no período.';
  const opt = { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { ...tooltip, callbacks: { label: (c) => c.dataset.yAxisID === 'v' ? ` Vendas: ${c.parsed.y}` : ` Gasto: ${brl(c.parsed.y)}` } } },
    scales: { v: { position: 'left', beginAtZero: true, ticks: { precision: 0 } }, g: { position: 'right', beginAtZero: true, grid: { display: false }, ticks: { callback: (v) => brl0(v) } }, x: { grid: { display: false } } } };
  const data = { labels: h.map((x) => `${x.hora}h`), datasets: [
    { type: 'bar', label: 'Vendas', data: h.map((x) => x.vendas), yAxisID: 'v', backgroundColor: h.map((x) => (x.vendas === max && max ? '#B5E05A' : 'rgba(155,203,59,.55)')), borderRadius: 5 },
    { type: 'line', label: 'Gasto', data: h.map((x) => x.gasto), yAxisID: 'g', borderColor: '#FF8A73', pointRadius: 0, tension: .35, borderWidth: 2 } ] };
  if (gHora) gHora.destroy();
  gHora = new Chart($('#c-hora'), { data, options: opt });
}

// ---------- gráfico 3D: dia da semana x hora ----------
const T = { barras: [], alvo: [] };
function cria3d() {
  const box = $('#c3d');
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.appendChild(ren.domElement);
  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  cam.position.set(12, 14, 19);
  const ctl = new OrbitControls(cam, ren.domElement);
  ctl.target.set(0, 1.5, 0); ctl.enableDamping = true; ctl.minDistance = 14; ctl.maxDistance = 60; ctl.maxPolarAngle = Math.PI * 0.47;
  ctl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed = 0.5;
  cena.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sol = new THREE.DirectionalLight(0xffffff, 1.4); sol.position.set(10, 22, 12); cena.add(sol);
  const luz2 = new THREE.PointLight(0x9bcb3b, 40, 60); luz2.position.set(-10, 10, -6); cena.add(luz2);
  // base
  const W = 24 * 1.05, D = 7 * 1.25;
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.3, D + 1.2), new THREE.MeshStandardMaterial({ color: 0x0e3a26, roughness: 0.85, metalness: 0.1 }));
  base.position.y = -0.15; cena.add(base);
  const grade = new THREE.GridHelper(W + 1.2, 24, 0x2e6b4b, 0x1a4a32); grade.position.y = 0.01; grade.scale.z = (D + 1.2) / (W + 1.2); cena.add(grade);
  const geo = new THREE.BoxGeometry(0.78, 1, 0.9); geo.translate(0, 0.5, 0);
  for (let w = 0; w < 7; w++) for (let h = 0; h < 24; h++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x1e6b45, roughness: 0.35, metalness: 0.25, emissive: 0x0, transparent: true, opacity: 0.95 });
    const b = new THREE.Mesh(geo, m);
    b.position.set((h - 11.5) * 1.05, 0, (w - 3) * 1.25); b.scale.y = 0.02; b.userData = { w, h };
    cena.add(b); T.barras.push(b);
  }
  // rótulos
  const rotulo = (txt, cor = '#93B3A2', tam = 44) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
    c.font = `800 ${tam}px Manrope, system-ui, sans-serif`; c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 128, 48);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    sp.scale.set(3.4, 1.28, 1); return sp;
  };
  for (let h = 0; h < 24; h += 3) { const s = rotulo(`${h}h`); s.position.set((h - 11.5) * 1.05, 0.2, D / 2 + 1.3); cena.add(s); }
  DIAS.forEach((n, w) => { const s = rotulo(n, '#CFEB9E'); s.position.set(-W / 2 - 1.6, 0.2, (w - 3) * 1.25); cena.add(s); });
  // interação
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let sobre = null;
  ren.domElement.addEventListener('pointermove', (e) => {
    const r = ren.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(T.barras)[0];
    if (sobre && (!hit || hit.object !== sobre)) { sobre.material.emissive.setHex(0); sobre = null; }
    const tip = $('#tip3d');
    if (hit) {
      sobre = hit.object; sobre.material.emissive.setHex(0x3a5a10); ctl.autoRotate = false;
      const { w, h } = sobre.userData, cel = S.dados.matriz[w][h];
      tip.innerHTML = `${DIAS[w]} · ${String(h).padStart(2, '0')}h às ${String(h + 1).padStart(2, '0')}h<br><b>${cel.vendas} venda${cel.vendas === 1 ? '' : 's'}</b> · ${brl(cel.bruto)}`;
      tip.style.display = 'block'; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 190) + 'px'; tip.style.top = e.clientY - r.top + 14 + 'px';
    } else tip.style.display = 'none';
  });
  ren.domElement.addEventListener('pointerleave', () => { $('#tip3d').style.display = 'none'; if (sobre) { sobre.material.emissive.setHex(0); sobre = null; } });
  const tam = () => { const { width, height } = box.getBoundingClientRect(); ren.setSize(width, height); cam.aspect = width / height; cam.updateProjectionMatrix(); };
  new ResizeObserver(tam).observe(box); tam();
  const cBaixa = new THREE.Color(0x1e6b45), cAlta = new THREE.Color(0xb5e05a);
  (function loop() {
    requestAnimationFrame(loop);
    T.barras.forEach((b, i) => {
      const a = T.alvo[i] || { h: 0.02, t: 0 };
      b.scale.y += (a.h - b.scale.y) * 0.08;
      b.material.color.copy(cBaixa).lerp(cAlta, a.t);
      b.material.opacity = a.t > 0 ? 0.97 : 0.35;
    });
    ctl.update(); ren.render(cena, cam);
  })();
}
function atualiza3d(d) {
  if (!T.barras.length) { try { cria3d(); } catch (e) { $('#c3d').innerHTML = '<p class="vazio" style="padding:20px">O gráfico 3D precisa de WebGL, que este navegador não liberou.</p>'; return; } }
  const m = S.metrica3d, vals = d.matriz.flat().map((c) => c[m]);
  const max = Math.max(...vals, 0);
  T.alvo = vals.map((v) => ({ h: max ? 0.02 + (v / max) * 8 : 0.02, t: max ? v / max : 0 }));
}
document.querySelectorAll('#seg3d button').forEach((b) => (b.onclick = () => {
  S.metrica3d = b.dataset.m; document.querySelectorAll('#seg3d button').forEach((y) => y.classList.toggle('on', y === b));
  if (S.dados) atualiza3d(S.dados);
}));

// ---------- tabelas ----------
function tabelas(d) {
  const linhasGrupo = (lista) => {
    if (!lista.length) return '<p class="vazio">Sem dados no período.</p>';
    const maxG = Math.max(...lista.map((l) => l.gasto), 1);
    return `<table><tr><th>Nome</th><th class="n">Gasto</th><th class="n">Impressões</th><th class="n">Cliques</th><th class="n">Vendas</th><th class="n">Faturamento</th><th class="n">CPA</th><th class="n">ROAS</th><th class="n">Lucro</th><th class="n">Compras Meta</th></tr>
      ${lista.map((l) => `<tr><td class="nome">${esc(l.nome)}</td><td class="n"><span class="mini" style="width:${Math.round((l.gasto / maxG) * 40)}px"></span>${brl(l.gasto)}</td><td class="n">${num(l.impressoes)}</td><td class="n">${num(l.cliques)}</td>
      <td class="n"><b>${num(l.vendas)}</b></td><td class="n">${brl(l.bruto)}</td><td class="n">${brl(l.cpa)}</td><td class="n">${x(l.roas)}</td><td class="n ${cls(l.lucro)}">${brl(l.lucro)}</td><td class="n">${num(l.compras_meta)}</td></tr>`).join('')}</table>`;
  };
  $('#t-camp').innerHTML = linhasGrupo(d.campanhas);
  $('#t-cri').innerHTML = linhasGrupo(d.criativos);
  $('#t-prod').innerHTML = d.produtos.length ? `<table><tr><th>Produto</th><th class="n">Qtd.</th><th class="n">Bruto</th><th class="n">Líquido</th></tr>${d.produtos.map((p) => `<tr><td class="nome">${esc(p.nome)}</td><td class="n">${p.qtd}</td><td class="n">${brl(p.bruto)}</td><td class="n">${brl(p.liquido)}</td></tr>`).join('')}</table>` : '<p class="vazio">Sem vendas no período.</p>';
  $('#t-ult').innerHTML = d.ultimas.length ? `<table><tr><th>Quando</th><th>Cliente</th><th>Produto</th><th>Status</th><th class="n">Valor</th><th>Origem</th></tr>${d.ultimas.map((v) => `<tr><td>${new Date(v.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
    <td>${esc(v.nome || '')}<br><small class="nota">${esc(v.email)}</small></td><td class="nome">${esc(v.produto || '')}</td><td><span class="st ${esc(v.status)}">${esc(v.status)}</span></td><td class="n">${v.status === 'pendente' && !v.bruto ? '—' : brl(v.bruto)}</td>
    <td class="nome"><small class="nota">${esc(v.criativo || v.campanha || (v.origem ? 'utm ' + v.origem : 'sem rastreio'))}</small></td></tr>`).join('')}</table>` : '<p class="vazio">Sem vendas no período.</p>';
}

// ---------- ajustes ----------
function linhaCusto(c = {}) {
  const el = document.createElement('div'); el.className = 'custo';
  el.innerHTML = `<input placeholder="Ex.: Railway, ferramentas" value="${esc(c.nome || '')}"><input inputmode="decimal" placeholder="R$ por mês" value="${c.valor ?? ''}"><button type="button" title="Remover">✕</button>`;
  el.querySelector('button').onclick = () => el.remove();
  $('#a-custos').appendChild(el);
}
$('#ajustes').onclick = async () => {
  const c = await api('/api/painel/config');
  $('#a-iv').value = c.imposto_venda || ''; $('#a-im').value = c.imposto_meta || '';
  $('#a-custos').innerHTML = ''; (c.custos.length ? c.custos : [{}]).forEach(linhaCusto);
  $('#dlg').showModal();
};
$('#a-add').onclick = () => linhaCusto();
$('#a-salvar').onclick = async (e) => {
  e.preventDefault();
  const custos = [...document.querySelectorAll('#a-custos .custo')].map((l) => { const [n, v] = l.querySelectorAll('input'); return { nome: n.value, valor: v.value }; });
  try { await api('/api/painel/config', { method: 'PUT', body: { imposto_venda: $('#a-iv').value, imposto_meta: $('#a-im').value, custos } }); $('#dlg').close(); toast('Ajustes salvos'); carregar(); }
  catch (er) { toast(er.message); }
};
$('#sync').onclick = async () => {
  const b = $('#sync'); b.disabled = true; b.textContent = 'Sincronizando…';
  try { await api('/api/painel/sincronizar', { method: 'POST', body: {} }); toast('Gasto da Meta atualizado'); carregar(); }
  catch (e) { toast(e.message); }
  finally { b.disabled = false; b.textContent = 'Sincronizar Meta'; }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.de) carregar(true); });

aplicaPreset('hoje');
