// =====================================================================
// SmartStock - Front-end integrado à API REST (Atividade 8)
// Os dados agora vêm do MySQL (XAMPP) através da API (js/api.js)
// =====================================================================

// ---------- 1. ESTADO DA INTERFACE ----------
// Guarda só o que é da tela (filtros, usuário logado). Os dados ficam no banco.
const estado = {
  usuario: JSON.parse(sessionStorage.getItem('usuario') || 'null'),
  tipoMov: 'ENTRADA',
  produtosMov: [],                       // produtos carregados na tela de movimentações
  paginaHistorico: 1,
  filtros: { busca: '', categoria: '', status: '', pagina: 1 },
  relatorio: { tipo: 'posicao', categoria: '', inicio: diasAtras(30), fim: hoje() },
  ultimoRelatorio: null,
  notificacoes: JSON.parse(localStorage.getItem('notificacoes') || '[true,true,false]')
};

const MENU = [
  ['dashboard', '📊 Dashboard'],
  ['produtos', '📦 Produtos'],
  ['movimentacoes', '🔄 Movimentações'],
  ['relatorios', '📑 Relatórios'],
  ['configuracoes', '⚙️ Configurações']
];


// ---------- 2. FUNÇÕES AUXILIARES ----------
const $ = (seletor) => document.querySelector(seletor);

// Escapa texto vindo do banco antes de colocar no HTML (evita injeção de código)
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarNumero(valor) {
  return Number(valor).toLocaleString('pt-BR');
}

function formatarData(iso) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit'
  });
}

// Data local no formato AAAA-MM-DD (usado nos campos type="date")
function hoje() {
  return diasAtras(0);
}

