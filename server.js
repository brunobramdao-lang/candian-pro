const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const db = require('./db');

const CATALOGO_PADRAO = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'catalogo.json'), 'utf8'));
const TUTORIAIS_PATH = path.join(__dirname, 'data', 'tutoriais.json');

const CFG = {
  appNome: process.env.APP_NAME || 'Candian Pro',
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  // outros administradores (sócios), separados por vírgula; entram pelo link de acesso normal, sem o atalho do dono
  outrosAdmins: (process.env.ADMIN_EMAILS_EXTRAS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean),
  codigoAcesso: process.env.ACCESS_CODE || '',
  webhookSecret: process.env.WEBHOOK_SECRET || '',
  appUrl: (process.env.APP_URL || '').replace(/\/+$/, ''),
  suporte: (process.env.SUPORTE_WHATSAPP || '').replace(/\D/g, ''),
  kiwify: {
    token: process.env.KIWIFY_TOKEN || '',
    // "ID_DO_PRODUTO:base,ID2:completo,ID3:combo,ID4:cardapio"
    produtos: Object.fromEntries(String(process.env.KIWIFY_PRODUTOS || '').split(',').map((x) => x.trim().split(':').map((y) => y.trim())).filter((x) => x.length === 2 && x[0] && x[1])),
  },
  email: { chave: process.env.RESEND_API_KEY || '', de: process.env.EMAIL_FROM || '' },
  limiteBasico: parseInt(process.env.LIMITE_ORCAMENTOS_BASICO || '15', 10),
  checkout: {
    completo: process.env.CHECKOUT_COMPLETO || '',
    combo: process.env.CHECKOUT_COMBO || '',
    cardapio: process.env.CHECKOUT_CARDAPIO || '',
    pacote: process.env.CHECKOUT_PACOTE || '',
    manual: process.env.CHECKOUT_MANUAL || '',
  },
  // upsell de 1 clique da Kiwify: só o código final do botão gerado (kiwify-upsell-trigger-XXXX)
  upsellManual: (process.env.UPSELL_MANUAL_ID || '').replace(/^kiwify-upsell-(trigger-)?/, '').trim(),
  precos: {
    completo: process.env.PRECO_COMPLETO || '47',
    combo: process.env.PRECO_COMBO || '57',
    cardapio: process.env.PRECO_CARDAPIO || '19',
    manual: process.env.PRECO_MANUAL || '37',
    pacote: process.env.PRECO_PACOTE || '129',
  },
};
if (!process.env.JWT_SECRET) console.warn('[Candian Pro] JWT_SECRET não definido: os logins caem a cada reinício.');

const app = express();
app.set('trust proxy', 1);
// o webhook da Kiwify precisa do corpo cru para conferir a assinatura: fica antes do express.json
app.post('/api/webhook/kiwify', express.raw({ type: '*/*', limit: '2mb' }), (req, res) => webhookKiwify(req, res).catch((e) => { console.error('[kiwify]', e); res.status(500).json({ erro: 'Erro interno' }); }));
app.use(express.json({ limit: '5mb' }));
app.get('/saude', (req, res) => res.json({ ok: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

const norm = (e) => String(e || '').trim().toLowerCase();
const ehAdmin = (u) => { const e = norm(u.email); return (!!CFG.adminEmail && e === CFG.adminEmail) || CFG.outrosAdmins.includes(e); };
const completo = (u) => u.plano === 'completo';

function token(u) {
  return jwt.sign({ id: u.id }, CFG.jwtSecret, { expiresIn: '30d' });
}
function setCookie(res, u) {
  res.cookie('orcan', token(u), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 864e5 });
}

async function auth(req, res, next) {
  try {
    const { id } = jwt.verify(req.cookies.orcan || '', CFG.jwtSecret);
    const [u] = await db.q('SELECT * FROM usuarios WHERE id=$1', [id]);
    if (!u) return res.status(401).json({ erro: 'Sessão expirada' });
    if (u.status === 'bloqueado' && !ehAdmin(u)) { res.clearCookie('orcan'); return res.status(401).json({ erro: 'Seu acesso está suspenso. Fale com o suporte.' }); }
    req.u = u;
    next();
  } catch {
    res.status(401).json({ erro: 'Faça login' });
  }
}
const soAdmin = (req, res, next) => (ehAdmin(req.u) ? next() : res.status(403).json({ erro: 'Acesso negado' }));
const soCompleto = (req, res, next) => (completo(req.u) ? next() : res.status(402).json({ erro: 'Recurso da versão completa', upgrade: true }));
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(500).json({ erro: 'Erro interno' }); });

function publico(u) {
  return {
    id: u.id, email: u.email, nome: u.nome, plano: u.plano, cardapio: !!u.cardapio, manual: !!u.manual,
    admin: ehAdmin(u), painel: ehAdmin(u) || !!u.painel, perfil: u.perfil || {},
  };
}

