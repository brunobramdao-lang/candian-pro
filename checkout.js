// Pré-checkout da página de vendas (/oferta): antes de abrir a Kiwify, a pessoa deixa nome, WhatsApp e e-mail.
// Os dados vão preenchidos para a Kiwify e ficam salvos aqui, para a equipe chamar no WhatsApp quem não finalizou.
const so = (s, n = 200) => String(s ?? '').trim().slice(0, n);
const digitos = (s) => String(s || '').replace(/\D/g, '');
function zap(s) {
  let d = digitos(s);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 10 || d.length === 11) return '55' + d;
  return '';
}
const janela = new Map();
function limite(ip, max = 15, ms = 10 * 60e3) {
  const agora = Date.now();
  const l = (janela.get(ip) || []).filter((t) => agora - t < ms);
  l.push(agora);
  janela.set(ip, l);
  if (janela.size > 5000) janela.clear();
  return l.length > max;
}
const PRODUTOS = ['base', 'pacote'];

module.exports = function ({ app, db, auth, soAdmin, wrap }) {
  async function init() {
    await db.q(`CREATE TABLE IF NOT EXISTS checkout_leads (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      whatsapp TEXT NOT NULL UNIQUE,
      email TEXT,
      produto TEXT,
      utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT,
      fbclid TEXT,
      vezes INT NOT NULL DEFAULT 1,
      contatado_em TIMESTAMPTZ,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
      atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  }

  app.post('/api/checkout/lead', wrap(async (req, res) => {
    if (limite(req.ip)) return res.status(429).json({ erro: 'Muitas tentativas. Tente de novo em alguns minutos.' });
    const b = req.body || {};
    const nome = so(b.nome, 80), whatsapp = zap(b.whatsapp), email = so(b.email, 120).toLowerCase();
    if (nome.length < 2 || !whatsapp || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ erro: 'Confira nome, WhatsApp e e-mail.' });
    const produto = PRODUTOS.includes(b.produto) ? b.produto : 'base';
    const u = b.utm || {};
    await db.q(`INSERT INTO checkout_leads (nome, whatsapp, email, produto, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (whatsapp) DO UPDATE SET nome=EXCLUDED.nome, email=EXCLUDED.email, produto=EXCLUDED.produto,
        utm_source=COALESCE(EXCLUDED.utm_source, checkout_leads.utm_source), utm_medium=COALESCE(EXCLUDED.utm_medium, checkout_leads.utm_medium),
        utm_campaign=COALESCE(EXCLUDED.utm_campaign, checkout_leads.utm_campaign), utm_content=COALESCE(EXCLUDED.utm_content, checkout_leads.utm_content),
        utm_term=COALESCE(EXCLUDED.utm_term, checkout_leads.utm_term), fbclid=COALESCE(EXCLUDED.fbclid, checkout_leads.fbclid),
        vezes=checkout_leads.vezes+1, atualizado_em=now()`,
    [nome, whatsapp, email, produto, so(u.utm_source) || null, so(u.utm_medium) || null, so(u.utm_campaign) || null, so(u.utm_content) || null, so(u.utm_term) || null, so(b.fbclid, 500) || null]);
    res.json({ ok: true });
  }));

  // quem deixou os dados no pré-checkout, marcando quem já comprou (aviso de venda aprovada da Kiwify com o mesmo e-mail)
  app.get('/api/admin/checkout-leads', auth, soAdmin, wrap(async (req, res) => {
    const de = /^\d{4}-\d{2}-\d{2}$/.test(req.query.de || '') ? req.query.de : null;
    const ate = /^\d{4}-\d{2}-\d{2}$/.test(req.query.ate || '') ? req.query.ate : null;
    const leads = await db.q(`SELECT l.*,
        EXISTS (SELECT 1 FROM compras c WHERE lower(c.email)=lower(l.email) AND c.resultado LIKE 'liberado%'
                AND c.criado_em >= l.criado_em - interval '2 days') AS comprou
      FROM checkout_leads l
      WHERE ($1::date IS NULL OR (l.atualizado_em AT TIME ZONE 'America/Sao_Paulo')::date >= $1::date)
        AND ($2::date IS NULL OR (l.atualizado_em AT TIME ZONE 'America/Sao_Paulo')::date <= $2::date)
      ORDER BY l.atualizado_em DESC LIMIT 1000`, [de, ate]);
    res.json({ leads });
  }));
  app.put('/api/admin/checkout-leads/:id', auth, soAdmin, wrap(async (req, res) => {
    await db.q('UPDATE checkout_leads SET contatado_em=$1 WHERE id=$2', [req.body && req.body.contatado ? new Date() : null, +req.params.id]);
    res.json({ ok: true });
  }));

  return { init };
};
