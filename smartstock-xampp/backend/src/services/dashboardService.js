// Indicadores que alimentam o Dashboard e os Relatórios
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const produtosService = require('./produtosService');
const movimentacoesService = require('./movimentacoesService');

// Data local no formato AAAA-MM-DD, deslocada "dias" para trás
function diaISO(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
}

async function resumo() {
  // Totais do estoque (só produtos ativos)
  const [[totais]] = await pool.query(`
    SELECT COUNT(*)                                                     AS total_produtos,
           COALESCE(SUM(quantidade), 0)                                 AS quantidade_total_estoque,
           CAST(COALESCE(SUM(quantidade * preco), 0) AS DECIMAL(14,2))  AS valor_total_estoque,
           COALESCE(SUM(quantidade <= estoque_minimo), 0)               AS produtos_estoque_baixo
      FROM produtos WHERE ativo = 1`);

  const [[{ total: movimentacoesHoje }]] = await pool.query(
    'SELECT COUNT(*) AS total FROM movimentacoes WHERE data >= CURDATE()'
  );

  // Produtos que precisam de reposição (mais críticos primeiro)
  const [alertas] = await pool.query(`
    ${produtosService.SELECT_PRODUTO}
     WHERE p.ativo = 1 AND p.quantidade <= p.estoque_minimo
     ORDER BY p.quantidade / NULLIF(p.estoque_minimo, 0), p.nome`);

  const ultimas = (await movimentacoesService.listar({ limite: 5 })).dados;

  // Entradas x saídas por dia nos últimos 7 dias
  const [porDia] = await pool.query(`
    SELECT DATE_FORMAT(data, '%Y-%m-%d') AS dia,
           SUM(CASE WHEN tipo = 'ENTRADA' THEN quantidade ELSE 0 END) AS entradas,
           SUM(CASE WHEN tipo = 'SAIDA'   THEN quantidade ELSE 0 END) AS saidas
      FROM movimentacoes
     WHERE data >= CURDATE() - INTERVAL 6 DAY
     GROUP BY DATE_FORMAT(data, '%Y-%m-%d')`);

  // Completa os dias sem movimento com zero
  const grafico = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const dia = diaISO(n);
    const achado = porDia.find((linha) => linha.dia === dia);
    return { dia, entradas: Number(achado?.entradas || 0), saidas: Number(achado?.saidas || 0) };
  });

  return {
    total_produtos: Number(totais.total_produtos),
    quantidade_total_estoque: Number(totais.quantidade_total_estoque),
    valor_total_estoque: Number(totais.valor_total_estoque),
    produtos_estoque_baixo: Number(totais.produtos_estoque_baixo),
    movimentacoes_hoje: Number(movimentacoesHoje),
    alertas_reposicao: alertas,
    ultimas_movimentacoes: ultimas,
    entradas_saidas_7_dias: grafico
  };
}

const TIPOS_RELATORIO = ['posicao', 'movimentacoes', 'abaixo_minimo'];

// Relatório gerencial: posição de estoque, movimentações no período ou produtos para repor
async function relatorio(query) {
  const tipo = query.tipo || 'posicao';
  if (!TIPOS_RELATORIO.includes(tipo)) {
    throw new AppError(`tipo deve ser: ${TIPOS_RELATORIO.join(', ')}`, 400);
  }
  const { where, valores } = movimentacoesService.montarFiltros({
    data_inicio: query.data_inicio, data_fim: query.data_fim, categoria: query.categoria
  });

  const [[somas]] = await pool.query(`
    SELECT COALESCE(SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade END), 0) AS entradas,
           COALESCE(SUM(CASE WHEN m.tipo = 'SAIDA'   THEN m.quantidade END), 0) AS saidas
      FROM movimentacoes m
      JOIN produtos p ON p.id = m.produto_id
      JOIN categorias c ON c.id = p.categoria_id ${where}`, valores);

  let itens;
  if (tipo === 'movimentacoes') {
    itens = (await movimentacoesService.listar({
      data_inicio: query.data_inicio, data_fim: query.data_fim, categoria: query.categoria, limite: 100
    })).dados;
  } else {
    const status = tipo === 'abaixo_minimo' ? 'REPOR' : undefined;
    itens = (await produtosService.listar({ categoria: query.categoria, status, limite: 100 })).dados;
  }

  const paraRepor = (await produtosService.listar({ categoria: query.categoria, status: 'REPOR', limite: 1 }))
    .paginacao.total;

  return {
    tipo,
    periodo: { inicio: query.data_inicio || null, fim: query.data_fim || null },
    totais: { entradas: Number(somas.entradas), saidas: Number(somas.saidas), produtos_para_repor: paraRepor },
    itens
  };
}

module.exports = { resumo, relatorio };