// ---------- contas ----------
app.post('/api/cadastro', wrap(async (req, res) => {
  const { nome, email, senha, codigo } = req.body || {};
  const e = norm(email);
  if (!e || !/^\S+@\S+\.\S+$/.test(e)) return res.status(400).json({ erro: 'E-mail inválido' });
  if (!senha || String(senha).length < 6) return res.status(400).json({ erro: 'A senha precisa ter pelo menos 6 caracteres' });
  const admin = CFG.adminEmail && e === CFG.adminEmail;
  if (!admin && (!CFG.codigoAcesso || codigo !== CFG.codigoAcesso)) return res.status(403).json({ erro: CFG.codigoAcesso ? 'Código de acesso inválido' : 'Sua conta é criada na compra. Use "Primeiro acesso" com o e-mail da compra.' });
  const [existe] = await db.q('SELECT id FROM usuarios WHERE email=$1', [e]);
  if (existe) return res.status(409).json({ erro: 'Este e-mail já tem conta. Faça login.' });
  const hash = await bcrypt.hash(String(senha), 10);
  const [u] = await db.q('INSERT INTO usuarios (email, senha_hash, nome, plano, cardapio) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [e, hash, nome || '', admin ? 'completo' : 'basico', !!admin]);
  setCookie(res, u);
  res.json(publico(u));
}));

app.post('/api/login', wrap(async (req, res) => {
  const { email, senha } = req.body || {};
  const [u] = await db.q('SELECT * FROM usuarios WHERE email=$1', [norm(email)]);
  if (u && u.senha_definida === false) return res.status(401).json({ erro: 'Você ainda não criou sua senha. Toque em "Primeiro acesso".', primeiro: true });
  if (!u || !(await bcrypt.compare(String(senha || ''), u.senha_hash))) return res.status(401).json({ erro: 'E-mail ou senha incorretos' });
  if (u.status === 'bloqueado' && !ehAdmin(u)) return res.status(403).json({ erro: 'Seu acesso está suspenso. Fale com o suporte.' });
  setCookie(res, u);
  res.json(publico(u));
}));

app.post('/api/logout', (req, res) => { res.clearCookie('orcan'); res.json({ ok: true }); });

app.get('/api/config', (req, res) => res.json({ appNome: CFG.appNome, precos: CFG.precos, cadastroComCodigo: !!CFG.codigoAcesso, emailAtivo: !!(CFG.email.chave && CFG.email.de), suporte: CFG.suporte }));

// configuração pública para a página de vendas e a de upsell (sem dados sensíveis)
app.get('/api/publico/ofertas', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ checkoutPacote: CFG.checkout.pacote, precoPacote: CFG.precos.pacote, upsellManual: CFG.upsellManual, checkoutManual: CFG.checkout.manual, precoManual: CFG.precos.manual, precos: CFG.precos });
});
// Manual de Serviços: PDF entregue só para quem comprou
app.get('/api/manual', auth, (req, res) => {
  if (!req.u.manual && !ehAdmin(req.u)) return res.status(402).json({ erro: 'Manual de Serviços não liberado', upgrade: true });
  res.set('Cache-Control', 'private, no-store');
  res.download(path.join(__dirname, 'privado', 'manual-servicos.pdf'), 'Manual de Serviços da Regularização - Candian.pdf');
});

app.get('/api/me', auth, (req, res) => {
  res.json({ ...publico(req.u), limiteBasico: CFG.limiteBasico, checkout: CFG.checkout, precos: CFG.precos, appNome: CFG.appNome, suporte: CFG.suporte });
});

app.put('/api/senha', auth, wrap(async (req, res) => {
  const { atual, nova } = req.body || {};
  if (!(await bcrypt.compare(String(atual || ''), req.u.senha_hash))) return res.status(400).json({ erro: 'Senha atual incorreta' });
  if (!nova || String(nova).length < 6) return res.status(400).json({ erro: 'A nova senha precisa ter pelo menos 6 caracteres' });
  await db.q('UPDATE usuarios SET senha_hash=$1, senha_definida=true WHERE id=$2', [await bcrypt.hash(String(nova), 10), req.u.id]);
  res.json({ ok: true });
}));

