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

if (typeof module !== 'undefined') module.exports = { contexto, calcProduto, mensal, pessoal, passos, saude, precoBonito, soma, limitar, SEMANAS_POR_MES };
