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
    ['negocio', 'despesa', ['Insumos e materiais', 'Taxas e tarifas', 'Impostos (DAS)', 'Marketing e anúncios', 'Embalagem e frete', 'Equipamentos', 'Outras despesas']],
    ['negocio', 'receita', ['Vendas', 'Encomendas e serviços', 'Aulas e oficinas', 'Outras receitas']],
  ];
  const lista = [];
  grupos.forEach(([bolso, tipo, nomes]) => nomes.forEach((nome, i) => lista.push({ id: 'c' + (lista.length + 1), nome, tipo, bolso, cor: CORES_CAT[i % CORES_CAT.length] })));
  return lista;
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
  const dataConsulta = dataAtras(35);
  return { ...dadosExemploBase(), cats, centrosPessoais: centrosPessoaisPadrao(), cartoes: [cartao], lancs: [
    L(7, 'pessoal', 'receita', 'Salário', 1500, 'eu', 'Pró-labore da loja'),
    L(9, 'pessoal', 'despesa', 'Lazer', 129.9, 'familia', 'Presente de aniversário em 3x', { forma: 'cartao', cartao: 'k1', parcelas: 3 }),
    L(12, 'pessoal', 'despesa', 'Educação', 240, 'familia', 'Material escolar em 2x', { forma: 'cartao', cartao: 'k1', parcelas: 2 }),
    L(35, 'pessoal', 'despesa', 'Saúde', 300, 'eu', 'Consulta e exames', { forma: 'cartao', cartao: 'k1', parcelas: 1 }),
    { id: 'lp1', data: dataAtras(23), valor: 300, tipo: 'fatura', bolso: 'pessoal', cartao: 'k1', fatura: faturaMes(cartao, dataConsulta), cat: '', centro: '', obs: 'Fatura paga', criado: Date.now() - 23000 },
    L(1, 'pessoal', 'despesa', 'Alimentação', 184.3, 'casa', 'Mercado do mês'),
    L(2, 'negocio', 'receita', 'Vendas', 387, 'cestas', '3 cestas café da manhã, pedidos do fim de semana'),
    L(3, 'pessoal', 'despesa', 'Transporte', 60, 'eu', 'Combustível'),
    L(4, 'pessoal', 'despesa', 'Lazer', 45, 'familia', 'Sorvete com as crianças'),
    L(5, 'negocio', 'receita', 'Vendas', 114.5, 'canecas', '5 canecas personalizadas'),
    L(6, 'negocio', 'despesa', 'Insumos e materiais', 210, 'cestas', 'Cestas de vime e enfeites'),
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
    produtos: [
      { id: 'p1', nome: 'Cesta café da manhã', emoji: '🧺', centro: 'cestas', preco: 129, minutos: 50, taxa: 5, lucro: 15, vendasMes: 14,
        materiais: [{ nome: 'Cesta de vime', valor: 18 }, { nome: 'Geleia, biscoitos e café', valor: 42 }, { nome: 'Enfeites e papel', valor: 8.5 }, { nome: 'Celofane e laço', valor: 6 }] },
      { id: 'p2', nome: 'Cesta romântica', emoji: '🍫', centro: 'cestas', preco: 119, minutos: 45, taxa: 5, lucro: 15, vendasMes: 9,
        materiais: [{ nome: 'Cesta', valor: 22 }, { nome: 'Chocolates', valor: 34 }, { nome: 'Vela aromática', valor: 12 }, { nome: 'Embalagem e cartão', valor: 8 }] },
      { id: 'p3', nome: 'Caneca personalizada', emoji: '☕', centro: 'canecas', preco: 22.9, minutos: 20, taxa: 5, lucro: 15, vendasMes: 38,
        materiais: [{ nome: 'Caneca branca', valor: 7.5 }, { nome: 'Papel e tinta de sublimação', valor: 2.2 }, { nome: 'Caixa de papelão', valor: 3.5 }, { nome: 'Fita e cartão', valor: 1 }] },
      { id: 'p4', nome: 'Ursinho de crochê', emoji: '🧸', centro: 'croche', preco: 89.9, minutos: 240, taxa: 12, lucro: 15, vendasMes: 6,
        materiais: [{ nome: 'Fio de algodão', valor: 14 }, { nome: 'Enchimento', valor: 4 }, { nome: 'Olhos de segurança', valor: 1.5 }, { nome: 'Laço e embalagem', valor: 3 }] },
      { id: 'p5', nome: 'Chaveiro de crochê', emoji: '🔑', centro: 'croche', preco: 18, minutos: 35, taxa: 5, lucro: 15, vendasMes: 20,
        materiais: [{ nome: 'Fio e argola', valor: 2.2 }, { nome: 'Enchimento e olhinhos', valor: 1 }] },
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
    catReceitas: catReceitasPadrao(), receitas: [], produtos: [],
    cats: catsPadrao(), centrosPessoais: centrosPessoaisPadrao(), cartoes: [], lancs: [],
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
  if (!d.modo && (d.pronto || d.produtos.length)) d.modo = 'negocio';
  if (typeof d.exemplo !== 'boolean') d.exemplo = d.negocio === 'Mimos da Lu';
  return d;
}

if (typeof module !== 'undefined') module.exports = { dadosExemplo, dadosVazio, normalizar };
