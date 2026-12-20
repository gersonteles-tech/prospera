'use strict';
/* Cálculos do Prospera. Sem acesso a tela: roda no navegador e no Node (testes). */

const SEMANAS_POR_MES = 4.33;
const soma = (lista, f) => lista.reduce((t, x) => t + (f ? f(x) : x), 0);
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/* Números gerais do negócio: horas, valor da hora, custos fixos por hora. */
function contexto(s) {
  const horasMes = s.horasSemana * SEMANAS_POR_MES;
  const fixosTotal = soma(s.fixos, f => f.valor);
  const valorHora = horasMes > 0 ? s.salario / horasMes : 0;
  const fixoHora = horasMes > 0 ? fixosTotal / horasMes : 0;
  const ins = {};
  (s.insumos || []).forEach(i => { ins[i.id] = i; });
  return { horasMes, fixosTotal, valorHora, fixoHora, custoHora: valorHora + fixoHora, ins };
}
/* Insumos compartilhados: o pacote custa X e rende N unidades (g, ml, un…). Cada produto consome uma quantidade. */
const custoUnitIns = i => (i && i.qtd > 0 ? (i.preco / i.qtd) * (1 + (i.perda || 0) / 100) : 0);
function custoMat(m, ctx) {
  if (m.insumo) return (m.qtd || 0) * custoUnitIns(ctx.ins && ctx.ins[m.insumo]);
  return m.valor || 0;
}
function usoInsumo(s, id) {
  return (s.produtos || []).map(p => ({ p, qtd: soma((p.materiais || []).filter(m => m.insumo === id), m => m.qtd || 0) })).filter(u => u.qtd > 0);
}

/* Estoque de insumos. Começa do zero: só controla o insumo que teve compra com quantidade informada,
   e só desconta as vendas feitas a partir da primeira dessas compras. */
function movEstoque(s, id, ate) {
  const compras = (s.lancs || []).filter(l => l.tipo === 'despesa' && l.bolso === 'negocio' && l.insumo === id && l.qtdCompra > 0 && (!ate || l.data <= ate))
    .sort((a, b) => a.data.localeCompare(b.data) || (a.criado || 0) - (b.criado || 0));
  if (!compras.length) return null;
  const ini = compras[0].data, ins = (s.insumos || []).find(i => i.id === id);
  if (!ins) return null;
  const cons = usoInsumo(s, id), fator = 1 + (ins.perda || 0) / 100;
  const vendas = (s.lancs || []).filter(l => l.tipo === 'receita' && l.produto && l.data >= ini && (!ate || l.data <= ate));
  const consumo = soma(vendas, l => { const u = cons.find(x => x.p.id === l.produto); return u ? u.qtd * (l.qtd || 1) * fator : 0; });
  return { ini, compras, entradas: soma(compras, l => l.qtdCompra), consumo, fator, cons };
}
function estoque(s, ate) {
  const itens = (s.insumos || []).map(i => {
    const m = movEstoque(s, i.id, ate);
    if (!m) return { ins: i, controlado: false };
    const bruto = m.entradas - m.consumo, saldo = Math.max(0, bruto);
    const ult = m.compras[m.compras.length - 1].qtdCompra;
    const nivel = bruto < -0.0001 ? 'divergente' : saldo <= 0.0001 ? 'acabou' : saldo < 0.2 * ult ? 'baixo' : 'ok';
    const rende = m.cons.map(u => ({ p: u.p, n: Math.floor(saldo / (u.qtd * m.fator) + 1e-9) })).sort((a, b) => b.n - a.n);
    return { ins: i, controlado: true, entradas: m.entradas, consumo: m.consumo, saldo, bruto, ini: m.ini, nivel, rende, valor: i.qtd > 0 ? saldo * i.preco / i.qtd : 0 };
  });
  const ctl = itens.filter(x => x.controlado);
  return { itens, controlados: ctl.length, valor: soma(ctl, x => x.valor), alertas: ctl.filter(x => x.nivel !== 'ok') };
}
/* Material do mês: o que saiu do caixa em compras de insumos controlados x o que as vendas do mês consumiram. */
function materialMes(s, mes) {
  const ex = extrato(s, mes, 'negocio'), ctx = { ins: {} };
  const ini = {};
  (s.insumos || []).forEach(i => { ctx.ins[i.id] = i; const m = movEstoque(s, i.id); if (m) ini[i.id] = m.ini; });
  const comprado = soma(ex.itens.filter(l => l.tipo === 'despesa' && ini[l.insumo] && l.qtdCompra > 0), l => l.valor);
  const consumido = soma(ex.itens.filter(l => l.tipo === 'receita' && l.produto), l => {
    const p = (s.produtos || []).find(x => x.id === l.produto);
    if (!p) return 0;
    return soma((p.materiais || []).filter(m => m.insumo && ini[m.insumo] && l.data >= ini[m.insumo]), m => (m.qtd || 0) * (l.qtd || 1) * custoUnitIns(ctx.ins[m.insumo]));
  });
  return { comprado, consumido, usa: Object.keys(ini).length > 0 && (comprado > 0 || consumido > 0) };
}
const fmtQtd = v => v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 1 : 0 });
function dicasEstoque(e) {
  const L = [];
  e.alertas.forEach(x => {
    const un = x.ins.unidade, melhor = x.rende.find(r => r.n > 0);
    if (x.nivel === 'divergente') L.push(['info', `As vendas consumiram mais **${x.ins.nome}** do que as compras registradas. Falta lançar alguma compra, ou a ficha técnica usa mais do que o real.`]);
    else if (x.nivel === 'acabou') L.push(['alerta', `**${x.ins.nome}** acabou pelas contas do app. Hora de comprar mais.`]);
    else L.push(['alerta', `**${x.ins.nome}** está acabando: sobram ${fmtQtd(x.saldo)} ${un}${melhor ? `, o suficiente para ${melhor.n} ${melhor.p.nome}` : ', menos do que uma unidade de qualquer produto'}.`]);
  });
  return L;
}