// ---------- perfil (marca do negócio) ----------
const CAMPOS_PERFIL = ['empresa', 'responsavel', 'documento', 'telefone', 'email', 'site', 'endereco', 'cidade', 'cor', 'logo', 'rodape', 'validade', 'vendedores', 'ajuste', 'pix', 'entrada', 'foro', 'sobre', 'fotos', 'destaques', 'diferenciais', 'modelo'];
app.put('/api/perfil', auth, wrap(async (req, res) => {
  const p = {};
  for (const k of CAMPOS_PERFIL) if (req.body[k] !== undefined) p[k] = req.body[k];
  if (p.logo && !/^data:image\/(png|jpeg|webp);base64,/.test(p.logo)) return res.status(400).json({ erro: 'Logo deve ser PNG, JPG ou WEBP' });
  if (p.logo && p.logo.length > 700000) return res.status(400).json({ erro: 'Logo muito grande (máx. ~500 KB)' });
  if (p.cor && !/^#[0-9a-fA-F]{6}$/.test(p.cor)) delete p.cor;
  if (p.vendedores && !completo(req.u)) p.vendedores = (p.vendedores || []).slice(0, 1);
  if (p.ajuste !== undefined) p.ajuste = Math.max(-50, Math.min(200, +p.ajuste || 0));
  if (p.entrada !== undefined) p.entrada = Math.max(0, Math.min(100, +p.entrada || 0));
  if (p.fotos !== undefined) {
    p.fotos = (Array.isArray(p.fotos) ? p.fotos : []).filter((f) => typeof f === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(f)).slice(0, 3);
    if (p.fotos.some((f) => f.length > 900000)) return res.status(400).json({ erro: 'Cada foto pode ter no máximo ~650 KB' });
  }
  if (p.sobre !== undefined) p.sobre = String(p.sobre || '').slice(0, 1200);
  if (p.destaques !== undefined) p.destaques = (Array.isArray(p.destaques) ? p.destaques : []).slice(0, 3).map((d) => ({ n: String((d && d.n) || '').slice(0, 14), t: String((d && d.t) || '').slice(0, 60) }));
  if (p.diferenciais !== undefined) p.diferenciais = (Array.isArray(p.diferenciais) ? p.diferenciais : []).map((x) => String(x || '').trim().slice(0, 140)).filter(Boolean).slice(0, 6);
  if (p.modelo !== undefined && !['classico', 'moderno', 'executivo'].includes(p.modelo)) p.modelo = 'moderno';
  if (p.pix) p.pix = { chave: String(p.pix.chave || '').slice(0, 77), nome: String(p.pix.nome || '').slice(0, 25), cidade: String(p.pix.cidade || '').slice(0, 15) };
  const perfil = { ...(req.u.perfil || {}), ...p };
  await db.q('UPDATE usuarios SET perfil=$1 WHERE id=$2', [JSON.stringify(perfil), req.u.id]);
  res.json(perfil);
}));

// ---------- catálogo (serviços, preços, custos, taxas) ----------
const ETAPAS_PADRAO = Object.fromEntries(CATALOGO_PADRAO.servicos.map((s) => [s.cod, s.etapas || []]));
const catalogoDe = (u) => {
  const c = u.catalogo || CATALOGO_PADRAO;
  if (c === CATALOGO_PADRAO) return c;
  // catálogos salvos antes do passo a passo ganham as etapas padrão
  const servicos = c.servicos.map((s) => (s.etapas ? s : { ...s, etapas: ETAPAS_PADRAO[s.cod] || [] }));
  return { ...c, servicos, pacotes: c.pacotes || CATALOGO_PADRAO.pacotes };
};
app.get('/api/catalogo', auth, (req, res) => {
  const c = catalogoDe(req.u);
  if (completo(req.u)) return res.json(c);
  // versão básica: sem custos, emolumentos e juros
  const { custos, emolumentos, prefeitura, juros, custo_hora, ...resto } = c;
  res.json(resto);
});

app.put('/api/catalogo/servico/:cod', auth, wrap(async (req, res) => {
  const c = JSON.parse(JSON.stringify(catalogoDe(req.u)));
  const cod = parseInt(req.params.cod, 10);
  const s = c.servicos.find((x) => x.cod === cod);
  if (!s) return res.status(404).json({ erro: 'Serviço não encontrado' });
  const { nome, descricao, unidade, faixas, etapas } = req.body || {};
  if (nome) s.nome = String(nome).slice(0, 120);
  if (Array.isArray(etapas)) s.etapas = etapas.map((e) => ({ t: String((e && e.t) || '').trim().slice(0, 80), d: String((e && e.d) || '').trim().slice(0, 400) })).filter((e) => e.t).slice(0, 10);
  if (descricao !== undefined) s.descricao = String(descricao).slice(0, 2000);
  if (unidade) s.unidade = unidade;
  if (Array.isArray(faixas)) {
    c.faixas[String(cod)] = faixas.map((f) => ({
      inf: +f.inf || 0, sup: +f.sup || 0, preco: +f.preco || 0, hto: +f.hto || 0, prazo: parseInt(f.prazo, 10) || 0,
    }));
  }
  await db.q('UPDATE usuarios SET catalogo=$1 WHERE id=$2', [JSON.stringify(c), req.u.id]);
  res.json({ ok: true });
}));

app.post('/api/catalogo/servico', auth, wrap(async (req, res) => {
  const c = JSON.parse(JSON.stringify(catalogoDe(req.u)));
  const cod = Math.max(...c.servicos.map((s) => s.cod)) + 1;
  const { nome, area, unidade, descricao } = req.body || {};
  if (!nome) return res.status(400).json({ erro: 'Informe o nome do serviço' });
  c.servicos.push({ cod, nome: String(nome).slice(0, 120), area: area || 'Outros', segmento: 'Projeto', unidade: unidade || 'manual', descricao: descricao || '' });
  await db.q('UPDATE usuarios SET catalogo=$1 WHERE id=$2', [JSON.stringify(c), req.u.id]);
  res.json({ cod });
}));

app.put('/api/catalogo/config', auth, soCompleto, wrap(async (req, res) => {
  const c = JSON.parse(JSON.stringify(catalogoDe(req.u)));
  const { custo_hora, custos, emolumentos, prefeitura, juros } = req.body || {};
  if (custo_hora !== undefined) c.custo_hora = +custo_hora || 0;
  if (Array.isArray(custos)) c.custos = custos;
  if (emolumentos) c.emolumentos = emolumentos;
  if (prefeitura) c.prefeitura = prefeitura;
  if (Array.isArray(juros)) c.juros = juros;
  await db.q('UPDATE usuarios SET catalogo=$1 WHERE id=$2', [JSON.stringify(c), req.u.id]);
  res.json({ ok: true });
}));

app.post('/api/catalogo/restaurar', auth, wrap(async (req, res) => {
  await db.q('UPDATE usuarios SET catalogo=NULL WHERE id=$1', [req.u.id]);
  res.json({ ok: true });
}));

app.get('/api/cardapio', auth, (req, res) => {
  if (!req.u.cardapio) return res.status(402).json({ erro: 'Cardápio de Serviços não liberado', upgrade: true });
  res.json({ servicos: catalogoDe(req.u).servicos });
});

// ---------- orçamentos ----------
app.get('/api/orcamentos', auth, wrap(async (req, res) => {
  const rows = await db.q('SELECT id, numero, cliente, total, criado_em, atualizado_em, token, acomp, dados FROM orcamentos WHERE usuario_id=$1 ORDER BY id DESC', [req.u.id]);
  res.json(rows.map(({ dados, ...o }) => ({ ...o, acomp: o.acomp || {}, telefone: (dados && dados.cliente && dados.cliente.telefone) || '', descricao: (dados && dados.cliente && dados.cliente.descricao) || '' })));
}));

app.get('/api/orcamentos/:id', auth, wrap(async (req, res) => {
  const [o] = await db.q('SELECT * FROM orcamentos WHERE id=$1 AND usuario_id=$2', [+req.params.id, req.u.id]);
  if (!o) return res.status(404).json({ erro: 'Orçamento não encontrado' });
  res.json(o);
}));

function limpaOrcamento(u, d) {
  const dados = JSON.parse(JSON.stringify(d || {}));
  if (!completo(u)) {
    // versão básica não guarda custos, margem, taxas nem cartão
    (dados.itens || []).forEach((i) => { delete i.custos; delete i.taxas; });
    if (dados.pagamento) { delete dados.pagamento.cartao; }
    dados.taxasCliente = true;
  }
  return dados;
}

app.post('/api/orcamentos', auth, wrap(async (req, res) => {
  if (!completo(req.u)) {
    const [{ n }] = await db.q('SELECT COUNT(*)::int AS n FROM orcamentos WHERE usuario_id=$1', [req.u.id]);
    if (n >= CFG.limiteBasico) return res.status(402).json({ erro: `A versão básica guarda até ${CFG.limiteBasico} orçamentos. Exclua um antigo ou desbloqueie o histórico ilimitado.`, upgrade: true });
  }
  const dados = limpaOrcamento(req.u, req.body.dados);
  const d = new Date();
  const numero = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(Date.now()).slice(-5)}`;
  dados.numero = numero;
  const [o] = await db.q('INSERT INTO orcamentos (usuario_id, numero, cliente, total, dados) VALUES ($1,$2,$3,$4,$5) RETURNING id, numero',
    [req.u.id, numero, (dados.cliente && dados.cliente.nome) || '', +req.body.total || 0, JSON.stringify(dados)]);
  res.json(o);
}));

app.put('/api/orcamentos/:id', auth, wrap(async (req, res) => {
  const [o] = await db.q('SELECT * FROM orcamentos WHERE id=$1 AND usuario_id=$2', [+req.params.id, req.u.id]);
  if (!o) return res.status(404).json({ erro: 'Orçamento não encontrado' });
  const dados = limpaOrcamento(req.u, req.body.dados);
  dados.numero = o.numero;
  await db.q('UPDATE orcamentos SET cliente=$1, total=$2, dados=$3, atualizado_em=NOW() WHERE id=$4',
    [(dados.cliente && dados.cliente.nome) || '', +req.body.total || 0, JSON.stringify(dados), o.id]);
  res.json({ id: o.id, numero: o.numero });
}));

app.delete('/api/orcamentos/:id', auth, wrap(async (req, res) => {
  await db.q('DELETE FROM orcamentos WHERE id=$1 AND usuario_id=$2', [+req.params.id, req.u.id]);
  res.json({ ok: true });
}));


// ---------- envio, acompanhamento e proposta online ----------
const STATUS = ['rascunho', 'enviado', 'visto', 'negociando', 'fechado', 'perdido'];
const novoToken = () => crypto.randomBytes(9).toString('base64url');
async function doUsuario(req, res) {
  const [o] = await db.q('SELECT * FROM orcamentos WHERE id=$1 AND usuario_id=$2', [+req.params.id, req.u.id]);
  if (!o) { res.status(404).json({ erro: 'Orçamento não encontrado' }); return null; }
  o.acomp = o.acomp || {};
  return o;
}
const salvaAcomp = (o) => db.q('UPDATE orcamentos SET acomp=$1 WHERE id=$2', [JSON.stringify(o.acomp), o.id]);
const evento = (o, tipo, extra) => { o.acomp.eventos = [...(o.acomp.eventos || []), { tipo, em: new Date().toISOString(), ...extra }].slice(-60); };

// gera (ou reaproveita) o link público da proposta
app.post('/api/orcamentos/:id/link', auth, wrap(async (req, res) => {
  const o = await doUsuario(req, res); if (!o) return;
  let t = o.token;
  if (!t) { t = novoToken(); await db.q('UPDATE orcamentos SET token=$1 WHERE id=$2', [t, o.id]); }
  res.json({ token: t, caminho: '/p/' + t });
}));

// registra que a proposta foi enviada (WhatsApp, e-mail, link copiado)
app.post('/api/orcamentos/:id/enviado', auth, wrap(async (req, res) => {
  const o = await doUsuario(req, res); if (!o) return;
  const canal = ['whatsapp', 'email', 'link', 'retorno'].includes(req.body.canal) ? req.body.canal : 'link';
  if (!o.acomp.status || o.acomp.status === 'rascunho') o.acomp.status = 'enviado';
  if (canal === 'retorno') o.acomp.ultimoRetorno = new Date().toISOString();
  else { o.acomp.enviadoEm = o.acomp.enviadoEm || new Date().toISOString(); o.acomp.ultimoEnvio = new Date().toISOString(); }
  evento(o, canal === 'retorno' ? 'retorno' : 'envio', { canal });
  await salvaAcomp(o);
  res.json(o.acomp);
}));

// situação do orçamento (versão completa)
app.put('/api/orcamentos/:id/status', auth, soCompleto, wrap(async (req, res) => {
  const o = await doUsuario(req, res); if (!o) return;
  const { status, motivo } = req.body || {};
  if (!STATUS.includes(status)) return res.status(400).json({ erro: 'Situação inválida' });
  o.acomp.status = status;
  o.acomp.motivo = status === 'perdido' ? String(motivo || 'Outro').slice(0, 80) : undefined;
  if (status === 'fechado') o.acomp.fechadoEm = o.acomp.fechadoEm || new Date().toISOString();
  evento(o, 'status', { status });
  await salvaAcomp(o);
  res.json(o.acomp);
}));

// clientes (montados a partir dos orçamentos)
app.get('/api/clientes', auth, wrap(async (req, res) => {
  const rows = await db.q('SELECT id, numero, total, dados, acomp, atualizado_em FROM orcamentos WHERE usuario_id=$1 ORDER BY id DESC', [req.u.id]);
  const mapa = new Map();
  for (const r of rows) {
    const c = (r.dados && r.dados.cliente) || {};
    if (!c.nome) continue;
    const k = norm(c.nome) + '|' + String(c.telefone || '').replace(/\D/g, '');
    const x = mapa.get(k) || { nome: c.nome, telefone: c.telefone || '', cidade: c.cidade || '', tratamento: c.tratamento || '', documento: c.documento || '', endereco: c.endereco || '', orcamentos: [], total: 0, fechado: 0 };
    x.orcamentos.push({ id: r.id, numero: r.numero, total: +r.total || 0, status: (r.acomp && r.acomp.status) || 'rascunho', em: r.atualizado_em });
    x.total += +r.total || 0;
    if (r.acomp && r.acomp.status === 'fechado') x.fechado += +r.total || 0;
    mapa.set(k, x);
  }
  res.json([...mapa.values()]);
}));

// questionário de boas-vindas (base de dados com consentimento LGPD)
app.put('/api/onboarding', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const txt = (v, n = 120) => String(v || '').slice(0, n);
  const onboarding = {
    cargo: txt(b.cargo), servicos: Array.isArray(b.servicos) ? b.servicos.map((x) => txt(x, 60)).slice(0, 12) : [],
    cidade: txt(b.cidade, 80), uf: txt(b.uf, 2).toUpperCase(), equipe: txt(b.equipe, 30), faturamento: txt(b.faturamento, 40),
    dificuldade: txt(b.dificuldade, 80), detalhe: txt(b.detalhe, 400), whatsapp: txt(b.whatsapp, 30), instagram: txt(b.instagram, 60),
    consentimento: !!b.consentimento, consentimentoEm: b.consentimento ? new Date().toISOString() : null, respondidoEm: new Date().toISOString(),
  };
  const perfil = { ...(req.u.perfil || {}), onboarding };
  if (!perfil.cidade && onboarding.cidade) perfil.cidade = onboarding.cidade;
  await db.q('UPDATE usuarios SET perfil=$1 WHERE id=$2', [JSON.stringify(perfil), req.u.id]);
  res.json(perfil);
}));

// ----- página pública da proposta (o cliente abre sem login) -----
async function porToken(t) {
  const [o] = await db.q('SELECT o.*, u.perfil, u.plano FROM orcamentos o JOIN usuarios u ON u.id=o.usuario_id WHERE o.token=$1', [String(t || '')]);
  if (o) o.acomp = o.acomp || {};
  return o;
}
function propostaPublica(o) {
  const p = o.perfil || {};
  const d = JSON.parse(JSON.stringify(o.dados || {}));
  (d.itens || []).forEach((i) => { delete i.custos; delete i.taxas; delete i.hto; });
  const pleno = o.plano === 'completo';
  const aceite = o.acomp.aceite || null;
  let pix = null;
  if (pleno && aceite && p.pix && p.pix.chave) pix = { ...p.pix, entrada: +p.entrada || 0 };
  return {
    numero: o.numero, total: +o.total || 0, dados: d, criadoEm: o.criado_em, atualizadoEm: o.atualizado_em,
    empresa: { empresa: p.empresa, logo: p.logo, cor: p.cor, telefone: p.telefone, email: p.email, site: p.site, endereco: p.endereco, cidade: p.cidade, rodape: p.rodape, validade: p.validade, documento: p.documento, sobre: p.sobre, fotos: p.fotos, destaques: p.destaques, diferenciais: p.diferenciais, modelo: p.modelo },
    podeAceitar: pleno, aceite, pix, status: o.acomp.status || 'enviado',
  };
}
app.get('/api/publico/:token', wrap(async (req, res) => {
  const o = await porToken(req.params.token);
  if (!o) return res.status(404).json({ erro: 'Proposta não encontrada' });
  if (!req.query.previa) {
    o.acomp.vistos = [...(o.acomp.vistos || []), new Date().toISOString()].slice(-100);
    if (!o.acomp.status || ['rascunho', 'enviado'].includes(o.acomp.status)) o.acomp.status = 'visto';
    await salvaAcomp(o);
  }
  res.json(propostaPublica(o));
}));
app.post('/api/publico/:token/aceite', wrap(async (req, res) => {
  const o = await porToken(req.params.token);
  if (!o) return res.status(404).json({ erro: 'Proposta não encontrada' });
  if (o.plano !== 'completo') return res.status(403).json({ erro: 'Aceite online indisponível para esta proposta. Fale com a empresa.' });
  const nome = String((req.body || {}).nome || '').trim().slice(0, 120);
  if (nome.length < 3) return res.status(400).json({ erro: 'Digite seu nome completo para aceitar' });
  if (!o.acomp.aceite) {
    o.acomp.aceite = { nome, em: new Date().toISOString(), ip: String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim() };
    o.acomp.status = 'fechado'; o.acomp.fechadoEm = o.acomp.aceite.em;
    evento(o, 'aceite', { nome });
    await salvaAcomp(o);
  }
  res.json(propostaPublica(o));
}));

// ---------- tutoriais ----------
app.get('/api/tutoriais', auth, (req, res) => {
  try { res.json(JSON.parse(fs.readFileSync(TUTORIAIS_PATH, 'utf8'))); } catch { res.json([]); }
});

// ---------- produtos e liberação ----------
const PRODUTOS = {
  base: { plano: 'basico', nome: 'Candian Pro Básico' },
  completo: { plano: 'completo', nome: 'Sistema Completo' },
  combo: { plano: 'completo', cardapio: true, nome: 'Completo + Cardápio' },
  cardapio: { cardapio: true, nome: 'Cardápio de Serviços' },
  manual: { manual: true, nome: 'Manual de Serviços da Regularização' },
  pacote: { plano: 'completo', cardapio: true, manual: true, nome: 'Pacote Completo (Sistema Completo + Cardápio + Manual)' },
};
const novoAcesso = () => crypto.randomBytes(18).toString('base64url');
const urlBase = (req) => CFG.appUrl || `${req.protocol}://${req.get('host')}`;

async function criarOuLiberar(email, nome, produto, senhaInicial, extra = {}) {
  const e = norm(email);
  const p = PRODUTOS[produto];
  if (!e || !/^\S+@\S+\.\S+$/.test(e) || !p) throw new Error('dados inválidos');
  let [u] = await db.q('SELECT * FROM usuarios WHERE email=$1', [e]);
  let senha = null, nova = false;
  if (!u) {
    nova = true;
    // conta nasce sem senha: o cliente cria a dele no "Primeiro acesso"
    senha = senhaInicial || null;
    const hash = await bcrypt.hash(senha || crypto.randomBytes(24).toString('hex'), 10);
    // ON CONFLICT: a Kiwify manda um aviso por produto (principal + order bumps) ao mesmo tempo;
    // o primeiro cria a conta e os outros só liberam o que compraram
    [u] = await db.q('INSERT INTO usuarios (email, senha_hash, nome, senha_definida, telefone) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING RETURNING *', [e, hash, nome || '', !!senha, extra.telefone || null]);
    if (!u) { nova = false; senha = null; [u] = await db.q('SELECT * FROM usuarios WHERE email=$1', [e]); }
  }
  if (p.plano && !(p.plano === 'basico' && u.plano === 'completo')) await db.q('UPDATE usuarios SET plano=$1 WHERE id=$2', [p.plano, u.id]);
  if (p.cardapio) await db.q('UPDATE usuarios SET cardapio=true WHERE id=$1', [u.id]);
  if (p.manual) await db.q('UPDATE usuarios SET manual=true WHERE id=$1', [u.id]);
  // uma compra nova reativa uma conta suspensa
  if (u.status === 'bloqueado') await db.q("UPDATE usuarios SET status='ativo' WHERE id=$1", [u.id]);
  [u] = await db.q('SELECT * FROM usuarios WHERE id=$1', [u.id]);
  return { id: u.id, email: e, senha, nova, semSenha: u.senha_definida === false, u };
}

// reembolso ou chargeback: tira o que aquele produto liberou
async function revogar(email, produto) {
  const [u] = await db.q('SELECT * FROM usuarios WHERE email=$1', [norm(email)]);
  if (!u || ehAdmin(u)) return 'sem conta';
  if (produto === 'base') { await db.q("UPDATE usuarios SET status='bloqueado' WHERE id=$1", [u.id]); return 'acesso suspenso'; }
  if (produto === 'completo') { await db.q("UPDATE usuarios SET plano='basico' WHERE id=$1", [u.id]); return 'voltou ao básico'; }
  if (produto === 'combo') { await db.q("UPDATE usuarios SET plano='basico', cardapio=false WHERE id=$1", [u.id]); return 'voltou ao básico, sem cardápio'; }
  if (produto === 'cardapio') { await db.q('UPDATE usuarios SET cardapio=false WHERE id=$1', [u.id]); return 'cardápio removido'; }
  if (produto === 'manual') { await db.q('UPDATE usuarios SET manual=false WHERE id=$1', [u.id]); return 'manual removido'; }
  if (produto === 'pacote') { await db.q("UPDATE usuarios SET plano='basico', cardapio=false, manual=false WHERE id=$1", [u.id]); return 'pacote removido'; }
  return 'nada a fazer';
}

async function gerarLinkAcesso(u, base, dias = 7, reaproveitar = false) {
  const t = novoAcesso(), expira = new Date(Date.now() + dias * 864e5);
  if (reaproveitar) {
    // mantém o link que ainda vale por mais de 1 dia, para um e-mail novo não invalidar o anterior
    const [r] = await db.q(`UPDATE usuarios SET
        acesso_token = CASE WHEN acesso_token IS NOT NULL AND acesso_expira > NOW() + INTERVAL '1 day' THEN acesso_token ELSE $1 END,
        acesso_expira = CASE WHEN acesso_token IS NOT NULL AND acesso_expira > NOW() + INTERVAL '1 day' THEN acesso_expira ELSE $2 END
      WHERE id=$3 RETURNING acesso_token`, [t, expira, u.id]);
    return `${base}/acesso/${r.acesso_token}`;
  }
  await db.q('UPDATE usuarios SET acesso_token=$1, acesso_expira=$2 WHERE id=$3', [t, expira, u.id]);
  return `${base}/acesso/${t}`;
}

// e-mail (opcional): Resend. Sem chave, o sistema funciona e o cliente usa o "Primeiro acesso".
async function enviarEmail(para, assunto, html) {
  if (!CFG.email.chave || !CFG.email.de) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${CFG.email.chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: CFG.email.de, to: [para], subject: assunto, html }),
    });
    if (!r.ok) console.error('[email]', r.status, await r.text().catch(() => ''));
    return r.ok;
  } catch (e) { console.error('[email]', e.message); return false; }
}
const emailBase = (titulo, texto, botao, link) => `<div style="font-family:Arial,sans-serif;background:#F1F8F4;padding:28px"><div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:32px;border:1px solid #DCEBE2">
  <h1 style="margin:0 0 12px;font-size:22px;color:#0E3A26">${titulo}</h1><p style="font-size:15px;line-height:1.6;color:#33443B">${texto}</p>
  <p style="margin:26px 0"><a href="${link}" style="background:#1E6B45;color:#fff;padding:14px 26px;border-radius:40px;text-decoration:none;font-weight:bold;display:inline-block">${botao}</a></p>
  <p style="font-size:12px;color:#6B7D73">Se o botão não abrir, copie este endereço: ${link}</p></div></div>`;
