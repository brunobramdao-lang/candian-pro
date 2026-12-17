// Painel financeiro do Candian Pro: vendas da Kiwify (pelos avisos do webhook) + gasto da Meta (API de Marketing).
// Fuso: America/Sao_Paulo (UTC-3, sem horário de verão).
const path = require('path');
const express = require('express');

const TZ_MS = 3 * 3600e3; // UTC-3
const CFG = {
  metaToken: process.env.META_TOKEN || '',
  metaConta: String(process.env.META_AD_ACCOUNT || '521864907212788').replace(/^act_/, ''),
  metaFiltro: process.env.META_FILTRO || 'CANDIAN PRO',
  metaVersao: process.env.META_API_VERSION || 'v23.0',
  metaDesde: process.env.META_DESDE || '2026-12-16',
};

const reais = (v) => {
  // Kiwify manda centavos (inteiro ou texto); se vier com vírgula/ponto, trata como reais
  if (v === undefined || v === null || v === '') return null;
  const s = String(v).trim();
  if (/^-?\d+$/.test(s)) return parseInt(s, 10) / 100;
  const n = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  return isNaN(n) ? null : n;
};
const dec = (s) => { s = String(s || '').trim(); if (!s) return ''; try { return decodeURIComponent(s.replace(/\+/g, ' ')).trim(); } catch { return s; } };
const chave = (s) => dec(s).toUpperCase().replace(/\s+/g, ' ').trim();
// data local (BRT) "YYYY-MM-DD"
const diaLocal = (d) => new Date(new Date(d).getTime() - TZ_MS).toISOString().slice(0, 10);
const diaDe = (x) => { if (typeof x === 'string') return x.slice(0, 10); const d = new Date(x); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hojeLocal = () => diaLocal(new Date());
const somaDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// "2026-12-17 08:09" (horário de Brasília) -> Date
function dataKiwify(s) {
  s = String(s || '').trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return null;
  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) { const d = new Date(s); return isNaN(d) ? null : d; }
  return new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4] || '00'}-03:00`);
}

module.exports = function painel({ app, db, auth, ehAdmin, wrap, produtosDaVenda, PRODUTOS }) {
  const estado = { meta: { ultima: null, erro: null, rodando: false } };

  async function init() {
    await db.q(`CREATE TABLE IF NOT EXISTS vendas (
      order_id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      produto TEXT, tipo TEXT,
      email TEXT, nome TEXT, metodo TEXT,
      bruto NUMERIC, taxa NUMERIC, liquido NUMERIC,
      utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT, src TEXT, sck TEXT,
      criado_em TIMESTAMPTZ NOT NULL, aprovado_em TIMESTAMPTZ, atualizado_em TIMESTAMPTZ DEFAULT NOW()
    )`);
    await db.q(`CREATE TABLE IF NOT EXISTS gastos (
      dia DATE NOT NULL, ad_id TEXT NOT NULL,
      campaign_id TEXT, campaign_name TEXT, adset_id TEXT, adset_name TEXT, ad_name TEXT,
      gasto NUMERIC DEFAULT 0, impressoes INTEGER DEFAULT 0, cliques INTEGER DEFAULT 0, cliques_link INTEGER DEFAULT 0,
      lpv INTEGER DEFAULT 0, checkouts INTEGER DEFAULT 0, compras_meta INTEGER DEFAULT 0,
      atualizado_em TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (dia, ad_id)
    )`);
    await db.q(`CREATE TABLE IF NOT EXISTS gastos_hora (
      dia DATE NOT NULL, hora INTEGER NOT NULL, campaign_id TEXT NOT NULL, gasto NUMERIC DEFAULT 0,
      PRIMARY KEY (dia, hora, campaign_id)
    )`);
    await db.q(`CREATE TABLE IF NOT EXISTS painel_config (chave TEXT PRIMARY KEY, valor JSONB)`);
    try { await db.q('ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS painel BOOLEAN DEFAULT false'); } catch {}
    // traz as vendas que já chegaram pelo webhook antes do painel existir
    const ant = await db.q("SELECT payload, criado_em FROM compras WHERE payload IS NOT NULL ORDER BY id");
    for (const c of ant) { try { await registrar(c.payload, c.criado_em); } catch (e) { console.error('[painel] backfill', e.message); } }
    if (ant.length) console.log(`[painel] ${ant.length} avisos da Kiwify conferidos`);
    if (CFG.metaToken) {
      setTimeout(() => sincronizarMeta({ desde: CFG.metaDesde }).catch(() => {}), 5000);
      setInterval(() => sincronizarMeta({}).catch(() => {}), 15 * 60e3);
    }
  }

  // ---------- vendas (Kiwify) ----------
  function statusDe(d) {
    const ev = String(d.webhook_event_type || '').toLowerCase(), st = String(d.order_status || '').toLowerCase();
    if (ev === 'chargeback' || st === 'chargedback') return 'chargeback';
    if (ev === 'order_refunded' || st === 'refunded') return 'reembolsado';
    if (ev === 'order_approved' || st === 'paid' || st === 'approved') return 'pago';
    if (ev === 'order_rejected' || st === 'refused' || st === 'rejected') return 'recusado';
    if (/pix_created|billet_created|waiting/.test(ev) || /waiting|pending/.test(st)) return 'pendente';
    return st || ev || 'desconhecido';
  }
  const ORDEM = { pendente: 0, recusado: 0, desconhecido: 0, pago: 1, reembolsado: 2, chargeback: 3 };

  async function registrar(d, recebidoEm) {
    if (typeof d === 'string') d = JSON.parse(d);
    if (!d || typeof d !== 'object') return;
    const order = String(d.order_id || d.order_ref || '').trim();
    if (!order) return;
    const status = statusDe(d);
    const P = d.Product || d.product || {}, C = d.Customer || d.customer || {}, K = d.Commissions || d.commissions || {};
    const T = d.TrackingParameters || d.tracking_parameters || d.tracking || {};
    const tipos = (produtosDaVenda ? produtosDaVenda(d) : []);
    let bruto = reais(K.charge_amount), liquido = reais(K.my_commission), taxa = reais(K.kiwify_fee);
    if (bruto === null) bruto = reais(K.product_base_price);
    if (liquido === null && bruto !== null && taxa !== null) liquido = bruto - taxa;
    if (taxa === null && bruto !== null && liquido !== null) taxa = bruto - liquido;
    const criado = dataKiwify(d.created_at) || (recebidoEm ? new Date(recebidoEm) : new Date());
    const aprovado = dataKiwify(d.approved_date) || (status === 'pago' ? criado : null);
    const [ja] = await db.q('SELECT status FROM vendas WHERE order_id=$1', [order]);
    // não deixa um aviso atrasado voltar uma venda reembolsada para "pago"
    const novoStatus = ja && (ORDEM[ja.status] ?? 0) > (ORDEM[status] ?? 0) ? ja.status : status;
    await db.q(`INSERT INTO vendas (order_id, status, produto, tipo, email, nome, metodo, bruto, taxa, liquido,
        utm_source, utm_medium, utm_campaign, utm_content, utm_term, src, sck, criado_em, aprovado_em, atualizado_em)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,NOW())
      ON CONFLICT (order_id) DO UPDATE SET status=$2,
        produto=COALESCE(EXCLUDED.produto, vendas.produto), tipo=COALESCE(EXCLUDED.tipo, vendas.tipo),
        email=COALESCE(EXCLUDED.email, vendas.email), nome=COALESCE(EXCLUDED.nome, vendas.nome), metodo=COALESCE(EXCLUDED.metodo, vendas.metodo),
        bruto=COALESCE(EXCLUDED.bruto, vendas.bruto), taxa=COALESCE(EXCLUDED.taxa, vendas.taxa), liquido=COALESCE(EXCLUDED.liquido, vendas.liquido),
        utm_source=COALESCE(EXCLUDED.utm_source, vendas.utm_source), utm_medium=COALESCE(EXCLUDED.utm_medium, vendas.utm_medium),
        utm_campaign=COALESCE(EXCLUDED.utm_campaign, vendas.utm_campaign), utm_content=COALESCE(EXCLUDED.utm_content, vendas.utm_content),
        utm_term=COALESCE(EXCLUDED.utm_term, vendas.utm_term), src=COALESCE(EXCLUDED.src, vendas.src), sck=COALESCE(EXCLUDED.sck, vendas.sck),
        aprovado_em=COALESCE(vendas.aprovado_em, EXCLUDED.aprovado_em), atualizado_em=NOW()`,
      [order, novoStatus, (P.product_name || P.name || '').slice(0, 120) || null, tipos.join(',') || null,
        String(C.email || '').trim().toLowerCase() || null, String(C.full_name || C.first_name || C.name || '').slice(0, 80) || null,
        String(d.payment_method || '') || null, bruto, taxa, liquido,
        dec(T.utm_source) || null, dec(T.utm_medium) || null, dec(T.utm_campaign) || null, dec(T.utm_content) || null, dec(T.utm_term) || null,
        dec(T.src) || null, dec(T.sck) || null, criado, aprovado]);
  }

  // ---------- gasto (Meta) ----------
  async function graph(url) {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${CFG.metaToken}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error((j.error && j.error.message) || `Meta respondeu ${r.status}`);
    return j;
  }
  async function todasPaginas(url) {
    const out = [];
    while (url) { const j = await graph(url); out.push(...(j.data || [])); url = j.paging && j.paging.next; }
    return out;
  }
  const acao = (lista, ...tipos) => { for (const t of tipos) { const a = (lista || []).find((x) => x.action_type === t); if (a) return parseInt(a.value, 10) || 0; } return 0; };

  async function sincronizarMeta({ desde }) {
    if (!CFG.metaToken) throw new Error('META_TOKEN não configurado');
    if (estado.meta.rodando) return;
    estado.meta.rodando = true;
    try {
      const ate = hojeLocal();
      const de = desde || somaDias(ate, -3);
      const base = `https://graph.facebook.com/${CFG.metaVersao}/act_${CFG.metaConta}/insights`;
      const filtro = JSON.stringify([{ field: 'campaign.name', operator: 'CONTAIN', value: CFG.metaFiltro }]);
      const comum = `time_range=${encodeURIComponent(JSON.stringify({ since: de, until: ate }))}&filtering=${encodeURIComponent(filtro)}&limit=500`;
      const campos = 'campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,spend,impressions,clicks,inline_link_clicks,actions';
      const linhas = await todasPaginas(`${base}?level=ad&time_increment=1&fields=${campos}&${comum}`);
      for (const l of linhas) {
        await db.q(`INSERT INTO gastos (dia, ad_id, campaign_id, campaign_name, adset_id, adset_name, ad_name, gasto, impressoes, cliques, cliques_link, lpv, checkouts, compras_meta, atualizado_em)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NOW())
          ON CONFLICT (dia, ad_id) DO UPDATE SET campaign_id=$3, campaign_name=$4, adset_id=$5, adset_name=$6, ad_name=$7, gasto=$8, impressoes=$9,
            cliques=$10, cliques_link=$11, lpv=$12, checkouts=$13, compras_meta=$14, atualizado_em=NOW()`,
          [l.date_start, l.ad_id, l.campaign_id, l.campaign_name, l.adset_id, l.adset_name, l.ad_name, parseFloat(l.spend) || 0,
            parseInt(l.impressions, 10) || 0, parseInt(l.clicks, 10) || 0, parseInt(l.inline_link_clicks, 10) || 0,
            acao(l.actions, 'landing_page_view'), acao(l.actions, 'offsite_conversion.fb_pixel_initiate_checkout', 'initiate_checkout'),
            acao(l.actions, 'offsite_conversion.fb_pixel_purchase', 'purchase')]);
      }
      // gasto por hora (por campanha), para comparar com o horário das vendas
      const horas = await todasPaginas(`${base}?level=campaign&time_increment=1&breakdowns=hourly_stats_aggregated_by_advertiser_time_zone&fields=campaign_id,spend&${comum}`);
      for (const h of horas) {
        const hora = parseInt(String(h.hourly_stats_aggregated_by_advertiser_time_zone || '').slice(0, 2), 10);
        if (isNaN(hora)) continue;
        await db.q(`INSERT INTO gastos_hora (dia, hora, campaign_id, gasto) VALUES ($1,$2,$3,$4)
          ON CONFLICT (dia, hora, campaign_id) DO UPDATE SET gasto=$4`, [h.date_start, hora, h.campaign_id, parseFloat(h.spend) || 0]);
      }
      estado.meta.ultima = new Date(); estado.meta.erro = null;
      console.log(`[painel] Meta: ${linhas.length} linhas de ${de} a ${ate}`);
    } catch (e) {
      estado.meta.erro = e.message; console.error('[painel] Meta', e.message);
      throw e;
    } finally { estado.meta.rodando = false; }
  }

  // ---------- configuração ----------
  const CONFIG_PADRAO = { imposto_venda: 0, imposto_meta: 0, custos: [] };
  async function lerConfig() {
    const [r] = await db.q("SELECT valor FROM painel_config WHERE chave='geral'");
    return { ...CONFIG_PADRAO, ...((r && r.valor) || {}) };
  }

  // ---------- números ----------
  async function calcular(de, ate) {
    const ini = new Date(`${de}T00:00:00-03:00`), fim = new Date(`${somaDias(ate, 1)}T00:00:00-03:00`);
    const cfg = await lerConfig();
    const vs = await db.q('SELECT * FROM vendas WHERE COALESCE(aprovado_em, criado_em) >= $1 AND COALESCE(aprovado_em, criado_em) < $2 ORDER BY COALESCE(aprovado_em, criado_em) DESC', [ini, fim]);
    const gs = await db.q('SELECT * FROM gastos WHERE dia >= $1 AND dia <= $2', [de, ate]);
    const gh = await db.q('SELECT hora, SUM(gasto) AS gasto FROM gastos_hora WHERE dia >= $1 AND dia <= $2 GROUP BY hora', [de, ate]);
    const n = (x) => parseFloat(x) || 0;
    const quando = (v) => new Date(v.aprovado_em || v.criado_em);
    const pagos = vs.filter((v) => v.status === 'pago');
    const ehPrincipal = (v) => (v.tipo || '').split(',').includes('base');
    const temTipo = pagos.some((v) => v.tipo);
    const principais = pagos.filter((v) => (temTipo ? ehPrincipal(v) : true));
    const clientes = new Set(pagos.map((v) => v.email).filter(Boolean));
    const bruto = pagos.reduce((s, v) => s + n(v.bruto), 0);
    const taxa = pagos.reduce((s, v) => s + n(v.taxa), 0);
    const liquido = pagos.reduce((s, v) => s + n(v.liquido), 0);
    const reemb = vs.filter((v) => v.status === 'reembolsado' || v.status === 'chargeback');
    const pend = vs.filter((v) => v.status === 'pendente');
    const gasto = gs.reduce((s, g) => s + n(g.gasto), 0);
    const impMeta = gasto * n(cfg.imposto_meta) / 100;
    const investimento = gasto + impMeta;
    const impVenda = bruto * n(cfg.imposto_venda) / 100;
    const dias = Math.round((Date.parse(ate) - Date.parse(de)) / 864e5) + 1;
    const fixos = (cfg.custos || []).reduce((s, c) => s + n(c.valor), 0) / 30 * dias;
    const lucroBruto = liquido - investimento;
    const lucroLiquido = lucroBruto - impVenda - fixos;
    const comAdicional = new Set(pagos.filter((v) => !ehPrincipal(v)).map((v) => v.email));
    const vendas = principais.length;

    // série diária
    const serie = [];
    for (let d = de; d <= ate; d = somaDias(d, 1)) serie.push({ dia: d, bruto: 0, liquido: 0, gasto: 0, vendas: 0 });
    const idx = Object.fromEntries(serie.map((s, i) => [s.dia, i]));
    for (const v of pagos) { const s = serie[idx[diaLocal(quando(v))]]; if (s) { s.bruto += n(v.bruto); s.liquido += n(v.liquido); if (!temTipo || ehPrincipal(v)) s.vendas++; } }
    for (const g of gs) { const dia = diaDe(g.dia); const s = serie[idx[dia]]; if (s) s.gasto += n(g.gasto); }
    for (const s of serie) { const im = s.gasto * n(cfg.imposto_meta) / 100; s.lucro = s.liquido - s.gasto - im - s.bruto * n(cfg.imposto_venda) / 100 - (cfg.custos || []).reduce((a, c) => a + n(c.valor), 0) / 30; }

    // horários: 24 horas e matriz dia-da-semana x hora
    const horas = Array.from({ length: 24 }, (_, h) => ({ hora: h, vendas: 0, bruto: 0, gasto: 0 }));
    const matriz = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => ({ vendas: 0, bruto: 0 })));
    for (const v of pagos) {
      const t = new Date(quando(v).getTime() - TZ_MS); const h = t.getUTCHours(), w = t.getUTCDay();
      horas[h].bruto += n(v.bruto); matriz[w][h].bruto += n(v.bruto);
      if (!temTipo || ehPrincipal(v)) { horas[h].vendas++; matriz[w][h].vendas++; }
    }
    for (const r of gh) horas[r.hora].gasto += n(r.gasto);

    // por campanha e por criativo (UTM ↔ nome na Meta)
    const grupo = (chaveG, nomeG) => {
      const m = new Map();
      const pega = (k, nome) => { if (!m.has(k)) m.set(k, { nome, gasto: 0, impressoes: 0, cliques: 0, lpv: 0, compras_meta: 0, vendas: 0, bruto: 0, liquido: 0 }); return m.get(k); };
      for (const g of gs) { const k = chave(g[nomeG]); const x = pega(k, g[nomeG]); x.gasto += n(g.gasto); x.impressoes += g.impressoes; x.cliques += g.cliques_link; x.lpv += g.lpv; x.compras_meta += g.compras_meta; }
      for (const v of pagos) {
        const k = chave(v[chaveG]) || (v.utm_source ? `Sem anúncio (${v.utm_source})` : 'Sem rastreio');
        const x = pega(k, dec(v[chaveG]) || k);
        x.bruto += n(v.bruto); x.liquido += n(v.liquido); if (!temTipo || ehPrincipal(v)) x.vendas++;
      }
      return [...m.values()].map((x) => {
        const inv = x.gasto * (1 + n(cfg.imposto_meta) / 100);
        return { ...x, cpa: x.vendas ? inv / x.vendas : null, roas: x.gasto ? x.bruto / x.gasto : null, lucro: x.liquido - inv - x.bruto * n(cfg.imposto_venda) / 100 };
      }).sort((a, b) => b.gasto - a.gasto || b.bruto - a.bruto);
    };

    const prods = new Map();
    for (const v of pagos) { const k = v.produto || 'Produto'; const p = prods.get(k) || { nome: k, qtd: 0, bruto: 0, liquido: 0 }; p.qtd++; p.bruto += n(v.bruto); p.liquido += n(v.liquido); prods.set(k, p); }

    const mascara = (e) => { if (!e) return ''; const [u, d] = e.split('@'); return (u.length <= 2 ? u[0] + '*' : u.slice(0, 2) + '***') + '@' + (d || ''); };
    return {
      periodo: { de, ate, dias },
      config: cfg,
      kpis: {
        bruto, taxa, liquido, gasto, impMeta, investimento, impVenda, fixos, lucroBruto, lucroLiquido,
        vendas, pedidos: pagos.length, clientes: clientes.size,
        cpa: vendas ? investimento / vendas : null, roas: gasto ? bruto / gasto : null, roi: investimento ? lucroLiquido / investimento : null,
        ticket: clientes.size ? bruto / clientes.size : null, adesao: clientes.size ? comAdicional.size / clientes.size : null,
        margem: bruto ? lucroLiquido / bruto : null,
        reembolsos: reemb.length, valorReembolsos: reemb.reduce((s, v) => s + n(v.bruto), 0), pendentes: pend.length,
        impressoes: gs.reduce((s, g) => s + g.impressoes, 0), cliquesLink: gs.reduce((s, g) => s + g.cliques_link, 0), lpv: gs.reduce((s, g) => s + g.lpv, 0),
        comprasMeta: gs.reduce((s, g) => s + g.compras_meta, 0),
      },
      serie, horas, matriz,
      campanhas: grupo('utm_campaign', 'campaign_name'),
      criativos: grupo('utm_content', 'ad_name'),
      produtos: [...prods.values()].sort((a, b) => b.bruto - a.bruto),
      ultimas: vs.slice(0, 40).map((v) => ({ quando: quando(v), status: v.status, produto: v.produto, nome: v.nome, email: mascara(v.email), metodo: v.metodo, bruto: n(v.bruto), liquido: n(v.liquido), campanha: v.utm_campaign, criativo: v.utm_content, origem: v.utm_source })),
      meta: { configurado: !!CFG.metaToken, ultima: estado.meta.ultima, erro: estado.meta.erro, conta: CFG.metaConta, filtro: CFG.metaFiltro },
      geradoEm: new Date(),
    };
  }

  // ---------- rotas ----------
  const podePainel = (req, res, next) => (ehAdmin(req.u) || req.u.painel ? next() : res.status(403).json({ erro: 'Sem acesso ao painel financeiro' }));
  const ehDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  app.get('/api/painel/dados', auth, podePainel, wrap(async (req, res) => {
    const ate = ehDia(req.query.ate) ? req.query.ate : hojeLocal();
    let de = ehDia(req.query.de) ? req.query.de : ate;
    if (de > ate) de = ate;
    res.json(await calcular(de, ate));
  }));
  app.get('/api/painel/config', auth, podePainel, wrap(async (req, res) => res.json(await lerConfig())));
  app.put('/api/painel/config', auth, podePainel, wrap(async (req, res) => {
    const b = req.body || {};
    const num = (x) => Math.max(0, Math.min(100, parseFloat(String(x).replace(',', '.')) || 0));
    const custos = (Array.isArray(b.custos) ? b.custos : []).slice(0, 30).map((c) => ({ nome: String(c.nome || '').slice(0, 60), valor: Math.max(0, parseFloat(String(c.valor).replace(',', '.')) || 0) })).filter((c) => c.nome || c.valor);
    const valor = { imposto_venda: num(b.imposto_venda), imposto_meta: num(b.imposto_meta), custos };
    await db.q("INSERT INTO painel_config (chave, valor) VALUES ('geral', $1) ON CONFLICT (chave) DO UPDATE SET valor=$1", [JSON.stringify(valor)]);
    res.json(valor);
  }));
  app.post('/api/painel/sincronizar', auth, podePainel, wrap(async (req, res) => {
    if (!CFG.metaToken) return res.status(400).json({ erro: 'Falta o META_TOKEN nas variáveis do app na Railway' });
    try { await sincronizarMeta({ desde: ehDia(req.body && req.body.desde) ? req.body.desde : undefined }); res.json({ ok: true, ultima: estado.meta.ultima }); }
    catch (e) { res.status(502).json({ erro: 'A Meta recusou: ' + e.message }); }
  }));
  // bibliotecas dos gráficos
  app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three', 'build')));
  app.use('/vendor/three-addons', express.static(path.join(__dirname, 'node_modules', 'three', 'examples', 'jsm')));
  app.get('/vendor/chart.umd.min.js', (req, res) => res.sendFile(path.join(__dirname, 'node_modules', 'chart.js', 'dist', 'chart.umd.min.js')));

  return { init, registrar };
};