/* Sobe para o próximo preço terminado em ,90 que ainda cubra o ideal. */
function precoBonito(ideal) {
  let p = Math.ceil(ideal) - 0.1;
  if (p < ideal) p += 1;
  return Math.round(p * 100) / 100;
}

/* Custo, preço ideal e ganho por hora de um produto. */
function calcProduto(p, ctx, precoTeste) {
  const preco = precoTeste == null ? p.preco : precoTeste;
  const h = p.minutos / 60;
  const materiais = soma(p.materiais, m => custoMat(m, ctx));
  const trabalho = h * ctx.valorHora;
  const fixos = h * ctx.fixoHora;
  const custo = materiais + trabalho + fixos;
  const t = p.taxa / 100;
  const l = p.lucro / 100;
  const ideal = custo / (1 - t - l);
  const liquido = preco * (1 - t);                 // o que sobra depois das taxas
  const sobraUn = liquido - materiais - fixos;     // o que paga o seu tempo
  const ganhoHora = h > 0 ? sobraUn / h : 0;
  const razao = ctx.valorHora > 0 ? ganhoHora / ctx.valorHora : 0;
  const status = razao >= 1 ? 'ok' : razao >= 0.7 ? 'atencao' : 'critico';
  return {
    h, materiais, trabalho, fixos, custo, ideal, sugerido: precoBonito(ideal),
    taxasIdeal: ideal * t, lucroIdeal: ideal * l,
    preco, liquido, sobraUn, ganhoHora, razao, status,
    lucroUn: liquido - custo, margem: preco > 0 ? (liquido - custo) / preco : 0,
    contribUn: liquido - materiais,
  };
}

/* Resultado do mês: faturamento, sobra, horas, ponto de equilíbrio, centros de custo. */
function mensal(s, ctx) {
  let receita = 0, taxas = 0, materiais = 0, horas = 0, potencial = 0;
  const centros = {};
  s.centros.forEach(c => { centros[c.id] = { ...c, receita: 0, taxas: 0, materiais: 0, fixos: 0, horas: 0 }; });
  const itens = s.produtos.map(p => {
    const c = calcProduto(p, ctx);
    const q = p.vendasMes;
    const r = p.preco * q, tx = p.preco * (p.taxa / 100) * q, mt = c.materiais * q;
    receita += r; taxas += tx; materiais += mt; horas += c.h * q;
    if (c.sugerido > p.preco) potencial += (c.sugerido - p.preco) * (1 - p.taxa / 100) * q;
    const ce = centros[p.centro];
    if (ce) { ce.receita += r; ce.taxas += tx; ce.materiais += mt; ce.horas += c.h * q; }
    return { p, c };
  });
  s.fixos.forEach(f => { if (centros[f.centro]) centros[f.centro].fixos += f.valor; });
  /* Receitas fora dos produtos (encomendas, aulas, serviços), por categoria. */
  const extras = s.receitas || [];
  const receitaProdutos = receita;
  const receitaExtra = soma(extras, r => r.valor);
  receita += receitaExtra;
  horas += soma(extras, r => r.horas || 0);
  const recCats = [{ id: 'produtos', nome: 'Venda de produtos', cor: '#0E5E50', valor: receitaProdutos }]
    .concat((s.catReceitas || []).map(c => ({ ...c, valor: soma(extras.filter(r => r.cat === c.id), r => r.valor) })));
  const sobra = receita - taxas - materiais - ctx.fixosTotal;
  const contrib = receita > 0 ? (receita - taxas - materiais) / receita : 0;
  const equilibrio = contrib > 0 ? (ctx.fixosTotal + s.salario) / contrib : Infinity;
  Object.values(centros).forEach(c => { c.maoObra = c.horas * ctx.valorHora; c.lucro = c.receita - c.taxas - c.materiais - c.fixos - c.maoObra; });
  return {
    itens, receita, receitaProdutos, receitaExtra, recCats, taxas, materiais, horas, potencial, sobra, contrib, equilibrio,
    falta: Math.max(0, s.salario - sobra),
    ganhoHoraReal: horas > 0 ? sobra / horas : 0,
    uso: ctx.horasMes > 0 ? horas / ctx.horasMes : 0,
    centros: Object.values(centros),
  };
}

