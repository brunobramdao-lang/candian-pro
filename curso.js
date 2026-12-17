// Pré-lançamento do curso "Método Proposta Blindada": lista de espera, funil da página e eventos para a Meta.
// A página fica em public/curso/. O clique no botão de compra é a "finalização de compra" (InitiateCheckout);
// quem deixa nome e WhatsApp vira Lead. Os eventos vão pelo pixel e, se houver token, também pela API de Conversões.
const crypto = require('crypto');

const CFG = {
  pixel: process.env.META_PIXEL_ID || '1723108582526012',
  capiToken: process.env.META_CAPI_TOKEN || '',
  versao: process.env.META_API_VERSION || 'v23.0',
};

const sha = (s) => crypto.createHash('sha256').update(String(s).trim().toLowerCase()).digest('hex');
const so = (s, n = 200) => String(s ?? '').trim().slice(0, n);
const digitos = (s) => String(s || '').replace(/\D/g, '');
// WhatsApp brasileiro com DDD -> 55DDXXXXXXXXX
function zap(s) {
  let d = digitos(s);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 10 || d.length === 11) return '55' + d;
  return '';
}

// limite simples por IP, em memória
const janela = new Map();
function limite(ip, max = 12, ms = 10 * 60e3) {
  const agora = Date.now();
  const l = (janela.get(ip) || []).filter((t) => agora - t < ms);
  l.push(agora);
  janela.set(ip, l);
  if (janela.size > 5000) janela.clear();
  return l.length > max;
}

const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const EVENTOS = { visita: 'PageView', checkout: 'InitiateCheckout', lead: 'Lead', candianpro: 'CliqueCandianPro', video: 'VideoPlay' };

