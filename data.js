'use strict';
/* Dados de exemplo: uma MEI que vende cestas de presente, canecas e crochês. */

function diasAtras(n) { return new Date(Date.now() - n * 864e5).toISOString(); }

/* Categorias de receita que já vêm prontas (a pessoa pode criar outras). */
function catReceitasPadrao() {
  return [
    { id: 'enc', nome: 'Encomendas e serviços', cor: '#B0453A' },
    { id: 'ofi', nome: 'Aulas e oficinas',      cor: '#1E7E74' },
  ];
}

const CORES_CAT = ['#2B6CB0', '#A8661A', '#9B4F96', '#1E7E74', '#B0453A', '#5F716B', '#C28A00', '#3B8F5A', '#7B5EA7', '#C25A7C'];

/* Categorias que já vêm prontas. A pessoa cria outras na hora de lançar. */
function catsPadrao() {
  const grupos = [
    ['pessoal', 'despesa', ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Dívidas e parcelas', 'Outras despesas']],
    ['pessoal', 'receita', ['Salário', 'Renda extra', 'Benefícios', 'Outras receitas']],
    ['negocio', 'despesa', ['Insumos e materiais', 'Taxas e tarifas', 'Impostos (DAS)', 'Marketing e anúncios', 'Embalagem e frete', 'Equipamentos', 'Pró-labore (retirada)', 'Outras despesas']],
    ['negocio', 'receita', ['Vendas', 'Encomendas e serviços', 'Aulas e oficinas', 'Outras receitas']],
  ];
  const lista = [];
  grupos.forEach(([bolso, tipo, nomes]) => nomes.forEach((nome, i) => lista.push(Object.assign({ id: 'c' + (lista.length + 1), nome, tipo, bolso, cor: CORES_CAT[i % CORES_CAT.length] }, flagsCat(bolso, tipo, nome)))));
  return lista;
}
/* Cada despesa é fixa, variável ou (no negócio) mão de obra; no pessoal também é essencial ou opcional. */
const FLAGS_CAT = {
  pessoal: { 'Moradia': ['fixa', true], 'Alimentação': ['variavel', true], 'Transporte': ['variavel', true], 'Saúde': ['variavel', true], 'Educação': ['fixa', true], 'Lazer': ['variavel', false], 'Dívidas e parcelas': ['fixa', true], 'Outras despesas': ['variavel', false] },
  negocio: { 'Insumos e materiais': ['variavel'], 'Taxas e tarifas': ['variavel'], 'Impostos (DAS)': ['fixa'], 'Marketing e anúncios': ['variavel'], 'Embalagem e frete': ['variavel'], 'Equipamentos': ['fixa'], 'Pró-labore (retirada)': ['mao'], 'Outras despesas': ['variavel'] },
};
function flagsCat(bolso, tipo, nome) {
  if (tipo !== 'despesa') return {};
  const f = (FLAGS_CAT[bolso] || {})[nome] || ['variavel', false];
  return bolso === 'pessoal' ? { custo: f[0], essencial: !!f[1] } : { custo: f[0] };
}
function centrosPessoaisPadrao() {
  return [{ id: 'eu', nome: 'Eu', cor: '#2B6CB0' }, { id: 'casa', nome: 'Casa', cor: '#A8661A' }, { id: 'familia', nome: 'Família', cor: '#9B4F96' }];
}
/* Data local no formato AAAA-MM-DD, n dias atrás. */
function dataAtras(n) {
  const d = new Date(Date.now() - n * 864e5);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const catId = (cats, bolso, tipo, nome) => (cats.find(c => c.bolso === bolso && c.tipo === tipo && c.nome === nome) || {}).id;

function dadosExemplo() {
  const cats = catsPadrao();
  const L = (n, bolso, tipo, nome, valor, centro, obs, extra) => Object.assign({ id: 'l' + n, data: dataAtras(n), valor, tipo, bolso, cat: catId(cats, bolso, tipo, nome), centro, obs, criado: Date.now() - n * 1000 }, extra || {});
  const cartao = { id: 'k1', nome: 'Nubank', bolso: 'pessoal', fecha: 20, vence: 27, cor: '#9B4F96' };
  const H = (n, bolso, tipo, nome, valor, centro, obs, extra) => L(n, bolso, tipo, nome, valor, centro, obs, Object.assign({}, extra, { id: 'h' + n }));
  const dataConsulta = dataAtras(35);
  const mesIni = dataAtras(0).slice(0, 7), dd = new Date().getDate(), diaMais = k => Math.min(28, Math.max(1, dd + k));
  const recorrentes = [
    { id: 'r1', nome: 'Energia elétrica', bolso: 'pessoal', cat: catId(cats, 'pessoal', 'despesa', 'Moradia'), centro: 'casa', tipo: 'variavel', valor: 180, dia: diaMais(2), forma: 'vista', cartao: '', inicio: mesIni, total: 0, ativa: true },
    { id: 'r2', nome: 'Internet', bolso: 'pessoal', cat: catId(cats, 'pessoal', 'despesa', 'Moradia'), centro: 'casa', tipo: 'fixo', valor: 99.9, dia: Number(dataAtras(3).slice(8)), forma: 'vista', cartao: '', inicio: dataAtras(3).slice(0, 7), total: 0, ativa: true },
    { id: 'r3', nome: 'Condomínio', bolso: 'pessoal', cat: catId(cats, 'pessoal', 'despesa', 'Moradia'), centro: 'casa', tipo: 'fixo', valor: 320, dia: Number(dataAtras(1).slice(8)), forma: 'vista', cartao: '', inicio: dataAtras(1).slice(0, 7), total: 0, ativa: true },
    { id: 'r4', nome: 'Financiamento do carro', bolso: 'pessoal', cat: catId(cats, 'pessoal', 'despesa', 'Dívidas e parcelas'), centro: 'eu', tipo: 'fixo', valor: 412.5, dia: diaMais(5), forma: 'vista', cartao: '', inicio: dataAtras(31).slice(0, 7), total: 36, ativa: true },
    { id: 'r5', nome: 'DAS do MEI', bolso: 'negocio', cat: catId(cats, 'negocio', 'despesa', 'Impostos (DAS)'), centro: 'adm', tipo: 'fixo', valor: 76.9, dia: 20, forma: 'vista', cartao: '', inicio: mesIni, total: 0, ativa: true },
  ];
  return { ...dadosExemploBase(), cats, centrosPessoais: centrosPessoaisPadrao(), cartoes: [cartao], recorrentes, lancs: [
    L(7, 'pessoal', 'receita', 'Salário', 1500, 'eu', 'Pró-labore da loja'),
    H(47, 'pessoal', 'receita', 'Salário', 1500, 'eu', 'Pró-labore da loja'), H(45, 'pessoal', 'despesa', 'Moradia', 950, 'casa', 'Aluguel'),
    H(36, 'pessoal', 'despesa', 'Transporte', 150, 'eu', 'Combustível'), H(33, 'pessoal', 'despesa', 'Lazer', 380, 'familia', 'Passeio e restaurantes'),
    H(31, 'pessoal', 'despesa', 'Alimentação', 330, 'casa', 'Mercado do mês'),
    H(78, 'pessoal', 'receita', 'Salário', 1500, 'eu', 'Pró-labore da loja'), H(75, 'pessoal', 'despesa', 'Moradia', 950, 'casa', 'Aluguel'),
    H(70, 'pessoal', 'despesa', 'Transporte', 140, 'eu', 'Combustível'), H(66, 'pessoal', 'despesa', 'Lazer', 200, 'familia', 'Cinema e lanches'),
    H(62, 'pessoal', 'despesa', 'Alimentação', 380, 'casa', 'Mercado do mês'),
    H(5, 'pessoal', 'despesa', 'Moradia', 950, 'casa', 'Aluguel'),
    H(2, 'pessoal', 'receita', 'Renda extra', 420, 'eu', 'Venda de bolos'),
    H(3, 'negocio', 'despesa', 'Pró-labore (retirada)', 1500, 'adm', 'Retirada do mês'),
    L(3, 'pessoal', 'despesa', 'Moradia', 99.9, 'casa', 'Internet', { id: 'hr2', rec: 'r2', recMes: dataAtras(3).slice(0, 7) }),
    L(9, 'pessoal', 'despesa', 'Lazer', 129.9, 'familia', 'Presente de aniversário em 3x', { forma: 'cartao', cartao: 'k1', parcelas: 3 }),
    L(12, 'pessoal', 'despesa', 'Educação', 240, 'familia', 'Material escolar em 2x', { forma: 'cartao', cartao: 'k1', parcelas: 2 }),
    L(35, 'pessoal', 'despesa', 'Saúde', 300, 'eu', 'Consulta e exames', { forma: 'cartao', cartao: 'k1', parcelas: 1 }),
    { id: 'lp1', data: dataAtras(23), valor: 300, tipo: 'fatura', bolso: 'pessoal', cartao: 'k1', fatura: faturaMes(cartao, dataConsulta), cat: '', centro: '', obs: 'Fatura paga', criado: Date.now() - 23000 },
    L(1, 'pessoal', 'despesa', 'Alimentação', 184.3, 'casa', 'Mercado do mês'),
    L(2, 'negocio', 'receita', 'Vendas', 387, 'cestas', '3 cestas café da manhã, pedidos do fim de semana', { produto: 'p1', qtd: 3 }),
    L(3, 'pessoal', 'despesa', 'Transporte', 60, 'eu', 'Combustível'),
    L(4, 'pessoal', 'despesa', 'Lazer', 45, 'familia', 'Sorvete com as crianças'),
    L(5, 'negocio', 'receita', 'Vendas', 114.5, 'canecas', '5 canecas personalizadas', { produto: 'p3', qtd: 5 }),
    H(11, 'negocio', 'receita', 'Vendas', 236, 'cestas', '2 cestas românticas com desconto', { produto: 'p2', qtd: 2 }),
    H(13, 'negocio', 'receita', 'Vendas', 45, 'croche', '3 chaveiros em promoção', { produto: 'p5', qtd: 3 }),
    H(14, 'negocio', 'receita', 'Vendas', 179.8, 'croche', '2 ursinhos', { produto: 'p4', qtd: 2 }),
    L(6, 'negocio', 'despesa', 'Insumos e materiais', 210, 'cestas', '10 cestas de vime para as duas linhas de cestas', { insumo: 'i1', qtdCompra: 10 }),
    H(16, 'negocio', 'despesa', 'Insumos e materiais', 56, 'croche', 'Fio de algodão, 2 novelos de 200 g', { insumo: 'i4', qtdCompra: 400 }),
    H(12, 'negocio', 'despesa', 'Insumos e materiais', 81.6, 'cestas', 'Chocolate fino para as cestas', { insumo: 'i3', qtdCompra: 600 }),
    H(18, 'negocio', 'despesa', 'Embalagem e frete', 35, 'canecas', 'Caixas para as canecas', { produto: 'p3' }),
    L(8, 'negocio', 'despesa', 'Marketing e anúncios', 50, 'adm', 'Impulsionar post no Instagram'),
    L(10, 'negocio', 'receita', 'Aulas e oficinas', 360, 'croche', 'Oficina de crochê'),
  ] };
}

function dadosExemploBase() {
  return {
    versao: 1,
    modo: 'negocio',
    exemplo: true,
    pronto: false,
    nome: 'Lu',
    negocio: 'Mimos da Lu',
    salario: 2500,
    horasSemana: 25,
    revisaoInsumos: diasAtras(45),
    flags: {},
    retiradaMes: 1500,          // quanto foi transferido da conta do negócio para a pessoal
    pessoal: {
      despesas: [
        { id: 'd1', nome: 'Aluguel, luz e água',      valor: 900, cat: 'Casa',        pagoPor: 'pessoal' },
        { id: 'd2', nome: 'Mercado e feira',          valor: 650, cat: 'Alimentação', pagoPor: 'negocio' },
        { id: 'd3', nome: 'Transporte',               valor: 280, cat: 'Transporte',  pagoPor: 'pessoal' },
        { id: 'd4', nome: 'Plano de saúde e remédios', valor: 120, cat: 'Saúde',      pagoPor: 'pessoal' },
        { id: 'd5', nome: 'Escola e material',        valor: 250, cat: 'Família',     pagoPor: 'pessoal' },
        { id: 'd6', nome: 'Lazer e saídas',           valor: 200, cat: 'Lazer',       pagoPor: 'pessoal' },
        { id: 'd7', nome: 'Parcelas do cartão',       valor: 350, cat: 'Dívidas',     pagoPor: 'negocio' },
      ],
      rendas: [],               // ex.: salário CLT, renda do cônjuge, benefícios
    },
    centros: [
      { id: 'cestas',  nome: 'Cestas de presente', cor: '#2B6CB0' },
      { id: 'canecas', nome: 'Canecas',            cor: '#A8661A' },
      { id: 'croche',  nome: 'Crochê',             cor: '#9B4F96' },
      { id: 'adm',     nome: 'Administração',      cor: '#5F716B' },
    ],
    fixos: [
      { id: 'f1', nome: 'DAS do MEI (valor de exemplo)', valor: 76.9,  centro: 'adm' },
      { id: 'f2', nome: 'Internet e celular',            valor: 99.9,  centro: 'adm' },
      { id: 'f3', nome: 'Canva e ferramentas',           valor: 34.9,  centro: 'adm' },
      { id: 'f4', nome: 'Energia e espaço de trabalho',  valor: 120,   centro: 'adm' },
      { id: 'f5', nome: 'Anúncios no Instagram',         valor: 150,   centro: 'adm' },
      { id: 'f6', nome: 'Reserva para trocar a prensa',  valor: 60,    centro: 'canecas' },
    ],
    catReceitas: [
      { id: 'enc', nome: 'Encomendas sob medida', cor: '#B0453A' },
      { id: 'ofi', nome: 'Oficinas e aulas',      cor: '#1E7E74' },
    ],
    receitas: [
      { id: 'r1', nome: 'Kit festa sob encomenda',       valor: 280, horas: 4, cat: 'enc' },
      { id: 'r2', nome: 'Oficina de crochê (2 turmas)',  valor: 360, horas: 6, cat: 'ofi' },
    ],
    insumos: [
      { id: 'i1', nome: 'Cesta de vime', unidade: 'un', preco: 200, qtd: 10, perda: 0, atualizado: diasAtras(20) },
      { id: 'i2', nome: 'Celofane e laço (kit)', unidade: 'un', preco: 300, qtd: 50, perda: 0, atualizado: diasAtras(20) },
      { id: 'i3', nome: 'Chocolate fino', unidade: 'g', preco: 68, qtd: 500, perda: 0, atualizado: diasAtras(20) },
      { id: 'i4', nome: 'Fio de algodão', unidade: 'g', preco: 28, qtd: 200, perda: 0, atualizado: diasAtras(20) },
      { id: 'i5', nome: 'Enchimento (fibra)', unidade: 'g', preco: 40, qtd: 1000, perda: 0, atualizado: diasAtras(20) },
    ],
    produtos: [
      { id: 'p1', nome: 'Cesta café da manhã', emoji: '🧺', centro: 'cestas', preco: 129, minutos: 50, taxa: 5, lucro: 15, vendasMes: 14,
        materiais: [{ insumo: 'i1', qtd: 1 }, { nome: 'Geleia, biscoitos e café', valor: 42 }, { nome: 'Enfeites e papel', valor: 8.5 }, { insumo: 'i2', qtd: 1 }] },
      { id: 'p2', nome: 'Cesta romântica', emoji: '🍫', centro: 'cestas', preco: 119, minutos: 45, taxa: 5, lucro: 15, vendasMes: 9,
        materiais: [{ insumo: 'i1', qtd: 1 }, { insumo: 'i3', qtd: 250 }, { nome: 'Vela aromática', valor: 12 }, { insumo: 'i2', qtd: 1 }, { nome: 'Cartão', valor: 2 }] },
      { id: 'p3', nome: 'Caneca personalizada', emoji: '☕', centro: 'canecas', preco: 22.9, minutos: 20, taxa: 5, lucro: 15, vendasMes: 38,
        materiais: [{ nome: 'Caneca branca', valor: 7.5 }, { nome: 'Papel e tinta de sublimação', valor: 2.2 }, { nome: 'Caixa de papelão', valor: 3.5 }, { nome: 'Fita e cartão', valor: 1 }] },
      { id: 'p4', nome: 'Ursinho de crochê', emoji: '🧸', centro: 'croche', preco: 89.9, minutos: 240, taxa: 12, lucro: 15, vendasMes: 6,
        materiais: [{ insumo: 'i4', qtd: 100 }, { insumo: 'i5', qtd: 100 }, { nome: 'Olhos de segurança', valor: 1.5 }, { nome: 'Laço e embalagem', valor: 3 }] },
      { id: 'p5', nome: 'Chaveiro de crochê', emoji: '🔑', centro: 'croche', preco: 18, minutos: 35, taxa: 5, lucro: 15, vendasMes: 20,
        materiais: [{ insumo: 'i4', qtd: 12 }, { nome: 'Argola', valor: 0.52 }, { insumo: 'i5', qtd: 15 }, { nome: 'Olhinhos', valor: 0.4 }] },
    ],
  };
}

/* Ponto de partida de quem usa com os próprios dados: tudo zerado, só a estrutura. */
function dadosVazio() {
  const desp = [['Aluguel, luz e água', 'Casa'], ['Mercado e feira', 'Alimentação'], ['Transporte', 'Transporte'],
    ['Plano de saúde e remédios', 'Saúde'], ['Escola e material', 'Família'], ['Lazer e saídas', 'Lazer'], ['Parcelas e dívidas', 'Dívidas']];
  const fix = ['DAS do MEI', 'Internet e celular', 'Energia e espaço de trabalho', 'Divulgação e anúncios', 'Ferramentas e assinaturas'];
  return {
    versao: 1, modo: null, exemplo: false, pronto: false, nome: '', negocio: '',
    salario: 1500, horasSemana: 30, revisaoInsumos: null, flags: {}, retiradaMes: 0,
    pessoal: { despesas: desp.map(([nome, cat], i) => ({ id: 'd' + (i + 1), nome, valor: 0, cat, pagoPor: 'pessoal' })), rendas: [] },
    centros: [
      { id: 'geral', nome: 'Meus produtos', cor: '#2B6CB0' },
      { id: 'adm',   nome: 'Administração', cor: '#5F716B' },
    ],
    fixos: fix.map((nome, i) => ({ id: 'f' + (i + 1), nome, valor: 0, centro: 'adm' })),
    catReceitas: catReceitasPadrao(), receitas: [], insumos: [], produtos: [],
    cats: catsPadrao(), centrosPessoais: centrosPessoaisPadrao(), cartoes: [], recorrentes: [], lancs: [],
  };
}

/* Garante que dados salvos por versões antigas tenham todos os campos. */
function normalizar(d) {
  d.flags = d.flags || {};
  d.fixos = d.fixos || [];
  d.produtos = d.produtos || [];
  d.centros = d.centros && d.centros.length ? d.centros : [{ id: 'adm', nome: 'Administração', cor: '#5F716B' }];
  d.receitas = d.receitas || [];
  d.catReceitas = d.catReceitas || catReceitasPadrao();
  d.pessoal = d.pessoal || { despesas: [], rendas: [] };
  d.pessoal.despesas = d.pessoal.despesas || [];
  d.pessoal.rendas = d.pessoal.rendas || [];
  d.retiradaMes = d.retiradaMes || 0;
  d.cats = d.cats || catsPadrao();
  d.centrosPessoais = d.centrosPessoais || centrosPessoaisPadrao();
  d.lancs = d.lancs || [];
  d.cartoes = d.cartoes || [];
  d.recorrentes = d.recorrentes || [];
  d.insumos = d.insumos || [];
  d.cats.forEach(c => { if (c.tipo === 'despesa' && c.custo === undefined) Object.assign(c, flagsCat(c.bolso, c.tipo, c.nome)); });
  if (!d.cats.some(c => c.bolso === 'negocio' && c.tipo === 'despesa' && c.custo === 'mao')) {
    d.cats.push(Object.assign({ id: 'cpl' + d.cats.length, nome: 'Pró-labore (retirada)', tipo: 'despesa', bolso: 'negocio', cor: '#9B4F96' }, flagsCat('negocio', 'despesa', 'Pró-labore (retirada)')));
  }
  if (!d.modo && (d.pronto || d.produtos.length)) d.modo = 'negocio';
  if (typeof d.exemplo !== 'boolean') d.exemplo = d.negocio === 'Mimos da Lu';
  return d;
}

if (typeof module !== 'undefined') module.exports = { dadosExemplo, dadosVazio, normalizar };
