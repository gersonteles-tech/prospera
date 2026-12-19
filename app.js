'use strict';
/* Prospera — interface. Os cálculos ficam em calc.js; os dados de exemplo em data.js. */

const CHAVE = 'prospera:v1';
const CHAVE_ANTIGA = 'precocerto:v1';
const APP = 'Prospera';
let S = null;                       // dados do negócio e da vida pessoal
let memoria = null;                 // plano B se o navegador não deixar gravar
const UI = { aba: 'inicio', prod: null, passo: 0, simPreco: null, form: null, rascunho: null, conf: null, refazendo: false };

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
    const corpo = { inicio: viewInicio, produtos: viewProdutos, custos: viewCustos, pessoal: viewPessoal }[UI.aba](ctx, m, pe);
    app.innerHTML = corpo + navegacao();
    $('#camada').innerHTML = UI.form ? viewForm(ctx) : UI.prod ? viewProduto(UI.prod, ctx, m, pe) : '';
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

function navegacao() {
  const abas = [['inicio', 'Início', I.casa], ['produtos', 'Produtos', I.etiqueta], ['custos', 'Negócio', I.pizza], ['pessoal', 'Pessoal', I.pessoa]];
  return `<nav class="nav" aria-label="Seções">${abas.map(([id, rot, ic]) =>
    `<button data-a="aba" data-v="${id}" ${UI.aba === id ? 'aria-current="page"' : ''}>${ic}${rot}</button>`).join('')}</nav>`;
}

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
  const rMis = pe.pagoNegocio > 0
    ? `<div class="alerta"><b>${brl0(pe.pagoNegocio)}</b> das suas contas pessoais saíram do caixa do negócio. É <b>${pct(pe.indiceMistura)}</b> do que você fatura. <button class="link" data-a="aba" data-v="pessoal">Separar agora ${I.seta}</button></div>`
    : `<div class="alerta bom"><b>Contas separadas.</b> O resultado do negócio mostra só o negócio.</div>`;

  return `${topo('Oi' + (nome1(S.nome) ? ', ' + esc(nome1(S.nome)) : '!'), esc(S.negocio || 'Seu negócio') + ' · ' + mesAtual(), true)}
  <main class="pilha">
    <section class="card hero" aria-label="Resultado do mês">
      <div class="rot">Em ${soMes()}, o negócio gerou</div>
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
        ${p.materiais.length ? p.materiais.map((x, i) => `<div class="insumo"><span>${esc(x.nome)}</span>${campoValor('mat', p.id, x.valor, 'Valor de ' + x.nome, i)}</div>`).join('') : '<p class="nota">Nenhum insumo cadastrado. Toque em Editar para adicionar.</p>'}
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
function viewCustos(ctx, m) {
  const total = m.receita;
  const fat = [['Materiais', m.materiais, '#2B6CB0'], ['Taxas', m.taxas, '#8E6BB8'], ['Custos fixos', ctx.fixosTotal, '#8A9792'], ['Sobrou', Math.max(0, m.sobra), '#1E9A6E']];
  const cent = m.centros.filter(c => c.id !== 'adm' || c.fixos > 0);
  const usado = id => S.produtos.some(p => p.centro === id) || S.fixos.some(f => f.centro === id);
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
      <h3 style="font-size:16px;margin-bottom:4px">Outras receitas do mês</h3>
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
      <p class="nota">Informe o valor que realmente ficou, já sem taxas e materiais. As horas entram no cálculo de quanto você ganha por hora.</p>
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

/* ── CADASTRO / EDIÇÃO DE PRODUTO ────────────────────────────────────────── */
const EMOJIS = ['🧺', '🎁', '☕', '🧸', '🧶', '🕯️', '🍫', '🍰', '👜', '💍', '🌸', '🎀', '🖼️', '🧼', '🪴', '✨'];
const numero = v => Math.max(0, parseFloat(String(v == null ? '' : v).replace(',', '.')) || 0);

function rascunhoNovo() {
  const c = S.centros.find(x => x.id !== 'adm') || S.centros[0];
  return { nome: '', emoji: '🎁', centro: c.id, preco: '', minutos: '', taxa: '5', lucro: '15', vendasMes: '', materiais: [{ nome: '', valor: '' }, { nome: '', valor: '' }] };
}
function rascunhoDe(p) {
  return { nome: p.nome, emoji: p.emoji, centro: p.centro, preco: String(p.preco), minutos: String(p.minutos), taxa: String(p.taxa), lucro: String(p.lucro), vendasMes: String(p.vendasMes), materiais: p.materiais.map(m => ({ nome: m.nome, valor: String(m.valor) })) };
}
function rascunhoParaProduto(d) {
  return {
    nome: d.nome.trim(), emoji: d.emoji, centro: d.centro, preco: numero(d.preco), minutos: numero(d.minutos),
    taxa: numero(d.taxa), lucro: numero(d.lucro), vendasMes: Math.round(numero(d.vendasMes)),
    materiais: d.materiais.filter(m => m.nome.trim() || numero(m.valor) > 0).map(m => ({ nome: m.nome.trim() || 'Insumo', valor: numero(m.valor) })),
  };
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
        ${d.materiais.map((x, i) => `<div class="mat"><input type="text" data-d="m:${i}:nome" value="${esc(x.nome)}" placeholder="Ex.: Caneca branca" aria-label="Nome do insumo ${i + 1}"><input type="number" inputmode="decimal" min="0" step="0.01" data-d="m:${i}:valor" value="${esc(x.valor)}" placeholder="R$" aria-label="Valor do insumo ${i + 1}"><button class="rm" data-a="rm-mat" data-v="${i}" aria-label="Remover insumo ${i + 1}">×</button></div>`).join('')}
        <button class="btn sec peq" data-a="add-mat" style="margin-top:10px">Adicionar insumo</button>
        <div class="ajuda">Tudo que é gasto em materiais e embalagem para fazer uma unidade. Se comprou um pacote, divida pelo que rende.</div>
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
function viewAssistente() {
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
function abrirFolha(html) {
  $('#camada').insertAdjacentHTML('beforeend', `<div class="fundo" id="fundo" data-a="fundo"><div class="folha" role="dialog" aria-modal="true">${html}</div></div>`);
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
    <button class="btn sec" data-a="refazer">Refazer o assistente</button>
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
    case 'fundo': if (alvo.id === 'fundo' || alvo.dataset.a === 'fundo') { UI.conf = null; fecharFolha(); } break;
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
  if (k.startsWith('m:')) { const [, i, c] = k.split(':'); if (d.materiais[Number(i)]) d.materiais[Number(i)][c] = el.value; }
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
  gravar();
  agendarRender();
}

document.addEventListener('click', e => {
  clearTimeout(tRender);
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.a === 'fundo' && e.target !== b && !b.classList.contains('btn')) return;
  acao(b.dataset.a, b.dataset.v, b);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.bind) aplicarBind(el);
  else if (el.dataset.d) aplicarRascunho(el);
  else if (el.id === 's-range') { UI.simPreco = Number(el.value); atualizarSim(); }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.edit) aplicarEdicao(e.target);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if ($('#fundo')) fecharFolha();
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