async function emailBoasVindas(u, base, produtos) {
  const link = await gerarLinkAcesso(u, base, 7, true);
  const nomes = produtos.map((p) => (PRODUTOS[p] || {}).nome).filter(Boolean).join(', ');
  return enviarEmail(u.email, 'Seu acesso ao Candian Pro chegou', emailBase('Bem-vindo ao Candian Pro', `Sua compra (${nomes}) foi confirmada. Toque no botão para criar sua senha e entrar. O link vale por 7 dias.`, 'Criar minha senha', link));
}
async function emailLiberado(u, base, produtos) {
  const nomes = produtos.map((p) => (PRODUTOS[p] || {}).nome).filter(Boolean).join(', ');
  return enviarEmail(u.email, 'Novas funções liberadas no Candian Pro', emailBase('Funções liberadas', `Sua compra (${nomes}) foi confirmada e já está liberada na sua conta. É só entrar com o seu e-mail e senha.`, 'Abrir o Candian Pro', base));
}

// ---------- primeiro acesso e nova senha ----------
app.post('/api/acesso/solicitar', wrap(async (req, res) => {
  const e = norm((req.body || {}).email);
  if (!e) return res.status(400).json({ erro: 'Digite o e-mail usado na compra' });
  let [u] = await db.q('SELECT * FROM usuarios WHERE email=$1', [e]);
  // primeira vez do dono do sistema (ADMIN_EMAIL): a conta de admin nasce aqui, com tudo liberado
  if (!u && CFG.adminEmail && e === CFG.adminEmail) {
    [u] = await db.q("INSERT INTO usuarios (email, senha_hash, nome, plano, cardapio, senha_definida) VALUES ($1,$2,'Admin','completo',true,false) RETURNING *", [e, await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10)]);
  }
  if (!u) return res.json({ ok: false, motivo: 'sem_compra' });
  if (u.status === 'bloqueado' && !ehAdmin(u)) return res.json({ ok: false, motivo: 'bloqueado' });
  if (CFG.adminEmail && norm(u.email) === CFG.adminEmail && u.senha_definida === false) {
    const link = await gerarLinkAcesso(u, urlBase(req), 1);
    return res.json({ ok: true, token: link.split('/acesso/')[1] });
  }
  const base = urlBase(req);
  if (CFG.email.chave && CFG.email.de) {
    const link = await gerarLinkAcesso(u, base, 2);
    const ok = await enviarEmail(u.email, u.senha_definida === false ? 'Crie sua senha do Candian Pro' : 'Nova senha do Candian Pro',
      emailBase(u.senha_definida === false ? 'Crie sua senha' : 'Crie uma nova senha', 'Toque no botão para criar sua senha. O link vale por 2 dias. Se não foi você que pediu, ignore este e-mail.', 'Criar senha', link));
    return res.json({ ok, enviado: ok, motivo: ok ? undefined : 'falha_email' });
  }
  // sem serviço de e-mail: libera a criação da senha só enquanto a conta ainda não tem senha
  if (u.senha_definida === false) {
    // confirmação extra: os 4 últimos dígitos do celular informado na compra
    const fone = String(u.telefone || '').replace(/\D/g, '');
    if (fone.length >= 4) {
      const f4 = String((req.body || {}).fone4 || '').replace(/\D/g, '');
      if (!f4) return res.json({ ok: false, motivo: 'confirmar_fone' });
      if (f4 !== fone.slice(-4)) return res.json({ ok: false, motivo: 'fone_errado' });
    }
    const link = await gerarLinkAcesso(u, base, 1);
    return res.json({ ok: true, token: link.split('/acesso/')[1] });
  }
  res.json({ ok: false, motivo: 'ja_ativado' });
}));
async function porAcesso(t) {
  if (!t || String(t).length < 16) return null;
  const [u] = await db.q('SELECT * FROM usuarios WHERE acesso_token=$1', [String(t)]);
  if (!u || !u.acesso_expira || new Date(u.acesso_expira) < new Date()) return null;
  return u;
}
app.get('/api/acesso/:token', wrap(async (req, res) => {
  const u = await porAcesso(req.params.token);
  if (!u) return res.status(404).json({ erro: 'Este link expirou ou já foi usado. Peça um novo em "Primeiro acesso".' });
  res.json({ email: u.email, nome: u.nome, novo: u.senha_definida === false });
}));
app.post('/api/acesso/:token', wrap(async (req, res) => {
  const u = await porAcesso(req.params.token);
  if (!u) return res.status(404).json({ erro: 'Este link expirou ou já foi usado. Peça um novo em "Primeiro acesso".' });
  const senha = String((req.body || {}).senha || '');
  if (senha.length < 6) return res.status(400).json({ erro: 'A senha precisa ter pelo menos 6 caracteres' });
  const nome = String((req.body || {}).nome || '').trim().slice(0, 80);
  await db.q('UPDATE usuarios SET senha_hash=$1, senha_definida=true, acesso_token=NULL, acesso_expira=NULL, nome=$2 WHERE id=$3', [await bcrypt.hash(senha, 10), nome || u.nome || '', u.id]);
  const [nu] = await db.q('SELECT * FROM usuarios WHERE id=$1', [u.id]);
  setCookie(res, nu);
  res.json(publico(nu));
}));

