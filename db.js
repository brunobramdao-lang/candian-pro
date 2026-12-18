// Banco de dados: PostgreSQL (Railway, Neon ou outro) via DATABASE_URL.
// Sem DATABASE_URL, usa um banco em memória (só para testes: os dados somem ao reiniciar).
const { Pool } = require('pg');

let pool;
if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // rede interna do Railway e banco local não usam SSL; bancos externos (Neon etc.) usam
    ssl: process.env.PGSSL === 'disable' || /railway\.internal|localhost|127\.0\.0\.1|sslmode=disable/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
  });
} else {
  console.warn('[Candian Pro] DATABASE_URL não definido: usando banco EM MEMÓRIA (apenas para teste).');
  const { newDb } = require('pg-mem');
  const mem = newDb();
  const { Pool: MemPool } = mem.adapters.createPg();
  pool = new MemPool();
}

async function q(text, params = []) {
  const r = await pool.query(text, params);
  return r.rows;
}

async function init() {
  await q(`CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    senha_hash TEXT NOT NULL,
    nome TEXT,
    plano TEXT NOT NULL DEFAULT 'basico',
    cardapio BOOLEAN NOT NULL DEFAULT false,
    manual BOOLEAN DEFAULT false,
    perfil JSONB,
    catalogo JSONB,
    criado_em TIMESTAMP DEFAULT NOW(),
    status TEXT DEFAULT 'ativo',
    senha_definida BOOLEAN DEFAULT true,
    acesso_token TEXT,
    acesso_expira TIMESTAMP,
    telefone TEXT
  )`);
  await q(`CREATE TABLE IF NOT EXISTS orcamentos (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL,
    numero TEXT NOT NULL,
    cliente TEXT,
    total NUMERIC,
    dados JSONB NOT NULL,
    criado_em TIMESTAMP DEFAULT NOW(),
    atualizado_em TIMESTAMP DEFAULT NOW(),
    token TEXT,
    acomp JSONB
  )`);
  await q(`CREATE TABLE IF NOT EXISTS compras (
    id SERIAL PRIMARY KEY,
    order_id TEXT,
    evento TEXT,
    email TEXT,
    produtos TEXT,
    resultado TEXT,
    payload JSONB,
    criado_em TIMESTAMP DEFAULT NOW()
  )`);
  // bancos criados antes: adiciona as colunas novas (versão 2 e versão 4)
  for (const sql of [
    'ALTER TABLE orcamentos ADD COLUMN IF NOT EXISTS token TEXT',
    'ALTER TABLE orcamentos ADD COLUMN IF NOT EXISTS acomp JSONB',
    "ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ativo'",
    'ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS senha_definida BOOLEAN DEFAULT true',
    'ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS acesso_token TEXT',
    'ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS acesso_expira TIMESTAMP',
    'ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS telefone TEXT',
    'ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS manual BOOLEAN DEFAULT false',
  ]) {
    try { await q(sql); } catch (e) { /* banco em memória já nasce com as colunas */ }
  }
}

module.exports = { q, init };
