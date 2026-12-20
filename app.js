'use strict';
/* Prospera — interface. Os cálculos ficam em calc.js; os dados de exemplo em data.js. */

const CHAVE = 'prospera:v1';
const CHAVE_ANTIGA = 'precocerto:v1';
const APP = 'Prospera';
let S = null;                       // dados do negócio e da vida pessoal
let memoria = null;                 // plano B se o navegador não deixar gravar
function hojeIso() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const UI = { aba: 'inicio', prod: null, passo: 0, simPreco: null, form: null, rascunho: null, conf: null, refazendo: false,
  mes: hojeIso().slice(0, 7), filtro: 'negocio', lanc: null, catsAberto: false, recAberto: false, rec: null, insAberto: false, ins: null };

/* ── utilitários ─────────────────────────────────────────────────────────── */
const $ = (sel, raiz) => (raiz || document).querySelector(sel);
const $$ = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));
const f2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const f0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl = v => f2.format(Math.abs(v) < 0.005 ? 0 : v);
const brl0 = v => f0.format(Math.abs(v) < 0.5 ? 0 : Math.round(v));
const dec1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pct = v => Math.round(v * 100) + '%';
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nome1 = t => String(t || '').trim().split(/\s+/)[0] || '';
const novoId = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1e3).toString(36);
const mesAtual = () => { const t = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const soMes = () => new Date().toLocaleDateString('pt-BR', { month: 'long' });

function gravar() {
  const txt = JSON.stringify(S);
  memoria = txt;
  try { localStorage.setItem(CHAVE, txt); } catch (e) { /* segue em memória */ }
  try { window.claude?.hot?.snapshot(() => ({ S })); } catch (e) { /* sem recarga viva */ }
}
function carregar() {
  for (const k of [CHAVE, CHAVE_ANTIGA]) {
    let txt = null;
    try { txt = localStorage.getItem(k); } catch (e) { txt = null; }
    if (!txt) continue;
    try {
      const d = JSON.parse(txt);
      if (d && d.versao === 1 && Array.isArray(d.produtos) && d.pessoal) return normalizar(d);
    } catch (e) { /* tenta o próximo */ }
  }
  return null;
}

/* ── ícones ──────────────────────────────────────────────────────────────── */
const svg = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra || ''}>${d}</svg>`;
const I = {
  casa: svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>'),
  etiqueta: svg('<path d="M3 12.5V4h8.5L21 13.5 13.5 21 3 12.5Z"/><circle cx="7.5" cy="8.5" r="1.3"/>'),
  pizza: svg('<path d="M12 3a9 9 0 1 0 9 9h-9V3Z"/><path d="M15 3.6A9 9 0 0 1 20.4 9H15V3.6Z"/>'),
  pessoa: svg('<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>'),
  engrenagem: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
  voltar: svg('<path d="M15 5 8 12l7 7"/>'),
  dir: svg('<path d="m9 5 7 7-7 7"/>'),
  mais: svg('<path d="M12 5v14"/><path d="M5 12h14"/>'),
  x: svg('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'),
  lista: svg('<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><path d="M4.5 6h.01"/><path d="M4.5 12h.01"/><path d="M4.5 18h.01"/>'),
  seta: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
  ok: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  alerta: svg('<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4.5"/><path d="M12 17.5v.01"/>'),
};
const ROTULO = {
  ok: ['Paga sua hora', I.ok],
  atencao: ['Paga parte da hora', I.alerta],
  critico: ['Paga pouco', I.alerta],
};
const chip = st => `<span class="chip ${st}">${ROTULO[st][1]}${ROTULO[st][0]}</span>`;

/* ── aviso rápido ────────────────────────────────────────────────────────── */
let tAviso = null;
function aviso(txt) {
  const el = $('#toast');
  el.textContent = txt;
  el.classList.add('on');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => el.classList.remove('on'), 3600);
}

/* ── desenho principal ───────────────────────────────────────────────────── */
function render(manterRolagem) {
  const y = window.scrollY;
  const sobre = $('.sobre');
  const yProd = sobre ? sobre.scrollTop : 0;
  const app = $('#app');
  if (!S.pronto) {
    app.innerHTML = viewAssistente();
    $('#camada').innerHTML = '';
    document.body.style.overflow = '';
  } else {
    const ctx = contexto(S), m = mensal(S, ctx), pe = pessoal(S, m, ctx);
    if (!abasDoModo().includes(UI.aba) && UI.aba !== 'resumo') UI.aba = 'inicio';
    const fin = S.modo === 'financas';
    const corpo = { inicio: fin ? viewInicioFin : viewInicio, produtos: viewProdutos, custos: viewCustos, pessoal: viewPessoal, extrato: viewExtrato, resumo: viewResumo }[UI.aba](ctx, m, pe);
    app.innerHTML = corpo + navegacao() + fab();
    $('#camada').innerHTML = UI.form ? viewForm(ctx) : UI.prod ? viewProduto(UI.prod, ctx, m, pe) : '';
    if (UI.lanc) abrirFolha(htmlLanc(), false);
    else if (UI.catsAberto) abrirFolha(htmlCats());
    else if (UI.recAberto) abrirFolha(htmlRec(), false);
    else if (UI.insAberto) abrirFolha(htmlIns(), false);
    document.body.style.overflow = (UI.prod || UI.form) ? 'hidden' : '';
  }
  liveTextos();
  if (S.pronto) { if (UI.form) atualizarPrevia(); else if (UI.prod) atualizarSim(); }
  if (manterRolagem) {
    window.scrollTo(0, y);
    const novo = $('.sobre');
    if (novo && sobre) novo.scrollTop = yProd;
  }
}

function abasDoModo() { return S.modo === 'financas' ? ['inicio', 'extrato'] : ['inicio', 'produtos', 'custos', 'pessoal', 'extrato']; }
function navegacao() {
  const todas = { inicio: ['Início', I.casa], produtos: ['Produtos', I.etiqueta], custos: ['Negócio', I.pizza], pessoal: ['Pessoal', I.pessoa], extrato: ['Extrato', I.lista] };
  const abas = abasDoModo();
  return `<nav class="nav" style="grid-template-columns:repeat(${abas.length},1fr)" aria-label="Seções">${abas.map(id =>
    `<button data-a="aba" data-v="${id}" ${(UI.aba === 'resumo' ? 'extrato' : UI.aba) === id ? 'aria-current="page"' : ''}>${todas[id][1]}${todas[id][0]}</button>`).join('')}</nav>`;
}
const fab = () => `<button class="fab" data-a="lanc" aria-label="Novo lançamento: registrar receita ou despesa">${I.mais}Lançar</button>`;

function topo(titulo, sub, marca) {
  return `<header class="topo"><div>${marca ? `<span class="marca">${APP}</span>` : ''}<h1>${titulo}</h1>${sub ? `<small>${sub}</small>` : ''}</div>
    <button class="icon-btn" data-a="ajustes" aria-label="Ajustes e backup">${I.engrenagem}</button></header>`;
}

/* campo numérico que edita o valor direto na lista */
const campoValor = (tipo, id, v, rot, extra, cls) =>
  `<input class="ev num ${cls || ''}" type="number" inputmode="decimal" min="0" step="0.01" value="${v}" data-edit="${tipo}:${id}${extra != null ? ':' + extra : ''}" aria-label="${esc(rot)}">`;

/* ── 1. INÍCIO ───────────────────────────────────────────────────────────── */
function dicas(ctx, m, pe) {
  const l = [];
  if (pe.pagoNegocio > 0) {
    l.push({ t: 'alerta', h: `<b>${brl0(pe.pagoNegocio)}</b> de contas pessoais saem do caixa do negócio (${pct(pe.indiceMistura)} do faturamento). Fica difícil saber se o problema é o negócio ou a sua vida.`, a: ['pessoal', 'Separar as contas'] });
  }
  const piores = m.itens.filter(i => i.c.status === 'critico').sort((a, b) => a.c.razao - b.c.razao);
  if (piores.length) {
    const { p, c } = piores[0];
    const salto = c.sugerido / p.preco;
    l.push({
      t: 'alerta',
      h: `<b>${esc(p.nome)}</b> paga só <b>${brl(c.ganhoHora)}</b> por hora, e você quer ${brl(ctx.valorHora)}. O preço sugerido é ${brl(c.sugerido)}.` +
        (salto > 1.6 ? ` Como é um salto grande, vale subir aos poucos, reduzir o tempo de produção ou vender como peça premium.` : ''),
      a: ['produto:' + p.id, 'Simular preço'],
    });
  }
  if (m.uso < 0.85 && m.itens.length) {
    const melhor = [...m.itens].sort((a, b) => b.c.ganhoHora - a.c.ganhoHora)[0];
    const livres = ctx.horasMes - m.horas;
    l.push({ t: 'info', h: `Você usou ${pct(m.uso)} das suas horas. Ainda tem <b>${Math.round(livres)} h livres</b> no mês. <b>${esc(melhor.p.nome)}</b> é o que mais rende: ${brl(melhor.c.ganhoHora)} por hora.`, a: ['produto:' + melhor.p.id, 'Ver produto'] });
  }
  if (pe.precisaTirar > 0 && Math.abs(pe.precisaTirar - S.salario) > S.salario * 0.05) {
    l.push({ t: 'info', h: `Suas contas pessoais pedem <b>${brl0(pe.precisaTirar)}</b> por mês (já descontadas outras rendas), mas seu salário-alvo é ${brl0(S.salario)}.`, a: ['salario-vida', 'Usar ' + brl0(pe.precisaTirar) + ' como salário'] });
  }
  const est = dicasEstoque(estoqueAtual());
  if (est.length) l.splice(l.length && l[0].t === 'alerta' ? 1 : 0, 0, { t: est[0][0] === 'alerta' ? 'alerta' : 'info', h: est[0][1].replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), a: ['custos', 'Ver estoque'] });
  const dias = S.revisaoInsumos ? Math.floor((Date.now() - Date.parse(S.revisaoInsumos)) / 864e5) : 999;
  if (dias > 30) l.push({ t: 'info', h: `Faz <b>${dias} dias</b> que você não revisa o preço dos insumos. Se algo subiu, seus preços já estão defasados.`, a: ['revisei', 'Já revisei os preços'] });
  const campea = [...m.itens].sort((a, b) => b.c.ganhoHora - a.c.ganhoHora)[0];
  if (campea && campea.c.status === 'ok') l.push({ t: 'bom', h: `<b>${esc(campea.p.nome)}</b> é a sua campeã: rende ${brl(campea.c.ganhoHora)} por hora, ${dec1(campea.c.razao)}x o que você precisa.`, a: null });
  if (!S.flags.backup) l.push({ t: 'info', h: 'Seus dados ficam só neste aparelho. Faça um backup para não perder nada.', a: ['ajustes', 'Fazer backup'] });
  return l.slice(0, 4);
}

function viewInicio(ctx, m, pe) {
  const sd = saude(S, ctx, m, pe);
  const prog = S.salario > 0 ? limitar(m.sobra / S.salario, 0, 1) : 0;
  const msg = m.sobra >= S.salario
    ? `<b>Meta batida.</b> O negócio gerou o seu salário e ainda sobrou ${brl0(m.sobra - S.salario)}.`
    : `Faltam <b>${brl0(m.falta)}</b> para o negócio pagar o seu salário de ${brl0(S.salario)}. Veja abaixo como chegar lá.`;
  const dc = dicas(ctx, m, pe);
  const maxH = Math.max(ctx.valorHora * 1.35, ...m.itens.map(i => i.c.ganhoHora));
  const ordem = [...m.itens].sort((a, b) => b.c.ganhoHora - a.c.ganhoHora);
  const eqPct = isFinite(m.equilibrio) && m.equilibrio > 0 ? limitar(m.receita / m.equilibrio, 0, 1) : 0;
  const unid = ordem[0];
  const faltaUn = unid && unid.c.contribUn > 0 ? Math.ceil(m.falta / unid.c.contribUn) : 0;
  const feitos = sd.lista.filter(p => p.feito).length;
  const pend = sd.lista.filter(p => !p.feito).length;
  const mesHoje = hojeIso().slice(0, 7), rN = extrato(S, mesHoje, 'negocio'), rP = extrato(S, mesHoje, 'pessoal');
  const rMis = pe.pagoNegocio > 0
    ? `<div class="alerta"><b>${brl0(pe.pagoNegocio)}</b> das suas contas pessoais saíram do caixa do negócio. É <b>${pct(pe.indiceMistura)}</b> do que você fatura. <button class="link" data-a="aba" data-v="pessoal">Separar agora ${I.seta}</button></div>`
    : `<div class="alerta bom"><b>Contas separadas.</b> O resultado do negócio mostra só o negócio.</div>`;

  return `${topo('Oi' + (nome1(S.nome) ? ', ' + esc(nome1(S.nome)) : '!'), esc(S.negocio || 'Seu negócio') + ' · ' + mesAtual(), true)}
  <main class="pilha">
    ${bannerAlertas(alertasContas(S, hojeIso()).filter(a => a.nivel === 'alerta'))}
    <section class="card hero" aria-label="Resultado do mês">
      <div class="rot">Previsto para ${soMes()}: o negócio gera</div>
      <div class="grande num">${brl0(m.sobra)}</div>
      <div class="meta">depois de materiais, taxas e custos fixos</div>
      <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog * 100)}" aria-label="Quanto do salário já foi coberto"><i style="width:${Math.round(prog * 100)}%"></i></div>
      <div class="msg">${pct(prog)} do seu salário de ${brl0(S.salario)}. ${msg}</div>
    </section>

    ${m.itens.length ? '' : `<section class="card vazio"><h2>Cadastre seu primeiro produto</h2>
      <p>Com o produto cadastrado, o Prospera calcula o preço ideal, quanto cada hora rende e muito mais.</p>
      <button class="btn" data-a="novo-prod">Cadastrar produto</button></section>`}

    <div class="duo">
      <section class="card kpi">
        <div class="rot">Você ganha por hora</div>
        <div class="val num">${brl(m.ganhoHoraReal)}</div>
        ${chip(m.ganhoHoraReal >= ctx.valorHora ? 'ok' : m.ganhoHoraReal >= ctx.valorHora * 0.7 ? 'atencao' : 'critico')}
        <div class="peq" style="margin-top:8px">Sua meta: ${brl(ctx.valorHora)}</div>
      </section>
      <section class="card kpi">
        <div class="rot">Horas de produção</div>
        <div class="val num">${Math.round(m.horas)} h</div>
        <div class="trilho"><i style="width:${Math.round(limitar(m.uso, 0, 1) * 100)}%"></i></div>
        <div class="peq">de ${Math.round(ctx.horasMes)} h no mês (${pct(m.uso)})</div>
      </section>
    </div>

    <section class="card">
      <div class="cab"><h2>Negócio × Pessoal</h2><span class="sub">cada um no seu bolso</span></div>
      <div class="bolsos">
        <div class="bolso"><h3><i style="background:var(--brand)"></i>Negócio</h3>
          <div class="li"><span>Gerou</span><b class="num">${brl0(m.sobra)}</b></div>
          <div class="li"><span>Retirou</span><b class="num">${brl0(pe.retiradaTotal)}</b></div>
          <div class="res"><span>Ficou</span><span class="num ${pe.resultadoNegocio < 0 ? 'neg' : 'pos'}">${brl0(pe.resultadoNegocio)}</span></div></div>
        <div class="bolso"><h3><i style="background:var(--accent)"></i>Pessoal</h3>
          <div class="li"><span>Entrou</span><b class="num">${brl0(pe.entrou)}</b></div>
          <div class="li"><span>Gastou</span><b class="num">${brl0(pe.despesas)}</b></div>
          <div class="res"><span>Ficou</span><span class="num ${pe.resultadoPessoal < 0 ? 'neg' : 'pos'}">${brl0(pe.resultadoPessoal)}</span></div></div>
      </div>
      ${rMis}
    </section>

    ${cardContas()}
    ${cardFechamento()}
    <section class="card" aria-label="Registrado no extrato">
      <div class="cab"><h2>Registrado no extrato</h2><span class="sub">${soMes()}</span></div>
      ${S.lancs.length ? `<div class="bolsos">
        <div class="bolso"><h3><i style="background:var(--brand)"></i>Negócio</h3>
          <div class="li"><span>Entrou</span><b class="num">${brl0(rN.receitas)}</b></div>
          <div class="li"><span>Saiu</span><b class="num">${brl0(rN.despesas)}</b></div>
          <div class="res"><span>Saldo</span><span class="num ${rN.saldo < 0 ? 'neg' : 'pos'}">${brl0(rN.saldo)}</span></div></div>
        <div class="bolso"><h3><i style="background:var(--accent)"></i>Pessoal</h3>
          <div class="li"><span>Entrou</span><b class="num">${brl0(rP.receitas)}</b></div>
          <div class="li"><span>Saiu</span><b class="num">${brl0(rP.despesas)}</b></div>
          <div class="res"><span>Saldo</span><span class="num ${rP.saldo < 0 ? 'neg' : 'pos'}">${brl0(rP.saldo)}</span></div></div></div>
        <button class="link" data-a="aba" data-v="extrato" style="margin-top:10px">Ver o extrato ${I.seta}</button>`
      : `<p class="eq-txt">O que está acima é a previsão, calculada com os seus preços e vendas. Para comparar com o que realmente aconteceu, registre vendas e gastos com o botão <b>Lançar</b>.</p>`}
    </section>

    <section class="card" aria-label="Saúde do negócio">
      <div class="cab"><h2>Saúde do negócio</h2><span class="sub">${feitos} de ${sd.lista.length} passos</span></div>
      <div class="saude">
        <div class="anel">${anel(sd.nota)}<div class="t"><b class="num">${sd.nota}</b><span>de 100</span></div></div>
        <div class="partes">
          ${parte('Salário coberto', sd.salario)}${parte('Preços saudáveis', sd.precos)}${parte('Cadastro completo', sd.cadastro)}
        </div>
      </div>
      <p class="nota">A nota soma 40% do salário coberto, 40% dos preços e 20% do cadastro. Cada passo que você completa sobe a nota.</p>
    </section>

    <section class="card">
      <div class="cab"><h2>Onde melhorar</h2></div>
      ${m.potencial > 1 ? `<div class="destaque"><b class="num">+${brl0(m.potencial)} por mês</b><span>se você usar os preços sugeridos e vender o mesmo tanto.</span>
        <button class="link" data-a="aba" data-v="produtos">Ver os preços sugeridos ${I.seta}</button></div>` : ''}
      ${dc.map(d => `<div class="dica"><span class="pt ${d.t === 'bom' ? 'bom' : d.t === 'info' ? 'info' : ''}"></span><div><p>${d.h}</p>
        ${d.a ? `<button class="link" data-a="dica" data-v="${esc(d.a[0])}">${esc(d.a[1])} ${I.seta}</button>` : ''}</div></div>`).join('')}
    </section>

    ${m.itens.length ? `<section class="card">
      <div class="cab"><h2>Quanto cada produto paga por hora</h2></div>
      <div class="rank">${ordem.map(({ p, c }) => `<div><div class="l"><span>${esc(p.nome)}</span><span class="num">${brl(c.ganhoHora)}/h</span></div>
        <div class="pista"><i class="${c.status}" style="width:${Math.max(2, Math.round(limitar(c.ganhoHora / maxH, 0, 1) * 100))}%"></i><u style="left:calc(${(ctx.valorHora / maxH * 100).toFixed(1)}% - 1px)"></u></div>
        <div style="margin-top:6px">${chip(c.status)}</div></div>`).join('')}</div>
      <div class="legenda"><u></u>Traço preto: a hora que você quer ganhar (${brl(ctx.valorHora)}).</div>
    </section>` : ''}

    <section class="card">
      <div class="cab"><h2>Ponto de equilíbrio</h2></div>
      <div class="eq" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(eqPct * 100)}" aria-label="Faturamento em relação ao ponto de equilíbrio"><i style="width:${Math.round(eqPct * 100)}%"></i><u></u><em>${isFinite(m.equilibrio) ? brl0(m.equilibrio) : '—'}</em></div>
      <p class="eq-txt">Você faturou <b>${brl0(m.receita)}</b>. Para pagar os custos fixos e o seu salário com a mistura de produtos de hoje, o negócio precisa faturar <b>${isFinite(m.equilibrio) ? brl0(m.equilibrio) : '—'}</b>.
      ${faltaUn > 0 ? ` Seriam cerca de <b>${faltaUn} unidades a mais</b> de ${esc(unid.p.nome)}, ou ${Math.round(faltaUn * unid.c.h)} h de trabalho.` : ''}</p>
    </section>

    <section class="card">
      <div class="cab"><h2>Complete seu negócio</h2><span class="sub">${pend} passos para fechar</span></div>
      <div class="trilho" style="height:10px;margin:0 0 8px"><i style="width:${Math.round(feitos / sd.lista.length * 100)}%"></i></div>
      <div class="passos">${sd.lista.map(p => `<div class="passo ${p.feito ? 'feito' : ''}"><span class="tick">${I.ok}</span>
        <div><b>${p.txt}${p.extra ? ' <span style="color:var(--ink3);font-weight:500">(' + p.extra + ')</span>' : ''}</b>${p.feito ? '' : `<small>${p.ganho}</small>`}</div></div>`).join('')}</div>
    </section>
    ${S.exemplo ? '<p class="nota" style="text-align:center">Estes são dados de exemplo. Em Ajustes, "Começar do zero" limpa tudo para você usar os seus.</p>' : ''}
  </main>`;
}

function anel(nota) {
  const r = 46, c = 2 * Math.PI * r, cor = nota >= 70 ? '#1E9A6E' : nota >= 40 ? '#E39B1B' : '#D9503F';
  return `<svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="${r}" fill="none" stroke="#DCE4E1" stroke-width="11"/>
    <circle cx="56" cy="56" r="${r}" fill="none" stroke="${cor}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(c * nota / 100).toFixed(1)} ${c.toFixed(1)}"/></svg>`;
}
function parte(rot, v) {
  return `<div class="parte"><div class="l"><span>${rot}</span><b class="num">${pct(v)}</b></div><div class="trilho"><i style="width:${Math.round(v * 100)}%"></i></div></div>`;
}

/* ── 2. PRODUTOS ─────────────────────────────────────────────────────────── */
function viewProdutos(ctx, m) {
  const ordem = [...m.itens].sort((a, b) => a.c.razao - b.c.razao);
  const nomeC = id => (S.centros.find(c => c.id === id) || { nome: '', cor: '#999' });
  return `${topo('Seus produtos', 'do que mais precisa de atenção ao que está bem')}
  <main class="pilha">
    ${m.itens.length ? '<p class="sub" style="color:var(--ink2);font-size:14.5px">Toque em um produto para ver como o preço é formado e simular outro valor.</p>' : ''}
    ${m.itens.length >= 2 ? blocoRentabProdutos(m, 3) : ''}
    ${ordem.length ? '' : `<section class="card vazio"><h2>Nenhum produto ainda</h2><p>Cadastre o que você vende. Informe os insumos e o tempo de produção, e o Prospera calcula o preço.</p></section>`}
    ${ordem.map(({ p, c }) => {
      const cn = nomeC(p.centro);
      return `<button class="prod" data-a="produto" data-v="${p.id}"><span class="av" aria-hidden="true">${p.emoji}</span>
        <span><h3>${esc(p.nome)}</h3><span class="cn"><i style="background:${cn.cor}"></i>${esc(cn.nome)}</span>
        <span class="lin"><span class="p">Você cobra <b class="num">${brl(p.preco)}</b></span>${chip(c.status)}</span>
        <span class="ideal" style="display:block">Rende <b class="num">${brl(c.ganhoHora)}/h</b>.
        ${c.sugerido > p.preco ? `Sugerido: <b class="num">${brl(c.sugerido)}</b> (+${brl(c.sugerido - p.preco)})` : 'Seu preço já cobre o sugerido.'}</span></span></button>`;
    }).join('')}
    <button class="btn" data-a="novo-prod">Cadastrar novo produto</button>
  </main>`;
}

/* tela cheia de um produto: formação do preço + simulador */
function viewProduto(id, ctx) {
  const p = S.produtos.find(x => x.id === id);
  if (!p) return '';
  const c = calcProduto(p, ctx);
  const preco = UI.simPreco == null ? p.preco : UI.simPreco;
  const min = Math.max(1, Math.floor((c.materiais + c.fixos) * 0.8));
  const max = Math.ceil(Math.max(c.sugerido * 1.5, p.preco * 1.3));
  const partes = [['Materiais', c.materiais, '#2B6CB0'], ['Seu trabalho', c.trabalho, '#0E5E50'], ['Custos fixos', c.fixos, '#8A9792'], ['Taxas', c.taxasIdeal, '#8E6BB8'], ['Lucro', c.lucroIdeal, '#F0623F']];
  return `<div class="sobre" role="dialog" aria-modal="true" aria-label="${esc(p.nome)}"><div>
    <div class="barra-topo"><button class="icon-btn" data-a="fechar" aria-label="Voltar">${I.voltar}</button><h1>${p.emoji} ${esc(p.nome)}</h1><button class="btn peq sec" data-a="editar" style="margin-left:auto;min-height:40px">Editar</button></div>
    <div class="pilha">
      <section class="card">
        <div class="cab"><h2>Como o preço é formado</h2><span class="sub">preço ideal</span></div>
        <div class="composto" role="img" aria-label="Composição do preço ideal">${partes.map(([r, v, cor]) => `<i style="flex:${Math.max(v, 0.01)};background:${cor}" title="${r}"></i>`).join('')}</div>
        <div class="leg">${partes.map(([r, v, cor]) => `<div class="li"><i style="background:${cor}"></i><span>${r}<small>${pct(v / c.ideal)}</small></span><b class="num">${brl(v)}</b></div>`).join('')}
          <div class="li t"><i style="background:transparent"></i><span>Preço ideal</span><b class="num">${brl(c.ideal)}</b></div></div>
        <p class="nota">Sugerimos <b>${brl(c.sugerido)}</b>: o ideal arredondado para cima, terminando em ,90. O trabalho é calculado com a sua hora de ${brl(ctx.valorHora)}. Taxas de ${p.taxa}% e lucro de ${p.lucro}%.</p>
      </section>

      <section class="card">
        <div class="cab"><h2>E se eu cobrar outro preço?</h2></div>
        <div class="sim-preco"><b class="num" id="s-preco">${brl(preco)}</b></div>
        <input type="range" id="s-range" min="${min}" max="${max}" step="0.5" value="${preco}" aria-label="Preço de venda">
        <div class="atalhos"><button data-a="sim" data-v="${p.preco}">Preço atual<br>${brl(p.preco)}</button><button data-a="sim" data-v="${c.sugerido}">Sugerido<br>${brl(c.sugerido)}</button></div>
        <div class="resultado">
          <div><div class="rot">Você ganha por hora</div><div class="v num" id="s-hora">—</div></div>
          <div><div class="rot">Lucro por unidade</div><div class="v num" id="s-lucro">—</div></div>
          <div><div class="rot">Margem real</div><div class="v num" id="s-margem">—</div></div>
          <div><div class="rot">Sobra no mês (${p.vendasMes} vendas)</div><div class="v num" id="s-mes">—</div></div>
        </div>
        <div id="s-chip"></div>
        <p class="nota" id="s-nota"></p>
        <button class="btn" data-a="aplicar" style="margin-top:12px">Usar este preço</button>
      </section>

      <section class="card">
        <div class="cab"><h2>Ajustar</h2></div>
        <div class="passo-num"><span>Tempo para fazer</span><div class="stepper"><button data-a="min" data-v="-5" aria-label="Menos 5 minutos">−</button><b class="num">${p.minutos} min</b><button data-a="min" data-v="5" aria-label="Mais 5 minutos">+</button></div></div>
        <div class="passo-num"><span>Vendas no mês</span><div class="stepper"><button data-a="vend" data-v="-1" aria-label="Uma venda a menos">−</button><b class="num">${p.vendasMes}</b><button data-a="vend" data-v="1" aria-label="Uma venda a mais">+</button></div></div>
      </section>

      <section class="card">
        <div class="cab"><h2>Insumos de uma unidade</h2><span class="sub num">${brl(c.materiais)}</span></div>
        ${p.materiais.length ? p.materiais.map((x, i) => {
          if (!x.insumo) return `<div class="insumo"><span>${esc(x.nome)}<small>custo avulso</small></span>${campoValor('mat', p.id, x.valor, 'Valor de ' + x.nome, i)}</div>`;
          const ins = ctx.ins[x.insumo], un = ins ? ins.unidade : '', outros = usoInsumo(S, x.insumo).filter(u => u.p.id !== p.id).map(u => u.p.nome);
          return `<div class="insumo"><span>${esc(ins ? ins.nome : 'Insumo removido')}<small>${x.qtd} ${esc(un)} × ${brlU(custoUnitIns(ins))}/${esc(un)} = ${brl(custoMat(x, ctx))}${outros.length ? ' · também em ' + esc(outros.join(', ')) : ''}</small></span><span class="qtd">${campoValor('matq', p.id, x.qtd, 'Quantidade de ' + (ins ? ins.nome : 'insumo'), i)}<em>${esc(un)}</em></span></div>`;
        }).join('') : '<p class="nota">Nenhum insumo cadastrado. Toque em Editar para adicionar.</p>'}
        <p class="nota">O preço de um insumo mudou? Corrija o valor aqui e o preço sugerido se atualiza.</p>
        <button class="btn sec" data-a="revisei" style="margin-top:8px">Revisei os preços dos insumos</button>
      </section>
    </div></div></div>`;
}

function atualizarSim() {
  const p = S.produtos.find(x => x.id === UI.prod);
  if (!p || !$('#s-preco')) return;
  const ctx = contexto(S);
  const preco = UI.simPreco == null ? p.preco : UI.simPreco;
  const c = calcProduto(p, ctx, preco), hoje = calcProduto(p, ctx);
  const mesDif = (c.sobraUn - hoje.sobraUn) * p.vendasMes;
  $('#s-preco').textContent = brl(preco);
  $('#s-hora').textContent = brl(c.ganhoHora) + '/h';
  const l = $('#s-lucro'); l.textContent = brl(c.lucroUn); l.className = 'v num ' + (c.lucroUn >= 0 ? 'pos' : 'neg');
  const g = $('#s-margem'); g.textContent = pct(c.margem); g.className = 'v num ' + (c.margem >= 0 ? 'pos' : 'neg');
  $('#s-mes').textContent = (c.sobraUn * p.vendasMes >= 0 ? '' : '-') + brl0(Math.abs(c.sobraUn * p.vendasMes));
  $('#s-chip').innerHTML = chip(c.status);
  $('#s-nota').textContent = Math.abs(mesDif) < 0.5 ? 'Este é o preço que você cobra hoje.'
    : `Comparado a hoje, o mês ${mesDif > 0 ? 'rende' : 'perde'} ${brl0(Math.abs(mesDif))} ${mesDif > 0 ? 'a mais' : 'a menos'}, se as vendas se mantiverem.`;
  const r = $('#s-range'); if (r && Number(r.value) !== preco) r.value = preco;
}

/* ── 3. NEGÓCIO (custos e centros) ───────────────────────────────────────── */
function cardInsumos() {
  const e = estoqueAtual(), ctl = e.itens.filter(x => x.controlado).sort((a, b) => b.valor - a.valor);
  const chip = x => x.nivel === 'ok' ? `<span class="chip ok">${I.ok}ok</span>` : `<span class="chip ${x.nivel === 'divergente' ? 'atencao' : 'critico'}">${I.alerta}${{ baixo: 'acabando', acabou: 'acabou', divergente: 'conferir' }[x.nivel]}</span>`;
  return `<section class="card"><div class="cab"><h2>Estoque de insumos</h2><span class="sub">${S.insumos.length} cadastrado${S.insumos.length === 1 ? '' : 's'}</span></div>
    ${ctl.length ? `<div class="tres" style="margin-top:4px"><div><small>Parado em estoque</small><b class="num">${brl0(e.valor)}</b></div><div><small>Controlados</small><b class="num">${e.controlados} de ${S.insumos.length}</b></div><div><small>Pedem atenção</small><b class="num ${e.alertas.length ? 'neg' : ''}">${e.alertas.length}</b></div></div>
      ${ctl.slice(0, 6).map(x => `<div class="fat"><div><b>${esc(x.ins.nome)}</b><small>${fmtQtd(x.saldo)} ${esc(x.ins.unidade)} em estoque · ${brl0(x.valor)}</small></div><div class="r">${chip(x)}</div></div>`).join('')}
      <p class="nota">O estoque começa do zero na primeira compra com quantidade informada. Cada venda com produto dá baixa, conforme a ficha técnica.</p>`
    : `<p class="eq-txt">Materiais que você compra em pacote e usam em vários produtos. Para o app controlar o estoque, ligue a despesa ao insumo e informe a <b>quantidade comprada</b>. A partir daí, cada venda dá baixa no que foi usado.</p>`}
    <button class="btn sec" data-a="ins-abrir" style="margin-top:12px">Gerenciar insumos</button></section>`;
}
function viewCustos(ctx, m) {
  const total = m.receita;
  const fat = [['Materiais', m.materiais, '#2B6CB0'], ['Taxas', m.taxas, '#8E6BB8'], ['Custos fixos', ctx.fixosTotal, '#8A9792'], ['Sobrou', Math.max(0, m.sobra), '#1E9A6E']];
  const cent = m.centros.filter(c => c.id !== 'adm' || c.fixos > 0);
  const usado = id => S.produtos.some(p => p.centro === id) || S.fixos.some(f => f.centro === id) || S.lancs.some(l => l.bolso === 'negocio' && l.centro === id);
  const podeRemover = S.centros.filter(c => c.id !== 'adm').length > 1;
  const recBar = m.recCats.filter(c => c.valor > 0);
  const nomeCat = id => (S.catReceitas.find(c => c.id === id) || { nome: '' }).nome;
  return `${topo('Negócio', 'só o que pertence ao negócio')}
  <main class="pilha">
    <section class="card">
      <div class="cab"><h2>Para onde vai o dinheiro</h2></div>
      <div class="fatia" role="img" aria-label="Divisão do faturamento">${fat.map(([r, v, cor]) => `<i style="flex:${Math.max(v, 0.01)};background:${cor}"></i>`).join('')}</div>
      <div class="leg">${fat.map(([r, v, cor]) => `<div class="li"><i style="background:${cor}"></i><span>${r}<small>${total > 0 ? pct(v / total) : ''}</small></span><b class="num">${brl0(v)}</b></div>`).join('')}
        <div class="li t"><i style="background:transparent"></i><span>Faturamento</span><b class="num">${brl0(total)}</b></div></div>
      <p class="nota">De cada R$ 100 que entram, <b>R$ ${Math.max(0, Math.round(m.sobra / (total || 1) * 100))}</b> sobram para pagar o seu salário.</p>
    </section>

    <section class="card">
      <div class="cab"><h2>De onde vem o dinheiro</h2><span class="sub num">${brl0(m.receita)}</span></div>
      <div class="fatia" role="img" aria-label="Receitas por categoria">${recBar.length ? recBar.map(c => `<i style="flex:${c.valor};background:${c.cor}"></i>`).join('') : '<i style="flex:1;background:#DCE4E1"></i>'}</div>
      <div class="leg">${m.recCats.map(c => `<div class="li"><i style="background:${c.cor}"></i><span>${esc(c.nome)}<small>${m.receita > 0 ? pct(c.valor / m.receita) : ''}</small></span><b class="num">${brl0(c.valor)}</b></div>`).join('')}</div>
      <p class="nota">A venda de produtos vem do que você cadastrou em Produtos. Abaixo você registra o resto: encomendas, aulas, serviços.</p>
      <hr class="sep">
      <h3 style="font-size:16px;margin-bottom:4px">Outras receitas previstas</h3>
      ${S.catReceitas.length ? S.catReceitas.map(c => {
        const itens = S.receitas.filter(r => r.cat === c.id);
        return `<div class="cat"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c.cor};margin-right:6px"></i>${esc(c.nome)}</span>
          <span class="num">${itens.length ? brl0(itens.reduce((t, r) => t + r.valor, 0)) : `<button class="rm" data-a="rm-catrec" data-v="${c.id}" aria-label="Remover categoria ${esc(c.nome)}">×</button>`}</span></div>
          ${itens.map(r => `<div class="desp"><span>${esc(r.nome)}</span>${campoValor('rec', r.id, r.valor, 'Valor de ' + r.nome)}
            <span class="ac"><label class="hrs">Horas gastas ${campoValor('rech', r.id, r.horas || 0, 'Horas gastas em ' + r.nome, null, 'peq')}</label>
            <button class="rm" data-a="rm-rec" data-v="${r.id}" aria-label="Remover ${esc(r.nome)}">×</button></span></div>`).join('')}`;
      }).join('') : '<p class="nota">Crie uma categoria de receita para começar.</p>'}
      <div class="novo3"><input id="xr-nome" type="text" class="full" placeholder="O que você recebeu? Ex.: Kit de casamento" aria-label="Descrição da receita">
        <input id="xr-valor" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Valor (R$)" aria-label="Valor recebido">
        <input id="xr-horas" type="number" inputmode="decimal" min="0" step="0.5" placeholder="Horas gastas" aria-label="Horas gastas">
        <select id="xr-cat" class="full" aria-label="Categoria da receita">${S.catReceitas.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select>
        <button class="btn peq full" data-a="add-rec">Registrar receita</button></div>
      <p class="nota">É a previsão que entra no cálculo. Informe o valor que costuma ficar, já sem taxas e materiais. As horas entram no cálculo de quanto você ganha por hora. O que de fato entrou, registre em Lançar.</p>
      <hr class="sep">
      <div class="novo3"><input id="cr-nome" type="text" class="full" placeholder="Nova categoria de receita. Ex.: Revenda" aria-label="Nome da nova categoria de receita"><button class="btn peq sec full" data-a="add-catrec">Criar categoria de receita</button></div>
    </section>

    <section class="card">
      <div class="cab"><h2>Resultado por centro de custo</h2></div>
      ${cent.map(c => {
        const res = c.receita - c.taxas - c.materiais - c.fixos;
        const adm = c.id === 'adm';
        const apagavel = !adm && podeRemover && !usado(c.id);
        return `<div class="centro"><h3 style="display:flex;align-items:center;gap:8px"><i style="background:${c.cor}"></i>${esc(c.nome)}${apagavel ? `<button class="rm" data-a="rm-centro" data-v="${c.id}" aria-label="Remover centro ${esc(c.nome)}">×</button>` : ''}</h3>
          ${adm ? '' : `<div class="dre"><span>Faturamento</span><span class="num">${brl0(c.receita)}</span></div>
          <div class="dre"><span>Taxas</span><span class="num">− ${brl0(c.taxas)}</span></div>
          <div class="dre"><span>Materiais</span><span class="num">− ${brl0(c.materiais)}</span></div>`}
          <div class="dre"><span>Custos fixos${adm ? ' compartilhados' : ' do centro'}</span><span class="num">− ${brl0(c.fixos)}</span></div>
          <div class="dre t"><span>Resultado</span><span class="num ${res < 0 ? 'neg' : 'pos'}">${brl0(res)}</span></div></div>`;
      }).join('')}
      ${m.receitaExtra > 0 ? `<div class="centro"><h3><i style="background:#1E7E74"></i>Outras receitas</h3><div class="dre t"><span>Entradas fora dos produtos</span><span class="num pos">+ ${brl0(m.receitaExtra)}</span></div></div>` : ''}
      <p class="nota">Os custos fixos da Administração não entram em nenhum produto de forma direta. No preço, eles são rateados por hora de trabalho.</p>
      <hr class="sep">
      <div class="novo3"><input id="nc-nome" type="text" placeholder="Novo centro de custo" aria-label="Nome do novo centro de custo" class="full"><button class="btn peq full" data-a="add-centro">Criar centro de custo</button></div>
    </section>

    <section class="card">
      <div class="cab"><h2>Custos fixos do negócio</h2><span class="sub num">${brl(ctx.fixosTotal)}/mês</span></div>
      ${S.fixos.map(f => `<div class="fixo"><span>${esc(f.nome)}<small>${esc((S.centros.find(c => c.id === f.centro) || { nome: '' }).nome)}</small></span>
        <span style="display:flex;align-items:center;gap:4px">${campoValor('fixo', f.id, f.valor, 'Valor de ' + f.nome)}<button class="rm" data-a="rm-fixo" data-v="${f.id}" aria-label="Remover ${esc(f.nome)}">×</button></span></div>`).join('')}
      <p class="nota">Custo fixo é o que você paga mesmo sem vender nada. Hoje cada hora de produção carrega ${brl(ctx.fixoHora)} dele.</p>
      <div class="novo3"><input id="nf-nome" type="text" placeholder="Nome do custo" aria-label="Nome do custo fixo"><input id="nf-valor" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Valor (R$)" aria-label="Valor do custo fixo">
        <select id="nf-centro" class="full" aria-label="Centro de custo">${S.centros.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select>
        <button class="btn peq full" data-a="add-fixo">Adicionar custo fixo</button></div>
    </section>

    <section class="card">
      <div class="cab"><h2>Seu trabalho</h2></div>
      <div class="passo-num"><span>Salário que você quer tirar</span><div class="stepper"><button data-a="sal" data-v="-50" aria-label="Menos 50 reais">−</button><b class="num">${brl0(S.salario)}</b><button data-a="sal" data-v="50" aria-label="Mais 50 reais">+</button></div></div>
      <div class="passo-num"><span>Horas de produção por semana</span><div class="stepper"><button data-a="hs" data-v="-1" aria-label="Uma hora a menos">−</button><b class="num">${S.horasSemana} h</b><button data-a="hs" data-v="1" aria-label="Uma hora a mais">+</button></div></div>
      <div class="conta" style="margin-top:8px">
        <div class="li"><span>Horas de produção por mês</span><b class="num">${Math.round(ctx.horasMes)} h</b></div>
        <div class="li"><span>Valor da sua hora</span><b class="num">${brl(ctx.valorHora)}</b></div>
        <div class="li"><span>Custos fixos por hora</span><b class="num">${brl(ctx.fixoHora)}</b></div>
        <div class="li t"><span>Cada hora precisa render</span><b class="num">${brl(ctx.custoHora)}</b></div>
      </div>
      <button class="btn sec" data-a="refazer" style="margin-top:14px">Refazer o assistente</button>
    </section>
    ${cardInsumos()}
  </main>`;
}

/* ── 4. PESSOAL ──────────────────────────────────────────────────────────── */
function viewPessoal(ctx, m, pe) {
  const grupos = {};
  S.pessoal.despesas.forEach(d => { (grupos[d.cat] = grupos[d.cat] || []).push(d); });
  const cats = Object.keys(grupos);
  const mist = S.pessoal.despesas.filter(d => d.pagoPor === 'negocio');
  const difSal = pe.precisaTirar - S.salario;
  return `${topo('Pessoal', 'a sua vida, separada do negócio')}
  <main class="pilha">
    <section class="card">
      <div class="cab"><h2>Resumo da sua vida</h2><span class="sub">${soMes()}</span></div>
      <div class="conta">
        <div class="li"><span>Transferido do negócio para você</span><b class="num">${brl0(pe.transferido)}</b></div>
        <div class="li"><span>Contas suas pagas pelo negócio</span><b class="num">${brl0(pe.pagoNegocio)}</b></div>
        <div class="li"><span>Outras rendas (CLT, cônjuge…)</span><b class="num">${brl0(pe.outras)}</b></div>
        <div class="li t"><span>Entrou na sua vida</span><b class="num">${brl0(pe.entrou)}</b></div>
        <div class="li"><span>Gastos pessoais</span><b class="num">− ${brl0(pe.despesas)}</b></div>
        <div class="li t"><span>${pe.resultadoPessoal >= 0 ? 'Sobrou' : 'Faltou'}</span><b class="num ${pe.resultadoPessoal >= 0 ? 'pos' : 'neg'}">${brl0(pe.resultadoPessoal)}</b></div>
      </div>
      <div class="passo-num" style="margin-top:10px"><span>Transferência do mês</span><div class="stepper"><button data-a="ret" data-v="-100" aria-label="Menos 100 reais">−</button><b class="num">${brl0(S.retiradaMes)}</b><button data-a="ret" data-v="100" aria-label="Mais 100 reais">+</button></div></div>
    </section>

    <section class="card">
      <div class="cab"><h2>Quanto o negócio precisa render</h2></div>
      <div class="conta">
        <div class="li"><span>Gastos pessoais</span><b class="num">${brl0(pe.despesas)}</b></div>
        <div class="li"><span>Menos outras rendas</span><b class="num">− ${brl0(pe.outras)}</b></div>
        <div class="li t"><span>Você precisa tirar</span><b class="num">${brl0(pe.precisaTirar)}</b></div>
        <div class="li"><span>O negócio gerou</span><b class="num">${brl0(m.sobra)}</b></div>
      </div>
      <div class="trilho" style="height:10px;margin:12px 0 6px"><i style="width:${Math.round(limitar(pe.cobertura, 0, 1) * 100)}%"></i></div>
      <p class="eq-txt">${pe.cobertura >= 1 ? '<b>O negócio já paga a sua vida.</b>' : `O negócio gerou <b>${pct(pe.cobertura)}</b> do que a sua vida custa. Faltam <b>${brl0(pe.precisaTirar - m.sobra)}</b> por mês.`}
      ${m.potencial > 1 && pe.cobertura < 1 ? ` Só ajustando os preços, dá para ganhar mais ${brl0(m.potencial)}.` : ''}</p>
      ${Math.abs(difSal) > 5 ? `<button class="btn sec" data-a="salario-vida" style="margin-top:12px">Usar ${brl0(pe.precisaTirar)} como meu salário</button>
      <p class="nota">Seu salário-alvo hoje é ${brl0(S.salario)}. Mudar o salário muda o valor da sua hora e o preço de todos os produtos.</p>` : ''}
    </section>

    <section class="card">
      <div class="cab"><h2>Mistura de contas</h2><span class="sub">${mist.length ? pct(pe.indiceMistura) + ' do faturamento' : ''}</span></div>
      ${mist.length ? `<p class="eq-txt">Estas contas são suas, mas saem do caixa do negócio. Elas tiram dinheiro sem passar pelo seu salário, e fica difícil saber se o problema é o negócio ou a sua vida.</p>
        <div style="margin-top:6px">${mist.map(d => `<div class="desp"><span>${esc(d.nome)}</span><b class="vl num">${brl0(d.valor)}</b><span class="ac"><button class="troca" data-a="pago" data-v="${d.id}">Passar para a conta pessoal</button></span></div>`).join('')}</div>
        <div class="alerta">Ao separar, o negócio precisa <b>transferir ${brl0(pe.pagoNegocio)} a mais</b> por mês para a sua conta pessoal pagar essas contas. Assim você enxerga o tamanho real do ajuste.</div>`
      : '<div class="alerta bom"><b>Nenhuma conta pessoal no caixa do negócio.</b> Assim o resultado do negócio é só o do negócio.</div>'}
    </section>

    <section class="card">
      <div class="cab"><h2>Gastos pessoais</h2><span class="sub num">${brl(pe.despesas)}/mês</span></div>
      ${cats.map(ct => `<div class="cat"><span>${esc(ct)}</span><span class="num">${brl0(grupos[ct].reduce((t, d) => t + d.valor, 0))}</span></div>
        ${grupos[ct].map(d => `<div class="desp"><span>${esc(d.nome)}</span>${campoValor('desp', d.id, d.valor, 'Valor de ' + d.nome)}
          <span class="ac"><button class="troca ${d.pagoPor === 'negocio' ? 'neg' : ''}" data-a="pago" data-v="${d.id}" aria-label="Quem paga: toque para trocar">${d.pagoPor === 'negocio' ? 'Pago pelo negócio' : 'Conta pessoal'}</button>
          <button class="rm" data-a="rm-desp" data-v="${d.id}" aria-label="Remover ${esc(d.nome)}">×</button></span></div>`).join('')}`).join('')}
      <div class="novo3"><input id="nd-nome" type="text" placeholder="Nome da conta" aria-label="Nome da conta pessoal"><input id="nd-valor" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Valor (R$)" aria-label="Valor da conta pessoal">
        <input id="nd-cat" type="text" list="cats" placeholder="Categoria" aria-label="Categoria"><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
        <select id="nd-pago" aria-label="Quem paga"><option value="pessoal">Conta pessoal</option><option value="negocio">Caixa do negócio</option></select>
        <button class="btn peq full" data-a="add-desp">Adicionar gasto pessoal</button></div>
    </section>

    <section class="card">
      <div class="cab"><h2>Outras rendas</h2><span class="sub num">${brl(pe.outras)}/mês</span></div>
      <p class="eq-txt" style="margin-bottom:8px">Tem emprego com carteira assinada (CLT), renda do cônjuge ou benefício? Coloque aqui. O app desconta isso do quanto o negócio precisa render.</p>
      ${S.pessoal.rendas.length ? S.pessoal.rendas.map(r => `<div class="fixo"><span>${esc(r.nome)}</span><span style="display:flex;align-items:center;gap:4px">${campoValor('renda', r.id, r.valor, 'Valor de ' + r.nome)}<button class="rm" data-a="rm-renda" data-v="${r.id}" aria-label="Remover ${esc(r.nome)}">×</button></span></div>`).join('') : '<p class="nota">Nenhuma ainda.</p>'}
      <div class="novo3"><input id="nr-nome" type="text" placeholder="Ex.: Salário CLT" aria-label="Nome da renda"><input id="nr-valor" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Valor (R$)" aria-label="Valor da renda">
        <button class="btn peq full" data-a="add-renda">Adicionar renda</button></div>
    </section>
  </main>`;
}

/* ── EXTRATO: lançamentos reais ──────────────────────────────────────────── */
const rotuloMes = m => { const [a, n] = m.split('-').map(Number); const t = new Date(a, n - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const nomeMes = m => { const [a, n] = m.split('-').map(Number); return new Date(a, n - 1, 1).toLocaleDateString('pt-BR', { month: 'long' }); };
const rotuloDia = iso => { const t = new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const nomeBolso = b => (b === 'negocio' ? 'Negócio' : 'Pessoal');
const catDe = id => S.cats.find(c => c.id === id) || { nome: 'Sem categoria', cor: '#8A9792' };
const catsDe = (bolso, tipo) => S.cats.filter(c => c.bolso === bolso && c.tipo === tipo);
const centrosDe = bolso => (bolso === 'negocio' ? S.centros : S.centrosPessoais);
const centroDe = (bolso, id) => centrosDe(bolso).find(c => c.id === id);

const negrito = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const dm = iso => iso.slice(8) + '/' + iso.slice(5, 7);
const mesCurto = m => { const [a, n] = m.split('-').map(Number); return new Date(a, n - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''); };
const brlCurto = v => (v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : String(Math.round(v)));
const cartoesDe = bolso => S.cartoes.filter(c => c.bolso === bolso);

function linhaLanc(l) {
  if (l.tipo === 'fatura') {
    const c = cartaoDe(S, l.cartao);
    return `<button class="lanc" data-a="lanc-edit" data-v="${l.id}"><i style="background:#8A9792"></i>
      <span class="t"><b>Pagamento de fatura</b><small>${esc(c ? c.nome : 'Cartão')} · ${l.fatura ? nomeMes(l.fatura) : ''} · não conta como despesa</small></span>
      <span class="v num neutro">${brl(l.valor)}</span></button>`;
  }
  const c = catDe(l.cat), ce = centroDe(l.bolso, l.centro), cartao = l.forma === 'cartao' ? cartaoDe(S, l.cartao) : null;
  const pr = l.produto ? S.produtos.find(x => x.id === l.produto) : null;
  const sub = [ce ? ce.nome : '', pr ? (l.tipo === 'receita' ? (l.qtd || 1) + '× ' + pr.nome : 'para ' + pr.nome) : '', l.insumo ? 'insumo: ' + ((S.insumos.find(x => x.id === l.insumo) || {}).nome || '') : '', cartao ? 'Cartão ' + cartao.nome + (l.de > 1 ? ' · parcela ' + l.parcela + '/' + l.de : '') : '', l.obs].filter(Boolean).join(' · ');
  return `<button class="lanc" data-a="lanc-edit" data-v="${l.id}"><i style="background:${c.cor}"></i>
    <span class="t"><b>${esc(c.nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    <span class="v num ${l.tipo === 'receita' ? 'pos' : ''}">${l.tipo === 'receita' ? '+ ' : '− '}${brl(l.valor)}</span></button>`;
}

/* Rosca: fatias com 2px de folga, total no centro. Cores seguem a categoria, não a posição. */
function agrupar(lista) {
  if (lista.length <= 6) return lista;
  return lista.slice(0, 6).concat([{ id: 'outras', nome: 'Outras categorias', cor: '#B8C4C0', valor: lista.slice(6).reduce((t, c) => t + c.valor, 0) }]);
}
function donut(lista, total, titulo) {
  const r = 52, c = 2 * Math.PI * r;
  let off = 0;
  const segs = lista.map(it => {
    const len = it.valor / total * c, gap = lista.length > 1 ? 2.5 : 0;
    const x = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${it.cor}" stroke-width="20" stroke-dasharray="${Math.max(len - gap, 0.8).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"><title>${esc(it.nome)}: ${brl0(it.valor)}</title></circle>`;
    off += len;
    return x;
  }).join('');
  const resumo = lista.slice(0, 3).map(i => `${i.nome} ${pct(i.valor / total)}`).join(', ');
  return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="${esc(titulo)}. Principais: ${esc(resumo)}"><circle cx="70" cy="70" r="${r}" fill="none" stroke="#E7EEEB" stroke-width="20"/>${segs}
    <text x="70" y="69" text-anchor="middle" class="d-val">${brl0(total)}</text><text x="70" y="86" text-anchor="middle" class="d-rot">no mês</text></svg>`;
}
function blocoCats(titulo, lista, total) {
  if (!lista.length || total <= 0) return '';
  const g = agrupar(lista);
  return `<section class="card"><div class="cab"><h2>${titulo}</h2></div>
    <div class="donut-box">${donut(g, total, titulo)}</div>
    <div class="leg">${g.map(c => `<div class="li"><i style="background:${c.cor}"></i><span>${esc(c.nome)}<small>${pct(c.valor / total)}</small></span><b class="num">${brl0(c.valor)}</b></div>`).join('')}</div></section>`;
}
/* Barras agrupadas dos últimos meses: receitas x despesas, com o saldo escrito embaixo de cada mês. Uma só escala. */
function graficoSerie(dados) {
  const W = 340, base = 132, topo = 14, n = dados.length;
  const max = Math.max(1, ...dados.map(x => Math.max(x.receitas, x.despesas)));
  const gw = W / n, bw = Math.min(17, gw * 0.3);
  const h = v => Math.max(1.5, (v / max) * (base - topo));
  const barra = (v, x, cor, rot, mes) => v > 0 ? `<rect x="${x.toFixed(1)}" y="${(base - h(v)).toFixed(1)}" width="${bw.toFixed(1)}" height="${h(v).toFixed(1)}" rx="3" fill="${cor}"><title>${rot} em ${mes}: ${brl0(v)}</title></rect>` : '';
  const grupos = dados.map((x, i) => {
    const cx = gw * i + gw / 2, atual = i === n - 1;
    const sinal = x.saldo === 0 ? '–' : (x.saldo > 0 ? '+' : '−') + brlCurto(Math.abs(x.saldo));
    return barra(x.receitas, cx - bw - 1, '#0E5E50', 'Receitas', mesCurto(x.mes)) + barra(x.despesas, cx + 1, '#F0623F', 'Despesas', mesCurto(x.mes))
      + `<text x="${cx.toFixed(1)}" y="${base + 17}" text-anchor="middle" class="eixo${atual ? ' forte' : ''}">${mesCurto(x.mes)}</text>`
      + `<text x="${cx.toFixed(1)}" y="${base + 33}" text-anchor="middle" class="sd ${x.saldo < 0 ? 'neg' : x.saldo > 0 ? 'pos' : ''}">${sinal}</text>`;
  }).join('');
  return `<svg class="serie" viewBox="0 0 ${W} 172" role="img" aria-label="Receitas e despesas dos últimos ${n} meses, com o saldo de cada mês"><line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="#C9D4D0" stroke-width="1.5"/>${grupos}</svg>
    <div class="chaves"><span><i style="background:#0E5E50"></i>Receitas</span><span><i style="background:#F0623F"></i>Despesas</span><span class="peq-txt">Embaixo: saldo do mês</span></div>
    <details class="tab"><summary>Ver os valores em tabela</summary><table><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Saldo</th></tr></thead><tbody>
    ${dados.map(x => `<tr><td>${esc(rotuloMes(x.mes))}</td><td>${brl0(x.receitas)}</td><td>${brl0(x.despesas)}</td><td>${x.saldo < 0 ? '−' : ''}${brl0(Math.abs(x.saldo))}</td></tr>`).join('')}</tbody></table></details>`;
}
function bannerAlertas(lista) {
  if (!lista.length) return '';
  return `<div class="alerta fin" role="alert">${I.alerta}<div>${lista.map(a => `<p>${negrito(a.txt)}</p>${a.acao ? `<button class="link" data-a="sug" data-v="${a.acao[0]}">${esc(a.acao[1])} ${I.seta}</button>` : ''}`).join('')}</div></div>`;
}
function blocoSug(lista, titulo) {
  if (!lista.length) return '';
  return `<section class="card"><div class="cab"><h2>${titulo || 'Sugestões para você'}</h2></div>
    ${lista.map(d => `<div class="dica"><span class="pt ${d.nivel === 'bom' ? 'bom' : 'info'}"></span><div><p>${negrito(d.txt)}</p>${d.acao ? `<button class="link" data-a="sug" data-v="${d.acao[0]}">${esc(d.acao[1])} ${I.seta}</button>` : ''}</div></div>`).join('')}</section>`;
}
function comparaDespesas(ex, ant, mes) {
  if (!(ex.despesas > 0 && ant.despesas > 0)) return '';
  const dif = ex.despesas / ant.despesas - 1;
  const mesAnt = nomeMes(somaMes(mes, -1));
  if (Math.abs(dif) < 0.01) return `Suas despesas estão iguais às de ${mesAnt}.`;
  if (dif >= 1) return `Você gastou <b>mais que o dobro</b> do que em ${mesAnt}.`;
  return `Você gastou <b>${pct(Math.abs(dif))} ${dif < 0 ? 'a menos' : 'a mais'}</b> do que em ${mesAnt}.`;
}
const chipFat = f => {
  const dias = diasEntre(hojeIso(), f.vence);
  if (f.status === 'vencida') return `<span class="chip critico">${I.alerta}Vencida há ${-dias} dia${-dias === 1 ? '' : 's'}</span>`;
  if (f.status === 'fechada') return `<span class="chip atencao">${I.alerta}Vence ${dias === 0 ? 'hoje' : 'em ' + dias + ' dia' + (dias === 1 ? '' : 's')}</span>`;
  if (f.status === 'aberta') return `<span class="chip neutro">Aberta · fecha dia ${f.fecha.slice(8)}</span>`;
  return `<span class="chip neutro">Próxima</span>`;
};
function cartoesCard(bolso) {
  const cs = cartoesDe(bolso);
  if (!cs.length) {
    return `<section class="card"><h2 style="font-size:17px;margin-bottom:6px">Usa cartão de crédito?</h2>
      <p class="eq-txt">Ao lançar uma despesa, escolha <b>Cartão de crédito</b>. A compra conta no dia em que você fez, e pagar a fatura depois <b>não conta de novo</b>, então o saldo não fica negativo à toa.</p></section>`;
  }
  const fat = faturas(S, hojeIso(), bolso).filter(f => f.restante > 0.004);
  const mostrar = fat.filter(f => f.status !== 'futura').concat(fat.filter(f => f.status === 'futura').slice(0, 2)).slice(0, 6);
  const parc = parcelasFuturas(S, bolso, hojeIso(), 3);
  return `<section class="card"><div class="cab"><h2>Cartões de crédito</h2><button class="link" data-a="sug" data-v="fatura" style="margin:0">Pagar fatura</button></div>
    ${mostrar.length ? mostrar.map(f => `<div class="fat"><div><b>${esc(f.cartao.nome)}</b><small>Fatura de ${nomeMes(f.mes)} · vence ${dm(f.vence)}</small></div><div class="r"><b class="num">${brl(f.restante)}</b>${chipFat(f)}</div></div>`).join('') : '<p class="nota">Nenhuma fatura em aberto.</p>'}
    ${parc > 0 ? `<div class="conta" style="margin-top:12px"><div class="li t"><span>Parcelas nos próximos 3 meses</span><b class="num">${brl0(parc)}</b></div></div>` : ''}
    <p class="nota">Compra no cartão já conta como despesa no dia. Pagar a fatura não conta de novo: só quita o que você deve ao cartão.</p></section>`;
}

/* ── Contas recorrentes ───────────────────────────────────────────────── */
function chipConta(o) {
  if (o.status === 'paga') return `<span class="chip ok">${I.ok}Paga</span>`;
  if (o.status === 'vencida') return `<span class="chip critico">${I.alerta}Venceu há ${-o.dias} dia${-o.dias === 1 ? '' : 's'}</span>`;
  if (o.status === 'hoje') return `<span class="chip atencao">${I.alerta}Vence hoje</span>`;
  if (o.status === 'proxima') return `<span class="chip atencao">Vence em ${o.dias} dia${o.dias === 1 ? '' : 's'}</span>`;
  return `<span class="chip neutro">Vence dia ${o.venc.slice(8)}</span>`;
}
function cardContas(bolso) {
  const hoje = hojeIso(), mes = hoje.slice(0, 7), neg = S.modo === 'negocio';
  if (!S.recorrentes.filter(r => !bolso || r.bolso === bolso).length) {
    return `<section class="card" id="contas"><h2 style="font-size:17px;margin-bottom:6px">Contas fixas e recorrentes</h2>
      <p class="eq-txt">Cadastre energia, água, internet, condomínio, financiamento e o que mais se repete todo mês. O Prospera avisa quando vencer e, com um toque em <b>Já paguei</b>, registra a despesa.</p>
      <button class="btn sec" data-a="rec-abrir" style="margin-top:12px">Cadastrar contas fixas</button></section>`;
  }
  const lista = contasRec(S, hoje, bolso);
  const abertas = lista.filter(o => o.status !== 'paga'), pagas = lista.filter(o => o.status === 'paga' && o.mes === mes);
  const ap = aPagarMes(S, hoje, bolso);
  let depois = '';
  if (bolso && ap.total > 0) {
    const saldo = extrato(S, mes, bolso).saldo - ap.total;
    depois = `<div class="conta" style="margin-top:12px"><div class="li t"><span>Saldo do mês depois dessas contas${ap.estimadas ? ' (estimado)' : ''}</span><b class="num ${saldo < 0 ? 'neg' : ''}">${saldo < 0 ? '−' : ''}${brl0(Math.abs(saldo))}</b></div></div>
      ${saldo < 0 ? `<div class="alerta" role="alert" style="margin-top:10px"><b>Atenção:</b> pagando essas contas, o saldo do mês fica negativo. Vale rever gastos variáveis ou antecipar receitas.</div>` : ''}`;
  }
  return `<section class="card" id="contas"><div class="cab"><h2>Contas a pagar</h2><button class="link" data-a="rec-abrir" style="margin:0">Gerenciar</button></div>
    ${abertas.length ? abertas.map(o => `<div class="fat"><div><b>${esc(o.rec.nome)}</b><small>${o.parcela ? 'Parcela ' + o.parcela + ' de ' + o.de + ' · ' : ''}${neg ? nomeBolso(o.rec.bolso) + ' · ' : ''}vence ${dm(o.venc)}${o.estimado ? ' · valor estimado' : ''}</small></div>
      <div class="r"><b class="num">${o.valor > 0 ? (o.estimado ? '≈ ' : '') + brl(o.valor) : '—'}</b>${chipConta(o)}<button class="btn peq sec" data-a="rec-pagar" data-v="${o.rec.id}|${o.mes}">Já paguei</button></div></div>`).join('')
      : '<p class="nota" style="margin-top:0">Tudo pago por enquanto. Nenhuma conta em aberto.</p>'}
    ${pagas.length ? `<p class="nota">${pagas.length} conta${pagas.length === 1 ? '' : 's'} já paga${pagas.length === 1 ? '' : 's'} neste mês (${brl0(soma(pagas, o => o.valor))}).</p>` : ''}
    ${ap.qtd ? `<div class="conta" style="margin-top:12px"><div class="li t"><span>A pagar até o fim do mês</span><b class="num">${ap.estimadas ? '≈ ' : ''}${brl0(ap.total)}</b></div></div>` : ''}
    ${depois}</section>`;
}
function cardFechamento() {
  const hoje = hojeIso(), mes = hoje.slice(0, 7), dia = Number(hoje.slice(8));
  const alvo = dia <= 7 ? somaMes(mes, -1) : dia >= 25 ? mes : null;
  if (!alvo) return '';
  if (!(S.lancs || []).some(l => mesDe(l.data) === alvo) && !extrato(S, alvo, 'pessoal').itens.length && !extrato(S, alvo, 'negocio').itens.length) return '';
  const previa = alvo === mes;
  return `<section class="card"><h2 style="font-size:17px;margin-bottom:6px">${previa ? 'Prévia do resumo de ' : 'Resumo de '}${nomeMes(alvo)}</h2>
    <p class="eq-txt">Veja o que diminuiu, o que subiu fora do normal e quanto as despesas fixas pesam sobre as receitas.</p>
    <button class="btn sec" data-a="resumo" data-v="${alvo}" style="margin-top:12px">Ver o resumo</button></section>`;
}
const rotCusto = c => c.custo === 'fixa' ? 'Fixa' : c.custo === 'mao' ? 'Mão de obra' : 'Variável';
const formRec = o => Object.assign({ nome: '', cat: '', novaCat: '', valor: '', tipo: 'fixo', dia: '', bolso: S.modo === 'negocio' ? 'negocio' : 'pessoal', centro: '', forma: 'vista', cartao: '', restantes: '', comeca: 'atual', tocou: false }, o || {});
function comecaPadrao(dia) { return Number(dia) && Number(dia) < Number(hojeIso().slice(8)) ? 'proximo' : 'atual'; }
function htmlRec() {
  const fechar = `<button class="icon-btn" data-a="rec-fechar" aria-label="Fechar">${I.x}</button>`;
  const R = UI.rec;
  if (!R) {
    return `<div class="folha-topo"><h2>Contas recorrentes</h2>${fechar}</div>
      <p class="peq-txt">São as contas que se repetem todo mês. Elas aparecem em "Contas a pagar", avisam quando vencem e podem virar lembretes no calendário do celular.</p>
      ${S.recorrentes.length ? S.recorrentes.map(r => {
        const mesH = hojeIso().slice(0, 7), falta = r.total ? Math.max(0, r.total - Math.max(0, mesesEntre(r.inicio, mesH))) : 0;
        return `<div class="fixo"><span><b>${esc(r.nome)}</b><small>Todo dia ${r.dia} · ${r.tipo === 'fixo' ? 'fixa, ' + brl(r.valor) : 'variável' + (r.valor > 0 ? ', cerca de ' + brl(r.valor) : '')}${r.total ? ' · faltam ' + falta + ' parcela' + (falta === 1 ? '' : 's') : ''}${S.modo === 'negocio' ? ' · ' + nomeBolso(r.bolso) : ''}</small></span><button class="link" style="margin:0" data-a="rec-edit" data-v="${r.id}">Editar</button></div>`;
      }).join('') : '<p class="nota">Nenhuma conta cadastrada ainda.</p>'}
      <button class="btn" data-a="rec-novo" style="margin-top:14px">Nova conta recorrente</button>
      ${S.recorrentes.length ? '<button class="btn sec" data-a="rec-ics">Lembretes no calendário do celular</button><p class="peq-txt">Gera um arquivo que você abre no celular para adicionar ao Google Agenda ou ao calendário do iPhone. O lembrete toca na véspera e no dia, mesmo com o app fechado.</p>' : ''}
      <button class="btn fantasma" data-a="rec-fechar">Fechar</button>`;
  }
  const d = R.d, cats = catsDe(d.bolso, 'despesa'), centros = centrosDe(d.bolso), cartoes = cartoesDe(d.bolso);
  const mesH = hojeIso().slice(0, 7), dia = Number(d.dia);
  const hint = dia >= 1 && dia <= 31 ? (R.id ? '' : `A primeira conta controlada será a de <b>${nomeMes(d.comeca === 'proximo' ? somaMes(mesH, 1) : mesH)}</b>, com vencimento em ${dm(diaNoMes(d.comeca === 'proximo' ? somaMes(mesH, 1) : mesH, dia))}.`) : '';
  return `<div class="folha-topo"><h2>${R.id ? 'Editar conta' : 'Nova conta recorrente'}</h2>${fechar}</div>
    <div class="campo"><label for="r-nome">Nome da conta</label><input id="r-nome" type="text" data-r="nome" value="${esc(d.nome)}" placeholder="Ex.: Energia elétrica, Internet, Condomínio" maxlength="40"></div>
    ${S.modo === 'negocio' && !R.id ? `<div class="campo"><label id="r-bl">É de onde?</label><div class="seg" role="group" aria-labelledby="r-bl"><button data-a="rec-bolso" data-v="negocio" aria-pressed="${d.bolso === 'negocio'}">Do negócio</button><button data-a="rec-bolso" data-v="pessoal" aria-pressed="${d.bolso === 'pessoal'}">Pessoal</button></div></div>` : ''}
    <div class="campo"><label for="r-cat">Categoria</label><select id="r-cat" data-r="cat"><option value="">Escolha a categoria</option>${cats.map(c => `<option value="${c.id}" ${d.cat === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}<option value="__nova" ${d.cat === '__nova' ? 'selected' : ''}>+ Nova categoria</option></select>
      ${d.cat === '__nova' ? `<input class="solto" type="text" data-r="novaCat" value="${esc(d.novaCat)}" placeholder="Nome da nova categoria" aria-label="Nome da nova categoria">` : ''}</div>
    <div class="campo"><label id="r-tl">O valor é sempre o mesmo?</label><div class="seg" role="group" aria-labelledby="r-tl"><button data-a="rec-tipo" data-v="fixo" aria-pressed="${d.tipo === 'fixo'}">Fixo</button><button data-a="rec-tipo" data-v="variavel" aria-pressed="${d.tipo === 'variavel'}">Muda todo mês</button></div></div>
    <div class="duo2" style="margin-top:0">
      <div class="campo"><label for="r-valor">${d.tipo === 'fixo' ? 'Valor (R$)' : 'Valor médio (R$)'}</label><input id="r-valor" type="number" inputmode="decimal" min="0" step="0.01" data-r="valor" value="${esc(d.valor)}" placeholder="0,00"></div>
      <div class="campo"><label for="r-dia">Dia do vencimento</label><input id="r-dia" type="number" inputmode="numeric" min="1" max="31" data-r="dia" value="${esc(d.dia)}" placeholder="Ex.: 10"></div></div>
    ${d.tipo === 'variavel' ? '<p class="ajuda">Nas contas que mudam, o app sugere o valor da última e você confere na hora de pagar.</p>' : ''}
    <div class="campo"><label for="r-centro">Centro de custo</label><select id="r-centro" data-r="centro"><option value="">Sem centro de custo</option>${centros.map(c => `<option value="${c.id}" ${d.centro === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div class="campo"><label id="r-fl">Como você paga?</label><div class="seg" role="group" aria-labelledby="r-fl"><button data-a="rec-forma" data-v="vista" aria-pressed="${d.forma !== 'cartao'}">À vista</button><button data-a="rec-forma" data-v="cartao" aria-pressed="${d.forma === 'cartao'}">Cartão de crédito</button></div>
      ${d.forma === 'cartao' ? (cartoes.length ? `<select data-r="cartao" aria-label="Qual cartão"><option value="">Escolha o cartão</option>${cartoes.map(c => `<option value="${c.id}" ${d.cartao === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>` : '<p class="ajuda">Nenhum cartão cadastrado. Cadastre em "Categorias, cartões e centros de custo", na aba Extrato.</p>') : ''}</div>
    <div class="campo"><label for="r-rest">Parcelas que faltam (se tiver fim)</label><input id="r-rest" type="number" inputmode="numeric" min="1" max="480" data-r="restantes" value="${esc(d.restantes)}" placeholder="Deixe vazio se não tem fim">
      <div class="ajuda">Use para financiamento ou parcelamento. A conta se encerra sozinha na última parcela.</div></div>
    ${R.id ? '' : `<div class="campo"><label id="r-cl">Começar a controlar em</label><div class="seg" role="group" aria-labelledby="r-cl"><button data-a="rec-comeca" data-v="atual" aria-pressed="${d.comeca === 'atual'}">Este mês</button><button data-a="rec-comeca" data-v="proximo" aria-pressed="${d.comeca === 'proximo'}">Próximo mês</button></div><div class="ajuda" id="r-hint">${hint}</div></div>`}
    <button class="btn" data-a="rec-salvar">${R.id ? 'Salvar alterações' : 'Salvar conta'}</button>
    ${R.id ? `<button class="btn perigo ${R.conf ? 'conf' : ''}" data-a="rec-excluir">${R.conf ? 'Toque de novo para excluir' : 'Excluir conta'}</button>` : ''}
    <button class="btn fantasma" data-a="rec-lista">Voltar para a lista</button>`;
}
function atualizarRec() {
  const f = $('#fundo .folha');
  if (!f) { abrirFolha(htmlRec(), false); return; }
  const y = f.scrollTop; f.innerHTML = htmlRec(); f.scrollTop = y;
}
function aplicarRec(el) {
  const R = UI.rec; if (!R) return;
  const k = el.dataset.r; R.d[k] = el.value;
  if (k === 'cat') atualizarRec();
  if (k === 'dia' && !R.d.tocou && !R.id) { R.d.comeca = comecaPadrao(R.d.dia); }
  if (k === 'dia') { const h = $('#r-hint'); if (h && !R.id) { const mesH = hojeIso().slice(0, 7), dia = Number(R.d.dia), m = R.d.comeca === 'proximo' ? somaMes(mesH, 1) : mesH; h.innerHTML = dia >= 1 && dia <= 31 ? `A primeira conta controlada será a de <b>${nomeMes(m)}</b>, com vencimento em ${dm(diaNoMes(m, dia))}.` : ''; $$('[data-a="rec-comeca"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === R.d.comeca))); } }
}
function salvarRec() {
  const R = UI.rec, d = R.d, valor = numero(d.valor), dia = Math.round(numero(d.dia));
  if (!d.nome.trim()) { aviso('Dê um nome à conta.'); return; }
  if (!d.cat) { aviso('Escolha a categoria.'); return; }
  if (d.cat === '__nova' && !d.novaCat.trim()) { aviso('Dê um nome à nova categoria.'); return; }
  if (d.tipo === 'fixo' && valor <= 0) { aviso('Informe o valor da conta.'); return; }
  if (dia < 1 || dia > 31) { aviso('Informe o dia do vencimento, de 1 a 31.'); return; }
  if (d.forma === 'cartao' && !d.cartao) { aviso('Escolha o cartão ou marque "À vista".'); return; }
  const rest = Math.round(numero(d.restantes));
  let cat = d.cat;
  if (cat === '__nova') {
    const c = Object.assign({ id: novoId('c'), nome: d.novaCat.trim(), tipo: 'despesa', bolso: d.bolso, cor: CORES_CAT[S.cats.length % CORES_CAT.length] }, flagsCat(d.bolso, 'despesa', d.novaCat.trim()), { custo: 'fixa' });
    S.cats.push(c); cat = c.id;
  }
  const mesH = hojeIso().slice(0, 7);
  const base = { nome: d.nome.trim(), bolso: d.bolso, cat, centro: d.centro, tipo: d.tipo, valor: valor > 0 ? Math.round(valor * 100) / 100 : 0, dia, forma: d.forma === 'cartao' ? 'cartao' : 'vista', cartao: d.forma === 'cartao' ? d.cartao : '' };
  if (R.id) {
    const r = S.recorrentes.find(x => x.id === R.id);
    if (r) { Object.assign(r, base); r.total = rest > 0 ? rest + Math.max(0, mesesEntre(r.inicio, mesH)) : 0; }
  } else {
    S.recorrentes.push(Object.assign({ id: novoId('r'), ativa: true, inicio: d.comeca === 'proximo' ? somaMes(mesH, 1) : mesH, total: rest > 0 ? rest : 0 }, base));
  }
  gravar(); UI.rec = null; render(true); aviso('Conta salva.');
}
function baixarIcs() {
  const r = gerarIcs(S, hojeIso());
  if (!r.eventos) { aviso('Cadastre ao menos uma conta recorrente.'); return; }
  try {
    const url = URL.createObjectURL(new Blob([r.texto], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'prospera-contas.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    aviso('Arquivo gerado. Abra-o para adicionar os lembretes ao calendário.');
  } catch (e) { aviso('Não foi possível gerar o arquivo aqui. No app instalado funciona.'); }
}

/* ── Resumo do mês ────────────────────────────────────────────────────── */
function linhaDre(rot, valor, pctRec, forte, neg) {
  return `<div class="li ${forte ? 't' : ''}"><span>${rot}</span><span class="dre"><b class="num ${neg ? 'neg' : ''}">${valor < 0 ? '−' : ''}${brl0(Math.abs(valor))}</b><small>${pctRec === null ? '—' : pct(pctRec)}</small></span></div>`;
}
function barraGrupos(r, negocio) {
  const tot = Math.max(r.ex.receitas, r.fixas + r.variaveis + r.mao, 1);
  const segs = [['Fixas', r.fixas, '#2B6CB0'], ['Variáveis', r.variaveis, '#A8661A']].concat(negocio ? [['Mão de obra', r.mao, '#9B4F96']] : []).concat(r.resultado > 0 ? [[negocio ? 'Lucro' : 'Sobra', r.resultado, '#3B8F5A']] : []);
  return `<div class="grupos" role="img" aria-label="${segs.map(x => `${x[0]} ${pct(x[1] / tot)}`).join(', ')}">${segs.filter(x => x[1] > 0).map(x => `<i style="width:${(x[1] / tot * 100).toFixed(1)}%;background:${x[2]}" title="${x[0]}: ${brl0(x[1])}"></i>`).join('')}</div>
    <div class="chaves">${segs.filter(x => x[1] > 0).map(x => `<span><i style="background:${x[2]}"></i>${x[0]}</span>`).join('')}</div>`;
}
function blocoRentabProdutos(m, limite) {
  const rk = rentabProdutos(m);
  if (!rk.length) return '';
  const lista = limite ? rk.slice(0, limite) : rk;
  return `<section class="card"><div class="cab"><h2>Produtos mais rentáveis</h2><span class="sub">previsto</span></div>
    ${lista.map((x, i) => `<div class="fat"><div><b>${i + 1}. ${x.emoji} ${esc(x.nome)}</b><small>${x.qtd} un./mês · margem ${pct(x.margem)} · ${brl(x.ganhoHora)}/h</small></div>
      <div class="r"><b class="num ${x.lucroMes < 0 ? 'neg' : ''}">${x.lucroMes < 0 ? '−' : ''}${brl0(Math.abs(x.lucroMes))}</b><small class="peq-txt" style="margin:0">lucro no mês</small></div></div>`).join('')}
    <p class="nota">Lucro = o que sobra por unidade depois de materiais, taxas, despesas fixas rateadas e da sua mão de obra, vezes as vendas previstas.</p></section>`;
}
function blocoCentros(mes, bolso) {
  const real = rentabCentros(S, mes, bolso);
  if (real.length) {
    return `<section class="card"><div class="cab"><h2>Centros de custo</h2><span class="sub">registrado no mês</span></div>
      ${real.map(c => `<div class="fat"><div><b><i class="pt-cor" style="background:${c.cor}"></i>${esc(c.nome)}</b><small>Receitas ${brl0(c.receitas)} · Despesas ${brl0(c.despesas)}</small></div>
        <div class="r"><b class="num ${c.resultado < 0 ? 'neg' : 'pos'}">${c.resultado < 0 ? '−' : ''}${brl0(Math.abs(c.resultado))}</b><small class="peq-txt" style="margin:0">${c.margem === null ? 'sem receita' : 'margem ' + pct(c.margem)}</small></div></div>`).join('')}
      <p class="nota">Resultado = receitas menos despesas lançadas em cada centro de custo. Lance as vendas com o centro de custo certo para esta lista ficar fiel.</p></section>`;
  }
  return '';
}
function blocoRentabCentrosPrevisto(m) {
  const lista = m.centros.filter(c => c.receita > 0 || c.fixos > 0).sort((a, b) => b.lucro - a.lucro);
  if (!lista.length) return '';
  return `<section class="card"><div class="cab"><h2>Centros de custo no modelo</h2><span class="sub">previsto</span></div>
    ${lista.map(c => `<div class="fat"><div><b><i class="pt-cor" style="background:${c.cor}"></i>${esc(c.nome)}</b><small>Receita ${brl0(c.receita)} · mão de obra ${brl0(c.maoObra)} · fixas ${brl0(c.fixos)}</small></div>
      <div class="r"><b class="num ${c.lucro < 0 ? 'neg' : 'pos'}">${c.lucro < 0 ? '−' : ''}${brl0(Math.abs(c.lucro))}</b><small class="peq-txt" style="margin:0">lucro</small></div></div>`).join('')}</section>`;
}
function blocoMaterial(mm, r, e) {
  const dif = mm.comprado - mm.consumido, lucroUso = r.resultado + dif;
  return `<section class="card"><div class="cab"><h2>Resultado pelo material usado</h2><span class="sub">estoque</span></div>
    <div class="conta dre-lista">
      ${linhaDre('Lucro pelo caixa (acima)', r.resultado, r.pResultado, false, r.resultado < 0)}
      ${linhaDre('(+) Material comprado no mês', mm.comprado, null)}
      ${linhaDre('(−) Material usado nas vendas', -mm.consumido, null)}
      ${linhaDre('(=) Lucro pelo material usado', lucroUso, r.ex.receitas > 0 ? lucroUso / r.ex.receitas : null, true, lucroUso < 0)}</div>
    <p class="nota">${dif > 0 ? `Você comprou ${brl0(dif)} a mais do que usou. Esse valor não é prejuízo: virou estoque.` : dif < 0 ? `Você usou ${brl0(-dif)} a mais do que comprou no mês, material que já estava no estoque.` : 'Compras e uso ficaram iguais.'} Hoje há ${brl0(e.valor)} parados em estoque de insumos.</p></section>`;
}
function blocoVendasReais(v) {
  if (!v.linhas.length) return `<section class="card"><div class="cab"><h2>Vendas por produto</h2><span class="sub">registrado</span></div><p class="nota" style="margin-top:0">Ao lançar uma venda, escolha o <b>produto</b> e a <b>quantidade</b>. Assim o Prospera mostra o que cada produto realmente vendeu e rendeu.</p></section>`;
  return `<section class="card"><div class="cab"><h2>Vendas por produto</h2><span class="sub">registrado</span></div>
    ${v.linhas.map((x, i) => `<div class="fat"><div><b>${i + 1}. ${x.emoji} ${esc(x.nome)}</b>
      <small>Vendeu ${x.qtd} de ${x.prevista} previstas · ${brl0(x.receita)}</small>
      ${x.qtd > 0 ? `<small>Preço médio ${brl(x.precoMedio)}${x.desconto !== null && x.desconto >= 0.02 ? ` (${pct(x.desconto)} abaixo da tabela de ${brl(x.tabela)})` : ' (na tabela)'}</small>` : ''}
      ${x.comprado > 0 ? `<small>Material: modelo ${brl0(x.materiaisModelo)} · comprado ${brl0(x.comprado)}</small>` : ''}</div>
      <div class="r"><b class="num ${x.lucro < 0 ? 'neg' : 'pos'}">${x.lucro < 0 ? '−' : ''}${brl0(Math.abs(x.lucro))}</b><small class="peq-txt" style="margin:0">${x.margem === null ? '' : 'margem ' + pct(x.margem)}</small></div></div>`).join('')}
    ${v.semProduto > 0 ? `<div class="conta" style="margin-top:12px"><div class="li"><span>Receitas sem produto (serviços, aulas)</span><b class="num">${brl0(v.semProduto)}</b></div></div>` : ''}
    <p class="nota">Lucro estimado = o que entrou, menos taxas e menos o custo de cada unidade vendida (materiais, a sua mão de obra e as despesas fixas rateadas, conforme o modelo de preços).</p></section>`;
}
function viewResumo(ctx, m) {
  const neg = S.modo === 'negocio', bolso = neg ? UI.filtro : 'pessoal', hoje = hojeIso();
  const negB = bolso === 'negocio', r = resumoMes(S, UI.mes, bolso, hoje), ex = r.ex;
  const vr = negB ? vendasReais(S, UI.mes, ctx) : null;
  const estq = negB ? estoqueAtual() : null, mm = negB ? materialMes(S, UI.mes) : null;
  const sug = dicasResumo(r, bolso).concat(negB ? dicasProdutos(vr, hoje, UI.mes).concat(dicasEstoque(estq)) : []).slice(0, 7).map(([nivel, txt]) => ({ nivel, txt }));
  const lucroRot = negB ? 'Lucro' : 'Saldo';
  const sinal = (v, cls) => `<b class="num ${cls || (v < 0 ? 'neg' : 'pos')}">${v < 0 ? '−' : ''}${brl0(Math.abs(v))}</b>`;
  const vazio = !ex.itens.length;
  const previstoNeg = negB && m.itens.length ? `<section class="card"><div class="cab"><h2>Previsto no modelo de preços</h2><span class="sub">${soMes()}</span></div>
    <div class="conta dre-lista">${linhaDre('Receitas previstas', m.receita, 1)}${linhaDre('(−) Taxas e materiais', -(m.taxas + m.materiais), m.receita > 0 ? (m.taxas + m.materiais) / m.receita : null)}${linhaDre('(−) Despesas fixas', -ctx.fixosTotal, m.receita > 0 ? ctx.fixosTotal / m.receita : null)}
    ${linhaDre('(=) Antes da sua mão de obra', m.sobra, m.receita > 0 ? m.sobra / m.receita : null, true, m.sobra < 0)}${linhaDre('(−) Sua mão de obra (salário)', -S.salario, m.receita > 0 ? S.salario / m.receita : null)}${linhaDre('(=) Lucro previsto', m.sobra - S.salario, m.receita > 0 ? (m.sobra - S.salario) / m.receita : null, true, m.sobra - S.salario < 0)}</div>
    <p class="nota">É o cálculo a partir dos preços e das vendas que você cadastrou. O quadro acima mostra o que foi de fato registrado.</p></section>` : '';
  return `${topo('Resumo do mês', rotuloMes(UI.mes))}
  <main class="pilha">
    <div><button class="link" data-a="aba" data-v="extrato" style="margin:0">${I.voltar}Voltar ao extrato</button></div>
    ${neg ? `<div class="seg" role="group" aria-label="Qual bolso"><button data-a="filtro" data-v="negocio" aria-pressed="${bolso === 'negocio'}">Negócio</button><button data-a="filtro" data-v="pessoal" aria-pressed="${bolso === 'pessoal'}">Pessoal</button></div>` : ''}
    <section class="card"><div class="mes-nav"><button data-a="mes" data-v="-1" aria-label="Mês anterior">${I.voltar}</button><b>${rotuloMes(UI.mes)}</b><button data-a="mes" data-v="1" aria-label="Próximo mês">${I.dir}</button></div>
      ${r.parcial ? '<p class="nota" style="margin-top:10px">Mês em andamento: este é um resumo parcial.</p>' : ''}
      ${vazio ? '<p class="nota" style="margin-top:14px">Nenhum lançamento neste mês. Registre receitas e despesas com o botão Lançar para ver o resumo.</p>' : `
      <div class="tres" style="margin-top:12px"><div><small>Receitas</small>${sinal(ex.receitas, 'pos')}</div><div><small>Despesas${negB ? ' + retirada' : ''}</small><b class="num">${brl0(ex.despesas)}</b></div><div><small>${lucroRot}</small>${sinal(r.resultado)}</div></div>`}</section>
    ${vazio ? '' : `
    <section class="card"><div class="cab"><h2>${negB ? 'Demonstrativo do negócio' : 'Fixas, variáveis e sobra'}</h2></div>
      ${barraGrupos(r, negB)}
      <div class="conta dre-lista" style="margin-top:12px">
        ${linhaDre('Receitas', ex.receitas, ex.receitas > 0 ? 1 : null)}
        ${negB ? `${linhaDre('(−) Despesas variáveis', -r.variaveis, r.pVariaveis)}${linhaDre('(−) Despesas fixas', -r.fixas, r.pFixas)}${linhaDre('(=) Antes da sua mão de obra', ex.receitas - r.variaveis - r.fixas, ex.receitas > 0 ? (ex.receitas - r.variaveis - r.fixas) / ex.receitas : null, true, ex.receitas - r.variaveis - r.fixas < 0)}${linhaDre('(−) Mão de obra (retirada)', -r.mao, r.pMao)}${linhaDre('(=) Lucro', r.resultado, r.pResultado, true, r.resultado < 0)}`
        : `${linhaDre('(−) Despesas fixas', -r.fixas, r.pFixas)}${linhaDre('(−) Despesas variáveis', -r.variaveis, r.pVariaveis)}${linhaDre('(=) Saldo', r.resultado, r.pResultado, true, r.resultado < 0)}`}
      </div>
      <p class="nota">A coluna da direita é o percentual sobre as receitas. Contas recorrentes contam como fixas, e você define se cada categoria é fixa ou variável em "Categorias, cartões e centros".</p></section>
    ${negB && mm.usa ? blocoMaterial(mm, r, estq) : ''}
    ${r.fixasLista.length ? `<section class="card"><div class="cab"><h2>Suas despesas fixas</h2><span class="sub">${r.pFixas === null ? '' : pct(r.pFixas) + ' das receitas'}</span></div>
      ${r.fixasLista.map(c => `<div class="fat"><div><b><i class="pt-cor" style="background:${c.cor}"></i>${esc(c.nome)}</b></div><div class="r"><b class="num">${brl0(c.valor)}</b><small class="peq-txt" style="margin:0">${ex.receitas > 0 ? pct(c.valor / ex.receitas) + ' das receitas' : ''}</small></div></div>`).join('')}</section>` : ''}
    ${blocoSug(sug, 'O que isso mostra')}
    <section class="card"><div class="cab"><h2>O que você diminuiu</h2>${r.economia > 0 ? `<span class="chip ok">${I.ok}−${brl0(r.economia)}</span>` : ''}</div>
      ${r.reducoes.length ? r.reducoes.map(l => `<div class="fat"><div><b><i class="pt-cor" style="background:${l.cor}"></i>${esc(l.nome)}</b><small>${nomeMes(somaMes(UI.mes, -1))}: ${brl0(l.ant)} → agora: ${brl0(l.atual)}</small></div><div class="r"><span class="chip ok">−${brl0(l.ant - l.atual)}</span></div></div>`).join('')
        : `<p class="nota" style="margin-top:0">${r.parcial ? 'As reduções aparecem quando o mês fechar, para a comparação ser justa.' : r.antDesp > 0 ? 'Nenhuma categoria diminuiu de forma relevante em relação ao mês anterior.' : 'Sem mês anterior para comparar ainda.'}</p>`}</section>
    <section class="card"><div class="cab"><h2>Subiram fora do normal</h2><span class="sub">${r.temHist ? 'vs. média de ' + r.nHist + ' ' + (r.nHist === 1 ? 'mês' : 'meses') : ''}</span></div>
      ${r.aumentos.length ? r.aumentos.map(l => `<div class="fat"><div><b><i class="pt-cor" style="background:${l.cor}"></i>${esc(l.nome)}</b><small>${brl0(l.atual)} agora · normal ${brl0(l.hist)}</small><small>${l.essencial ? 'Gasto essencial: se foi necessário, tudo bem. Se der, vale revisar.' : 'Gasto opcional: bom lugar para cortar.'}</small></div>
        <div class="r"><span class="chip ${l.essencial ? 'atencao' : 'critico'}">${I.alerta}${l.alta === null ? 'Gasto novo' : '+' + pct(l.alta)}</span><small class="peq-txt" style="margin:0">+${brl0(l.extra)}</small></div></div>`).join('')
        : `<p class="nota" style="margin-top:0">${r.temHist ? 'Nenhuma categoria ficou muito acima do seu histórico.' : 'Precisa de pelo menos um mês anterior com lançamentos para comparar.'}</p>`}</section>
    ${negB ? blocoVendasReais(vr) + (vr.linhas.length ? '' : blocoRentabProdutos(m)) + (blocoCentros(UI.mes, 'negocio') || blocoRentabCentrosPrevisto(m)) + previstoNeg : ''}`}
    ${negB && vazio ? previstoNeg : ''}
  </main>`;
}

function viewExtrato() {
  const neg = S.modo === 'negocio';
  const bolso = neg ? UI.filtro : 'pessoal';
  const ex = extrato(S, UI.mes, bolso), ant = extrato(S, somaMes(UI.mes, -1), bolso);
  const dias = [];
  ex.itens.forEach(l => { const g = dias.find(d => d.data === l.data); if (g) g.itens.push(l); else dias.push({ data: l.data, itens: [l] }); });
  const comp = comparaDespesas(ex, ant, UI.mes);
  const sug = sugestoes(S, UI.mes, bolso, hojeIso());
  const temCartao = ex.noCartao > 0 || ex.pagFatura > 0;
  return `${topo('Extrato', neg ? 'o que entrou e saiu de verdade' : 'suas receitas e despesas')}
  <main class="pilha">
    ${neg ? `<div class="seg" role="group" aria-label="Qual bolso"><button data-a="filtro" data-v="negocio" aria-pressed="${bolso === 'negocio'}">Negócio</button><button data-a="filtro" data-v="pessoal" aria-pressed="${bolso === 'pessoal'}">Pessoal</button></div>` : ''}
    <section class="card">
      <div class="mes-nav"><button data-a="mes" data-v="-1" aria-label="Mês anterior">${I.voltar}</button><b>${rotuloMes(UI.mes)}</b><button data-a="mes" data-v="1" aria-label="Próximo mês">${I.dir}</button></div>
      <div class="tres" style="margin-top:12px">
        <div><small>Receitas</small><b class="num pos">${brl0(ex.receitas)}</b></div>
        <div><small>Despesas</small><b class="num">${brl0(ex.despesas)}</b></div>
        <div><small>Saldo</small><b class="num ${ex.saldo < 0 ? 'neg' : 'pos'}">${ex.saldo < 0 ? '−' : ''}${brl0(Math.abs(ex.saldo))}</b></div></div>
      ${ex.saldo < -0.5 ? `<div style="margin-top:12px" role="alert"><span class="chip critico">${I.alerta}Saldo negativo neste mês</span></div>` : ''}
      ${comp ? `<p class="eq-txt" style="margin-top:10px">${comp}</p>` : ''}
      ${temCartao ? `<div class="conta" style="margin-top:14px">
        <div class="li"><span>Compras no cartão (já nas despesas)</span><b class="num">${brl0(ex.noCartao)}</b></div>
        <div class="li"><span>Faturas pagas (não são despesa)</span><b class="num">${brl0(ex.pagFatura)}</b></div>
        <div class="li t"><span>Saldo em conta (caixa)</span><b class="num ${ex.caixa < 0 ? 'neg' : ''}">${ex.caixa < 0 ? '−' : ''}${brl0(Math.abs(ex.caixa))}</b></div></div>
        <p class="nota">O saldo do mês conta a compra no cartão no dia da compra. O saldo em conta mostra só o que saiu de fato: compras à vista e faturas pagas.</p>` : ''}
    </section>
    ${blocoSug(sug, 'Sugestões para este mês')}
    ${blocoCats('Para onde foi o dinheiro', ex.porDespesa, ex.despesas)}
    ${blocoCats('De onde veio', ex.porReceita, ex.receitas)}
    <section class="card">
      <div class="cab"><h2>Lançamentos</h2><span class="sub">${ex.itens.length} no mês</span></div>
      ${dias.length ? dias.map(d => `<div class="dia">${rotuloDia(d.data)}</div>${d.itens.map(linhaLanc).join('')}`).join('')
        : '<p class="nota">Nenhum lançamento neste mês. Toque em Lançar para registrar uma receita ou despesa.</p>'}
    </section>
    <button class="btn sec" data-a="resumo" data-v="${UI.mes}">Ver o resumo do mês</button>
    ${cardContas(neg ? undefined : 'pessoal')}
    <button class="btn sec" data-a="rec-abrir">Contas recorrentes e lembretes</button>
    <button class="btn sec" data-a="cats">Categorias, cartões e centros de custo</button>
  </main>`;
}

/* Painel de quem só quer controlar as finanças */
function viewInicioFin() {
  const hoje = hojeIso(), mes = hoje.slice(0, 7), dia = Number(hoje.slice(8));
  const [ya, yn] = mes.split('-').map(Number), diasMes = ultimoDia(ya, yn);
  const ex = extrato(S, mes, 'pessoal'), ant = extrato(S, somaMes(mes, -1), 'pessoal');
  const usado = ex.receitas > 0 ? limitar(ex.despesas / ex.receitas, 0, 1) : (ex.despesas > 0 ? 1 : 0);
  const comp = comparaDespesas(ex, ant, mes);
  const negativo = ex.saldo < -0.5;
  const msg = !S.lancs.length ? 'Registre receitas e despesas com o botão <b>Lançar</b>.'
    : ex.receitas === 0 && ex.despesas === 0 ? 'Nada registrado neste mês ainda.'
    : !negativo ? `Você já gastou <b>${pct(usado)}</b> do que entrou. ${comp}`
    : `Você gastou mais do que recebeu neste mês. ${comp}`;
  const sug = sugestoes(S, mes, 'pessoal', hoje);
  const alertas = sug.filter(x => x.nivel === 'alerta'), resto = sug.filter(x => x.nivel !== 'alerta');
  const dados = serie(S, mes, 'pessoal', 6);
  const temSerie = dados.filter(x => x.receitas > 0 || x.despesas > 0).length >= 1;
  const porDia = ex.despesas / Math.max(1, dia);
  const guardado = ex.receitas > 0 ? ex.saldo / ex.receitas : null;
  const maiores = ex.itens.filter(l => l.tipo === 'despesa').sort((a, b) => b.valor - a.valor).slice(0, 5);
  const recentes = S.lancs.filter(l => l.bolso === 'pessoal').sort((a, b) => b.data.localeCompare(a.data) || (b.criado || 0) - (a.criado || 0)).slice(0, 5);
  return `${topo('Oi' + (nome1(S.nome) ? ', ' + esc(nome1(S.nome)) : '!'), mesAtual(), true)}
  <main class="pilha">
    ${bannerAlertas(alertas)}
    <section class="card hero ${negativo ? 'deficit' : ''}" aria-label="Saldo do mês">
      <div class="rot">Saldo de ${soMes()}</div>
      <div class="grande num">${ex.saldo < 0 ? '−' : ''}${brl0(Math.abs(ex.saldo))}</div>
      <div class="meta">Receitas ${brl0(ex.receitas)} · Despesas ${brl0(ex.despesas)}</div>
      ${negativo ? `<div style="margin:10px 0 2px"><span class="chip critico">${I.alerta}Saldo negativo</span></div>` : ''}
      <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(usado * 100)}" aria-label="Quanto das receitas já foi gasto"><i style="width:${Math.round(usado * 100)}%"></i></div>
      <div class="msg">${msg}</div>
    </section>
    ${S.lancs.length ? '' : `<section class="card vazio"><h2>Comece pelo primeiro lançamento</h2>
      <p>Registre uma receita ou uma despesa. Leva uns 10 segundos e já começa a mostrar para onde vai o seu dinheiro.</p>
      <button class="btn" data-a="lanc-rapido" data-v="receita">Registrar uma receita</button>
      <button class="btn sec" data-a="lanc-rapido" data-v="despesa" style="margin-top:10px">Registrar uma despesa</button></section>`}
    <div class="duo">
      <section class="card kpi"><div class="rot">Receitas do mês</div><div class="val num pos">${brl0(ex.receitas)}</div></section>
      <section class="card kpi"><div class="rot">Despesas do mês</div><div class="val num">${brl0(ex.despesas)}</div></section>
    </div>
    <div class="duo">
      <section class="card kpi"><div class="rot">Gasto por dia</div><div class="val num">${brl0(porDia)}</div><div class="peq">média até o dia ${dia}</div></section>
      <section class="card kpi"><div class="rot">Guardado do que entrou</div><div class="val num ${guardado !== null && guardado < 0 ? 'neg' : ''}">${guardado === null ? '—' : (guardado < -0.005 ? '−' : '') + pct(Math.abs(guardado))}</div><div class="peq">${guardado === null ? 'sem receitas ainda' : 'saldo ÷ receitas'}</div></section>
    </div>
    ${blocoSug(resto)}
    ${blocoCats('Para onde foi o dinheiro', ex.porDespesa, ex.despesas)}
    ${blocoCats('De onde veio', ex.porReceita, ex.receitas)}
    ${temSerie ? `<section class="card"><div class="cab"><h2>Últimos 6 meses</h2></div>${graficoSerie(dados)}</section>` : ''}
    ${cardContas('pessoal')}
    ${cardFechamento()}
    ${cartoesCard('pessoal')}
    ${maiores.length ? `<section class="card"><div class="cab"><h2>Maiores despesas do mês</h2></div>${maiores.map(linhaLanc).join('')}</section>` : ''}
    ${recentes.length ? `<section class="card"><div class="cab"><h2>Últimos lançamentos</h2><button class="link" data-a="aba" data-v="extrato" style="margin:0">Ver tudo ${I.seta}</button></div>${recentes.map(l => `<div class="dia" style="margin:10px 0 0">${rotuloDia(l.data)}</div>${linhaLanc(l)}`).join('')}</section>` : ''}
    <section class="card"><h2 style="font-size:17px;margin-bottom:6px">Tem um negócio?</h2>
      <p class="eq-txt">Ative o modo negócio para calcular o preço dos produtos, ver os custos e separar o que é da empresa do que é seu.</p>
      <button class="btn sec" data-a="ativar-negocio" style="margin-top:12px">Ativar o modo negócio</button></section>
  </main>`;
}

/* Folha de lançamento: negócio ou pessoal; despesa, receita ou pagamento de fatura; categoria, data, valor, cartão, centro, observação */
const formLanc = o => Object.assign({ cat: '', valor: '', data: hojeIso(), centro: '', obs: '', novaCat: '', novoCentro: '', produto: '', qtd: '', valorAuto: false, insumo: '', qtdCompra: '', atualizaIns: true, forma: 'vista', cartao: '', parcelas: '1', ncNome: '', ncFecha: '', ncVence: '', fatura: '' }, o || {});

function faturasPagaveis(bolso, cartaoId) {
  return faturas(S, hojeIso(), bolso).filter(f => f.cartao.id === cartaoId && f.restante > 0.004 && f.status !== 'futura');
}
function autoFatura(L) {          // escolhe a fatura mais urgente e já sugere o valor
  const d = L.d, lista = d.cartao && d.cartao !== '__novo' ? faturasPagaveis(L.bolso, d.cartao) : [];
  if (lista.length) { d.fatura = lista[0].mes; d.valor = lista[0].restante.toFixed(2); } else { d.fatura = ''; d.valor = ''; }
}
function novoLanc(bolso, tipo) {
  const L = { passo: bolso ? (tipo ? 'form' : 'tipo') : 'bolso', bolso: bolso || null, tipo: tipo || null, id: null, conf: false, d: formLanc() };
  if (tipo === 'fatura') { const cs = cartoesDe(bolso); if (cs.length) { L.d.cartao = cs[0].id; autoFatura(L); } }
  return L;
}
function infoLanc() {
  const L = UI.lanc, d = L.d;
  if (L.tipo !== 'despesa' || d.forma !== 'cartao') return '';
  let c = null;
  if (d.cartao && d.cartao !== '__novo') c = cartaoDe(S, d.cartao);
  else if (d.cartao === '__novo') { const f = Math.round(numero(d.ncFecha)), v = Math.round(numero(d.ncVence)); if (f >= 1 && f <= 31 && v >= 1 && v <= 31) c = { fecha: f, vence: v }; }
  if (!c || !/^\d{4}-\d{2}-\d{2}$/.test(d.data)) return 'Escolha o cartão para ver em qual fatura a compra entra.';
  const m = faturaMes(c, d.data), n = Math.max(1, Math.round(numero(d.parcelas))), v = numero(d.valor);
  let t = `Entra na fatura de **${nomeMes(m)}**, que fecha dia ${c.fecha} e vence em ${dm(venceData(c, m))}.`;
  if (n > 1) t += (v > 0 ? ` Serão ${n} parcelas de cerca de **${brl(v / n)}**, uma por fatura, e cada parcela conta como despesa no seu mês.` : ` Serão ${n} parcelas, uma por fatura.`);
  else t += ' A despesa conta no dia da compra.';
  return t + ' Pagar a fatura depois não conta de novo.';
}
function blocoCartao(L, comNovo) {
  const d = L.d, cs = cartoesDe(L.bolso);
  return `<div class="campo"><label id="l-cl">Qual cartão?</label>
    <div class="chips-cat" role="radiogroup" aria-labelledby="l-cl">
      ${cs.map(c => `<button type="button" role="radio" aria-checked="${d.cartao === c.id}" class="${d.cartao === c.id ? 'on' : ''}" data-a="lanc-cartao" data-v="${c.id}"><i style="background:${c.cor}"></i>${esc(c.nome)}</button>`).join('')}
      ${comNovo ? `<button type="button" role="radio" aria-checked="${d.cartao === '__novo'}" class="novo ${d.cartao === '__novo' ? 'on' : ''}" data-a="lanc-cartao" data-v="__novo">+ Novo cartão</button>` : ''}</div>
    ${d.cartao === '__novo' ? `<input class="solto" type="text" data-l="ncNome" value="${esc(d.ncNome)}" placeholder="Nome do cartão. Ex.: Nubank" aria-label="Nome do cartão">
      <div class="duo2"><div class="campo"><label for="l-nf">Dia do fechamento</label><input id="l-nf" type="number" inputmode="numeric" min="1" max="31" data-l="ncFecha" value="${esc(d.ncFecha)}" placeholder="Ex.: 20"></div>
      <div class="campo"><label for="l-nv">Dia do vencimento</label><input id="l-nv" type="number" inputmode="numeric" min="1" max="31" data-l="ncVence" value="${esc(d.ncVence)}" placeholder="Ex.: 27"></div></div>
      <div class="ajuda">Esses dias aparecem na fatura ou no app do banco.</div>` : ''}</div>`;
}
function htmlLanc() {
  const L = UI.lanc;
  const fechar = `<button class="icon-btn" data-a="lanc-fechar" aria-label="Fechar">${I.x}</button>`;
  if (L.passo === 'bolso') {
    return `<div class="folha-topo"><h2>Esse lançamento é de onde?</h2>${fechar}</div>
      <div class="escolhas">
        <button class="escolha" data-a="lanc-bolso" data-v="negocio"><b>Do negócio</b><span>Vendas, materiais, taxas e custos do seu negócio</span></button>
        <button class="escolha" data-a="lanc-bolso" data-v="pessoal"><b>Pessoal</b><span>Suas contas e rendas pessoais</span></button></div>`;
  }
  if (L.passo === 'tipo') {
    return `<div class="folha-topo"><h2>O que você vai registrar?</h2>${fechar}</div>
      ${S.modo === 'negocio' ? `<div><span class="tag">${nomeBolso(L.bolso)}</span><button class="link" data-a="lanc-voltar">Alterar</button></div>` : ''}
      <div class="escolhas">
        <button class="escolha" data-a="lanc-tipo" data-v="despesa"><b class="rd">Despesa</b><span>Dinheiro que saiu: Pix, débito, dinheiro ou cartão de crédito</span></button>
        <button class="escolha" data-a="lanc-tipo" data-v="receita"><b class="rr">Receita</b><span>Dinheiro que entrou</span></button>
        ${cartoesDe(L.bolso).length ? '<button class="escolha" data-a="lanc-tipo" data-v="fatura"><b>Pagar fatura do cartão</b><span>Não conta como despesa de novo, porque as compras já foram contadas</span></button>' : ''}</div>`;
  }
  const d = L.d, centros = centrosDe(L.bolso);
  const tags = (L.id || L.rec) ? (L.rec ? `<div class="nota-caixa" style="margin-bottom:12px">Conta recorrente: <b>${esc(L.rec.nome)}</b>, vence em ${dm(L.rec.venc)}.${L.rec.estimado ? ' Confira o valor da conta deste mês.' : ''}</div>` : '') : `<div><span class="tag">${nomeBolso(L.bolso)}</span><span class="tag">${L.tipo === 'receita' ? 'Receita' : L.tipo === 'fatura' ? 'Pagamento de fatura' : 'Despesa'}</span><button class="link" data-a="lanc-voltar">Alterar</button></div>`;
  if (L.tipo === 'fatura') {
    const lista = d.cartao ? faturasPagaveis(L.bolso, d.cartao) : [];
    const fora = d.fatura && !lista.some(f => f.mes === d.fatura);
    return `<div class="folha-topo"><h2>${L.id ? 'Editar pagamento de fatura' : 'Pagar fatura do cartão'}</h2>${fechar}</div>${tags}
      ${blocoCartao(L, false)}
      <div class="campo"><label for="l-fat">Fatura que está pagando</label>
        <select id="l-fat" data-l="fatura">${d.fatura ? '' : '<option value="">Escolha a fatura</option>'}${lista.map(f => `<option value="${f.mes}" ${d.fatura === f.mes ? 'selected' : ''}>${rotuloMes(f.mes)} · ${brl(f.restante)} · vence ${dm(f.vence)}</option>`).join('')}${fora ? `<option value="${d.fatura}" selected>${rotuloMes(d.fatura)}</option>` : ''}</select>
        ${d.cartao && !lista.length && !d.fatura ? '<div class="ajuda">Nenhuma fatura pendente para este cartão.</div>' : ''}</div>
      <div class="duo2" style="margin-top:0">
        <div class="campo"><label for="l-valor">Valor pago (R$)</label><input id="l-valor" type="number" inputmode="decimal" min="0" step="0.01" data-l="valor" value="${esc(d.valor)}" placeholder="0,00"></div>
        <div class="campo"><label for="l-data">Data do pagamento</label><input id="l-data" type="date" data-l="data" value="${esc(d.data)}"></div></div>
      <div class="campo"><label for="l-obs">Observação (opcional)</label><textarea id="l-obs" data-l="obs" rows="2" placeholder="Ex.: paguei pelo app do banco">${esc(d.obs)}</textarea></div>
      <p class="ajuda">Pagar a fatura não entra nas despesas: as compras já foram contadas no dia em que você fez.</p>
      <button class="btn" data-a="lanc-salvar" data-v="fechar">${L.id ? 'Salvar alterações' : 'Registrar pagamento'}</button>
      ${L.id ? `<button class="btn perigo ${L.conf ? 'conf' : ''}" data-a="lanc-excluir">${L.conf ? 'Toque de novo para excluir' : 'Excluir lançamento'}</button>` : ''}`;
  }
  const cats = catsDe(L.bolso, L.tipo);
  const titulo = `${L.id ? 'Editar' : 'Nova'} ${L.tipo}${S.modo === 'negocio' ? (L.bolso === 'negocio' ? ' do negócio' : ' pessoal') : ''}`;
  const parcelas = [];
  for (let n = 1; n <= 24; n++) parcelas.push(`<option value="${n}" ${String(n) === String(d.parcelas) ? 'selected' : ''}>${n === 1 ? '1x (sem parcelar)' : n + 'x'}</option>`);
  return `<div class="folha-topo"><h2>${titulo}</h2>${fechar}</div>${tags}
    <div class="campo"><label id="l-catl">Categoria</label>
      <div class="chips-cat" role="radiogroup" aria-labelledby="l-catl">
        ${cats.map(c => `<button type="button" role="radio" aria-checked="${d.cat === c.id}" class="${d.cat === c.id ? 'on' : ''}" data-a="lanc-cat" data-v="${c.id}"><i style="background:${c.cor}"></i>${esc(c.nome)}</button>`).join('')}
        <button type="button" role="radio" aria-checked="${d.cat === '__nova'}" class="novo ${d.cat === '__nova' ? 'on' : ''}" data-a="lanc-cat" data-v="__nova">+ Nova categoria</button></div>
      ${d.cat === '__nova' ? `<input class="solto" type="text" data-l="novaCat" value="${esc(d.novaCat)}" placeholder="Nome da nova categoria" aria-label="Nome da nova categoria">` : ''}</div>
    ${L.tipo === 'receita' && L.bolso === 'negocio' && S.produtos.length ? `<div class="campo"><label for="l-prod">Produto vendido (opcional)</label>
      <select id="l-prod" data-l="produto"><option value="">Nenhum: serviço, encomenda ou outra receita</option>${S.produtos.map(p => `<option value="${p.id}" ${d.produto === p.id ? 'selected' : ''}>${esc(p.emoji + ' ' + p.nome)}</option>`).join('')}</select>
      ${d.produto ? `<div class="duo2"><div class="campo"><label for="l-qtd">Quantidade vendida</label><input id="l-qtd" type="number" inputmode="numeric" min="1" step="1" data-l="qtd" value="${esc(d.qtd)}" placeholder="1"></div><div class="ajuda" style="align-self:end">O valor é sugerido pelo preço de tabela. Se vendeu com desconto, ajuste o valor.</div></div>` : '<div class="ajuda">Informe o produto para o Prospera apurar quanto cada um realmente vende e rende.</div>'}</div>` : ''}
    <div class="duo2" style="margin-top:0">
      <div class="campo"><label for="l-valor">Valor (R$)</label><input id="l-valor" type="number" inputmode="decimal" min="0" step="0.01" data-l="valor" value="${esc(d.valor)}" placeholder="0,00"></div>
      <div class="campo"><label for="l-data">Data</label><input id="l-data" type="date" data-l="data" value="${esc(d.data)}"></div></div>
    ${L.tipo === 'despesa' ? `<div class="campo"><label id="l-fl">Como foi pago?</label>
      <div class="seg" role="group" aria-labelledby="l-fl"><button data-a="lanc-forma" data-v="vista" aria-pressed="${d.forma !== 'cartao'}">À vista</button><button data-a="lanc-forma" data-v="cartao" aria-pressed="${d.forma === 'cartao'}">Cartão de crédito</button></div>
      <div class="ajuda">À vista: Pix, débito ou dinheiro.</div></div>
      ${d.forma === 'cartao' ? `${blocoCartao(L, true)}
        <div class="campo"><label for="l-parc">Parcelas</label><select id="l-parc" data-l="parcelas">${parcelas.join('')}</select></div>
        <p class="ajuda" id="l-info">${negrito(infoLanc())}</p>` : ''}` : ''}
    <div class="campo"><label for="l-centro">Centro de custo</label>
      <select id="l-centro" data-l="centro"><option value="">Sem centro de custo</option>${centros.map(c => `<option value="${c.id}" ${d.centro === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}<option value="__novo" ${d.centro === '__novo' ? 'selected' : ''}>+ Novo centro de custo</option></select>
      ${d.centro === '__novo' ? `<input class="solto" type="text" data-l="novoCentro" value="${esc(d.novoCentro)}" placeholder="Nome do novo centro de custo" aria-label="Nome do novo centro de custo">` : ''}</div>
    ${L.tipo === 'despesa' && L.bolso === 'negocio' && (S.insumos.length || S.produtos.length) ? blocoLigacao(L) : ''}
    <div class="campo"><label for="l-obs">Observação (opcional)</label><textarea id="l-obs" data-l="obs" rows="2" placeholder="Ex.: pedido da Maria, compra de lã, conta de luz">${esc(d.obs)}</textarea></div>
    ${L.id && L.de > 1 ? '<p class="ajuda">Compra parcelada: editar aqui muda todas as parcelas.</p>' : ''}
    <button class="btn" data-a="lanc-salvar" data-v="fechar">${L.id ? 'Salvar alterações' : 'Salvar'}</button>
    ${L.id ? `<button class="btn perigo ${L.conf ? 'conf' : ''}" data-a="lanc-excluir">${L.conf ? 'Toque de novo para excluir' : 'Excluir lançamento'}</button>`
      : (L.rec ? '' : '<button class="btn sec" data-a="lanc-salvar" data-v="outro">Salvar e registrar outro</button>')}`;
}
function blocoLigacao(L) {
  const d = L.d, ins = S.insumos.find(x => x.id === d.insumo), uso = ins ? usoInsumo(S, ins.id) : [];
  return `${S.insumos.length ? `<div class="campo"><label for="l-ins">Material comprado (opcional)</label>
      <select id="l-ins" data-l="insumo"><option value="">Nenhum insumo específico</option>${S.insumos.map(x => `<option value="${x.id}" ${d.insumo === x.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>
      ${ins ? `<div class="campo" style="margin-top:8px"><label for="l-qc">Quantidade comprada (${esc(ins.unidade)})</label><input id="l-qc" type="number" inputmode="decimal" min="0" step="any" data-l="qtdCompra" value="${esc(d.qtdCompra)}" placeholder="Ex.: ${ins.qtd}"></div>
        ${L.id ? '' : `<label class="chk"><input type="checkbox" data-l="atualizaIns" ${d.atualizaIns ? 'checked' : ''}>Atualizar o custo de ${esc(ins.nome)} com esta compra</label>`}
        <div class="ajuda">${uso.length ? 'Usado em: ' + esc(uso.map(u => u.p.nome).join(', ')) + '. O gasto é dividido entre eles conforme o uso e as vendas.' : 'Nenhum produto usa este insumo ainda.'}</div>` : ''}</div>` : ''}
    ${S.produtos.length ? `<div class="campo"><label for="l-pp">Produto (opcional)</label>
      <select id="l-pp" data-l="produto"><option value="">Nenhum produto específico</option>${S.produtos.map(x => `<option value="${x.id}" ${d.produto === x.id ? 'selected' : ''}>${esc(x.emoji + ' ' + x.nome)}</option>`).join('')}</select>
      <div class="ajuda">Se o material é só de um produto, escolha o produto. Se serve para vários, escolha apenas o insumo.</div></div>` : ''}`;
}
function atualizarLanc() {
  const f = $('#fundo .folha');
  if (!f) { abrirFolha(htmlLanc(), false); return; }
  const y = f.scrollTop; f.innerHTML = htmlLanc(); f.scrollTop = y;
}
function atualizarInfoLanc() { const el = $('#l-info'); if (el) el.innerHTML = negrito(infoLanc()); }
function aplicarLanc(el) {
  const L = UI.lanc;
  if (!L) return;
  const k = el.dataset.l;
  L.d[k] = el.type === 'checkbox' ? el.checked : el.value;
  if (k === 'valor') L.d.valorAuto = false;
  if ((k === 'produto' || k === 'qtd') && L.tipo === 'receita') {
    const p = S.produtos.find(x => x.id === L.d.produto);
    if (k === 'produto') {
      if (p && !L.d.qtd) L.d.qtd = '1';
      if (p && !L.d.cat) { const v = S.cats.find(c => c.bolso === 'negocio' && c.tipo === 'receita' && c.nome === 'Vendas'); if (v) L.d.cat = v.id; }
    }
    if (p && (!numero(L.d.valor) || L.d.valorAuto)) { L.d.valor = String(Math.round(p.preco * Math.max(1, numero(L.d.qtd) || 1) * 100) / 100); L.d.valorAuto = true; const iv = $('#l-valor'); if (iv) iv.value = L.d.valor; }
    if (k === 'produto') { atualizarLanc(); setTimeout(() => { const q = $('#l-qtd'); if (q) q.focus(); }, 0); }
  } else if (k === 'insumo') {
    atualizarLanc();
  } else if (k === 'fatura') {
    const f = faturasPagaveis(L.bolso, L.d.cartao).find(x => x.mes === el.value);
    if (f) L.d.valor = f.restante.toFixed(2);
    atualizarLanc();
  } else if (k === 'centro') {
    atualizarLanc();
    setTimeout(() => { const i = $('[data-l="novoCentro"]'); if (i) i.focus(); }, 0);
  } else if (['valor', 'data', 'parcelas', 'ncFecha', 'ncVence'].includes(k)) atualizarInfoLanc();
}
function salvarLanc(como) {
  const L = UI.lanc, d = L.d, valor = numero(d.valor);
  const dataOk = /^\d{4}-\d{2}-\d{2}$/.test(d.data);
  let reg;
  if (L.tipo === 'fatura') {
    if (!d.cartao) { aviso('Escolha o cartão.'); return; }
    if (!d.fatura) { aviso('Escolha a fatura que você está pagando.'); return; }
    if (valor <= 0) { aviso('Informe o valor pago.'); return; }
    if (!dataOk) { aviso('Informe a data do pagamento.'); return; }
    reg = { data: d.data, valor: Math.round(valor * 100) / 100, tipo: 'fatura', bolso: L.bolso, cartao: d.cartao, fatura: d.fatura, cat: '', centro: '', obs: d.obs.trim() };
  } else {
    if (!d.cat) { aviso('Escolha a categoria.'); return; }
    if (d.cat === '__nova' && !d.novaCat.trim()) { aviso('Dê um nome à nova categoria.'); return; }
    if (valor <= 0) { aviso('Informe o valor.'); return; }
    if (!dataOk) { aviso('Informe a data.'); return; }
    if (d.centro === '__novo' && !d.novoCentro.trim()) { aviso('Dê um nome ao novo centro de custo.'); return; }
    const cartaoNovo = L.tipo === 'despesa' && d.forma === 'cartao' && d.cartao === '__novo';
    if (L.tipo === 'despesa' && d.forma === 'cartao') {
      if (!d.cartao) { aviso('Escolha o cartão.'); return; }
      if (cartaoNovo) {
        const f = Math.round(numero(d.ncFecha)), v = Math.round(numero(d.ncVence));
        if (!d.ncNome.trim() || f < 1 || f > 31 || v < 1 || v > 31) { aviso('Informe o nome do cartão e os dias de fechamento e vencimento (de 1 a 31).'); return; }
      }
    }
    let cat = d.cat, centro = d.centro, cartao = d.cartao;
    if (cat === '__nova') {
      const c = Object.assign({ id: novoId('c'), nome: d.novaCat.trim(), tipo: L.tipo, bolso: L.bolso, cor: CORES_CAT[S.cats.length % CORES_CAT.length] }, flagsCat(L.bolso, L.tipo, d.novaCat.trim()));
      S.cats.push(c); cat = c.id;
    }
    if (centro === '__novo') {
      const lista = centrosDe(L.bolso);
      const c = { id: novoId('x'), nome: d.novoCentro.trim(), cor: CORES_CAT[lista.length % CORES_CAT.length] };
      const i = lista.findIndex(x => x.id === 'adm');
      if (i >= 0) lista.splice(i, 0, c); else lista.push(c);
      centro = c.id;
    }
    if (cartaoNovo) {
      const c = { id: novoId('k'), nome: d.ncNome.trim(), bolso: L.bolso, fecha: Math.round(numero(d.ncFecha)), vence: Math.round(numero(d.ncVence)), cor: CORES_CAT[S.cartoes.length % CORES_CAT.length] };
      S.cartoes.push(c); cartao = c.id;
    }
    reg = { data: d.data, valor: Math.round(valor * 100) / 100, tipo: L.tipo, bolso: L.bolso, cat, centro, obs: d.obs.trim() };
    if (L.rec) { reg.rec = L.rec.id; reg.recMes = L.rec.mes; }
    if (L.tipo === 'receita' && L.bolso === 'negocio' && d.produto && S.produtos.some(x => x.id === d.produto)) { reg.produto = d.produto; reg.qtd = Math.max(1, Math.round(numero(d.qtd)) || 1); }
    if (L.tipo === 'despesa' && L.bolso === 'negocio') {
      if (d.insumo && S.insumos.some(x => x.id === d.insumo)) { reg.insumo = d.insumo; if (numero(d.qtdCompra) > 0) reg.qtdCompra = numero(d.qtdCompra); }
      if (d.produto && S.produtos.some(x => x.id === d.produto)) reg.produto = d.produto;
    }
    if (L.tipo === 'despesa') {
      reg.forma = d.forma === 'cartao' ? 'cartao' : 'vista';
      if (reg.forma === 'cartao') { reg.cartao = cartao; reg.parcelas = limitar(Math.round(numero(d.parcelas)) || 1, 1, 48); }
    }
  }
  if (L.id) {
    const alvo = S.lancs.find(x => x.id === L.id);
    if (alvo) { ['forma', 'cartao', 'parcelas', 'fatura', 'rec', 'recMes', 'produto', 'qtd', 'insumo', 'qtdCompra'].forEach(k => { delete alvo[k]; }); Object.assign(alvo, reg); }
  } else S.lancs.push(Object.assign({ id: novoId('l'), criado: Date.now() }, reg));
  let msgIns = '';
  if (!L.id && reg.insumo && d.atualizaIns && reg.qtdCompra > 0) {
    const ins = S.insumos.find(x => x.id === reg.insumo);
    ins.preco = reg.valor; ins.qtd = reg.qtdCompra; ins.atualizado = new Date().toISOString();
    msgIns = ` Custo de ${ins.nome} atualizado: ${brlU(custoUnitIns(ins))}/${ins.unidade}.`;
  }
  UI.mes = reg.data.slice(0, 7);
  if (S.modo === 'negocio') UI.filtro = reg.bolso;
  gravar();
  const msgBase = L.id ? 'Lançamento atualizado.'
    : L.tipo === 'fatura' ? `Pagamento de ${brl(reg.valor)} registrado. Ele não conta como despesa de novo.`
    : `${L.tipo === 'receita' ? 'Receita' : 'Despesa'} de ${brl(reg.valor)} registrada em ${catDe(reg.cat).nome}${reg.forma === 'cartao' && reg.parcelas > 1 ? ' em ' + reg.parcelas + 'x no cartão' : reg.forma === 'cartao' ? ' no cartão' : ''}.`;
  const msg = msgBase + msgIns;
  if (como === 'outro' && !L.id && L.tipo !== 'fatura') { L.d = formLanc({ cat: reg.cat, centro: reg.centro, data: reg.data, forma: reg.forma || 'vista', cartao: reg.cartao || '' }); render(true); }
  else { UI.lanc = null; render(true); }
  aviso(msg);
}

/* Categorias, cartões e centros de custo pessoais */
function htmlCats() {
  const neg = S.modo === 'negocio';
  const usadoCat = id => S.lancs.some(l => l.cat === id);
  const usadoCentro = id => S.lancs.some(l => l.bolso === 'pessoal' && l.centro === id);
  const usadoCartao = id => S.lancs.some(l => l.cartao === id);
  const ponto = cor => `<i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${cor};margin-right:8px"></i>`;
  const grupo = (b, t) => `<div class="cat"><span>${nomeBolso(b)} · ${t === 'despesa' ? 'Despesas' : 'Receitas'}</span></div>
    ${catsDe(b, t).map(c => `<div class="fixo"><span>${ponto(c.cor)}${esc(c.nome)}${c.tipo === 'despesa' ? `<span class="flags"><button class="mini" data-a="cat-custo" data-v="${c.id}" aria-label="Tipo de despesa de ${esc(c.nome)}: ${rotCusto(c)}. Toque para trocar">${rotCusto(c)}</button>${c.bolso === 'pessoal' ? `<button class="mini" data-a="cat-ess" data-v="${c.id}" aria-label="${esc(c.nome)}: ${c.essencial ? 'essencial' : 'opcional'}. Toque para trocar">${c.essencial ? 'Essencial' : 'Opcional'}</button>` : ''}</span>` : ''}</span>${usadoCat(c.id) ? '<small style="color:var(--ink3)">em uso</small>' : `<button class="rm" data-a="rm-cat" data-v="${c.id}" aria-label="Remover ${esc(c.nome)}">×</button>`}</div>`).join('')}`;
  return `<div class="folha-topo"><h2>Categorias, cartões e centros</h2><button class="icon-btn" data-a="fundo" aria-label="Fechar">${I.x}</button></div>
    <p class="peq-txt">Só dá para remover o que ainda não tem lançamentos. Nas despesas, toque em <b>Fixa/Variável</b> para classificar${neg ? ' (no negócio há também Mão de obra, a sua retirada)' : ''} e em <b>Essencial/Opcional</b> para o resumo do mês saber o que é necessário.</p>
    ${(neg ? ['negocio', 'pessoal'] : ['pessoal']).map(b => grupo(b, 'despesa') + grupo(b, 'receita')).join('')}
    <div class="novo3"><input id="ac-nome" type="text" class="full" placeholder="Nome da nova categoria" aria-label="Nome da nova categoria">
      ${neg ? '<select id="ac-bolso" aria-label="De qual bolso"><option value="negocio">Negócio</option><option value="pessoal">Pessoal</option></select>' : '<input type="hidden" id="ac-bolso" value="pessoal">'}
      <select id="ac-tipo" ${neg ? '' : 'class="full"'} aria-label="Despesa ou receita"><option value="despesa">Despesa</option><option value="receita">Receita</option></select>
      <button class="btn peq full" data-a="add-cat">Criar categoria</button></div>
    <div class="cat" style="margin-top:20px"><span>Cartões de crédito</span></div>
    ${S.cartoes.length ? S.cartoes.map(c => `<div class="fixo"><span>${ponto(c.cor)}${esc(c.nome)}<small>${neg ? nomeBolso(c.bolso) + ' · ' : ''}fecha dia ${c.fecha} · vence dia ${c.vence}</small></span>${usadoCartao(c.id) ? '<small style="color:var(--ink3)">em uso</small>' : `<button class="rm" data-a="rm-cartao" data-v="${c.id}" aria-label="Remover ${esc(c.nome)}">×</button>`}</div>`).join('') : '<p class="peq-txt">Nenhum cartão cadastrado. Dá para criar também na hora de lançar uma despesa no cartão.</p>'}
    <div class="novo3"><input id="ac-cnome" type="text" class="full" placeholder="Nome do cartão. Ex.: Nubank" aria-label="Nome do cartão">
      <input id="ac-cfecha" type="number" inputmode="numeric" min="1" max="31" placeholder="Dia do fechamento" aria-label="Dia do fechamento"><input id="ac-cvence" type="number" inputmode="numeric" min="1" max="31" placeholder="Dia do vencimento" aria-label="Dia do vencimento">
      ${neg ? '<select id="ac-cbolso" class="full" aria-label="Cartão de qual bolso"><option value="pessoal">Cartão pessoal</option><option value="negocio">Cartão do negócio</option></select>' : '<input type="hidden" id="ac-cbolso" value="pessoal">'}
      <button class="btn peq sec full" data-a="add-cartao">Cadastrar cartão</button></div>
    <div class="cat" style="margin-top:20px"><span>Centros de custo pessoais</span></div>
    ${S.centrosPessoais.map(c => `<div class="fixo"><span>${ponto(c.cor)}${esc(c.nome)}</span>${usadoCentro(c.id) ? '<small style="color:var(--ink3)">em uso</small>' : `<button class="rm" data-a="rm-centro-p" data-v="${c.id}" aria-label="Remover ${esc(c.nome)}">×</button>`}</div>`).join('')}
    <div class="novo3"><input id="ac-centro" type="text" class="full" placeholder="Novo centro de custo pessoal. Ex.: Carro" aria-label="Nome do novo centro de custo pessoal"><button class="btn peq sec full" data-a="add-centro-p">Criar centro de custo</button></div>
    ${neg ? '<p class="peq-txt">Os centros de custo do negócio ficam na aba Negócio.</p>' : ''}
    <button class="btn fantasma" data-a="fundo">Fechar</button>`;
}
function atualizarCats() {
  const f = $('#fundo .folha');
  if (!f) return;
  const y = f.scrollTop; f.innerHTML = htmlCats(); f.scrollTop = y;
}

/* ── Insumos compartilhados ──────────────────────────────────────────── */
const UNIDADES = ['un', 'g', 'kg', 'ml', 'l', 'm', 'cm'];
const brlU = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: v > 0 && v < 1 ? 4 : 2 });
const formIns = o => Object.assign({ nome: '', unidade: 'un', preco: '', qtd: '', perda: '' }, o || {});
function previaIns(d) {
  const i = { preco: numero(d.preco), qtd: numero(d.qtd), perda: numero(d.perda) };
  return i.preco > 0 && i.qtd > 0 ? `Custo de <b>${brlU(custoUnitIns(i))}</b> por ${esc(d.unidade)}.` : 'Informe o preço do pacote e a quantidade que vem nele.';
}
const estoqueAtual = () => estoque(S, hojeIso());
function linhaEstoque(x) {
  if (!x || !x.controlado) return '<small class="sem-ctl">Sem controle de estoque. Informe a quantidade ao lançar uma compra deste insumo.</small>';
  const rot = { ok: '', baixo: ' · <b class="neg">acabando</b>', acabou: ' · <b class="neg">acabou</b>', divergente: ' · <b class="neg">confira as compras</b>' }[x.nivel];
  return `<small>Em estoque: <b>${fmtQtd(x.saldo)} ${esc(x.ins.unidade)}</b> (${brl0(x.valor)})${rot}</small>`;
}
function htmlIns() {
  const fechar = `<button class="icon-btn" data-a="ins-fechar" aria-label="Fechar">${I.x}</button>`, W = UI.ins;
  if (!W) {
    return `<div class="folha-topo"><h2>Insumos compartilhados</h2>${fechar}</div>
      <p class="peq-txt">Insumo é o material que você compra em pacote e que pode servir para vários produtos (cesta, fio, chocolate, tinta). Cadastre o preço do pacote e quanto vem nele. Cada produto informa quanto usa. Se o preço mudar, todos os produtos se atualizam.</p>
      ${S.insumos.length ? S.insumos.map(i => {
        const uso = usoInsumo(S, i.id), est = estoqueAtual();
        return `<div class="fixo"><span><b>${esc(i.nome)}</b><small>${brl(i.preco)} por ${i.qtd} ${esc(i.unidade)} · ${brlU(custoUnitIns(i))}/${esc(i.unidade)}${i.perda > 0 ? ' · perda de ' + i.perda + '%' : ''}</small><small>${uso.length ? 'Usado em ' + uso.length + ' produto' + (uso.length === 1 ? '' : 's') + ': ' + esc(uso.map(u => u.p.nome).join(', ')) : 'Nenhum produto usa ainda'}</small>${linhaEstoque(est.itens.find(x => x.ins.id === i.id))}</span><button class="link" style="margin:0" data-a="ins-edit" data-v="${i.id}">Editar</button></div>`;
      }).join('') : '<p class="nota">Nenhum insumo cadastrado ainda.</p>'}
      <button class="btn" data-a="ins-novo" style="margin-top:14px">Novo insumo</button>
      <button class="btn fantasma" data-a="ins-fechar">Fechar</button>`;
  }
  const d = W.d, uso = W.id ? usoInsumo(S, W.id) : [];
  return `<div class="folha-topo"><h2>${W.id ? 'Editar insumo' : 'Novo insumo'}</h2>${fechar}</div>
    <div class="campo"><label for="i-nome">Nome</label><input id="i-nome" type="text" data-i="nome" value="${esc(d.nome)}" placeholder="Ex.: Fio de algodão, Cesta de vime" maxlength="40"></div>
    <div class="duo2" style="margin-top:0">
      <div class="campo"><label for="i-preco">Preço do pacote (R$)</label><input id="i-preco" type="number" inputmode="decimal" min="0" step="0.01" data-i="preco" value="${esc(d.preco)}" placeholder="0,00"></div>
      <div class="campo"><label for="i-qtd">Quanto vem nele</label><input id="i-qtd" type="number" inputmode="decimal" min="0" step="any" data-i="qtd" value="${esc(d.qtd)}" placeholder="Ex.: 200"></div></div>
    <div class="campo"><label for="i-un">Medido em</label><select id="i-un" data-i="unidade">${UNIDADES.map(u => `<option value="${u}" ${d.unidade === u ? 'selected' : ''}>${u === 'un' ? 'un (unidades)' : u}</option>`).join('')}</select>
      <div class="ajuda">Use a mesma unidade na hora de informar quanto cada produto consome.</div></div>
    <div class="campo"><label for="i-perda">Perda ou desperdício (%), se houver</label><input id="i-perda" type="number" inputmode="decimal" min="0" max="90" step="any" data-i="perda" value="${esc(d.perda)}" placeholder="0"></div>
    <div class="nota-caixa" id="i-prev" style="margin-top:4px">${previaIns(d)}</div>
    ${uso.length ? `<p class="peq-txt">Usado em: ${esc(uso.map(u => u.p.nome).join(', '))}. Ao salvar, o custo desses produtos é recalculado.</p>` : ''}
    <button class="btn" data-a="ins-salvar" style="margin-top:12px">${W.id ? 'Salvar alterações' : 'Salvar insumo'}</button>
    ${W.id ? `<button class="btn perigo ${W.conf ? 'conf' : ''}" data-a="ins-excluir">${W.conf ? 'Toque de novo para excluir' : 'Excluir insumo'}</button>` : ''}
    <button class="btn fantasma" data-a="ins-lista">${W.alvo != null ? 'Cancelar' : 'Voltar para a lista'}</button>`;
}
function atualizarIns() {
  const f = $('#fundo .folha');
  if (!f) { abrirFolha(htmlIns(), false); return; }
  const y = f.scrollTop; f.innerHTML = htmlIns(); f.scrollTop = y;
}
function aplicarIns(el) {
  const W = UI.ins; if (!W) return;
  W.d[el.dataset.i] = el.value;
  const pv = $('#i-prev'); if (pv) pv.innerHTML = previaIns(W.d);
}
function salvarIns() {
  const W = UI.ins, d = W.d, preco = numero(d.preco), qtd = numero(d.qtd);
  if (!d.nome.trim()) { aviso('Dê um nome ao insumo.'); return; }
  if (preco <= 0) { aviso('Informe o preço do pacote.'); return; }
  if (qtd <= 0) { aviso('Informe quanto vem no pacote.'); return; }
  const base = { nome: d.nome.trim(), unidade: d.unidade, preco: Math.round(preco * 100) / 100, qtd, perda: Math.min(90, numero(d.perda)), atualizado: new Date().toISOString() };
  let id = W.id;
  if (id) Object.assign(S.insumos.find(x => x.id === id), base);
  else { id = novoId('i'); S.insumos.push(Object.assign({ id }, base)); }
  const alvo = W.alvo;
  if (alvo != null && UI.rascunho && UI.rascunho.materiais[alvo]) UI.rascunho.materiais[alvo].insumo = id;
  gravar(); UI.ins = null;
  if (alvo != null) { UI.insAberto = false; fecharFolha(); }
  render(true); aviso('Insumo salvo.');
}

/* ── CADASTRO / EDIÇÃO DE PRODUTO ────────────────────────────────────────── */
const EMOJIS = ['🧺', '🎁', '☕', '🧸', '🧶', '🕯️', '🍫', '🍰', '👜', '💍', '🌸', '🎀', '🖼️', '🧼', '🪴', '✨'];
const numero = v => Math.max(0, parseFloat(String(v == null ? '' : v).replace(',', '.')) || 0);

function rascunhoNovo() {
  const c = S.centros.find(x => x.id !== 'adm') || S.centros[0];
  return { nome: '', emoji: '🎁', centro: c.id, preco: '', minutos: '', taxa: '5', lucro: '15', vendasMes: '', materiais: [{ nome: '', valor: '' }, { nome: '', valor: '' }] };
}
function rascunhoDe(p) {
  return { nome: p.nome, emoji: p.emoji, centro: p.centro, preco: String(p.preco), minutos: String(p.minutos), taxa: String(p.taxa), lucro: String(p.lucro), vendasMes: String(p.vendasMes), materiais: p.materiais.map(m => m.insumo ? { insumo: m.insumo, qtd: String(m.qtd) } : { nome: m.nome, valor: String(m.valor) }) };
}
function rascunhoParaProduto(d) {
  return {
    nome: d.nome.trim(), emoji: d.emoji, centro: d.centro, preco: numero(d.preco), minutos: numero(d.minutos),
    taxa: numero(d.taxa), lucro: numero(d.lucro), vendasMes: Math.round(numero(d.vendasMes)),
    materiais: d.materiais.filter(m => m.insumo !== undefined ? (m.insumo && numero(m.qtd) > 0) : (m.nome.trim() || numero(m.valor) > 0)).map(m => m.insumo !== undefined ? { insumo: m.insumo, qtd: numero(m.qtd) } : { nome: m.nome.trim() || 'Insumo', valor: numero(m.valor) }),
  };
}

function linhaInsForm(x, i) {
  const ins = S.insumos.find(z => z.id === x.insumo), custo = ins ? numero(x.qtd) * custoUnitIns(ins) : 0;
  return `<div class="mat cat"><select data-d="m:${i}:insumo" aria-label="Insumo ${i + 1}"><option value="">Escolha o insumo</option>${S.insumos.map(z => `<option value="${z.id}" ${z.id === x.insumo ? 'selected' : ''}>${esc(z.nome)}</option>`).join('')}<option value="__novo">+ Novo insumo</option></select>
    <button class="rm" data-a="rm-mat" data-v="${i}" aria-label="Remover insumo ${i + 1}">×</button>
    <div class="cat2"><input type="number" inputmode="decimal" min="0" step="any" data-d="m:${i}:qtd" value="${esc(x.qtd)}" placeholder="Quanto usa" aria-label="Quantidade usada do insumo ${i + 1}"><span class="un">${ins ? esc(ins.unidade) : ''}</span><b class="num custo" id="mc-${i}">${brl(custo)}</b></div></div>`;
}
function viewForm() {
  const d = UI.rascunho, novo = !UI.form.id;
  const centros = S.centros.filter(c => c.id !== 'adm');
  return `<div class="sobre" role="dialog" aria-modal="true" aria-label="${novo ? 'Novo produto' : 'Editar produto'}"><div>
    <div class="barra-topo"><button class="icon-btn" data-a="fechar-form" aria-label="Voltar">${I.voltar}</button><h1>${novo ? 'Novo produto' : 'Editar produto'}</h1></div>
    <div class="pilha">
      <section class="card">
        <div class="cab"><h2>O produto</h2></div>
        <div class="campo"><label for="fp-nome">Nome</label><input id="fp-nome" type="text" data-d="nome" value="${esc(d.nome)}" placeholder="Ex.: Caneca de natal"></div>
        <div class="campo" style="margin-top:12px"><label id="fp-ic">Ícone</label><div class="emojis" role="radiogroup" aria-labelledby="fp-ic">${EMOJIS.map(e => `<button type="button" role="radio" aria-checked="${d.emoji === e}" class="${d.emoji === e ? 'on' : ''}" data-a="emoji" data-v="${e}">${e}</button>`).join('')}</div></div>
        <div class="campo" style="margin-top:12px"><label for="fp-centro">Centro de custo</label><select id="fp-centro" data-d="centro">${centros.map(c => `<option value="${c.id}" ${d.centro === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
          <div class="ajuda">É o grupo onde este produto aparece nos resultados.</div></div>
      </section>

      <section class="card">
        <div class="cab"><h2>Tempo e vendas</h2></div>
        <div class="duo2" style="margin-top:0">
          <div class="campo"><label for="fp-min">Minutos para fazer 1</label><input id="fp-min" type="number" inputmode="decimal" min="0" data-d="minutos" value="${esc(d.minutos)}" placeholder="Ex.: 45"></div>
          <div class="campo"><label for="fp-vend">Vendas por mês</label><input id="fp-vend" type="number" inputmode="numeric" min="0" data-d="vendasMes" value="${esc(d.vendasMes)}" placeholder="Ex.: 10"></div>
        </div>
        <div class="ajuda">Conte o tempo de produção de uma unidade, sem compras e atendimento. Vendas por mês é uma média do que você costuma vender.</div>
      </section>

      <section class="card">
        <div class="cab"><h2>Insumos de uma unidade</h2></div>
        ${d.materiais.map((x, i) => x.insumo !== undefined ? linhaInsForm(x, i) : `<div class="mat"><input type="text" data-d="m:${i}:nome" value="${esc(x.nome)}" placeholder="Custo avulso. Ex.: Caneca branca" aria-label="Nome do custo ${i + 1}"><input type="number" inputmode="decimal" min="0" step="0.01" data-d="m:${i}:valor" value="${esc(x.valor)}" placeholder="R$" aria-label="Valor do custo ${i + 1}"><button class="rm" data-a="rm-mat" data-v="${i}" aria-label="Remover linha ${i + 1}">×</button></div>`).join('')}
        <div class="duo2" style="margin-top:10px"><button class="btn sec peq" data-a="add-mat-cat" style="width:100%">+ Insumo do catálogo</button><button class="btn sec peq" data-a="add-mat" style="width:100%">+ Custo avulso</button></div>
        <button class="link" data-a="ins-abrir" type="button">Gerenciar catálogo de insumos</button>
        <div class="ajuda">Escolha um <b>insumo do catálogo</b> e informe quanto usa em uma unidade: se o mesmo material serve para vários produtos, o custo se atualiza em todos quando o preço do pacote mudar. Use o <b>custo avulso</b> para algo que só este produto leva.</div>
      </section>

      <section class="card">
        <div class="cab"><h2>Taxas e lucro</h2></div>
        <div class="duo2" style="margin-top:0">
          <div class="campo"><label for="fp-taxa">Taxa (%)</label><input id="fp-taxa" type="number" inputmode="decimal" min="0" data-d="taxa" value="${esc(d.taxa)}"></div>
          <div class="campo"><label for="fp-lucro">Lucro (%)</label><input id="fp-lucro" type="number" inputmode="decimal" min="0" data-d="lucro" value="${esc(d.lucro)}"></div>
        </div>
        <div class="ajuda">Taxa é o que cartão, plataforma ou marketplace cobram sobre a venda. Em venda direta no Pix pode ser 0. Lucro é o que você quer que sobre além do seu salário, para o negócio crescer.</div>
      </section>

      <section class="card prev">
        <div class="cab"><h2>O preço calculado</h2></div>
        <div id="fp-prev"></div>
        <div class="campo" style="margin-top:14px"><label for="fp-preco">Preço que você cobra${novo ? ' (opcional)' : ''}</label><input id="fp-preco" type="number" inputmode="decimal" min="0" step="0.01" data-d="preco" value="${esc(d.preco)}" placeholder="${novo ? 'Vazio: usamos o preço sugerido' : ''}"></div>
      </section>

      <button class="btn" data-a="salvar-prod">${novo ? 'Cadastrar produto' : 'Salvar alterações'}</button>
      ${novo ? '' : `<button class="btn perigo ${UI.conf === 'del' ? 'conf' : ''}" data-a="excluir-prod">${UI.conf === 'del' ? 'Toque de novo para excluir de vez' : 'Excluir produto'}</button>`}
    </div></div></div>`;
}

function atualizarPrevia() {
  const el = $('#fp-prev');
  if (!el || !UI.rascunho) return;
  const ctx = contexto(S), p = rascunhoParaProduto(UI.rascunho);
  if (p.minutos <= 0) { el.innerHTML = '<p class="nota">Informe quantos minutos leva para fazer uma unidade e o preço aparece aqui, atualizando enquanto você digita.</p>'; return; }
  if (p.taxa + p.lucro >= 90) { el.innerHTML = '<div class="alerta">Taxa e lucro somados precisam ficar abaixo de 90%.</div>'; return; }
  const c = calcProduto(p, ctx);
  const preco = p.preco > 0 ? p.preco : c.sugerido;
  const c2 = calcProduto(p, ctx, preco);
  el.innerHTML = `<div class="conta">
      <div class="li"><span>Insumos</span><b class="num">${brl(c.materiais)}</b></div>
      <div class="li"><span>Seu trabalho (${p.minutos} min a ${brl(ctx.valorHora)}/h)</span><b class="num">${brl(c.trabalho)}</b></div>
      <div class="li"><span>Custos fixos rateados</span><b class="num">${brl(c.fixos)}</b></div>
      <div class="li t"><span>Custo total</span><b class="num">${brl(c.custo)}</b></div></div>
    <div style="margin-top:12px;color:var(--ink2);font-size:14px">Preço sugerido</div>
    <div class="grande num">${brl(c.sugerido)}</div>
    <div style="margin-top:8px">${chip(c2.status)}</div>
    <p class="nota">${p.preco > 0 ? `Cobrando ${brl(preco)}` : 'Com o preço sugerido'}, cada hora rende ${brl(c2.ganhoHora)} e sobram ${brl(c2.lucroUn)} de lucro por unidade.</p>`;
}

const PASSOS = 6;
function pontos() { return `<div class="pontos" aria-hidden="true">${Array.from({ length: PASSOS - 1 }, (_, i) => `<i class="${i < UI.passo ? 'on' : ''}"></i>`).join('')}</div>`; }
function viewEscolha() {
  return `<div class="assist"><div class="logo"><img src="icon-192.png" alt=""><div><b>${APP}</b><span>Finanças e preço para MEI e artesão</span></div></div>
    <div><h1>Como você quer usar o Prospera?</h1><p class="lead" style="margin-top:10px">Escolha o que combina com você. Dá para mudar depois em Ajustes.</p></div>
    <div class="campo"><label for="w-nome">Seu nome</label><input id="w-nome" type="text" data-bind="nome" value="${esc(S.nome)}" placeholder="Como quer ser chamada(o)?" autocomplete="given-name"></div>
    <div class="escolhas">
      <button class="escolha" data-a="modo" data-v="negocio"><b>Tenho um negócio</b><span>Descubra quanto cobrar, veja os custos e separe as contas pessoais das do negócio.</span></button>
      <button class="escolha" data-a="modo" data-v="financas"><b>Só quero controlar minhas finanças</b><span>Registre receitas e despesas e veja para onde vai o dinheiro mês a mês.</span></button></div>
    <div class="rodape"><button class="btn fantasma" data-a="pular">Ver o exemplo pronto</button></div></div>`;
}
function viewAssistente() {
  if (!S.modo) return viewEscolha();
  const p = UI.passo;
  if (p === 0) {
    return `<div class="assist"><div class="logo"><img src="icon-192.png" alt=""><div><b>${APP}</b><span>Finanças e preço para MEI e artesão</span></div></div>
      <div><h1>Descubra quanto cobrar pelo seu trabalho</h1><p class="lead" style="margin-top:10px">Em 2 minutos você vê quanto vale a sua hora, quanto o negócio precisa render para pagar a sua vida e se os seus preços estão certos.</p></div>
      <div class="nota-caixa"><b>O que você ganha:</b> o valor da sua hora, o preço ideal de cada produto, o resultado do negócio separado das suas contas pessoais e o controle das suas receitas.</div>
      <div class="campo"><label for="w-nome">Seu nome</label><input id="w-nome" type="text" data-bind="nome" value="${esc(S.nome)}" placeholder="Como quer ser chamada(o)?" autocomplete="given-name"></div>
      <div class="campo"><label for="w-neg">Nome do negócio</label><input id="w-neg" type="text" data-bind="negocio" value="${esc(S.negocio)}" placeholder="Ex.: Ateliê da Ana"></div>
      <div class="rodape">${UI.refazendo
        ? '<button class="btn" data-a="prox">Continuar</button><button class="btn fantasma" data-a="concluir">Cancelar e voltar ao painel</button>'
        : '<button class="btn" data-a="prox">Começar com os meus dados</button><button class="btn fantasma" data-a="pular">Ver o exemplo pronto</button>'}</div></div>`;
  }
  if (p === 1) {
    return `<div class="assist">${pontos()}<div><h1>Quanto custa a sua vida por mês?</h1><p class="lead" style="margin-top:8px">Aqui entram só as suas contas pessoais, as de casa e da família. As do negócio vêm depois. Pode ser uma estimativa.</p></div>
      <div style="display:flex;flex-direction:column;gap:10px">${S.pessoal.despesas.map(d => `<div class="linha-fixo"><label for="w-${d.id}">${esc(d.nome)}</label><input id="w-${d.id}" type="number" inputmode="decimal" min="0" step="10" data-bind="desp:${d.id}" value="${d.valor}"></div>`).join('')}
        <div class="total"><span>Sua vida custa</span><span class="num" data-live="totalVida"></span></div></div>
      <div class="campo"><label for="w-outra">Tem outra renda? (CLT, cônjuge, benefício)</label><input id="w-outra" type="number" inputmode="decimal" min="0" step="50" data-bind="outra" placeholder="0" value="${S.pessoal.rendas.length ? S.pessoal.rendas.reduce((t, r) => t + r.valor, 0) : ''}"></div>
      <div class="nota-caixa">Depois você marca quais dessas contas hoje saem do caixa do negócio. É o jeito de enxergar o resultado real.</div>
      <div class="rodape"><button class="btn" data-a="prox">Continuar</button><button class="btn fantasma" data-a="ant">Voltar</button></div></div>`;
  }
  if (p === 2) {
    return `<div class="assist">${pontos()}<div><h1>Quanto você quer tirar de salário?</h1><p class="lead" style="margin-top:8px">É o seu pró-labore: o que o negócio paga a você todo mês pelo seu trabalho.</p></div>
      <div class="dinheiro"><span>R$</span><input id="w-sal" type="number" inputmode="numeric" min="0" step="50" data-bind="salario" value="${Math.round(S.salario)}" aria-label="Salário mensal desejado"></div>
      <input type="range" min="500" max="8000" step="50" data-bind="salario" value="${Math.round(S.salario)}" aria-label="Ajustar salário">
      <div class="nota-caixa">Sua vida custa <b data-live="totalVida"></b>${S.pessoal.rendas.length ? ' e você tem <b data-live="outras"></b> de outras rendas' : ''}. Para pagar tudo só com o negócio, o salário precisa ser de <b data-live="necessario"></b>.
        <button class="link" data-a="salario-vida-w">Usar esse valor ${I.seta}</button></div>
      <div class="rodape"><button class="btn" data-a="prox">Continuar</button><button class="btn fantasma" data-a="ant">Voltar</button></div></div>`;
  }
  if (p === 3) {
    return `<div class="assist">${pontos()}<div><h1>Quantas horas por semana você produz?</h1><p class="lead" style="margin-top:8px">Conte só o tempo de produção: montar cestas, estampar, crochetar. Compras, fotos e atendimento ficam de fora.</p></div>
      <div class="dinheiro h"><input id="w-hor" type="number" inputmode="numeric" min="1" max="80" step="1" data-bind="horasSemana" value="${S.horasSemana}" aria-label="Horas de produção por semana"><span>h por semana</span></div>
      <input type="range" min="5" max="60" step="1" data-bind="horasSemana" value="${S.horasSemana}" aria-label="Ajustar horas por semana">
      <div class="nota-caixa">Isso dá cerca de <b data-live="horasMes"></b> horas de produção por mês. Seu salário dividido por essas horas é o valor da sua hora de trabalho.</div>
      <div class="rodape"><button class="btn" data-a="prox">Continuar</button><button class="btn fantasma" data-a="ant">Voltar</button></div></div>`;
  }
  if (p === 4) {
    return `<div class="assist">${pontos()}<div><h1>Quanto custa manter o negócio de pé?</h1><p class="lead" style="margin-top:8px">São os custos fixos: o que você paga mesmo sem vender nada. Os valores são de exemplo, ajuste os seus.</p></div>
      <div style="display:flex;flex-direction:column;gap:10px">${S.fixos.map(f => `<div class="linha-fixo"><label for="w-${f.id}">${esc(f.nome)}</label><input id="w-${f.id}" type="number" inputmode="decimal" min="0" step="1" data-bind="fixo:${f.id}" value="${f.valor}"></div>`).join('')}
        <div class="total"><span>Total por mês</span><span class="num" data-live="totalFixos"></span></div></div>
      <div class="rodape"><button class="btn" data-a="prox">Ver minha hora</button><button class="btn fantasma" data-a="ant">Voltar</button></div></div>`;
  }
  return `<div class="assist"><div><h1>Esta é a sua hora de trabalho</h1></div>
    <div class="hora-grande"><b class="num" data-live="valorHora"></b><span style="color:var(--ink2)">por hora produzida</span></div>
    <div class="conta"><div class="li"><span>Salário ÷ horas</span><b class="num" data-live="valorHora"></b></div>
      <div class="li"><span>Custos fixos ÷ horas</span><b class="num" data-live="fixoHora"></b></div>
      <div class="li t"><span>Cada hora precisa render</span><b class="num" data-live="custoHora"></b></div></div>
    <div class="nota-caixa">${S.exemplo ? 'Os produtos e as vendas a seguir são de exemplo: uma loja de cestas de presente, canecas e crochês. Em Ajustes você pode começar do zero com os seus.' : 'Agora cadastre os seus produtos. Com os insumos e o tempo de cada um, o Prospera calcula o preço certo.'}</div>
    <div class="rodape"><button class="btn" data-a="concluir">Ver o painel</button><button class="btn fantasma" data-a="ant">Voltar</button></div></div>`;
}

/* textos que mudam enquanto o usuário digita */
function liveTextos() {
  const els = $$('[data-live]');
  if (!els.length) return;
  const ctx = contexto(S);
  const totalVida = S.pessoal.despesas.reduce((t, d) => t + d.valor, 0);
  const outras = S.pessoal.rendas.reduce((t, r) => t + r.valor, 0);
  const v = {
    totalVida: brl0(totalVida), outras: brl0(outras), necessario: brl0(Math.max(0, totalVida - outras)),
    horasMes: String(Math.round(ctx.horasMes)), totalFixos: brl(ctx.fixosTotal),
    valorHora: brl(ctx.valorHora), fixoHora: brl(ctx.fixoHora), custoHora: brl(ctx.custoHora),
  };
  els.forEach(e => { e.textContent = v[e.dataset.live] ?? ''; });
}

/* campos ligados aos dados (assistente) */
function aplicarBind(el) {
  const [tipo, id] = el.dataset.bind.split(':');
  const txt = el.value;
  const num = Math.max(0, parseFloat(String(txt).replace(',', '.')) || 0);
  if (tipo === 'nome') S.nome = txt;
  else if (tipo === 'negocio') S.negocio = txt;
  else if (tipo === 'salario') S.salario = num;
  else if (tipo === 'horasSemana') S.horasSemana = Math.max(1, num);
  else if (tipo === 'fixo') { const f = S.fixos.find(x => x.id === id); if (f) f.valor = num; }
  else if (tipo === 'desp') { const d = S.pessoal.despesas.find(x => x.id === id); if (d) d.valor = num; }
  else if (tipo === 'outra') S.pessoal.rendas = num > 0 ? [{ id: 'r1', nome: 'Outras rendas', valor: num, tipo: 'outra' }] : [];
  $$(`[data-bind="${el.dataset.bind}"]`).forEach(o => { if (o !== el && (tipo === 'salario' || tipo === 'horasSemana')) o.value = txt; });
  liveTextos();
  gravar();
}

/* ── ajustes e backup ────────────────────────────────────────────────────── */
function abrirFolha(html, fechaNoFundo) {
  $('#camada').insertAdjacentHTML('beforeend', `<div class="fundo" id="fundo" data-a="${fechaNoFundo === false ? 'nada' : 'fundo'}"><div class="folha" role="dialog" aria-modal="true">${html}</div></div>`);
}
function fecharFolha() { const f = $('#fundo'); if (f) f.remove(); }
function confBtn(chave, rot, rotConf, acaoId) {
  const ativo = UI.conf === chave;
  return `<button class="btn perigo ${ativo ? 'conf' : ''}" data-a="${acaoId}">${ativo ? rotConf : rot}</button>`;
}
function folhaAjustes() {
  abrirFolha(`<h2>Ajustes</h2>
    <p class="peq-txt">Seus dados ficam só neste aparelho e funcionam sem internet. Faça backup de vez em quando.</p>
    <button class="btn" data-a="backup">Backup dos dados</button>
    <button class="btn sec" data-a="restaurar-tela">Restaurar de um backup</button>
    ${S.modo === 'financas' ? '<button class="btn sec" data-a="ativar-negocio">Também tenho um negócio</button>' : '<button class="btn sec" data-a="refazer">Refazer o assistente</button>'}
    ${confBtn('zero', 'Começar do zero (apaga tudo)', 'Toque de novo: apagar tudo mesmo', 'zero')}
    ${confBtn('exemplo', 'Carregar o exemplo da Lu', 'Toque de novo: trocar meus dados pelo exemplo', 'exemplo')}
    <button class="btn fantasma" data-a="fundo">Fechar</button>`);
}
function folhaBackup() {
  fecharFolha();
  abrirFolha(`<h2>Backup dos dados</h2>
    <p class="peq-txt">Copie o texto abaixo e guarde onde quiser (no WhatsApp com você mesma, por exemplo). Para restaurar, cole de volta em "Restaurar de um backup".</p>
    <textarea id="bk" readonly aria-label="Texto do backup">${esc(JSON.stringify(S))}</textarea>
    <button class="btn" data-a="copiar">Copiar o backup</button>
    <button class="btn sec" data-a="baixar">Baixar como arquivo</button>
    <button class="btn fantasma" data-a="fundo">Fechar</button>`);
}
function marcarBackup() { if (!S.flags.backup) { S.flags.backup = true; gravar(); } }

/* ── ações ───────────────────────────────────────────────────────────────── */
function valorDe(id) { const e = $(id); return e ? e.value.trim() : ''; }
function numDe(id) { return Math.max(0, parseFloat(valorDe(id).replace(',', '.')) || 0); }

function acao(a, v, alvo) {
  switch (a) {
    case 'aba': UI.aba = v; UI.prod = null; render(); window.scrollTo(0, 0); break;
    case 'produto': UI.prod = v; UI.simPreco = null; render(); atualizarSim(); break;
    case 'fechar': UI.prod = null; UI.simPreco = null; render(true); break;
    case 'dica':
      if (v.startsWith('produto:')) { UI.prod = v.slice(8); UI.simPreco = null; render(true); atualizarSim(); }
      else if (v === 'revisei') { S.revisaoInsumos = new Date().toISOString(); gravar(); render(true); aviso('Anotado. Revise de novo daqui a 30 dias.'); }
      else if (v === 'salario-vida') acao('salario-vida');
      else if (v === 'ajustes') folhaAjustes();
      else acao('aba', v);
      break;
    case 'sim': UI.simPreco = Number(v); atualizarSim(); break;
    case 'aplicar': {
      const p = S.produtos.find(x => x.id === UI.prod); if (!p) break;
      const antes = calcProduto(p, contexto(S));
      const novo = UI.simPreco == null ? p.preco : UI.simPreco;
      const depois = calcProduto(p, contexto(S), novo);
      const dif = (depois.sobraUn - antes.sobraUn) * p.vendasMes;
      p.preco = Math.round(novo * 100) / 100;
      if (p.preco >= antes.sugerido - 0.005) S.flags.aplicouIdeal = true;
      UI.simPreco = null; gravar(); render(true); atualizarSim();
      aviso(Math.abs(dif) < 0.5 ? 'Preço mantido.' : `Preço atualizado. O mês ${dif > 0 ? 'ganha' : 'perde'} ${brl0(Math.abs(dif))}, se as vendas se mantiverem.`);
      break;
    }
    case 'min': { const p = S.produtos.find(x => x.id === UI.prod); if (p) { p.minutos = Math.max(5, p.minutos + Number(v)); UI.simPreco = null; gravar(); render(true); atualizarSim(); } break; }
    case 'vend': { const p = S.produtos.find(x => x.id === UI.prod); if (p) { p.vendasMes = Math.max(0, p.vendasMes + Number(v)); gravar(); render(true); atualizarSim(); } break; }
    case 'aviso': aviso(v); break;
    case 'ajustes': UI.conf = null; folhaAjustes(); break;
    case 'fundo': if (alvo.id === 'fundo' || alvo.dataset.a === 'fundo') { UI.conf = null; const eraCats = UI.catsAberto || UI.recAberto; UI.catsAberto = false; UI.recAberto = false; UI.rec = null; fecharFolha(); if (eraCats) render(true); } break;
    case 'nada': break;
    case 'backup': folhaBackup(); break;
    case 'copiar': {
      const t = $('#bk'); t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (!ok && navigator.clipboard) { navigator.clipboard.writeText(t.value).then(() => { marcarBackup(); aviso('Backup copiado.'); }, () => aviso('Não consegui copiar. Selecione o texto e copie à mão.')); break; }
      if (ok) { marcarBackup(); aviso('Backup copiado.'); } else aviso('Não consegui copiar. Selecione o texto e copie à mão.');
      break;
    }
    case 'baixar': {
      try {
        const url = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
        const l = document.createElement('a'); l.href = url; l.download = 'preco-certo-backup.json'; document.body.appendChild(l); l.click(); l.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000); marcarBackup(); aviso('Arquivo de backup gerado.');
      } catch (e) { aviso('Neste navegador o download não funcionou. Use "Copiar o backup".'); }
      break;
    }
    case 'restaurar-tela':
      fecharFolha();
      abrirFolha(`<h2>Restaurar de um backup</h2><p class="peq-txt">Cole aqui o texto do backup. Isso substitui os dados atuais.</p><textarea id="rb" aria-label="Texto do backup"></textarea>
        <button class="btn" data-a="restaurar">Restaurar</button><button class="btn fantasma" data-a="fundo">Cancelar</button>`);
      break;
    case 'restaurar':
      try {
        const d = JSON.parse(valorDe('#rb'));
        if (!(d && d.versao === 1 && Array.isArray(d.produtos) && d.pessoal)) throw new Error('formato');
        S = normalizar(d); gravar(); fecharFolha(); UI.aba = 'inicio'; UI.prod = null; UI.form = null; render(); aviso('Dados restaurados.');
      } catch (e) { aviso('Esse texto não parece um backup do Prospera.'); }
      break;
    case 'refazer': fecharFolha(); S.pronto = false; UI.passo = 0; UI.prod = null; UI.form = null; UI.refazendo = true; gravar(); render(); window.scrollTo(0, 0); break;
    case 'exemplo':
      if (UI.conf !== 'exemplo') { UI.conf = 'exemplo'; fecharFolha(); folhaAjustes(); break; }
      UI.conf = null; fecharFolha(); S = dadosExemplo(); S.pronto = true; UI.aba = 'inicio'; UI.prod = null; UI.form = null; UI.refazendo = false; gravar(); render(); window.scrollTo(0, 0); aviso('Exemplo da Lu carregado.'); break;
    case 'zero':
      if (UI.conf !== 'zero') { UI.conf = 'zero'; fecharFolha(); folhaAjustes(); break; }
      UI.conf = null; fecharFolha(); S = dadosVazio(); UI.passo = 0; UI.aba = 'inicio'; UI.prod = null; UI.form = null; UI.refazendo = false; gravar(); render(); window.scrollTo(0, 0); aviso('Tudo limpo. Vamos começar com os seus dados.'); break;
    case 'prox': UI.passo = Math.min(PASSOS - 1, UI.passo + 1); render(); window.scrollTo(0, 0); break;
    case 'ant': UI.passo = Math.max(0, UI.passo - 1); render(); window.scrollTo(0, 0); break;
    case 'pular':
      if (!S.exemplo && !S.produtos.length) S = dadosExemplo();
      if (!S.modo) S.modo = 'negocio';
      S.pronto = true; UI.aba = 'inicio'; UI.refazendo = false; gravar(); render(); window.scrollTo(0, 0); break;
    case 'concluir': S.pronto = true; UI.aba = 'inicio'; UI.refazendo = false; gravar(); render(); window.scrollTo(0, 0); break;
    case 'salario-vida-w': { const pe = S.pessoal; S.salario = Math.max(0, Math.round((pe.despesas.reduce((t, d) => t + d.valor, 0) - pe.rendas.reduce((t, r) => t + r.valor, 0)) / 10) * 10); gravar(); render(); break; }
    case 'salario-vida': {
      const ctx = contexto(S), m = mensal(S, ctx), pe = pessoal(S, m, ctx);
      S.salario = Math.round(pe.precisaTirar / 10) * 10; gravar(); render(true);
      aviso(`Salário-alvo agora é ${brl0(S.salario)}. A sua hora e os preços sugeridos foram recalculados.`);
      break;
    }
    case 'pago': { const d = S.pessoal.despesas.find(x => x.id === v); if (d) { d.pagoPor = d.pagoPor === 'negocio' ? 'pessoal' : 'negocio'; gravar(); render(true); aviso(d.pagoPor === 'pessoal' ? 'Agora é pago pela conta pessoal.' : 'Marcado como pago pelo caixa do negócio.'); } break; }
    case 'ret': S.retiradaMes = Math.max(0, S.retiradaMes + Number(v)); gravar(); render(true); break;
    case 'rm-desp': S.pessoal.despesas = S.pessoal.despesas.filter(x => x.id !== v); gravar(); render(true); break;
    case 'rm-renda': S.pessoal.rendas = S.pessoal.rendas.filter(x => x.id !== v); gravar(); render(true); break;
    case 'rm-fixo': S.fixos = S.fixos.filter(x => x.id !== v); gravar(); render(true); break;
    case 'add-desp': {
      const nome = valorDe('#nd-nome'), valor = numDe('#nd-valor');
      if (!nome || valor <= 0) { aviso('Informe o nome e o valor da conta.'); break; }
      S.pessoal.despesas.push({ id: novoId('d'), nome, valor, cat: valorDe('#nd-cat') || 'Outros', pagoPor: valorDe('#nd-pago') || 'pessoal' });
      gravar(); render(true); aviso('Conta adicionada.'); break;
    }
    case 'add-renda': {
      const nome = valorDe('#nr-nome'), valor = numDe('#nr-valor');
      if (!nome || valor <= 0) { aviso('Informe o nome e o valor da renda.'); break; }
      S.pessoal.rendas.push({ id: novoId('r'), nome, valor, tipo: 'outra' });
      gravar(); render(true); aviso('Renda adicionada. O quanto você precisa tirar do negócio foi recalculado.'); break;
    }
    case 'add-fixo': {
      const nome = valorDe('#nf-nome'), valor = numDe('#nf-valor');
      if (!nome || valor <= 0) { aviso('Informe o nome e o valor do custo.'); break; }
      S.fixos.push({ id: novoId('f'), nome, valor, centro: valorDe('#nf-centro') || 'adm' });
      gravar(); render(true); aviso('Custo fixo adicionado. O preço sugerido de cada produto foi recalculado.'); break;
    }
    case 'add-centro': {
      const nome = valorDe('#nc-nome');
      if (!nome) { aviso('Dê um nome ao centro de custo.'); break; }
      const cores = ['#2B6CB0', '#A8661A', '#9B4F96', '#1E7E74', '#B0453A'];
      S.centros.splice(S.centros.length - 1, 0, { id: novoId('c'), nome, cor: cores[S.centros.length % cores.length] });
      gravar(); render(true); aviso('Centro de custo criado. Escolha-o ao adicionar custos fixos.'); break;
    }
    case 'modo':
      S.modo = v; gravar();
      if (v === 'financas') { S.pronto = true; UI.aba = 'inicio'; gravar(); }
      else UI.passo = 0;
      render(); window.scrollTo(0, 0); break;
    case 'ativar-negocio':
      fecharFolha(); S.modo = 'negocio'; S.pronto = false; UI.passo = 0; UI.refazendo = true; UI.aba = 'inicio'; gravar(); render(); window.scrollTo(0, 0);
      aviso('Modo negócio ativado. Seus lançamentos continuam guardados.'); break;
    case 'filtro': UI.filtro = v; render(true); break;
    case 'mes': UI.mes = somaMes(UI.mes, Number(v)); render(true); break;
    case 'lanc': UI.lanc = S.modo === 'negocio' ? novoLanc() : novoLanc('pessoal'); atualizarLanc(); break;
    case 'lanc-rapido': UI.lanc = novoLanc('pessoal', v); atualizarLanc(); break;
    case 'lanc-bolso': UI.lanc.bolso = v; UI.lanc.passo = 'tipo'; atualizarLanc(); break;
    case 'lanc-tipo': {
      const L = UI.lanc; L.tipo = v; L.passo = 'form'; L.d = formLanc();
      if (v === 'fatura') { const cs = cartoesDe(L.bolso); if (cs.length) { L.d.cartao = cs[0].id; autoFatura(L); } }
      atualizarLanc(); break;
    }
    case 'lanc-forma': {
      const L = UI.lanc; L.d.forma = v;
      if (v === 'cartao' && !L.d.cartao) { const cs = cartoesDe(L.bolso); L.d.cartao = cs.length === 1 ? cs[0].id : (cs.length ? '' : '__novo'); }
      atualizarLanc(); break;
    }
    case 'lanc-cartao': {
      const L = UI.lanc; L.d.cartao = v;
      if (L.tipo === 'fatura') autoFatura(L);
      atualizarLanc();
      if (v === '__novo') setTimeout(() => { const i = $('[data-l="ncNome"]'); if (i) i.focus(); }, 0);
      break;
    }
    case 'sug':
      if (v === 'extrato') { UI.aba = 'extrato'; render(); window.scrollTo(0, 0); }
      else if (v === 'lanc') { UI.lanc = S.modo === 'negocio' ? novoLanc() : novoLanc('pessoal'); atualizarLanc(); }
      else if (v === 'contas') { UI.aba = 'inicio'; render(); setTimeout(() => { const el = $('#contas'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); }
      else if (v === 'fatura') { UI.lanc = novoLanc(S.cartoes.some(c => c.bolso === 'pessoal') || !S.cartoes.length ? 'pessoal' : 'negocio', 'fatura'); atualizarLanc(); }
      break;
    case 'add-cartao': {
      const nome = valorDe('#ac-cnome'), f = Math.round(numDe('#ac-cfecha')), ve = Math.round(numDe('#ac-cvence'));
      if (!nome || f < 1 || f > 31 || ve < 1 || ve > 31) { aviso('Informe o nome e os dias de fechamento e vencimento (de 1 a 31).'); break; }
      S.cartoes.push({ id: novoId('k'), nome, bolso: valorDe('#ac-cbolso') || 'pessoal', fecha: f, vence: ve, cor: CORES_CAT[S.cartoes.length % CORES_CAT.length] });
      gravar(); atualizarCats(); aviso('Cartão cadastrado.'); break;
    }
    case 'cat-custo': { const c = S.cats.find(x => x.id === v); if (c) { const ordem = c.bolso === 'negocio' ? ['fixa', 'variavel', 'mao'] : ['fixa', 'variavel']; c.custo = ordem[(ordem.indexOf(c.custo || 'variavel') + 1) % ordem.length]; gravar(); atualizarCats(); } break; }
    case 'cat-ess': { const c = S.cats.find(x => x.id === v); if (c) { c.essencial = !c.essencial; gravar(); atualizarCats(); } break; }
    case 'resumo': UI.mes = v || hojeIso().slice(0, 7); UI.aba = 'resumo'; render(); window.scrollTo(0, 0); break;
    case 'rec-abrir': fecharFolha(); UI.catsAberto = false; UI.recAberto = true; UI.rec = null; abrirFolha(htmlRec(), false); break;
    case 'rec-fechar': UI.recAberto = false; UI.rec = null; fecharFolha(); render(true); break;
    case 'rec-lista': UI.rec = null; atualizarRec(); break;
    case 'rec-novo': UI.rec = { id: null, conf: false, d: formRec() }; atualizarRec(); break;
    case 'rec-edit': {
      const r = S.recorrentes.find(x => x.id === v); if (!r) break;
      const mesH = hojeIso().slice(0, 7), falta = r.total ? Math.max(1, r.total - Math.max(0, mesesEntre(r.inicio, mesH))) : '';
      UI.rec = { id: r.id, conf: false, d: formRec({ nome: r.nome, cat: r.cat, valor: r.valor ? String(r.valor) : '', tipo: r.tipo, dia: String(r.dia), bolso: r.bolso, centro: r.centro || '', forma: r.forma || 'vista', cartao: r.cartao || '', restantes: String(falta) }) };
      atualizarRec(); break;
    }
    case 'rec-bolso': UI.rec.d.bolso = v; UI.rec.d.cat = ''; UI.rec.d.centro = ''; UI.rec.d.cartao = ''; atualizarRec(); break;
    case 'rec-tipo': UI.rec.d.tipo = v; atualizarRec(); break;
    case 'rec-forma': UI.rec.d.forma = v; atualizarRec(); break;
    case 'rec-comeca': UI.rec.d.comeca = v; UI.rec.d.tocou = true; atualizarRec(); break;
    case 'rec-salvar': salvarRec(); break;
    case 'rec-excluir':
      if (!UI.rec.conf) { UI.rec.conf = true; atualizarRec(); break; }
      S.recorrentes = S.recorrentes.filter(x => x.id !== UI.rec.id); gravar(); UI.rec = null; atualizarRec(); aviso('Conta excluída. Os pagamentos já registrados continuam no extrato.'); break;
    case 'rec-ics': baixarIcs(); break;
    case 'ins-abrir': fecharFolha(); UI.catsAberto = false; UI.recAberto = false; UI.insAberto = true; UI.ins = null; abrirFolha(htmlIns(), false); break;
    case 'ins-fechar': UI.insAberto = false; UI.ins = null; fecharFolha(); render(true); break;
    case 'ins-lista': { const alvo = UI.ins && UI.ins.alvo; UI.ins = null; if (alvo != null) { UI.insAberto = false; fecharFolha(); render(true); } else atualizarIns(); break; }
    case 'ins-novo': UI.ins = { id: null, conf: false, alvo: null, d: formIns() }; atualizarIns(); break;
    case 'ins-edit': { const i = S.insumos.find(x => x.id === v); if (!i) break; UI.ins = { id: i.id, conf: false, alvo: null, d: formIns({ nome: i.nome, unidade: i.unidade, preco: String(i.preco), qtd: String(i.qtd), perda: i.perda ? String(i.perda) : '' }) }; atualizarIns(); break; }
    case 'ins-salvar': salvarIns(); break;
    case 'ins-excluir': {
      const uso = usoInsumo(S, UI.ins.id);
      if (uso.length) { aviso('Este insumo é usado em ' + uso.map(u => u.p.nome).join(', ') + '. Tire-o do produto antes de excluir.'); break; }
      if (!UI.ins.conf) { UI.ins.conf = true; atualizarIns(); break; }
      S.insumos = S.insumos.filter(x => x.id !== UI.ins.id); gravar(); UI.ins = null; atualizarIns(); aviso('Insumo excluído.'); break;
    }
    case 'add-mat-cat': UI.rascunho.materiais.push({ insumo: '', qtd: '' }); render(true); break;
    case 'rec-pagar': {
      const [id, mes] = String(v).split('|'), r = S.recorrentes.find(x => x.id === id); if (!r) break;
      const o = ocorrencia(S, r, mes, hojeIso());
      UI.recAberto = false; UI.rec = null; fecharFolha();
      UI.lanc = { passo: 'form', bolso: r.bolso, tipo: 'despesa', id: null, conf: false, rec: { id: r.id, mes, nome: r.nome, venc: o ? o.venc : hojeIso(), estimado: o ? o.estimado : false },
        d: formLanc({ cat: r.cat, valor: o && o.valor > 0 ? String(o.valor) : '', data: hojeIso(), centro: r.centro || '', obs: r.nome, forma: r.forma || 'vista', cartao: r.cartao || '' }) };
      atualizarLanc(); break;
    }
    case 'rm-cartao': S.cartoes = S.cartoes.filter(x => x.id !== v); gravar(); atualizarCats(); break;
    case 'lanc-voltar': {
      const L = UI.lanc;
      if (L.passo === 'form') L.passo = 'tipo';
      else if (L.passo === 'tipo' && S.modo === 'negocio') L.passo = 'bolso';
      else { UI.lanc = null; fecharFolha(); break; }
      atualizarLanc(); break;
    }
    case 'lanc-cat':
      UI.lanc.d.cat = v; atualizarLanc();
      if (v === '__nova') setTimeout(() => { const i = $('[data-l="novaCat"]'); if (i) i.focus(); }, 0);
      break;
    case 'lanc-salvar': salvarLanc(v); break;
    case 'lanc-fechar': UI.lanc = null; fecharFolha(); break;
    case 'lanc-edit': {
      const l = S.lancs.find(x => x.id === v); if (!l) break;
      const par = expandir(l)[0];
      UI.lanc = { passo: 'form', bolso: l.bolso, tipo: l.tipo, id: l.id, conf: false, de: par.de, rec: l.rec ? { id: l.rec, mes: l.recMes, nome: (S.recorrentes.find(x => x.id === l.rec) || { nome: l.obs || 'Conta' }).nome, venc: l.data, estimado: false } : null, d: formLanc({ cat: l.cat, valor: String(l.valor), data: l.data, centro: l.centro || '', obs: l.obs || '', forma: l.forma || 'vista', cartao: l.cartao || '', parcelas: String(l.parcelas || 1), fatura: l.fatura || '', produto: l.produto || '', qtd: l.qtd ? String(l.qtd) : '', insumo: l.insumo || '', qtdCompra: l.qtdCompra ? String(l.qtdCompra) : '', atualizaIns: false }) };
      atualizarLanc(); break;
    }
    case 'lanc-excluir':
      if (!UI.lanc.conf) { UI.lanc.conf = true; atualizarLanc(); break; }
      S.lancs = S.lancs.filter(x => x.id !== UI.lanc.id); UI.lanc = null; gravar(); render(true); aviso('Lançamento excluído.'); break;
    case 'cats': UI.catsAberto = true; abrirFolha(htmlCats()); break;
    case 'add-cat': {
      const nome = valorDe('#ac-nome'), bolso = valorDe('#ac-bolso') || 'pessoal', tipo = valorDe('#ac-tipo') || 'despesa';
      if (!nome) { aviso('Dê um nome à categoria.'); break; }
      S.cats.push(Object.assign({ id: novoId('c'), nome, tipo, bolso, cor: CORES_CAT[S.cats.length % CORES_CAT.length] }, flagsCat(bolso, tipo, nome)));
      gravar(); atualizarCats(); aviso('Categoria criada.'); break;
    }
    case 'rm-cat': S.cats = S.cats.filter(x => x.id !== v); gravar(); atualizarCats(); break;
    case 'add-centro-p': {
      const nome = valorDe('#ac-centro');
      if (!nome) { aviso('Dê um nome ao centro de custo.'); break; }
      S.centrosPessoais.push({ id: novoId('x'), nome, cor: CORES_CAT[S.centrosPessoais.length % CORES_CAT.length] });
      gravar(); atualizarCats(); aviso('Centro de custo criado.'); break;
    }
    case 'rm-centro-p': S.centrosPessoais = S.centrosPessoais.filter(x => x.id !== v); gravar(); atualizarCats(); break;
    case 'revisei': S.revisaoInsumos = new Date().toISOString(); gravar(); render(true); aviso('Anotado. Revise os preços de novo daqui a 30 dias.'); break;
    case 'sal': S.salario = Math.max(0, S.salario + Number(v)); gravar(); render(true); break;
    case 'hs': S.horasSemana = Math.max(1, S.horasSemana + Number(v)); gravar(); render(true); break;
    case 'rm-centro': S.centros = S.centros.filter(x => x.id !== v); gravar(); render(true); break;
    case 'novo-prod': UI.form = { id: null }; UI.rascunho = rascunhoNovo(); UI.conf = null; render(); break;
    case 'editar': { const p = S.produtos.find(x => x.id === UI.prod); if (p) { UI.form = { id: p.id }; UI.rascunho = rascunhoDe(p); UI.conf = null; render(); } break; }
    case 'fechar-form': UI.form = null; UI.rascunho = null; UI.conf = null; render(); break;
    case 'emoji': UI.rascunho.emoji = v; render(true); break;
    case 'add-mat': UI.rascunho.materiais.push({ nome: '', valor: '' }); render(true); break;
    case 'rm-mat': UI.rascunho.materiais.splice(Number(v), 1); render(true); break;
    case 'excluir-prod':
      if (UI.conf !== 'del') { UI.conf = 'del'; render(true); break; }
      S.produtos = S.produtos.filter(x => x.id !== UI.form.id);
      UI.form = null; UI.rascunho = null; UI.conf = null; UI.prod = null; gravar(); render(); aviso('Produto excluído.'); break;
    case 'salvar-prod': {
      const p = rascunhoParaProduto(UI.rascunho);
      if (!p.nome) { aviso('Dê um nome ao produto.'); break; }
      if (p.minutos <= 0) { aviso('Informe quantos minutos leva para fazer uma unidade.'); break; }
      if (p.taxa + p.lucro >= 90) { aviso('Taxa e lucro somados precisam ficar abaixo de 90%.'); break; }
      const ctx = contexto(S);
      let alvoProd;
      if (!UI.form.id) {
        p.id = novoId('p');
        if (p.preco <= 0) p.preco = calcProduto(p, ctx).sugerido;
        S.produtos.push(p); alvoProd = p;
      } else {
        alvoProd = S.produtos.find(x => x.id === UI.form.id);
        if (!alvoProd) break;
        if (p.preco <= 0) p.preco = alvoProd.preco;
        Object.assign(alvoProd, p, { id: alvoProd.id });
      }
      const c = calcProduto(alvoProd, ctx);
      const novoP = !UI.form.id;
      UI.form = null; UI.rascunho = null; UI.conf = null; UI.prod = alvoProd.id; UI.simPreco = null;
      gravar(); render(); window.scrollTo(0, 0);
      aviso(`${novoP ? 'Produto cadastrado' : 'Alterações salvas'}. Ao preço de ${brl(alvoProd.preco)} ele rende ${brl(c.ganhoHora)} por hora.`);
      break;
    }
    case 'add-rec': {
      const nome = valorDe('#xr-nome'), valor = numDe('#xr-valor'), horas = numDe('#xr-horas'), cat = valorDe('#xr-cat');
      if (!S.catReceitas.length) { aviso('Crie uma categoria de receita primeiro.'); break; }
      if (!nome || valor <= 0) { aviso('Informe o que foi e o valor recebido.'); break; }
      S.receitas.push({ id: novoId('r'), nome, valor, horas, cat: cat || S.catReceitas[0].id });
      gravar(); render(true); aviso('Receita registrada. O resultado do mês foi atualizado.'); break;
    }
    case 'rm-rec': S.receitas = S.receitas.filter(x => x.id !== v); gravar(); render(true); break;
    case 'add-catrec': {
      const nome = valorDe('#cr-nome');
      if (!nome) { aviso('Dê um nome à categoria.'); break; }
      const cores = ['#B0453A', '#1E7E74', '#A8661A', '#9B4F96', '#2B6CB0', '#5F716B'];
      S.catReceitas.push({ id: novoId('c'), nome, cor: cores[S.catReceitas.length % cores.length] });
      gravar(); render(true); aviso('Categoria criada. Ela já aparece na lista de receitas.'); break;
    }
    case 'rm-catrec': S.catReceitas = S.catReceitas.filter(x => x.id !== v); gravar(); render(true); break;
    default: break;
  }
}

let tRender = null;
function agendarRender() { clearTimeout(tRender); tRender = setTimeout(() => render(true), 300); }

function aplicarRascunho(el) {
  const k = el.dataset.d, d = UI.rascunho;
  if (!d) return;
  if (k.startsWith('m:')) {
    const [, i, c] = k.split(':'), n = Number(i);
    if (d.materiais[n]) d.materiais[n][c] = el.value;
    if (c === 'insumo') {
      if (el.value === '__novo') { d.materiais[n].insumo = ''; UI.ins = { id: null, conf: false, alvo: n, d: formIns() }; UI.insAberto = true; }
      render(true); atualizarPrevia(); return;
    }
    if (c === 'qtd') { const ins = S.insumos.find(z => z.id === d.materiais[n].insumo), t = $('#mc-' + n); if (t) t.textContent = brl(ins ? numero(el.value) * custoUnitIns(ins) : 0); }
  }
  else d[k] = el.value;
  atualizarPrevia();
}
function aplicarEdicao(el) {
  const [tipo, id, extra] = el.dataset.edit.split(':');
  const v = numero(el.value);
  if (tipo === 'fixo') { const f = S.fixos.find(x => x.id === id); if (f) f.valor = v; }
  else if (tipo === 'desp') { const d = S.pessoal.despesas.find(x => x.id === id); if (d) d.valor = v; }
  else if (tipo === 'renda') { const r = S.pessoal.rendas.find(x => x.id === id); if (r) r.valor = v; }
  else if (tipo === 'rec') { const r = S.receitas.find(x => x.id === id); if (r) r.valor = v; }
  else if (tipo === 'rech') { const r = S.receitas.find(x => x.id === id); if (r) r.horas = v; }
  else if (tipo === 'mat') { const p = S.produtos.find(x => x.id === id); if (p && p.materiais[Number(extra)]) p.materiais[Number(extra)].valor = v; }
  else if (tipo === 'matq') { const p = S.produtos.find(x => x.id === id); if (p && p.materiais[Number(extra)]) p.materiais[Number(extra)].qtd = v; }
  gravar();
  agendarRender();
}

document.addEventListener('click', e => {
  clearTimeout(tRender);
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.a === 'fundo' && b.id === 'fundo' && e.target !== b) return;
  acao(b.dataset.a, b.dataset.v, b);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.bind) aplicarBind(el);
  else if (el.dataset.d) aplicarRascunho(el);
  else if (el.dataset.l) aplicarLanc(el);
  else if (el.dataset.r) aplicarRec(el);
  else if (el.dataset.i) aplicarIns(el);
  else if (el.id === 's-range') { UI.simPreco = Number(el.value); atualizarSim(); }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.edit) aplicarEdicao(e.target);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (UI.lanc) { UI.lanc = null; fecharFolha(); }
    else if (UI.recAberto) { UI.recAberto = false; UI.rec = null; fecharFolha(); }
    else if (UI.insAberto) { UI.insAberto = false; UI.ins = null; fecharFolha(); render(true); }
    else if ($('#fundo')) { acao('fundo', null, $('#fundo')); }
    else if (UI.form) acao('fechar-form');
    else if (UI.prod) acao('fechar');
  }
});

/* ── início ──────────────────────────────────────────────────────────────── */
function iniciar(dados) {
  S = (dados && dados.S) ? normalizar(dados.S) : carregar();
  if (!S) { S = dadosVazio(); UI.passo = 0; }
  render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* sem offline neste ambiente */ });
  }
}
const quente = window.claude && window.claude.hot;
if (quente && quente.ready) quente.ready(d => iniciar(d)); else iniciar(null);