// ---------- Kiwify ----------
// Kiwify > Apps > Webhooks: URL https://SEU-DOMINIO/api/webhook/kiwify, eventos "Compra aprovada", "Reembolso" e "Chargeback".
// A Kiwify assina o corpo com HMAC-SHA1 usando o token do webhook e manda em ?signature=
function assinaturaOk(raw, assinatura) {
  if (!CFG.kiwify.token) return false;
  const esperado = crypto.createHmac('sha1', CFG.kiwify.token).update(raw).digest('hex');
  const a = Buffer.from(String(assinatura || ''), 'utf8'), b = Buffer.from(esperado, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const pega = (o, ...caminhos) => { for (const c of caminhos) { const v = c.split('.').reduce((x, k) => (x && x[k] !== undefined ? x[k] : undefined), o); if (v !== undefined && v !== null && v !== '') return v; } return ''; };
function produtoPeloNome(nomeBruto) {
  const nome = String(nomeBruto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!nome) return '';
  if (/pacote|ouro/.test(nome)) return 'pacote';
  if (/manual/.test(nome)) return 'manual';
  if (/combo|tudo|completo \+ cardapio|completo e cardapio/.test(nome)) return 'combo';
  if (/cardapio/.test(nome)) return 'cardapio';
  if (/completo|upgrade|premium/.test(nome)) return 'completo';
  return 'base';
}
function produtosDaVenda(d) {
  const mapa = CFG.kiwify.produtos;
  const txt = JSON.stringify(d);
  if (Object.keys(mapa).length) {
    // vale o produto principal e os order bumps que vierem no mesmo aviso
    const achados = [...new Set(Object.entries(mapa).filter(([id]) => txt.includes(id)).map(([, p]) => p).filter((p) => PRODUTOS[p]))];
    if (achados.length) return achados;
    // produto novo que ainda não está no mapa (ex.: manual, pacote): reconhece pelo nome, menos como "básico"
    const p = produtoPeloNome(pega(d, 'Product.product_name', 'product.name', 'product_name'));
    return p && p !== 'base' ? [p] : [];
  }
  // sem KIWIFY_PRODUTOS: reconhece pelo nome do produto
  const p = produtoPeloNome(pega(d, 'Product.product_name', 'product.name', 'product_name'));
  return p ? [p] : [];
}
async function webhookKiwify(req, res) {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ''));
  if (!assinaturaOk(raw, req.query.signature)) return res.status(401).json({ erro: 'assinatura inválida' });
  let d; try { d = JSON.parse(raw.toString('utf8')); } catch { return res.status(400).json({ erro: 'json inválido' }); }
  try { await painel.registrar(d); } catch (e) { console.error('[painel] venda', e.message); }
  const evento = String(d.webhook_event_type || d.order_status || '');
  const pedido = String(d.order_id || d.subscription_id || '');
  const email = norm(pega(d, 'Customer.email', 'customer.email', 'email'));
  const nome = String(pega(d, 'Customer.full_name', 'Customer.first_name', 'customer.name', 'name')).slice(0, 80);
  const telefone = String(pega(d, 'Customer.mobile', 'customer.mobile', 'customer.phone')).slice(0, 30);
  const produtos = produtosDaVenda(d);
  const registra = (resultado) => db.q('INSERT INTO compras (order_id, evento, email, produtos, resultado, payload) VALUES ($1,$2,$3,$4,$5,$6)', [pedido, evento, email, produtos.join(','), resultado, JSON.stringify(d)]);
  if (pedido) {
    const [ja] = await db.q("SELECT id FROM compras WHERE order_id=$1 AND evento=$2 AND resultado NOT LIKE 'erro%'", [pedido, evento]);
    if (ja) return res.json({ ok: true, repetido: true });
  }
  const aprovado = evento === 'order_approved' || (!d.webhook_event_type && d.order_status === 'paid');
  const estorno = ['order_refunded', 'chargeback'].includes(evento) || ['refunded', 'chargedback'].includes(d.order_status);
  if (!email || !produtos.length || (!aprovado && !estorno)) { await registra(!email ? 'ignorado: sem e-mail' : !produtos.length ? 'ignorado: produto não reconhecido' : 'ignorado: evento ' + evento); return res.json({ ok: true, ignorado: true }); }
  const base = CFG.appUrl || `https://${req.get('host')}`;
  if (aprovado) {
    let r;
    for (const p of produtos) r = await criarOuLiberar(email, nome, p, null, { telefone });
    // um e-mail por compra: os avisos dos order bumps chegam junto com o do produto principal
    const [recente] = await db.q("SELECT id FROM compras WHERE email=$1 AND resultado LIKE '%e-mail enviado%' AND criado_em > NOW() - INTERVAL '15 minutes'", [email]);
    const mandou = recente ? false : r.semSenha ? await emailBoasVindas(r.u, base, produtos) : await emailLiberado(r.u, base, produtos);
    await registra(`liberado: ${produtos.join(' + ')}${r.nova ? ' (conta nova)' : ''}${mandou ? ', e-mail enviado' : ''}`);
    return res.json({ ok: true });
  }
  const feitos = [];
  for (const p of produtos) feitos.push(await revogar(email, p));
  await registra('estorno: ' + feitos.join(', '));
  res.json({ ok: true });
}