/* ── Extrato: lançamentos reais (o que de fato entrou e saiu) ─────────────── */
const mesDe = iso => String(iso).slice(0, 7);
function somaMes(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
const ultimoDia = (a, m) => new Date(a, m, 0).getDate();
const fmtData = (a, m, d) => a + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
function addMeses(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  const t = new Date(a, m - 1 + n, 1), A = t.getFullYear(), M = t.getMonth() + 1;
  return fmtData(A, M, Math.min(d, ultimoDia(A, M)));
}
const diasEntre = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
const cartaoDe = (s, id) => (s.cartoes || []).find(c => c.id === id);

/* Compra parcelada no cartão vira uma linha por mês. O resto é uma linha só. */
function expandir(l) {
  const n = Math.max(1, Math.round(l.parcelas || 1));
  if (l.tipo === 'despesa' && l.forma === 'cartao' && n > 1) {
    const base = Math.floor(l.valor * 100 / n) / 100;
    const linhas = [];
    for (let i = 0; i < n; i++) {
      linhas.push(Object.assign({}, l, {
        data: addMeses(l.data, i), parcela: i + 1, de: n, totalCompra: l.valor,
        valor: i === n - 1 ? Math.round((l.valor - base * (n - 1)) * 100) / 100 : base,
      }));
    }
    return linhas;
  }
  return [Object.assign({}, l, { parcela: 1, de: 1, totalCompra: l.valor })];
}

/* Fatura do cartão: a compra feita até o dia do fechamento entra na fatura do mês, depois dele na do mês seguinte. */
function fechaData(c, mesF) { const [a, m] = mesF.split('-').map(Number); return fmtData(a, m, Math.min(c.fecha, ultimoDia(a, m))); }
function faturaMes(c, iso) {
  const mes = mesDe(iso), [a, m] = mes.split('-').map(Number);
  return Number(iso.slice(8)) <= Math.min(c.fecha, ultimoDia(a, m)) ? mes : somaMes(mes, 1);
}
function venceData(c, mesF) {
  const mesV = c.vence > c.fecha ? mesF : somaMes(mesF, 1), [a, m] = mesV.split('-').map(Number);
  return fmtData(a, m, Math.min(c.vence, ultimoDia(a, m)));
}
/* Faturas com total, quanto já foi pago e situação em relação a hoje. */
function faturas(s, hoje, bolso) {
  const mapa = {};
  const pegar = (c, mes) => { const k = c.id + '|' + mes; if (!mapa[k]) mapa[k] = { cartao: c, mes, total: 0, pago: 0 }; return mapa[k]; };
  (s.lancs || []).forEach(l => {
    const c = cartaoDe(s, l.cartao);
    if (!c || (bolso && c.bolso !== bolso)) return;
    if (l.tipo === 'despesa' && l.forma === 'cartao') expandir(l).forEach(r => { pegar(c, faturaMes(c, r.data)).total += r.valor; });
    else if (l.tipo === 'fatura' && l.fatura) pegar(c, l.fatura).pago += l.valor;
  });
  return Object.keys(mapa).map(k => {
    const f = mapa[k];
    const fecha = fechaData(f.cartao, f.mes), vence = venceData(f.cartao, f.mes);
    const restante = Math.max(0, Math.round((f.total - f.pago) * 100) / 100);
    const fechaAnt = fechaData(f.cartao, somaMes(f.mes, -1));
    let status;
    if (restante < 0.005) status = 'paga';
    else if (hoje > vence) status = 'vencida';
    else if (hoje > fecha) status = 'fechada';
    else if (hoje > fechaAnt) status = 'aberta';
    else status = 'futura';
    return Object.assign(f, { fecha, vence, restante, status });
  }).sort((a, b) => a.vence.localeCompare(b.vence));
}
/* Parcelas de cartão que ainda vão cair nos próximos meses. */
function parcelasFuturas(s, bolso, hoje, nMeses) {
  const mes = mesDe(hoje), ate = somaMes(mes, nMeses);
  return soma((s.lancs || []).flatMap(expandir).filter(r => r.tipo === 'despesa' && r.forma === 'cartao' && r.de > 1
    && (!bolso || r.bolso === bolso) && mesDe(r.data) > mes && mesDe(r.data) <= ate), r => r.valor);
}

/* Lançamentos de um mês e de um bolso ('negocio' ou 'pessoal'), com totais e quebra por categoria.
   Compra no cartão conta como despesa no dia da compra. Pagar a fatura NÃO é despesa (não conta de novo). */
function extrato(s, mes, bolso) {
  const itens = (s.lancs || []).flatMap(expandir)
    .filter(r => mesDe(r.data) === mes && (!bolso || r.bolso === bolso))
    .sort((a, b) => b.data.localeCompare(a.data) || (b.criado || 0) - (a.criado || 0) || a.parcela - b.parcela);
  const receitas = soma(itens.filter(l => l.tipo === 'receita'), l => l.valor);
  const desp = itens.filter(l => l.tipo === 'despesa');
  const despesas = soma(desp, l => l.valor);
  const noCartao = soma(desp.filter(l => l.forma === 'cartao'), l => l.valor);
  const pagFatura = soma(itens.filter(l => l.tipo === 'fatura'), l => l.valor);
  const quebra = tipo => {
    const mapa = {};
    itens.filter(l => l.tipo === tipo).forEach(l => { mapa[l.cat] = (mapa[l.cat] || 0) + l.valor; });
    return Object.keys(mapa).map(id => {
      const c = (s.cats || []).find(x => x.id === id) || { nome: 'Sem categoria', cor: '#8A9792' };
      return { id, nome: c.nome, cor: c.cor, valor: mapa[id] };
    }).sort((a, b) => b.valor - a.valor);
  };
  return {
    itens, receitas, despesas, noCartao, pagFatura,
    saldo: receitas - despesas,                                  // resultado do mês (compra no cartão já é despesa)
    caixa: receitas - (despesas - noCartao) - pagFatura,         // o que sobrou na conta (cartão só sai quando a fatura é paga)
    porDespesa: quebra('despesa'), porReceita: quebra('receita'),
  };
}
/* Receitas, despesas e saldo dos últimos n meses, para o gráfico de evolução. */
function serie(s, mesFim, bolso, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const m = somaMes(mesFim, -i), e = extrato(s, m, bolso);
    out.push({ mes: m, receitas: e.receitas, despesas: e.despesas, saldo: e.saldo });
  }
  return out;
}

