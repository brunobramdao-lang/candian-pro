// Regras de cálculo do Candian Pro (extraídas da planilha original).
const Calc = (() => {
  const UNIDADES = {
    m2: { rotulo: 'Área (m²)', sufixo: 'm²' },
    m3: { rotulo: 'Volume (m³)', sufixo: 'm³' },
    unidade: { rotulo: 'Quantidade (unidades)', sufixo: 'un.' },
    valor_venal: { rotulo: 'Valor venal do imóvel (R$)', sufixo: 'R$' },
    diaria: { rotulo: 'Diárias', sufixo: 'diária(s)' },
    manual: { rotulo: 'Preço definido manualmente', sufixo: '' },
  };

  function faixa(cat, cod, qtd) {
    const fs = (cat.faixas && cat.faixas[String(cod)]) || [];
    if (!fs.length) return null;
    const q = +qtd || 0;
    const ok = fs.find((f) => q >= f.inf && q <= f.sup);
    if (ok) return ok;
    if (q < fs[0].inf) return fs[0];
    return fs[fs.length - 1];
  }

  function porFaixa(tab, valor) {
    if (!tab || !tab.length) return 0;
    const v = +valor || 0;
    const f = tab.find((x) => v >= x.inf && v <= x.sup) || (v < tab[0].inf ? tab[0] : tab[tab.length - 1]);
    return f.valor;
  }

  function descricao(texto, prazo, qtd, unidade) {
    let t = texto || '';
    const q = +qtd || 0;
    if (q && (unidade === 'm2' || unidade === 'm3')) t = t.replace(/\{area\}/g, q.toLocaleString('pt-BR') + (unidade === 'm2' ? ' m²' : ' m³'));
    else t = t.replace(/,? com (?:uma )?área de \{area\}/g, "");
    t = q ? t.replace(/\{qtd\}/g, q.toLocaleString('pt-BR')) : t.replace(/ com \{qtd\} unidades/g, '');
    if (prazo) t = t.replace(/\{prazo\}/g, prazo);
    else t = t.replace(/\s*Tempo de entrega estimado de \{prazo\} dias[^.]*\./g, '');
    return t.replace(/\{prazo\}/g, '').trim();
  }

  // Taxas sugeridas (versão completa): emolumentos de cartório e taxas de prefeitura
  function taxasSugeridas(cat, serv, qtd) {
    const out = [];
    if (!cat.emolumentos) return out;
    const vv = serv.unidade === 'valor_venal' ? +qtd || 0 : 0;
    if (serv.area === 'CRI') {
      if (vv) out.push({ descricao: 'Emolumentos do Registro de Imóveis (tabela)', valor: porFaixa(cat.emolumentos.cri.faixas, vv) });
      const at = (cat.emolumentos.cri.atos || []).filter((a) => /prenota|arquivamento/i.test(a.ato));
      at.forEach((a) => out.push({ descricao: a.ato, valor: a.valor }));
    } else if (serv.area === 'CN') {
      if (vv) out.push({ descricao: 'Emolumentos do Cartório de Notas (tabela)', valor: porFaixa(cat.emolumentos.cn.faixas, vv) });
    } else if (serv.area === 'Prefeitura' && cat.prefeitura && cat.prefeitura[String(serv.cod)]) {
      const p = cat.prefeitura[String(serv.cod)];
      if (p.valor) out.push({ descricao: p.por === 'lote' ? 'Taxa da prefeitura (por lote)' : 'Taxa da prefeitura', valor: p.valor });
    }
    return out;
  }

  // ajuste regional: percentual aplicado sobre a tabela (arredonda para dezena)
  const ajusta = (cat, v) => { const a = +(cat && cat.ajuste) || 0; return a ? Math.round((+v || 0) * (1 + a / 100) / 10) * 10 : +v || 0; };

  function novoItem(cat, serv, qtd) {
    const f = faixa(cat, serv.cod, qtd);
    const item = {
      cod: serv.cod, nome: serv.nome, area: serv.area, unidade: serv.unidade,
      qtd: +qtd || 0, preco: f ? ajusta(cat, f.preco) : 0, prazo: f ? f.prazo : 0, hto: f ? f.hto : 0,
      descricao: serv.descricao || '',
    };
    if (cat.custo_hora !== undefined) {
      item.custos = [{ descricao: 'Custo interno de execução (horas técnicas × R$/hora)', valor: cat.custo_hora, qtd: item.hto, tipo: 'interno', auto: true }];
      item.taxas = taxasSugeridas(cat, serv, qtd);
    }
    return item;
  }

  function recalcularItem(cat, item) {
    const f = faixa(cat, item.cod, item.qtd);
    if (f) { item.preco = ajusta(cat, f.preco); item.prazo = f.prazo; item.hto = f.hto; }
    if (item.custos) {
      const a = item.custos.find((c) => c.auto);
      if (a) { a.valor = cat.custo_hora; a.qtd = item.hto; }
      const serv = cat.servicos.find((s) => s.cod === item.cod);
      if (serv) item.taxas = taxasSugeridas(cat, serv, item.qtd);
    }
    return item;
  }

  const soma = (arr, fn) => (arr || []).reduce((t, x) => t + (+fn(x) || 0), 0);

  function custoItem(item, taxasCliente) {
    const c = soma(item.custos, (x) => (+x.valor || 0) * (x.qtd === '' || x.qtd === undefined ? 1 : +x.qtd));
    const t = taxasCliente ? 0 : soma(item.taxas, (x) => x.valor);
    return c + t;
  }

  function resumo(orc, cat) {
    const itens = orc.itens || [];
    const total = soma(itens, (i) => i.preco);
    const taxas = soma(itens, (i) => soma(i.taxas, (x) => x.valor));
    const custos = soma(itens, (i) => custoItem(i, orc.taxasCliente));
    const pg = orc.pagamento || {};
    const r = { total, taxas, custos };
    r.boletoParcelas = +pg.boleto || 1;
    r.boletoValor = total / r.boletoParcelas;
    r.desconto = +pg.desconto || 0;
    r.aVista = total * (1 - r.desconto / 100);
    if (pg.cartao && pg.cartao.parcelas && cat && cat.juros) {
      const n = +pg.cartao.parcelas;
      const j = cat.juros.find((x) => x.parcelas === n) || { taxa_cliente: 0, taxa_empresa: 0 };
      if (pg.cartao.modo === 'cliente') {
        r.cartaoTotal = total * (1 + j.taxa_cliente);
        r.cartaoLiquido = total;
        r.custoCartao = 0;
      } else {
        r.cartaoTotal = total;
        r.cartaoLiquido = total * (1 - j.taxa_empresa);
        r.custoCartao = total - r.cartaoLiquido;
      }
      r.cartaoParcelas = n;
      r.cartaoParcela = r.cartaoTotal / n;
    }
    r.margem = total - custos - (r.custoCartao || 0);
    r.margemPct = total ? r.margem / total : 0;
    // lucro se o cliente escolher o desconto à vista (alerta de desconto perigoso)
    r.margemAVista = r.aVista - custos;
    r.margemAVistaPct = r.aVista ? r.margemAVista / r.aVista : 0;
    return r;
  }

  return { UNIDADES, ajusta, taxasSugeridas, faixa, novoItem, recalcularItem, custoItem, resumo, descricao, soma };
})();
window.Calc = Calc;