// ---------- admin ----------
app.get('/api/admin/usuarios', auth, soAdmin, wrap(async (req, res) => {
  const us = await db.q('SELECT id, email, nome, plano, cardapio, manual, criado_em, perfil, status, senha_definida, telefone, painel FROM usuarios ORDER BY id DESC');
  res.json(us.map(({ perfil, ...u }) => ({ ...u, empresa: (perfil && perfil.empresa) || '', onboarding: (perfil && perfil.onboarding) || null })));
}));
app.get('/api/admin/compras', auth, soAdmin, wrap(async (req, res) => {
  res.json(await db.q('SELECT id, order_id, evento, email, produtos, resultado, criado_em FROM compras ORDER BY id DESC LIMIT 200'));
}));
app.get('/api/admin/info', auth, soAdmin, (req, res) => res.json({
  webhook: `${urlBase(req)}/api/webhook/kiwify`, kiwifyToken: !!CFG.kiwify.token, produtos: CFG.kiwify.produtos,
  email: !!(CFG.email.chave && CFG.email.de), appUrl: CFG.appUrl, suporte: CFG.suporte, checkout: CFG.checkout,
}));

// base de contatos em CSV (abre no Excel / Google Planilhas)
app.get('/api/admin/base.csv', auth, soAdmin, wrap(async (req, res) => {
  const us = await db.q('SELECT email, nome, plano, cardapio, criado_em, perfil, status, telefone FROM usuarios ORDER BY id');
  const col = ['nome', 'email', 'whatsapp', 'instagram', 'empresa', 'cargo', 'servicos', 'cidade', 'uf', 'equipe', 'faturamento', 'dificuldade', 'detalhe', 'plano', 'cardapio', 'situacao', 'consentimento', 'consentimento_em', 'cadastro_em'];
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const linhas = us.map((u) => { const p = u.perfil || {}, b = p.onboarding || {}; return [u.nome, u.email, b.whatsapp || u.telefone, b.instagram, p.empresa, b.cargo, (b.servicos || []).join(' | '), b.cidade, b.uf, b.equipe, b.faturamento, b.dificuldade, b.detalhe, u.plano, u.cardapio ? 'sim' : 'não', u.status || 'ativo', b.consentimento ? 'sim' : 'não', b.consentimentoEm, u.criado_em && new Date(u.criado_em).toISOString()].map(q).join(';'); });
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="candian-pro-base.csv"');
  res.send('﻿' + col.join(';') + '\n' + linhas.join('\n'));
}));