module.exports = function ({ app, db, auth, soAdmin, wrap }) {
  async function init() {
    await db.q(`CREATE TABLE IF NOT EXISTS lista_espera (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      whatsapp TEXT NOT NULL UNIQUE,
      email TEXT,
      area TEXT,
      consentimento BOOLEAN NOT NULL DEFAULT false,
      utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT,
      fbclid TEXT, pagina TEXT, ip TEXT, user_agent TEXT,
      vezes INT NOT NULL DEFAULT 1,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
      atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await db.q(`CREATE TABLE IF NOT EXISTS curso_eventos (
      id BIGSERIAL PRIMARY KEY,
      tipo TEXT NOT NULL,
      visitante TEXT,
      event_id TEXT,
      utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await db.q('CREATE INDEX IF NOT EXISTS curso_eventos_tipo_dia ON curso_eventos (tipo, criado_em)');
  }

  // envia para a API de Conversões (se houver token); nunca derruba a requisição
  function capi(req, nome, eventId, extra = {}, custom = {}) {
    if (!CFG.capiToken) return;
    const user = {
      client_ip_address: req.ip,
      client_user_agent: so(req.get('user-agent'), 400),
      ...(req.body && req.body.fbp ? { fbp: so(req.body.fbp) } : {}),
      ...(req.body && req.body.fbc ? { fbc: so(req.body.fbc) } : {}),
      ...extra,
    };
    const body = {
      data: [{
        event_name: nome, event_time: Math.floor(Date.now() / 1000), event_id: eventId, action_source: 'website',
        event_source_url: so(req.body && req.body.pagina, 500) || undefined, user_data: user, custom_data: custom,
      }],
    };
    fetch(`https://graph.facebook.com/${CFG.versao}/${CFG.pixel}/events?access_token=${encodeURIComponent(CFG.capiToken)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then((r) => (r.ok ? null : r.text().then((t) => console.warn('[curso capi]', nome, r.status, t.slice(0, 300)))))
      .catch((e) => console.warn('[curso capi]', nome, e.message));
  }

  const utms = (b) => Object.fromEntries(UTM.map((k) => [k, so(b && b[k], 150) || null]));

  // eventos do funil (visita, clique no botão, play do vídeo, clique no Candian Pro)
  app.post('/api/curso/evento', wrap(async (req, res) => {
    const b = req.body || {};
    const tipo = String(b.tipo || '');
    if (!EVENTOS[tipo] || tipo === 'lead') return res.status(400).json({ erro: 'evento inválido' });
    if (limite('ev:' + req.ip, 120)) return res.json({ ok: true });
    const u = utms(b);
    const eventId = so(b.event_id, 80) || crypto.randomUUID();
    await db.q('INSERT INTO curso_eventos (tipo, visitante, event_id, utm_source, utm_medium, utm_campaign, utm_content) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [tipo, so(b.visitante, 60) || null, eventId, u.utm_source, u.utm_medium, u.utm_campaign, u.utm_content]);
    if (tipo === 'checkout') capi(req, 'InitiateCheckout', eventId, {}, { content_name: 'Método Proposta Blindada', value: 497, currency: 'BRL' });
    if (tipo === 'candianpro') capi(req, 'CliqueCandianPro', eventId, {}, { content_name: 'Candian Pro', value: 47, currency: 'BRL' });
    res.json({ ok: true });
  }));

  // lista de espera
  app.post('/api/curso/lista', wrap(async (req, res) => {
    const b = req.body || {};
    if (b.site) return res.json({ ok: true }); // campo-isca para robôs
    if (limite('lista:' + req.ip, 8)) return res.status(429).json({ erro: 'Muitas tentativas. Tente de novo em alguns minutos.' });
    const nome = so(b.nome, 120).replace(/\s+/g, ' ');
    const whatsapp = zap(b.whatsapp);
    const email = so(b.email, 160).toLowerCase();
    if (nome.length < 3) return res.status(400).json({ erro: 'Digite seu nome completo.', campo: 'nome' });
    if (!whatsapp) return res.status(400).json({ erro: 'Digite o WhatsApp com DDD.', campo: 'whatsapp' });
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ erro: 'Confira o e-mail.', campo: 'email' });
    if (b.consentimento !== true) return res.status(400).json({ erro: 'Marque a autorização para avisarmos você no WhatsApp.', campo: 'consentimento' });
    const u = utms(b);
    const [r] = await db.q(`INSERT INTO lista_espera (nome, whatsapp, email, area, consentimento, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid, pagina, ip, user_agent)
      VALUES ($1,$2,$3,$4,true,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (whatsapp) DO UPDATE SET nome=EXCLUDED.nome, email=COALESCE(EXCLUDED.email, lista_espera.email), area=COALESCE(EXCLUDED.area, lista_espera.area),
        vezes=lista_espera.vezes+1, atualizado_em=now()
      RETURNING id, (xmax = 0) AS nova`,
      [nome, whatsapp, email || null, so(b.area, 60) || null, u.utm_source, u.utm_medium, u.utm_campaign, u.utm_content, u.utm_term,
        so(b.fbclid, 300) || null, so(b.pagina, 500) || null, req.ip, so(req.get('user-agent'), 400)]);
    const eventId = so(b.event_id, 80) || crypto.randomUUID();
    await db.q('INSERT INTO curso_eventos (tipo, visitante, event_id, utm_source, utm_medium, utm_campaign, utm_content) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      ['lead', so(b.visitante, 60) || null, eventId, u.utm_source, u.utm_medium, u.utm_campaign, u.utm_content]);
    const partes = nome.toLowerCase().split(' ');
    capi(req, 'Lead', eventId, {
      ph: [sha(whatsapp)], fn: [sha(partes[0])], ...(partes.length > 1 ? { ln: [sha(partes[partes.length - 1])] } : {}),
      ...(email ? { em: [sha(email)] } : {}), country: [sha('br')],
    }, { content_name: 'Lista de espera do curso', value: 297, currency: 'BRL' });
    res.json({ ok: true, nova: r.nova });
  }));

  // ---- admin ----
  const filtroDatas = (q) => {
    const de = /^\d{4}-\d{2}-\d{2}$/.test(q.de || '') ? q.de : null;
    const ate = /^\d{4}-\d{2}-\d{2}$/.test(q.ate || '') ? q.ate : null;
    return { de, ate };
  };

  app.get('/api/admin/lista', auth, soAdmin, wrap(async (req, res) => {
    const { de, ate } = filtroDatas(req.query);
    const cond = `($1::date IS NULL OR (criado_em AT TIME ZONE 'America/Sao_Paulo')::date >= $1::date) AND ($2::date IS NULL OR (criado_em AT TIME ZONE 'America/Sao_Paulo')::date <= $2::date)`;
    const leads = await db.q(`SELECT id, nome, whatsapp, email, area, utm_source, utm_medium, utm_campaign, utm_content, vezes, criado_em FROM lista_espera WHERE ${cond} ORDER BY criado_em DESC LIMIT 5000`, [de, ate]);
    const funil = await db.q(`SELECT tipo, count(*)::int AS n, count(DISTINCT visitante)::int AS pessoas FROM curso_eventos WHERE ${cond} GROUP BY tipo`, [de, ate]);
    const porAnuncio = await db.q(`SELECT COALESCE(utm_campaign,'(sem campanha)') AS campanha, COALESCE(utm_content,'(sem anúncio)') AS anuncio,
        count(DISTINCT visitante) FILTER (WHERE tipo='visita')::int AS visitas,
        count(DISTINCT visitante) FILTER (WHERE tipo='checkout')::int AS checkouts,
        count(DISTINCT COALESCE(visitante, event_id)) FILTER (WHERE tipo='lead')::int AS leads
      FROM curso_eventos WHERE ${cond} GROUP BY 1,2 ORDER BY leads DESC, checkouts DESC LIMIT 200`, [de, ate]);
    res.json({ leads, funil, porAnuncio });
  }));

  app.get('/api/admin/lista.csv', auth, soAdmin, wrap(async (req, res) => {
    const rows = await db.q('SELECT nome, whatsapp, email, area, utm_source, utm_medium, utm_campaign, utm_content, utm_term, criado_em FROM lista_espera ORDER BY criado_em');
    const c = (v) => {
      let s = v instanceof Date ? v.toISOString() : String(v ?? '');
      if (/^[=+\-@]/.test(s)) s = "'" + s; // evita fórmula ao abrir no Excel
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const head = ['nome', 'whatsapp', 'email', 'area', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'criado_em'];
    const csv = '\uFEFF' + [head.join(';'), ...rows.map((r) => head.map((k) => c(r[k])).join(';'))].join('\r\n');
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', 'attachment; filename="lista-de-espera-curso.csv"');
    res.send(csv);
  }));

  return { init };
};
