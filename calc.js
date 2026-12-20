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
  return { horasMes, fixosTotal, valorHora, fixoHora, custoHora: valorHora + fixoHora };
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
  const materiais = soma(p.materiais, m => m.valor);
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

if (typeof module !== 'undefined') module.exports = { extrato, serie, sugestoes, faturas, faturaMes, fechaData, venceData, expandir, addMeses, parcelasFuturas, diasEntre, ultimoDia, somaMes, mesDe, contexto, calcProduto, mensal, pessoal, passos, saude, precoBonito, soma, limitar, SEMANAS_POR_MES };