app.put('/api/admin/usuarios/:id', auth, soAdmin, wrap(async (req, res) => {
  const { plano, cardapio, status, painel: pn, manual } = req.body || {};
  if (plano && !['basico', 'completo'].includes(plano)) return res.status(400).json({ erro: 'Plano inválido' });
  if (status && !['ativo', 'bloqueado'].includes(status)) return res.status(400).json({ erro: 'Situação inválida' });
  if (plano) await db.q('UPDATE usuarios SET plano=$1 WHERE id=$2', [plano, +req.params.id]);
  if (cardapio !== undefined) await db.q('UPDATE usuarios SET cardapio=$1 WHERE id=$2', [!!cardapio, +req.params.id]);
  if (manual !== undefined) await db.q('UPDATE usuarios SET manual=$1 WHERE id=$2', [!!manual, +req.params.id]);
  if (status) await db.q('UPDATE usuarios SET status=$1 WHERE id=$2', [status, +req.params.id]);
  if (pn !== undefined) await db.q('UPDATE usuarios SET painel=$1 WHERE id=$2', [!!pn, +req.params.id]);
  res.json({ ok: true });
}));

// link para o cliente criar ou trocar a senha (mande pelo WhatsApp)
app.post('/api/admin/usuarios/:id/link', auth, soAdmin, wrap(async (req, res) => {
  const [u] = await db.q('SELECT * FROM usuarios WHERE id=$1', [+req.params.id]);
  if (!u) return res.status(404).json({ erro: 'Conta não encontrada' });
  res.json({ link: await gerarLinkAcesso(u, urlBase(req), 7), email: u.email, telefone: u.telefone || '' });
}));

