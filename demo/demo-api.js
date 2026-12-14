// Modo demonstração: simula o servidor dentro do navegador (sem login, sem banco).
// Usado só na versão de apresentação. O sistema real usa server.js.
(function () {
  const CAT0 = window.CATALOGO_DEMO;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const MID = window.DEMO_MIDIA || {};
  const PERFIL = { empresa: 'Candian Imóveis', responsavel: 'Rafael Candian', telefone: '(32) 3531-1926', email: 'contato@candianimoveis.com.br', site: 'candianimoveis.com.br', cidade: 'Ubá', endereco: 'Rua do Rosário, 55, loja 2, Centro, Ubá-MG', documento: 'CNPJ [CNPJ DA CANDIAN]', validade: 15, cor: '#1E6B45', logo: MID.logo || '', fotos: MID.fotos || [], modelo: 'moderno',
    sobre: 'A Candian Imóveis regulariza imóveis em Ubá, Juiz de Fora e região há 14 anos. Topografia, engenharia, regularização, compra e venda e execução de obras no mesmo lugar, com acompanhamento até o documento final no cartório.',
    destaques: [{ n: '14 anos', t: 'em campo' }, { n: '+4.000', t: 'imóveis regularizados' }, { n: '+67 mil', t: 'clientes atendidos' }],
    diferenciais: ['Topografia, engenharia e regularização na mesma empresa, sem você precisar correr atrás de vários profissionais.', 'Acompanhamos o processo na prefeitura e no cartório até o documento final.', 'Equipe própria com drone e equipamentos de topografia de precisão.', 'Você recebe notícias de cada etapa.'],
    vendedores: [{ nome: 'Rafael Candian', telefone: '(32) 3531-1926' }], entrada: 30, pix: { chave: 'contato@candianimoveis.com.br', nome: 'Candian Imoveis', cidade: 'Uba' } };
  const atras = (dias, horas = 0) => new Date(Date.now() - dias * 864e5 - horas * 36e5).toISOString();
  let st;
  function novoEstado() {
    st = { plano: 'basico', cardapio: false, perfil: clone(PERFIL), cat: clone(CAT0), orcs: [], seq: 0 };
    const exemplo = (cliente, tel, desc, itens, boleto, desconto, acomp, trat = 'ao senhor', caso = '') => {
      const it = itens.map(([cod, qtd]) => window.Calc.novoItem(st.cat, st.cat.servicos.find((s) => s.cod === cod), qtd));
      const dados = { cliente: { tratamento: trat, nome: cliente, telefone: tel, local: 'Centro', cidade: 'Ubá', descricao: desc }, itens: it, pagamento: { boleto, desconto }, taxasCliente: true, vendedor: PERFIL.vendedores[0] };
      const o = salvarNovo(dados);
      o.acomp = acomp || {};
      if (acomp && acomp.status && acomp.status !== 'rascunho') o.token = 'demo' + o.id;
      return o;
    };
    exemplo('Carlos Souza', '(32) 98888-1111', 'Usucapião de terreno', [[1, 600], [6, 600]], 3, 5,
      { status: 'perdido', motivo: 'Achou caro', enviadoEm: atras(20), ultimoEnvio: atras(20), vistos: [atras(19)] });
    exemplo('Ana Lima', '(32) 98888-2222', 'Retificação de área', [[1, 1200], [7, 1200], [85, 1200]], 4, 3,
      { status: 'negociando', enviadoEm: atras(1), ultimoEnvio: atras(1), vistos: [atras(0, 20), atras(0, 3)] }, 'à senhora');
    exemplo('João Pereira', '(32) 98888-3333', 'Regularização de casa: habite-se e averbação', [[24, 180], [93, 180], [32, 180], [44, 320000]], 5, 5,
      { status: 'visto', enviadoEm: atras(5), ultimoEnvio: atras(5), vistos: [atras(4, 6), atras(2, 3)] });
    exemplo('Marta Oliveira', '(32) 98888-4444', 'Desmembramento de terreno', [[1, 900], [15, 900], [86, 900], [41, 180000]], 4, 3,
      { status: 'fechado', enviadoEm: atras(6), ultimoEnvio: atras(6), vistos: [atras(5), atras(2)], aceite: { nome: 'Marta Oliveira', em: atras(1, 4) }, fechadoEm: atras(1, 4) }, 'à senhora');
  }
  function salvarNovo(dados) {
    st.seq++;
    const d = new Date();
    const numero = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(100 + st.seq)}`;
    dados.numero = numero;
    const o = { id: st.seq, numero, cliente: (dados.cliente && dados.cliente.nome) || '', total: window.Calc.resumo(dados, st.cat).total, dados: clone(dados), criado_em: d.toISOString(), atualizado_em: d.toISOString(), token: null, acomp: {} };
    st.orcs.unshift(o);
    return o;
  }
  const completo = () => st.plano === 'completo';
  const erro = (m, upgrade) => { const e = new Error(m); e.upgrade = upgrade; throw e; };
  const me = () => ({ id: 1, email: 'demo@exemplo.com', nome: 'Rafael', plano: st.plano, cardapio: st.cardapio, admin: false, perfil: st.perfil, limiteBasico: 15, checkout: {}, precos: { completo: '47', combo: '67', cardapio: '19' }, appNome: 'Candian Pro' });
  const evento = (o, tipo, extra) => { o.acomp.eventos = [...(o.acomp.eventos || []), { tipo, em: new Date().toISOString(), ...extra }]; };

  function limpa(d) {
    const x = clone(d || {});
    if (!completo()) { (x.itens || []).forEach((i) => { delete i.custos; delete i.taxas; }); if (x.pagamento) delete x.pagamento.cartao; x.taxasCliente = true; }
    return x;
  }
  function publica(o) {
    const p = st.perfil, d = clone(o.dados);
    (d.itens || []).forEach((i) => { delete i.custos; delete i.taxas; delete i.hto; });
    const aceite = o.acomp.aceite || null;
    return {
      numero: o.numero, total: o.total, dados: d, criadoEm: o.criado_em, atualizadoEm: o.atualizado_em,
      empresa: { empresa: p.empresa, logo: p.logo, cor: p.cor, telefone: p.telefone, email: p.email, site: p.site, endereco: p.endereco, cidade: p.cidade, rodape: p.rodape, validade: p.validade, documento: p.documento, sobre: p.sobre, fotos: p.fotos, destaques: p.destaques, diferenciais: p.diferenciais, modelo: p.modelo },
      podeAceitar: completo(), aceite, pix: completo() && aceite && p.pix && p.pix.chave ? { ...p.pix, entrada: +p.entrada || 0 } : null, status: o.acomp.status || 'enviado',
    };
  }

  async function handle(url0, opts = {}) {
    const m = (opts.method || 'GET').toUpperCase();
    const b = opts.body || {};
    const [url, qs] = url0.split('?');
    let r;
    if (url === '/api/config') return { appNome: 'Candian Pro', precos: me().precos, cadastroComCodigo: false };
    if (url === '/api/me') return me();
    if (url === '/api/logout') { novoEstado(); return { ok: true }; }
    if (url === '/api/catalogo' && m === 'GET') {
      if (completo()) return clone(st.cat);
      const { custos, emolumentos, prefeitura, juros, custo_hora, ...resto } = clone(st.cat);
      return resto;
    }
    if ((r = url.match(/^\/api\/catalogo\/servico\/(\d+)$/))) {
      const s = st.cat.servicos.find((x) => x.cod === +r[1]);
      if (b.nome) s.nome = b.nome; if (b.descricao !== undefined) s.descricao = b.descricao; if (b.unidade) s.unidade = b.unidade; if (Array.isArray(b.etapas)) s.etapas = b.etapas;
      if (Array.isArray(b.faixas)) st.cat.faixas[String(s.cod)] = b.faixas;
      return { ok: true };
    }
    if (url === '/api/catalogo/servico') {
      const cod = Math.max(...st.cat.servicos.map((s) => s.cod)) + 1;
      st.cat.servicos.push({ cod, nome: b.nome, area: b.area || 'Outros', segmento: 'Projeto', unidade: b.unidade || 'manual', descricao: '' });
      return { cod };
    }
    if (url === '/api/catalogo/config') {
      if (!completo()) erro('Recurso da versão completa', true);
      Object.assign(st.cat, b); return { ok: true };
    }
    if (url === '/api/catalogo/restaurar') { st.cat = clone(CAT0); return { ok: true }; }
    if (url === '/api/cardapio') { if (!st.cardapio) erro('Cardápio não liberado', true); return { servicos: st.cat.servicos }; }
    if (url === '/api/perfil') { Object.assign(st.perfil, clone(b)); return clone(st.perfil); }
    if (url === '/api/onboarding') { st.perfil.onboarding = { ...clone(b), respondidoEm: new Date().toISOString(), consentimentoEm: b.consentimento ? new Date().toISOString() : null }; return clone(st.perfil); }
    if (url === '/api/senha') return { ok: true };
    if (url === '/api/tutoriais') return [];
    if (url === '/api/clientes') {
      const mapa = new Map();
      st.orcs.forEach((o) => {
        const c = o.dados.cliente || {}; if (!c.nome) return;
        const k = c.nome.toLowerCase() + '|' + String(c.telefone || '').replace(/\D/g, '');
        const x = mapa.get(k) || { nome: c.nome, telefone: c.telefone || '', cidade: c.cidade || '', tratamento: c.tratamento || '', documento: c.documento || '', endereco: c.endereco || '', orcamentos: [], total: 0, fechado: 0 };
        x.orcamentos.push({ id: o.id, numero: o.numero, total: o.total, status: o.acomp.status || 'rascunho', em: o.atualizado_em });
        x.total += o.total; if (o.acomp.status === 'fechado') x.fechado += o.total;
        mapa.set(k, x);
      });
      return [...mapa.values()];
    }
    if (url === '/api/orcamentos' && m === 'GET') return st.orcs.map(({ dados, ...o }) => ({ ...clone(o), telefone: (dados.cliente || {}).telefone || '', descricao: (dados.cliente || {}).descricao || '' }));
    if (url === '/api/orcamentos' && m === 'POST') {
      if (!completo() && st.orcs.length >= 15) erro('A versão básica guarda até 15 orçamentos. Exclua um antigo ou desbloqueie o histórico ilimitado.', true);
      const o = salvarNovo(limpa(b.dados)); o.total = +b.total || o.total; return { id: o.id, numero: o.numero };
    }
    if ((r = url.match(/^\/api\/orcamentos\/(\d+)\/(link|enviado|status)$/))) {
      const o = st.orcs.find((x) => x.id === +r[1]); if (!o) erro('Orçamento não encontrado');
      if (r[2] === 'link') { o.token = o.token || 'demo' + o.id + Math.random().toString(36).slice(2, 7); return { token: o.token, caminho: '/p/' + o.token }; }
      if (r[2] === 'enviado') {
        if (!o.acomp.status || o.acomp.status === 'rascunho') o.acomp.status = 'enviado';
        if (b.canal === 'retorno') o.acomp.ultimoRetorno = new Date().toISOString();
        else { o.acomp.enviadoEm = o.acomp.enviadoEm || new Date().toISOString(); o.acomp.ultimoEnvio = new Date().toISOString(); }
        evento(o, 'envio', { canal: b.canal }); return clone(o.acomp);
      }
      if (!completo()) erro('Recurso da versão completa', true);
      o.acomp.status = b.status; o.acomp.motivo = b.status === 'perdido' ? b.motivo : undefined;
      if (b.status === 'fechado') o.acomp.fechadoEm = o.acomp.fechadoEm || new Date().toISOString();
      return clone(o.acomp);
    }
    if ((r = url.match(/^\/api\/orcamentos\/(\d+)$/))) {
      const i = st.orcs.findIndex((o) => o.id === +r[1]);
      if (i < 0) erro('Orçamento não encontrado');
      if (m === 'GET') return clone(st.orcs[i]);
      if (m === 'DELETE') { st.orcs.splice(i, 1); return { ok: true }; }
      if (m === 'PUT') { const o = st.orcs[i]; o.dados = limpa(b.dados); o.dados.numero = o.numero; o.total = +b.total || 0; o.cliente = (o.dados.cliente && o.dados.cliente.nome) || ''; o.atualizado_em = new Date().toISOString(); return { id: o.id, numero: o.numero }; }
    }
    if ((r = url.match(/^\/api\/publico\/([\w-]+)(\/aceite)?$/))) {
      const o = st.orcs.find((x) => x.token === r[1]); if (!o) erro('Proposta não encontrada');
      if (r[2]) {
        if (!completo()) erro('Aceite online indisponível para esta proposta. Fale com a empresa.');
        const nome = String(b.nome || '').trim(); if (nome.length < 3) erro('Digite seu nome completo para aceitar');
        if (!o.acomp.aceite) { o.acomp.aceite = { nome, em: new Date().toISOString() }; o.acomp.status = 'fechado'; o.acomp.fechadoEm = o.acomp.aceite.em; }
        return publica(o);
      }
      if (!/previa/.test(qs || '')) { o.acomp.vistos = [...(o.acomp.vistos || []), new Date().toISOString()]; if (!o.acomp.status || ['rascunho', 'enviado'].includes(o.acomp.status)) o.acomp.status = 'visto'; }
      return publica(o);
    }
    erro('Indisponível na demonstração');
  }

  async function mudar(plano, cardapio) {
    st.plano = plano; st.cardapio = cardapio;
    window.S.me = me(); window.S.cat = null;
    await window.render();
  }

  window.DemoAPI = {
    handle,
    barra() {
      const at = st.plano === 'completo' ? (st.cardapio ? 'combo' : 'completo') : 'basico';
      const bt = (k, t) => `<button class="${at === k ? 'on' : ''}" onclick="DemoAPI.ver('${k}')">${t}</button>`;
      return `<div class="demobar"><span>Demonstração · ver como:</span>${bt('basico', 'Básico R$ 47')}${bt('completo', 'Completo')}${bt('combo', 'Completo + Cardápio')}<button onclick="location.hash='#/boasvindas'">Questionário</button></div>`;
    },
    ver(k) { return k === 'basico' ? mudar('basico', false) : k === 'completo' ? mudar('completo', false) : mudar('completo', true); },
    comprar(k) {
      if (k === 'cardapio') return mudar(st.plano, true).then(() => window.toast('Cardápio liberado (simulação)'));
      if (k === 'combo') return mudar('completo', true).then(() => window.toast('Completo + Cardápio liberado (simulação)'));
      return mudar('completo', st.cardapio).then(() => window.toast('Sistema completo liberado (simulação)'));
    },
  };
  novoEstado();
})();