function diasAtras(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function etiquetaStatus(produto) {
  return produto.status === 'REPOR'
    ? '<span class="tag low">Repor</span>'
    : '<span class="tag ok">Normal</span>';
}

function etiquetaTipo(tipo) {
  return tipo === 'ENTRADA'
    ? '<span class="tag in">Entrada</span>'
    : '<span class="tag out">Saída</span>';
}

function iniciaisDoNome() {
  return estado.usuario.nome.split(' ').map((parte) => parte[0]).slice(0, 2).join('').toUpperCase();
}

function mostrarAviso(texto, ehErro = false) {
  const aviso = $('#toast');
  aviso.textContent = texto;
  aviso.style.background = ehErro ? '#b91c1c' : '#0f172a';
  aviso.style.display = 'block';
  clearTimeout(mostrarAviso.timer);
  mostrarAviso.timer = setTimeout(() => (aviso.style.display = 'none'), ehErro ? 4500 : 2600);
}

function irPara(rota) {
  if (location.hash === '#' + rota) desenharTela();
  else location.hash = rota;
}

// Deixa o botão "carregando" enquanto a requisição acontece (evita clique duplo)
async function comBotao(botao, acao) {
  const textoOriginal = botao.textContent;
  botao.disabled = true;
  botao.textContent = 'Aguarde...';
  try {
    return await acao();
  } finally {
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}

function linhasMovimentacoes(lista, comObservacao = false) {
  if (!lista.length) return `<tr><td colspan="${comObservacao ? 5 : 4}">Nenhuma movimentação encontrada.</td></tr>`;
  return lista.map((m) => `
    <tr>
      <td>${formatarData(m.data)}</td>
      <td>${esc(m.produto)}</td>
      <td>${etiquetaTipo(m.tipo)}</td>
      <td>${formatarNumero(m.quantidade)}</td>
      ${comObservacao ? `<td class="sub">${esc(m.observacao || '—')}</td>` : ''}
    </tr>`).join('');
}

function controlesPaginacao(paginacao, funcao) {
  if (paginacao.totalPaginas <= 1) return '';
  const { pagina, totalPaginas, total } = paginacao;
  return `
    <div class="pag">
      <span class="sub">${total} registros · página ${pagina} de ${totalPaginas}</span>
      <div>
        <button class="btn2" ${pagina <= 1 ? 'disabled' : ''} onclick="${funcao}(${pagina - 1})">‹ Anterior</button>
        <button class="btn2" ${pagina >= totalPaginas ? 'disabled' : ''} onclick="${funcao}(${pagina + 1})">Próxima ›</button>
      </div>
    </div>`;
}

// Moldura comum: menu lateral + cabeçalho + conteúdo da tela
function montarLayout(rota, titulo, subtitulo, conteudo, botaoExtra = '') {
  const itensMenu = MENU.map(([id, texto]) =>
    `<a class="${id === rota ? 'on' : ''}" onclick="irPara('${id}')">${texto}</a>`).join('');

  return `
    <div class="app">
      <nav class="side">
        <div class="logo">Smart<span>Stock</span></div>
        ${itensMenu}
        <a style="margin-top:auto" onclick="sair()">🚪 Sair</a>
      </nav>
      <main class="main">
        <div class="top">
          <div><h1>${titulo}</h1><div class="sub">${subtitulo}</div></div>
          <div class="user">${botaoExtra}<div class="av">${esc(iniciaisDoNome())}</div>${esc(estado.usuario.nome.split(' ')[0])}</div>
        </div>
        ${conteudo}
      </main>
    </div>`;
}


// ---------- 3. TELAS ----------
// Cada tela é uma função async: busca os dados na API e devolve o HTML
const telas = {};

telas.login = async () => `
  <div class="login">
    <div class="lh" style="background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fff;padding:64px;display:flex;flex-direction:column;justify-content:center">
      <div class="logo" style="font-size:40px">Smart<span>Stock</span></div>
      <p style="font-size:20px;color:#cbd5e1;max-width:420px;line-height:1.5">
        Plataforma inteligente de gestão de estoque. Controle produtos, movimentações e reposições em um só lugar.
      </p>
    </div>
    <div style="display:grid;place-items:center;padding:16px">
      <div class="card" style="width:380px;max-width:100%;padding:36px">
        <h1 style="margin-bottom:6px">Entrar</h1>
        <div class="sub" style="margin-bottom:24px">Acesse sua conta</div>
        <div class="f"><label for="loginEmail">E-mail</label>
          <input id="loginEmail" type="email" placeholder="seu@email.com" onkeydown="if(event.key==='Enter')fazerLogin()"></div>
        <div class="f" style="margin-bottom:10px"><label for="loginSenha">Senha</label>
          <input id="loginSenha" type="password" placeholder="••••••••" onkeydown="if(event.key==='Enter')fazerLogin()"></div>
        <div id="loginErro" class="err"></div>
        <div style="text-align:right;margin-bottom:22px">
          <a href="#login" style="color:#2563eb;font-size:13px"
             onclick="mostrarAviso('Recuperação de senha disponível em breve');return false">Esqueci minha senha</a>
        </div>
        <button class="btn" id="btnLogin" style="width:100%" onclick="fazerLogin()">Entrar</button>
      </div>
    </div>
  </div>`;

telas.dashboard = async () => {
  const d = await api('/dashboard');

  // Gráfico: altura de cada barra proporcional ao maior valor da semana
  const maior = Math.max(1, ...d.entradas_saidas_7_dias.flatMap((x) => [x.entradas, x.saidas]));
  const barras = d.entradas_saidas_7_dias.map((x) => {
    const dia = new Date(x.dia + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    return `
      <div title="${x.dia.split('-').reverse().join('/')}: ${x.entradas} entradas, ${x.saidas} saídas"><span>
        <i style="height:${(x.entradas / maior) * 100}%;background:#2563eb"></i>
        <i style="height:${(x.saidas / maior) * 100}%;background:#f97316"></i>
      </span>${dia.charAt(0).toUpperCase() + dia.slice(1)}</div>`;
  }).join('');

  const listaAlertas = d.alertas_reposicao.length
    ? d.alertas_reposicao.map((p) =>
        `<div class="alert"><b>${esc(p.nome)}</b><span>${p.quantidade} / mín ${p.estoque_minimo}</span></div>`).join('')
    : '<div class="sub">Nenhum produto abaixo do mínimo.</div>';

  return montarLayout('dashboard', 'Dashboard', 'Visão geral do estoque', `
    <div class="cards">
      <div class="card"><div class="lbl">Total de produtos</div><div class="val">${formatarNumero(d.total_produtos)}</div></div>
      <div class="card"><div class="lbl">Itens em estoque</div><div class="val">${formatarNumero(d.quantidade_total_estoque)}</div></div>
      <div class="card"><div class="lbl">Valor em estoque</div><div class="val">${formatarMoeda(d.valor_total_estoque)}</div></div>
      <div class="card"><div class="lbl">Abaixo do mínimo</div><div class="val red">${d.produtos_estoque_baixo}</div></div>
      <div class="card"><div class="lbl">Movimentações hoje</div><div class="val green">${d.movimentacoes_hoje}</div></div>
    </div>
    <div class="grid2">
      <div class="card">
        <h2>Entradas x Saídas (últimos 7 dias)</h2>
        <div class="bars">${barras}</div>
        <div class="sub" style="margin-top:10px">🟦 Entradas &nbsp; 🟧 Saídas</div>
      </div>
      <div class="card"><h2>⚠️ Alertas de reposição</h2>${listaAlertas}</div>
    </div>
    <div class="card" style="margin-top:16px">
      <h2>Últimas movimentações</h2>
      <table><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd</th></tr>
        ${linhasMovimentacoes(d.ultimas_movimentacoes)}</table>
    </div>`);
};

telas.produtos = async () => {
  const f = estado.filtros;
  const categorias = await api('/categorias');
  const opcoesCategoria = categorias
    .map((c) => `<option ${f.categoria === c.nome ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');

  return montarLayout('produtos', 'Gestão de Produtos', 'Cadastre, consulte, edite e exclua produtos', `
    <div class="card">
      <div class="row">
        <input placeholder="🔍 Buscar por nome ou descrição..." style="flex:3" value="${esc(f.busca)}"
               oninput="filtrarProdutos('busca', this.value)">
        <select onchange="filtrarProdutos('categoria', this.value)">
          <option value="">Todas as categorias</option>${opcoesCategoria}
        </select>
        <select onchange="filtrarProdutos('status', this.value)">
          <option value="">Todos os status</option>
          <option value="NORMAL" ${f.status === 'NORMAL' ? 'selected' : ''}>Normal</option>
          <option value="REPOR" ${f.status === 'REPOR' ? 'selected' : ''}>Repor</option>
        </select>
      </div>
      <table>
        <tr><th>ID</th><th>Nome</th><th>Categoria</th><th>Qtd</th><th>Est. mínimo</th><th>Preço</th><th>Status</th><th>Ações</th></tr>
        <tbody id="tabelaProdutos"><tr><td colspan="8" class="sub">Carregando...</td></tr></tbody>
      </table>
      <div id="paginacaoProdutos"></div>
    </div>
    <datalist id="listaCategorias">${categorias.map((c) => `<option value="${esc(c.nome)}">`).join('')}</datalist>`,
  '<button class="btn" onclick="abrirModalProduto()">+ Novo produto</button>');
};

telas.movimentacoes = async () => {
  const [produtos, historico] = await Promise.all([
    api('/produtos?limite=100'),
    api(`/movimentacoes${querystring({ pagina: estado.paginaHistorico, limite: 15 })}`)
  ]);
  estado.produtosMov = produtos.dados;

  const opcoes = produtos.dados.map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('');
  const classe = (tipo) => (estado.tipoMov === tipo ? 'sel' : 'no');

  return montarLayout('movimentacoes', 'Movimentação de Estoque', 'Registre entradas e saídas', `
    <div class="grid2" style="grid-template-columns:1fr 2fr">
      <div class="card">
        <h2>Nova movimentação</h2>
        <div class="f"><label>Tipo</label>
          <div class="row" style="margin:0">
            <button class="btn ${classe('ENTRADA')}" id="tipoENTRADA" onclick="escolherTipo('ENTRADA')">⬆ Entrada</button>
            <button class="btn ${classe('SAIDA')}" id="tipoSAIDA" onclick="escolherTipo('SAIDA')">⬇ Saída</button>
          </div>
        </div>
        <div class="f"><label for="movProduto">Produto</label>
          <select id="movProduto" onchange="atualizarPrevia()">${opcoes}</select></div>
        <div class="row">
          <div><label for="movQtd">Quantidade</label><input id="movQtd" type="number" min="1" value="10" oninput="atualizarPrevia()"></div>
          <div><label for="movData">Data</label><input id="movData" type="date" value="${hoje()}" max="${hoje()}"></div>
        </div>
        <div class="f"><label for="movObs">Observação (opcional)</label>
          <input id="movObs" maxlength="255" placeholder="Ex.: NF 10251, equipe de manutenção..."></div>
        <div class="sub" id="movPrevia" style="margin-bottom:16px"></div>
        <div id="movErro" class="err"></div>
        <button class="btn" id="btnMov" style="width:100%" onclick="registrarMovimentacao()">Registrar movimentação</button>
      </div>
      <div class="card">
        <h2>Histórico</h2>
        <table><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd</th><th>Observação</th></tr>
          ${linhasMovimentacoes(historico.dados, true)}</table>
        ${controlesPaginacao(historico.paginacao, 'paginaHistorico')}
      </div>
    </div>`);
};

telas.relatorios = async () => {
  const r = estado.relatorio;
  const [dados, categorias] = await Promise.all([
    api('/relatorios' + querystring({ tipo: r.tipo, categoria: r.categoria, data_inicio: r.inicio, data_fim: r.fim })),
    api('/categorias')
  ]);
  estado.ultimoRelatorio = dados;

  const titulos = { posicao: 'Posição de estoque', movimentacoes: 'Movimentações por período', abaixo_minimo: 'Produtos abaixo do mínimo' };
  let tabela;
  if (r.tipo === 'movimentacoes') {
    tabela = `<table><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd</th><th>Observação</th></tr>
      ${linhasMovimentacoes(dados.itens, true)}</table>`;
  } else {
    const linhas = dados.itens.map((p) => `
      <tr><td>${esc(p.nome)}</td><td>${esc(p.categoria)}</td><td>${formatarNumero(p.quantidade)}</td>
          <td>${formatarMoeda(p.valor_total)}</td><td>${etiquetaStatus(p)}</td></tr>`).join('');
    tabela = `<table><tr><th>Produto</th><th>Categoria</th><th>Qtd</th><th>Valor total</th><th>Status</th></tr>
      ${linhas || '<tr><td colspan="5">Nenhum item encontrado.</td></tr>'}</table>`;
  }

  const opcoesCategoria = categorias
    .map((c) => `<option ${r.categoria === c.nome ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');
  const sel = (valor) => (r.tipo === valor ? 'selected' : '');

  return montarLayout('relatorios', 'Relatórios', 'Relatórios gerenciais de estoque', `
    <div class="card no-print" style="margin-bottom:16px">
      <div class="row" style="margin:0;align-items:flex-end">
        <div><label for="relTipo">Tipo de relatório</label>
          <select id="relTipo">
            <option value="posicao" ${sel('posicao')}>Posição de estoque</option>
            <option value="movimentacoes" ${sel('movimentacoes')}>Movimentações por período</option>
            <option value="abaixo_minimo" ${sel('abaixo_minimo')}>Produtos abaixo do mínimo</option>
          </select></div>
        <div><label for="relInicio">Data inicial</label><input id="relInicio" type="date" value="${r.inicio}"></div>
        <div><label for="relFim">Data final</label><input id="relFim" type="date" value="${r.fim}"></div>
        <div><label for="relCategoria">Categoria</label>
          <select id="relCategoria"><option value="">Todas</option>${opcoesCategoria}</select></div>
        <button class="btn" style="flex:0 0 auto" onclick="gerarRelatorio()">Gerar</button>
      </div>
    </div>
    <div class="cards">
      <div class="card"><div class="lbl">Entradas no período</div><div class="val green">${formatarNumero(dados.totais.entradas)} un.</div></div>
      <div class="card"><div class="lbl">Saídas no período</div><div class="val" style="color:#f97316">${formatarNumero(dados.totais.saidas)} un.</div></div>
      <div class="card"><div class="lbl">Produtos para repor</div><div class="val red">${dados.totais.produtos_para_repor}</div></div>
    </div>
    <div class="card">
      <div class="top" style="margin-bottom:10px">
        <h2 style="margin:0">${titulos[r.tipo]}</h2>
        <div class="no-print">
          <button class="btn2" onclick="window.print()">📄 PDF</button>
          <button class="btn2" onclick="exportarCSV()">📊 Excel</button>
        </div>
      </div>
      ${tabela}
    </div>`);
};

telas.configuracoes = async () => {
  const usuario = await api(`/usuarios/${estado.usuario.id}`);
  const nomes = ['Alertas de reposição no sistema', 'Alertas por e-mail', 'Alertas por WhatsApp'];
  const interruptores = nomes.map((nome, i) => `
    <div class="set"><span>${nome}</span>
      <span class="toggle ${estado.notificacoes[i] ? '' : 'off'}" onclick="alternarNotificacao(${i})"></span></div>`).join('');
  const integracoes = ['🤖 Agente de IA', '🔗 N8N (automações)'].map((nome) => `
    <div class="set"><span>${nome}</span>
      <span class="tag" style="background:#f3e8ff;color:#7e22ce;cursor:pointer"
            onclick="mostrarAviso('Integração disponível em breve')">Em breve</span></div>`).join('');

  return montarLayout('configuracoes', 'Configurações', 'Conta, notificações e integrações', `
    <div class="grid2" style="grid-template-columns:1fr 1fr">
      <div class="card">
        <h2>Perfil</h2>
        <div class="f"><label for="cfgNome">Nome</label><input id="cfgNome" value="${esc(usuario.nome)}"></div>
        <div class="f"><label for="cfgEmail">E-mail</label><input id="cfgEmail" type="email" value="${esc(usuario.email)}"></div>
        <div class="f"><label for="cfgSenha">Nova senha</label>
          <input id="cfgSenha" type="password" placeholder="Deixe em branco para manter"></div>
        <button class="btn" onclick="salvarPerfil(this)">Salvar alterações</button>
      </div>
      <div class="card">
        <h2>Notificações</h2>${interruptores}
        <h2 style="margin-top:22px">Integrações (em breve)</h2>${integracoes}
      </div>
    </div>`);
};


// ---------- 4. AÇÕES ----------
async function fazerLogin() {
  const email = $('#loginEmail').value.trim();
  const senha = $('#loginSenha').value;

  if (!/\S+@\S+\.\S+/.test(email)) return ($('#loginErro').textContent = 'Informe um e-mail válido.');
  if (!senha) return ($('#loginErro').textContent = 'Informe a senha.');

  try {
    const usuario = await comBotao($('#btnLogin'), () =>
      api('/auth/login', { metodo: 'POST', corpo: { email, senha } }));
    estado.usuario = usuario;
    sessionStorage.setItem('usuario', JSON.stringify(usuario));
    irPara('dashboard');
  } catch (erro) {
    $('#loginErro').textContent = erro.message;
  }
}

function sair() {
  estado.usuario = null;
  sessionStorage.removeItem('usuario');
  irPara('login');
  mostrarAviso('Sessão encerrada');
}

// --- Produtos ---
function filtrarProdutos(campo, valor) {
  estado.filtros[campo] = valor;
  estado.filtros.pagina = 1;
  // Na busca por texto, espera o usuário parar de digitar (evita uma requisição por tecla)
  clearTimeout(filtrarProdutos.timer);
  filtrarProdutos.timer = setTimeout(atualizarTabelaProdutos, campo === 'busca' ? 300 : 0);
}

function paginaProdutos(pagina) {
  estado.filtros.pagina = pagina;
  atualizarTabelaProdutos();
}

async function atualizarTabelaProdutos() {
  const { busca, categoria, status, pagina } = estado.filtros;
  try {
    const resposta = await api('/produtos' + querystring({ busca, categoria, status, pagina, limite: 10 }));
    if (!$('#tabelaProdutos')) return; // usuário já trocou de tela

    $('#tabelaProdutos').innerHTML = resposta.dados.map((p) => `
      <tr>
        <td>${p.id}</td><td>${esc(p.nome)}</td><td>${esc(p.categoria)}</td><td>${formatarNumero(p.quantidade)}</td>
        <td>${p.estoque_minimo}</td><td>${formatarMoeda(p.preco)}</td><td>${etiquetaStatus(p)}</td>
        <td class="acts"><a onclick="abrirModalProduto(${p.id})">Editar</a>
            <a class="del" onclick="excluirProduto(${p.id})">Excluir</a></td>
      </tr>`).join('') || '<tr><td colspan="8">Nenhum produto encontrado.</td></tr>';
    $('#paginacaoProdutos').innerHTML = controlesPaginacao(resposta.paginacao, 'paginaProdutos');
  } catch (erro) {
    mostrarAviso(erro.message, true);
  }
}

async function abrirModalProduto(id) {
  let p = { nome: '', categoria: '', descricao: '', quantidade: 0, estoque_minimo: 0, preco: '' };
  if (id) {
    try { p = await api(`/produtos/${id}`); } catch (erro) { return mostrarAviso(erro.message, true); }
  }

  const modal = document.createElement('div');
  modal.className = 'mask';
  modal.id = 'modal';
  modal.innerHTML = `
    <div class="modal">
      <h2>${id ? 'Editar' : 'Novo'} produto</h2>
      <div class="f"><label for="prodNome">Nome</label><input id="prodNome" maxlength="120" value="${esc(p.nome)}"></div>
      <div class="f"><label for="prodCategoria">Categoria</label>
        <input id="prodCategoria" list="listaCategorias" maxlength="60" value="${esc(p.categoria)}" placeholder="Escolha ou digite uma nova"></div>
      <div class="f"><label for="prodDescricao">Descrição</label>
        <textarea id="prodDescricao" rows="2">${esc(p.descricao || '')}</textarea></div>
      <div class="row">
        <div><label for="prodQtd">${id ? 'Quantidade atual' : 'Estoque inicial'}</label>
          <input id="prodQtd" type="number" min="0" value="${p.quantidade}" ${id ? 'disabled title="Altere pela tela de Movimentações"' : ''}></div>
        <div><label for="prodMinimo">Est. mínimo</label><input id="prodMinimo" type="number" min="0" value="${p.estoque_minimo}"></div>
      </div>
      ${id ? '<div class="sub" style="margin:-8px 0 14px;font-size:12px">A quantidade só muda por entradas e saídas, para manter o histórico correto.</div>' : ''}
      <div class="f"><label for="prodPreco">Preço (R$)</label><input id="prodPreco" type="number" min="0" step="0.01" value="${p.preco}"></div>
      <div id="prodErro" class="err"></div>
      <div class="row" style="margin:0">
        <button class="btn2" onclick="$('#modal').remove()">Cancelar</button>
        <button class="btn" id="btnSalvarProduto" onclick="salvarProduto(${id || 0})">Salvar</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  $('#prodNome').focus();
}

async function salvarProduto(id) {
  const dados = {
    nome: $('#prodNome').value.trim(),
    categoria: $('#prodCategoria').value.trim(),
    descricao: $('#prodDescricao').value.trim(),
    estoque_minimo: Number($('#prodMinimo').value),
    preco: Number($('#prodPreco').value)
  };
  if (!id) {
    dados.quantidade = Number($('#prodQtd').value);
    dados.usuario_id = estado.usuario.id;
  }

  // Validação rápida no navegador (a API valida de novo, de forma definitiva)
  if (!dados.nome || !dados.categoria || !(dados.preco > 0) || dados.estoque_minimo < 0 || (!id && dados.quantidade < 0)) {
    $('#prodErro').textContent = 'Preencha nome, categoria e preço com valores válidos.';
    return;
  }

  try {
    await comBotao($('#btnSalvarProduto'), () =>
      api(id ? `/produtos/${id}` : '/produtos', { metodo: id ? 'PUT' : 'POST', corpo: dados }));
    $('#modal').remove();
    mostrarAviso(id ? 'Produto atualizado' : 'Produto cadastrado');
    desenharTela();
  } catch (erro) {
    $('#prodErro').textContent = erro.message;
  }
}

async function excluirProduto(id) {
  try {
    const produto = await api(`/produtos/${id}`);
    if (!confirm(`Excluir "${produto.nome}"?\nO histórico de movimentações dele será mantido.`)) return;
    await api(`/produtos/${id}`, { metodo: 'DELETE' });
    mostrarAviso('Produto excluído');
    desenharTela();
  } catch (erro) {
    mostrarAviso(erro.message, true);
  }
}

// --- Movimentações ---
function escolherTipo(tipo) {
  estado.tipoMov = tipo;
  ['ENTRADA', 'SAIDA'].forEach((t) => { $('#tipo' + t).className = 'btn ' + (t === tipo ? 'sel' : 'no'); });
  atualizarPrevia();
}

function paginaHistorico(pagina) {
  estado.paginaHistorico = pagina;
  desenharTela();
}

function atualizarPrevia() {
  const produto = estado.produtosMov.find((p) => p.id === Number($('#movProduto').value));
  if (!produto) return ($('#movPrevia').textContent = 'Cadastre um produto antes de movimentar.');
  const qtd = Number($('#movQtd').value) || 0;
  const depois = estado.tipoMov === 'ENTRADA' ? produto.quantidade + qtd : produto.quantidade - qtd;

  $('#movPrevia').innerHTML =
    `Estoque atual: <b>${produto.quantidade}</b> → após: <b class="${depois < 0 ? 'red' : 'green'}">${depois}</b>`;
}

async function registrarMovimentacao() {
  const produtoId = Number($('#movProduto').value);
  const quantidade = Number($('#movQtd').value);
  const dia = $('#movData').value;

  if (!produtoId) return ($('#movErro').textContent = 'Selecione um produto.');
  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    return ($('#movErro').textContent = 'Informe uma quantidade inteira maior que zero.');
  }

  // Data escolhida + horário atual (se for hoje, a API usa o momento exato)
  const corpo = {
    produto_id: produtoId,
    tipo: estado.tipoMov,
    quantidade,
    observacao: $('#movObs').value.trim() || null,
    usuario_id: estado.usuario.id
  };
  if (dia && dia !== hoje()) {
    corpo.data = new Date(`${dia}T${new Date().toTimeString().slice(0, 5)}`).toISOString();
  }

  try {
    const resposta = await comBotao($('#btnMov'), () => api('/movimentacoes', { metodo: 'POST', corpo }));
    estado.paginaHistorico = 1;
    await desenharTela();
    mostrarAviso('Movimentação registrada' +
      (resposta.estoque.abaixo_do_minimo ? ` ⚠️ ${resposta.movimentacao.produto} abaixo do mínimo` : ''));
  } catch (erro) {
    $('#movErro').textContent = erro.message;
  }
}

// --- Relatórios ---
function gerarRelatorio() {
  const inicio = $('#relInicio').value;
  const fim = $('#relFim').value;
  if (inicio && fim && inicio > fim) return mostrarAviso('A data inicial não pode ser depois da final', true);

  estado.relatorio = { tipo: $('#relTipo').value, categoria: $('#relCategoria').value, inicio, fim };
  desenharTela().then(() => mostrarAviso('Relatório gerado'));
}

// Gera um CSV (abre no Excel) com os dados do relatório que está na tela
function exportarCSV() {
  const r = estado.ultimoRelatorio;
  if (!r) return;
  const movs = r.tipo === 'movimentacoes';
  const cabecalho = movs
    ? ['Data', 'Produto', 'Categoria', 'Tipo', 'Quantidade', 'Observação']
    : ['Produto', 'Categoria', 'Quantidade', 'Estoque mínimo', 'Preço', 'Valor total', 'Status'];
  const linhas = r.itens.map((i) => movs
    ? [formatarData(i.data), i.produto, i.categoria, i.tipo, i.quantidade, i.observacao || '']
    : [i.nome, i.categoria, i.quantidade, i.estoque_minimo,
       String(i.preco).replace('.', ','), String(i.valor_total).replace('.', ','), i.status]);

  const celula = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  link.download = `smartstock-${r.tipo}-${hoje()}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  mostrarAviso('📊 Planilha gerada');
}

// --- Configurações ---
function alternarNotificacao(i) {
  estado.notificacoes[i] = !estado.notificacoes[i];
  localStorage.setItem('notificacoes', JSON.stringify(estado.notificacoes));
  desenharTela();
}

async function salvarPerfil(botao) {
  const corpo = {
    nome: $('#cfgNome').value.trim(),
    email: $('#cfgEmail').value.trim(),
    senha: $('#cfgSenha').value
  };
  if (!corpo.nome || !/\S+@\S+\.\S+/.test(corpo.email)) return mostrarAviso('Informe nome e e-mail válidos', true);
  if (corpo.senha && corpo.senha.length < 6) return mostrarAviso('A nova senha deve ter ao menos 6 caracteres', true);

  try {
    const usuario = await comBotao(botao, () =>
      api(`/usuarios/${estado.usuario.id}`, { metodo: 'PUT', corpo }));
    estado.usuario = usuario;
    sessionStorage.setItem('usuario', JSON.stringify(usuario));
    await desenharTela();
    mostrarAviso('Alterações salvas');
  } catch (erro) {
    mostrarAviso(erro.message, true);
  }
}


// ---------- 5. ROTEAMENTO ----------
// A tela mostrada depende do #hash da URL (ex.: #produtos)
let renderizacaoAtual = 0;

async function desenharTela() {
  let rota = location.hash.slice(1);
  if (!telas[rota]) rota = 'login';
  if (!estado.usuario && rota !== 'login') rota = 'login';   // protege as telas internas
  if (estado.usuario && rota === 'login') rota = 'dashboard';

  const minha = ++renderizacaoAtual;
  try {
    const html = await telas[rota]();
    if (minha !== renderizacaoAtual) return; // outra tela foi pedida enquanto esta carregava
    $('#root').innerHTML = html;
    if (rota === 'produtos') atualizarTabelaProdutos();
    if (rota === 'movimentacoes') atualizarPrevia();
  } catch (erro) {
    if (minha !== renderizacaoAtual) return;
    $('#root').innerHTML = estado.usuario
      ? montarLayout(rota, 'Ops!', 'Não foi possível carregar esta tela', `
          <div class="card"><p class="err" style="margin-bottom:16px">${esc(erro.message)}</p>
          <button class="btn" onclick="desenharTela()">Tentar novamente</button></div>`)
      : `<div class="card" style="margin:40px auto;max-width:420px"><p class="err">${esc(erro.message)}</p></div>`;
  }
}

addEventListener('hashchange', desenharTela);
desenharTela();