app.post('/api/admin/usuarios', auth, soAdmin, wrap(async (req, res) => {
  const { email, nome, produto } = req.body || {};
  try {
    const r = await criarOuLiberar(email, nome, produto || 'base', null);
    const link = r.semSenha ? await gerarLinkAcesso(r.u, urlBase(req), 7) : null;
    res.json({ id: r.id, email: r.email, nova: r.nova, link });
  } catch (e) { res.status(400).json({ erro: 'Informe e-mail e produto válidos' }); }
}));

// Webhook genérico (Zapier, Make ou outra plataforma).
// Envie: header "x-webhook-secret: <WEBHOOK_SECRET>", corpo {email, nome, produto: base|completo|combo|cardapio, evento?: "estorno"}
app.post('/api/webhook/pagamento', wrap(async (req, res) => {
  if (!CFG.webhookSecret || req.get('x-webhook-secret') !== CFG.webhookSecret) return res.status(401).json({ erro: 'não autorizado' });
  const { email, nome, produto, evento } = req.body || {};
  if (!PRODUTOS[produto]) return res.status(400).json({ erro: 'produto inválido' });
  if (evento === 'estorno') return res.json({ ok: true, resultado: await revogar(email, produto) });
  try {
    const r = await criarOuLiberar(email, nome, produto);
    const base = urlBase(req);
    if (r.semSenha) await emailBoasVindas(r.u, base, [produto]); else await emailLiberado(r.u, base, [produto]);
    res.json({ ok: true, nova: r.nova });
  } catch { res.status(400).json({ erro: 'dados inválidos' }); }
}));

// ---------- painel financeiro ----------
const painel = require('./painel')({ app, db, auth, ehAdmin, wrap, produtosDaVenda, PRODUTOS });

// ---------- pré-lançamento do curso (lista de espera) ----------
const curso = require('./curso')({ app, db, auth, soAdmin, wrap });
// ---------- pré-checkout da página de vendas ----------
const preCheckout = require('./checkout')({ app, db, auth, soAdmin, wrap });

app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
db.init().then(() => painel.init()).then(() => curso.init()).then(() => preCheckout.init()).then(() => app.listen(PORT, '0.0.0.0', () => console.log(`[Candian Pro] rodando na porta ${PORT}`)));