/* ── Contas recorrentes (energia, água, internet, condomínio, financiamento…) ─ */
const fmtBRL = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtDM = iso => iso.slice(8) + '/' + iso.slice(5, 7);
const nomeDoMes = m => { const [a, n] = m.split('-').map(Number); return new Date(a, n - 1, 1).toLocaleDateString('pt-BR', { month: 'long' }); };
function diaNoMes(mes, dia) { const [a, m] = mes.split('-').map(Number); return fmtData(a, m, Math.min(Math.max(1, Math.round(dia)), ultimoDia(a, m))); }
function mesesEntre(a, b) { const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number); return (yb - ya) * 12 + (mb - ma); }
function ultimoValorRec(s, r) {
  const l = (s.lancs || []).filter(x => x.rec === r.id).sort((a, b) => b.data.localeCompare(a.data))[0];
  return l ? l.valor : (r.valor || 0);
}
/* A conta de um mês: vencimento, situação (paga, vencida, hoje, próxima, futura), valor e parcela. */
function ocorrencia(s, r, mes, hoje) {
  if (r.ativa === false || mes < r.inicio) return null;
  const idx = mesesEntre(r.inicio, mes);
  if (r.total && idx >= r.total) return null;
  const venc = diaNoMes(mes, r.dia);
  const pago = (s.lancs || []).find(l => l.rec === r.id && l.recMes === mes);
  const dias = diasEntre(hoje, venc);
  const status = pago ? 'paga' : dias < 0 ? 'vencida' : dias === 0 ? 'hoje' : dias <= 7 ? 'proxima' : 'futura';
  return {
    rec: r, mes, venc, dias, status, lanc: pago || null,
    valor: pago ? pago.valor : (r.tipo === 'fixo' ? (r.valor || 0) : ultimoValorRec(s, r)),
    estimado: !pago && r.tipo !== 'fixo', parcela: r.total ? idx + 1 : null, de: r.total || null,
  };
}
/* Contas do mês atual e as vencidas e ainda abertas do mês passado. */
function contasRec(s, hoje, bolso) {
  const mes = mesDe(hoje), out = [];
  (s.recorrentes || []).forEach(r => {
    if (bolso && r.bolso !== bolso) return;
    [somaMes(mes, -1), mes].forEach(m => {
      const o = ocorrencia(s, r, m, hoje);
      if (!o || (m !== mes && o.status !== 'vencida')) return;
      out.push(o);
    });
  });
  return out.sort((a, b) => a.venc.localeCompare(b.venc));
}
function aPagarMes(s, hoje, bolso) {
  const mes = mesDe(hoje), l = contasRec(s, hoje, bolso).filter(o => o.status !== 'paga' && o.mes <= mes);
  return { total: soma(l, o => o.valor), qtd: l.length, estimadas: l.some(o => o.estimado), lista: l };
}
function alertasContas(s, hoje, bolso) {
  const out = [], acao = ['contas', 'Ver contas a pagar'];
  contasRec(s, hoje, bolso).filter(o => o.status !== 'paga').forEach(o => {
    const vv = o.valor > 0 ? ` (${o.estimado ? 'cerca de ' : ''}${fmtBRL(o.valor)})` : '';
    if (o.status === 'vencida') out.push({ nivel: 'alerta', conta: true, txt: `A conta **${o.rec.nome}**${vv} venceu em ${fmtDM(o.venc)} e ainda não foi registrada como paga. Pague e registre para não esquecer.`, acao });
    else if (o.status === 'hoje') out.push({ nivel: 'alerta', conta: true, txt: `A conta **${o.rec.nome}**${vv} vence **hoje**.`, acao });
    else if (o.dias <= 3) out.push({ nivel: 'info', conta: true, txt: `A conta **${o.rec.nome}**${vv} vence ${o.dias === 1 ? 'amanhã' : 'em ' + o.dias + ' dias'} (${fmtDM(o.venc)}).`, acao });
  });
  return out;
}
/* Arquivo de calendário (.ics): cada conta vira um evento mensal com lembrete na véspera e no dia. */
function gerarIcs(s, hoje) {
  const esc = t => String(t).replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
  const mesHoje = mesDe(hoje), stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ymd = iso => iso.replace(/-/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prospera//Contas//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Prospera - contas a pagar'];
  let n = 0;
  (s.recorrentes || []).filter(r => r.ativa !== false).forEach(r => {
    const mesIni = r.inicio > mesHoje ? r.inicio : mesHoje;
    const count = r.total ? r.total - mesesEntre(r.inicio, mesIni) : null;
    if (count !== null && count <= 0) return;
    const ini = diaNoMes(mesIni, r.dia);
    const prox = new Date(Date.parse(ini + 'T12:00:00') + 864e5), proxIso = prox.getFullYear() + '-' + String(prox.getMonth() + 1).padStart(2, '0') + '-' + String(prox.getDate()).padStart(2, '0');
    const dia = Math.round(r.dia);
    let rr = dia <= 28 ? `FREQ=MONTHLY;BYMONTHDAY=${dia}` : `FREQ=MONTHLY;BYMONTHDAY=${[28, 29, 30, 31].filter(d => d <= dia).join(',')};BYSETPOS=-1`;
    if (count) rr += `;COUNT=${count}`;
    const valor = r.tipo === 'fixo' && r.valor > 0 ? ` (${fmtBRL(r.valor)})` : '';
    L.push('BEGIN:VEVENT', `UID:${r.id}@prospera`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(ini)}`, `DTEND;VALUE=DATE:${ymd(proxIso)}`, `RRULE:${rr}`,
      `SUMMARY:${esc('Pagar ' + r.nome + valor)}`,
      `DESCRIPTION:${esc('Conta recorrente do Prospera. Depois de pagar, registre em Lançar > Já paguei.')}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc('Amanhã vence: ' + r.nome)}`, 'TRIGGER:-PT15H', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc('Vence hoje: ' + r.nome)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
    n++;
  });
  L.push('END:VCALENDAR');
  return { texto: L.join('\r\n') + '\r\n', eventos: n };
}

/* ── Resumo do mês: o que caiu, o que subiu fora do normal, fixas x variáveis ── */
const catDeId = (s, id) => (s.cats || []).find(c => c.id === id) || { nome: 'Sem categoria', cor: '#8A9792' };
function grupoDespesa(s, l) {
  const c = catDeId(s, l.cat);
  return c.custo === 'mao' ? 'mao' : (l.rec || c.custo === 'fixa') ? 'fixa' : 'variavel';
}
function resumoMes(s, mes, bolso, hoje) {
  const ex = extrato(s, mes, bolso);
  const prev = [1, 2, 3].map(i => extrato(s, somaMes(mes, -i), bolso));
  const comHist = prev.filter(e => e.despesas > 0);
  const [ya, yn] = mes.split('-').map(Number);
  const parcial = !!hoje && mes === mesDe(hoje) && Number(hoje.slice(8)) < ultimoDia(ya, yn);
  const valorEm = (e, id) => (e.porDespesa.find(x => x.id === id) || { valor: 0 }).valor;
  const ids = new Set(ex.porDespesa.map(c => c.id));
  prev.forEach(e => e.porDespesa.forEach(c => ids.add(c.id)));
  const linhas = [...ids].map(id => {
    const c = catDeId(s, id), atual = valorEm(ex, id), ant = valorEm(prev[0], id);
    const hist = comHist.length ? soma(comHist, e => valorEm(e, id)) / comHist.length : null;
    return { id, nome: c.nome, cor: c.cor, essencial: !!c.essencial, atual, ant, hist };
  });
  const reducoes = parcial ? [] : linhas.filter(l => l.ant > 0 && l.ant - l.atual >= 20 && (l.ant - l.atual) / l.ant >= 0.1).sort((a, b) => (b.ant - b.atual) - (a.ant - a.atual));
  const aumentos = linhas.filter(l => l.hist !== null && ((l.hist > 0 && l.atual - l.hist >= 50 && l.atual / l.hist >= 1.3) || (l.hist === 0 && l.atual >= 100)))
    .map(l => Object.assign({}, l, { alta: l.hist > 0 ? l.atual / l.hist - 1 : null, extra: l.atual - l.hist }))
    .sort((a, b) => (a.essencial - b.essencial) || (b.extra - a.extra));
  const grupos = { fixa: 0, variavel: 0, mao: 0 }, fixasMapa = {};
  ex.itens.filter(l => l.tipo === 'despesa').forEach(l => {
    const g = grupoDespesa(s, l); grupos[g] += l.valor;
    if (g === 'fixa') { const c = catDeId(s, l.cat); (fixasMapa[l.cat] = fixasMapa[l.cat] || { nome: c.nome, cor: c.cor, valor: 0 }).valor += l.valor; }
  });
  const pr = v => (ex.receitas > 0 ? v / ex.receitas : null);
  const resultado = ex.receitas - grupos.fixa - grupos.variavel - grupos.mao;
  return {
    ex, parcial, temHist: comHist.length > 0, nHist: comHist.length, reducoes, aumentos,
    economia: soma(reducoes, l => l.ant - l.atual),
    fixas: grupos.fixa, variaveis: grupos.variavel, mao: grupos.mao, resultado,
    pFixas: pr(grupos.fixa), pVariaveis: pr(grupos.variavel), pMao: pr(grupos.mao), pResultado: pr(resultado),
    fixasLista: Object.values(fixasMapa).sort((a, b) => b.valor - a.valor),
    antDesp: prev[0].despesas,
  };
}
function dicasResumo(r, bolso) {
  const L = [], P = v => Math.round(v * 100) + '%', ex = r.ex;
  if (!ex.itens.length) return L;
  if (bolso === 'negocio') {
    if (r.resultado < 0) L.push(['alerta', `Depois de pagar as despesas${r.mao > 0 ? ' e a sua retirada' : ''}, o negócio está **${fmtBRL(-r.resultado)} no vermelho**. Veja se os preços cobrem o que você gasta, ou se alguma despesa fixa pode ser reduzida.`]);
    else if (ex.receitas > 0 && r.mao === 0) L.push(['info', 'Você não registrou **retirada (mão de obra)** neste mês. O lucro mostrado inclui o valor do seu próprio trabalho. Registre o que você tirou para o negócio pagar a sua hora.']);
    else if (ex.receitas > 0 && r.pResultado >= 0.1) L.push(['bom', `Depois de pagar a sua mão de obra, o negócio ainda deixou **${P(r.pResultado)}** de lucro (${fmtBRL(r.resultado)}).`]);
    if (r.pFixas !== null && r.pFixas > 0.4) L.push(['info', `As despesas fixas consomem **${P(r.pFixas)}** das receitas. Quanto maior o faturamento, menor esse peso: vender mais dilui as fixas.`]);
  } else {
    if (r.pFixas !== null && r.pFixas > 0.5) L.push(['alerta', `As despesas fixas consomem **${P(r.pFixas)}** das receitas, o que deixa pouca folga para imprevistos. A regra 50/30/20 sugere até 50% para o essencial.`]);
    else if (r.pFixas !== null) L.push(['info', `As despesas fixas somam **${fmtBRL(r.fixas)}**, ou **${P(r.pFixas)}** das receitas. Quanto menor esse percentual, mais liberdade você tem.`]);
    if (ex.receitas > 0 && r.resultado >= 0 && r.pResultado >= 0.2) L.push(['bom', `Você guardou **${P(r.pResultado)}** do que recebeu. Que tal destinar esse valor a uma reserva de emergência?`]);
  }
  if (r.economia > 0) L.push(['bom', `Você economizou **${fmtBRL(r.economia)}** nas categorias que diminuíram em relação ao mês anterior.`]);
  const opc = r.aumentos.filter(a => !a.essencial);
  if (opc.length) L.push(['alerta', `**${opc[0].nome}** está bem acima do seu histórico (${fmtBRL(opc[0].extra)} a mais do que o normal). Se não foi necessário, esse é o primeiro lugar para cortar.`]);
  if (r.parcial) L.push(['info', 'O mês ainda não acabou: os valores podem crescer. As reduções aparecem quando o mês fechar.']);
  return L.slice(0, 5);
}
/* Vendas de verdade por produto: receitas lançadas com o produto e a quantidade.
   O custo por unidade vem do modelo de preços (materiais, sua mão de obra e fixas rateadas). */
function vendasReais(s, mes, ctx) {
  const ex = extrato(s, mes, 'negocio');
  const vend = ex.itens.filter(l => l.tipo === 'receita' && l.produto);
  const qtdDe = id => soma(vend.filter(l => l.produto === id), l => l.qtd || 1);
  /* Compras de material ligadas a produto (direto) ou a insumo (rateado entre os produtos que o usam, pelo consumo e pelas vendas). */
  const compras = {};
  const somar = (id, v) => { compras[id] = (compras[id] || 0) + v; };
  let ligadas = 0;
  ex.itens.filter(l => l.tipo === 'despesa').forEach(l => {
    if (l.produto && s.produtos.some(p => p.id === l.produto)) { somar(l.produto, l.valor); ligadas += l.valor; return; }
    if (!l.insumo) return;
    const cons = usoInsumo(s, l.insumo);
    if (!cons.length) return;
    let pesos = cons.map(u => ({ id: u.p.id, w: u.qtd * qtdDe(u.p.id) }));
    if (soma(pesos, x => x.w) <= 0) pesos = cons.map(u => ({ id: u.p.id, w: u.qtd * (u.p.vendasMes || 0) }));
    if (soma(pesos, x => x.w) <= 0) pesos = cons.map(u => ({ id: u.p.id, w: 1 }));
    const tot = soma(pesos, x => x.w);
    pesos.forEach(x => somar(x.id, l.valor * x.w / tot));
    ligadas += l.valor;
  });
  const linhas = s.produtos.map(p => {
    const mine = vend.filter(l => l.produto === p.id);
    const qtd = soma(mine, l => l.qtd || 1), receita = soma(mine, l => l.valor);
    const c = calcProduto(p, ctx);
    const taxas = receita * (p.taxa / 100), custo = qtd * (c.materiais + c.trabalho + c.fixos);
    const lucro = receita - taxas - custo;
    return {
      id: p.id, nome: p.nome, emoji: p.emoji, qtd, prevista: p.vendasMes, receita, tabela: p.preco,
      precoMedio: qtd > 0 ? receita / qtd : null, desconto: qtd > 0 && p.preco > 0 ? 1 - (receita / qtd) / p.preco : null,
      taxas, custo, lucro, margem: receita > 0 ? lucro / receita : null, ganhoHora: qtd > 0 && c.h > 0 ? (receita - taxas - qtd * (c.materiais + c.fixos)) / (qtd * c.h) : null,
      valorHora: ctx.valorHora, comprado: compras[p.id] || 0, materiaisModelo: qtd * c.materiais,
    };
  }).filter(x => x.qtd > 0 || x.comprado > 0).sort((a, b) => b.lucro - a.lucro || b.comprado - a.comprado);
  const semProduto = soma(ex.itens.filter(l => l.tipo === 'receita' && !l.produto), l => l.valor);
  const materiaisSoltos = soma(ex.itens.filter(l => l.tipo === 'despesa' && !l.produto && !l.insumo && catDeId(s, l.cat).nome === 'Insumos e materiais'), l => l.valor);
  return { linhas, semProduto, total: soma(linhas, x => x.receita), ligadas, materiaisSoltos };
}
function dicasProdutos(v, hoje, mes) {
  const L = [], R = fmtBRL;
  if (!v.linhas.length) return L;
  const neg = v.linhas.filter(x => x.lucro < 0).sort((a, b) => a.lucro - b.lucro);
  if (neg[0]) L.push(['alerta', `**${neg[0].nome}** está dando prejuízo estimado de **${R(-neg[0].lucro)}** neste mês: o que entrou não cobre materiais, taxas, fixas e a sua mão de obra. Reveja o preço ou o tempo de produção.`]);
  const desc = v.linhas.filter(x => x.desconto !== null && x.desconto >= 0.05 && x.qtd >= 1).sort((a, b) => b.desconto - a.desconto);
  if (desc[0]) L.push(['alerta', `Você vendeu **${desc[0].nome}** por **${R(desc[0].precoMedio)}** em média, ${Math.round(desc[0].desconto * 100)}% abaixo do preço de tabela (${R(desc[0].tabela)}). Descontos assim comem o lucro.`]);
  const [ya, yn] = mes.split('-').map(Number), diasMes = ultimoDia(ya, yn), dia = Number(hoje.slice(8));
  const fechado = mes < mesDe(hoje) || (mes === mesDe(hoje) && dia >= diasMes);
  if (fechado) {
    const abaixo = v.linhas.filter(x => x.prevista > 0 && x.qtd / x.prevista < 0.6).sort((a, b) => a.qtd / a.prevista - b.qtd / b.prevista);
    if (abaixo[0]) L.push(['info', `**${abaixo[0].nome}** vendeu **${abaixo[0].qtd}** de **${abaixo[0].prevista}** unidades previstas. Ajuste a previsão em Produtos ou veja como vender mais.`]);
  }
  const caro = v.linhas.filter(x => x.qtd > 0 && x.comprado - x.materiaisModelo >= 30 && x.comprado / Math.max(1, x.materiaisModelo) >= 1.2).sort((a, b) => (b.comprado - b.materiaisModelo) - (a.comprado - a.materiaisModelo))[0];
  if (caro) L.push(['info', `Você comprou **${R(caro.comprado)}** em material para **${caro.nome}**, mais do que o modelo prevê para o que vendeu (${R(caro.materiaisModelo)}). Pode ser estoque para os próximos meses, ou o material ficou mais caro: confira o custo dos insumos.`]);
  if (v.materiaisSoltos >= 50) L.push(['info', `**${R(v.materiaisSoltos)}** em materiais não estão ligados a nenhum produto ou insumo. Ligue as compras para o lucro por produto ficar mais fiel.`]);
  const top = v.linhas.filter(x => x.lucro > 0)[0];
  if (top) L.push(['bom', `**${top.nome}** foi o que mais rendeu: lucro estimado de **${R(top.lucro)}** em ${top.qtd} un.${top.ganhoHora !== null && top.valorHora > 0 ? ` Você ganhou cerca de ${R(top.ganhoHora)} por hora de trabalho nele.` : ''}`]);
  return L;
}

/* Rentabilidade: produtos (previsto no modelo de preços) e centros de custo (previsto e registrado). */
function rentabProdutos(m) {
  return m.itens.map(({ p, c }) => ({
    id: p.id, nome: p.nome, emoji: p.emoji, qtd: p.vendasMes, lucroUn: c.lucroUn, margem: c.margem, ganhoHora: c.ganhoHora,
    receitaMes: p.preco * p.vendasMes, lucroMes: c.lucroUn * p.vendasMes, status: c.status,
  })).sort((a, b) => b.lucroMes - a.lucroMes);
}
function rentabCentros(s, mes, bolso) {
  const ex = extrato(s, mes, bolso), mapa = {};
  const lista = bolso === 'negocio' ? s.centros : s.centrosPessoais;
  ex.itens.filter(l => l.tipo !== 'fatura').forEach(l => {
    const k = l.centro || '-';
    const c = lista.find(x => x.id === k) || { nome: 'Sem centro de custo', cor: '#8A9792' };
    const o = mapa[k] = mapa[k] || { id: k, nome: c.nome, cor: c.cor, receitas: 0, despesas: 0 };
    if (l.tipo === 'receita') o.receitas += l.valor; else o.despesas += l.valor;
  });
  return Object.values(mapa).map(o => Object.assign(o, { resultado: o.receitas - o.despesas, margem: o.receitas > 0 ? (o.receitas - o.despesas) / o.receitas : null }))
    .sort((a, b) => b.resultado - a.resultado);
}

/* Sugestões para controlar melhor, tiradas dos próprios números. Texto simples; **negrito** entre asteriscos. */
function sugestoes(s, mes, bolso, hoje) {
  const R = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const R0 = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const P = v => Math.round(v * 100) + '%';
  const nomeM = m => { const [a, n] = m.split('-').map(Number); return new Date(a, n - 1, 1).toLocaleDateString('pt-BR', { month: 'long' }); };
  const dm = iso => iso.slice(8) + '/' + iso.slice(5, 7);
  const ex = extrato(s, mes, bolso), ant = extrato(s, somaMes(mes, -1), bolso);
  const atual = mesDe(hoje) === mes, dia = Number(hoje.slice(8));
  const [ya, yn] = mes.split('-').map(Number), diasMes = ultimoDia(ya, yn);
  const neg = bolso === 'negocio';
  const L = [];
  const add = (nivel, txt, acao) => L.push({ nivel, txt, acao: acao || null });

  if (ex.saldo < -0.5) {
    const top = ex.porDespesa.slice(0, 3).map(c => `${c.nome} (${R0(c.valor)})`).join(', ');
    add('alerta', `As despesas passaram das receitas em **${R(-ex.saldo)}** em ${nomeM(mes)}. As maiores foram ${top}. Para voltar ao azul, procure cortar esse valor nelas ou antecipar receitas.`, ['extrato', 'Ver os lançamentos']);
  }
  if (atual && dia >= 7 && ex.receitas > 0 && ex.despesas > 0 && ex.saldo >= 0) {
    const porDia = ex.despesas / dia, proj = porDia * diasMes, rest = diasMes - dia;
    if (proj > ex.receitas && rest > 0) {
      add('alerta', `Você gasta cerca de **${R(porDia)} por dia**. Nesse ritmo, as despesas do mês chegam a **${R0(proj)}**, acima das receitas registradas (${R0(ex.receitas)}). É uma estimativa simples: reduzir uns ${R((proj - ex.receitas) / rest)} por dia nos ${rest} dias que faltam ajuda a fechar no azul.`);
    }
  }
  if (atual) {
    const fat = faturas(s, hoje, bolso);
    fat.filter(f => f.status === 'vencida').forEach(f => add('alerta', `A fatura do **${f.cartao.nome}** de ${nomeM(f.mes)} venceu em ${dm(f.vence)} e ainda tem **${R(f.restante)}** em aberto. Pague logo para evitar multa e juros.`, ['fatura', 'Registrar pagamento']));
    fat.filter(f => f.status === 'fechada' && diasEntre(hoje, f.vence) <= 5).forEach(f => add('info', `A fatura do **${f.cartao.nome}** (${R(f.restante)}) vence em ${dm(f.vence)}. Deixe o valor reservado na conta.`, ['fatura', 'Registrar pagamento']));
  }
  if (ex.receitas > 0 && ex.saldo >= 0) {
    const t = ex.saldo / ex.receitas;
    if (t >= 0.2) add('bom', `Muito bem: sobraram **${P(t)}** das receitas (${R0(ex.saldo)}).${neg ? '' : ' Vale separar esse valor numa reserva ou meta antes que ele se misture ao dia a dia.'}`);
    else if (!neg && t < 0.1 && (!atual || dia >= 15)) add('info', `Sobraram só **${P(t)}** das receitas. Uma referência muito usada é guardar de 10% a 20%. Separe esse valor assim que receber, antes de gastar.`);
  }
  const topo = ex.porDespesa[0];
  if (topo && ex.porDespesa.length >= 3 && topo.valor / ex.despesas > 0.4) {
    add('info', `**${topo.nome}** concentra ${P(topo.valor / ex.despesas)} das despesas (${R0(topo.valor)}). É onde um ajuste pequeno faz mais diferença.`, ['extrato', 'Ver os lançamentos']);
  }
  let maior = null;
  ex.porDespesa.forEach(c => {
    const p = ant.porDespesa.find(x => x.id === c.id);
    if (p && c.valor - p.valor >= 50 && c.valor / p.valor >= 1.25 && (!maior || c.valor - p.valor > maior.dif)) maior = { c, p, dif: c.valor - p.valor };
  });
  if (maior) add('info', `**${maior.c.nome}** subiu ${P(maior.c.valor / maior.p.valor - 1)} em relação a ${nomeM(somaMes(mes, -1))} (${R0(maior.dif)} a mais).`);
  if (atual) {
    const parc = parcelasFuturas(s, bolso, hoje, 3);
    if (parc > 0) add('info', `Você já tem **${R0(parc)}** em parcelas de cartão nos próximos 3 meses. Esse valor já está comprometido e reduz o que vai sobrar.`);
  }
  if (ex.despesas > 0 && ex.noCartao / ex.despesas > 0.6) {
    add('info', `**${P(ex.noCartao / ex.despesas)}** das despesas do mês foram no cartão. Acompanhe o limite: a fatura chega depois, mas o saldo aqui já conta a compra no dia e não conta de novo quando você paga a fatura.`);
  }
  if (ex.despesas > 0 && ex.receitas === 0) add('info', 'Há despesas neste mês, mas nenhuma receita registrada. Registre o que entrou para o saldo ficar correto.', ['lanc', 'Registrar receita']);
  if (atual) {
    const meus = (s.lancs || []).filter(l => !bolso || l.bolso === bolso);
    if (meus.length) {
      const ult = meus.reduce((m, l) => (l.data > m ? l.data : m), '');
      const d = diasEntre(ult, hoje);
      if (d >= 7) add('info', `Faz **${d} dias** sem lançamentos. Registrar na hora deixa o saldo mais fiel.`, ['lanc', 'Lançar agora']);
    }
  }
  if (atual) alertasContas(s, hoje, bolso).forEach(x => L.push(x));
  const ordem = { alerta: 0, info: 1, bom: 2 };
  return L.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]).slice(0, 6);
}

/* Bolso pessoal x bolso do negócio: o que entra, o que sai e o que está misturado. */
function pessoal(s, m, ctx) {
  const p = s.pessoal;
  const despesas = soma(p.despesas, d => d.valor);
  const pagoNegocio = soma(p.despesas.filter(d => d.pagoPor === 'negocio'), d => d.valor);
  const outras = soma(p.rendas, r => r.valor);
  const transferido = s.retiradaMes;
  const retiradaTotal = transferido + pagoNegocio;      // tudo que saiu do negócio para a sua vida
  const entrou = retiradaTotal + outras;                 // tudo que chegou na sua vida
  const precisaTirar = Math.max(0, despesas - outras);   // quanto o negócio precisa pagar de salário
  return {
    despesas, pagoNegocio, pagoPessoal: despesas - pagoNegocio, outras, transferido,
    retiradaTotal, entrou,
    resultadoPessoal: entrou - despesas,
    resultadoNegocio: m.sobra - retiradaTotal,
    precisaTirar,
    indiceMistura: m.receita > 0 ? pagoNegocio / m.receita : 0,
    cobertura: precisaTirar > 0 ? m.sobra / precisaTirar : 1,
  };
}

/* Passos para completar o cadastro. Cada um libera uma análise melhor. */
function passos(s, ctx, pe) {
  const dias = s.revisaoInsumos ? Math.floor((Date.now() - Date.parse(s.revisaoInsumos)) / 864e5) : 999;
  return [
    { id: 'salario', feito: s.salario > 0 && s.horasSemana > 0, txt: 'Definir seu salário e suas horas', ganho: 'Mostra quanto vale a sua hora.' },
    { id: 'fixos', feito: s.fixos.filter(f => f.valor > 0).length >= 3, txt: 'Listar os custos fixos', ganho: 'Entram no preço de cada produto.' },
    { id: 'vida', feito: s.pessoal.despesas.filter(d => d.valor > 0).length >= 3, txt: 'Listar as contas pessoais', ganho: 'Mostra quanto o negócio precisa render.' },
    { id: 'separar', feito: !!pe && pe.pagoNegocio === 0, txt: 'Separar as contas pessoais do negócio', ganho: 'Mostra o resultado real do negócio.' },
    { id: 'prod3', feito: s.produtos.length >= 3, txt: 'Cadastrar 3 produtos', ganho: 'Libera o ranking por hora trabalhada.' },
    { id: 'vendas', feito: s.produtos.some(p => p.vendasMes > 0), txt: 'Informar as vendas do mês', ganho: 'Mostra o quanto o negócio gerou.' },
    { id: 'receitas', feito: (s.receitas || []).length > 0, txt: 'Registrar outras receitas (encomendas, aulas)', ganho: 'Mostra de onde vem cada real do mês.' },
    { id: 'extrato', feito: (s.lancs || []).length > 0, txt: 'Registrar um lançamento no Extrato', ganho: 'Compara o que aconteceu com o que você planejou.' },
    { id: 'prod8', feito: s.produtos.length >= 8, txt: 'Cadastrar 8 produtos', ganho: 'Deixa o ponto de equilíbrio mais exato.', extra: s.produtos.length + '/8' },
    { id: 'insumos', feito: dias <= 30, txt: 'Revisar o preço dos insumos', ganho: 'Evita vender com preço velho.', extra: dias < 999 ? 'há ' + dias + ' dias' : '' },
    { id: 'ideal', feito: !!s.flags.aplicouIdeal, txt: 'Aplicar um preço sugerido', ganho: 'Você vê o efeito no seu mês.' },
    { id: 'backup', feito: !!s.flags.backup, txt: 'Fazer o primeiro backup', ganho: 'Seus dados ficam seguros.' },
  ];
}

/* Nota de 0 a 100 com 3 partes que o usuário entende. */
function saude(s, ctx, m, pe) {
  const salario = s.salario > 0 ? limitar(m.sobra / s.salario, 0, 1) : 0;
  const pontos = { ok: 1, atencao: 0.5, critico: 0 };
  const precos = m.itens.length ? soma(m.itens, i => pontos[i.c.status]) / m.itens.length : 0;
  const lista = passos(s, ctx, pe);
  const cadastro = soma(lista, p => (p.feito ? 1 : 0)) / lista.length;
  return {
    salario, precos, cadastro, lista,
    nota: Math.round(100 * (0.4 * salario + 0.4 * precos + 0.2 * cadastro)),
  };
}

if (typeof module !== 'undefined') module.exports = { movEstoque, estoque, materialMes, dicasEstoque, fmtQtd, custoMat, custoUnitIns, usoInsumo, vendasReais, dicasProdutos, contasRec, ocorrencia, aPagarMes, alertasContas, gerarIcs, resumoMes, dicasResumo, rentabProdutos, rentabCentros, extrato, serie, sugestoes, faturas, faturaMes, fechaData, venceData, expandir, addMeses, parcelasFuturas, diasEntre, ultimoDia, somaMes, mesDe, contexto, calcProduto, mensal, pessoal, passos, saude, precoBonito, soma, limitar, SEMANAS_POR_MES };
