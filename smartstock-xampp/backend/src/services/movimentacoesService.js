// Regras de negócio e acesso ao banco para MOVIMENTAÇÕES de estoque
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { validar, paginacao, dataDoFiltro, ehInteiroPositivo } = require('../utils/validacao');

const TIPOS = ['ENTRADA', 'SAIDA'];

const SELECT_MOVIMENTACAO = `
  SELECT m.id, m.produto_id, p.nome AS produto, c.nome AS categoria, m.tipo, m.quantidade,
         m.data, m.observacao, m.usuario_id, u.nome AS usuario
    FROM movimentacoes m
    JOIN produtos p   ON p.id = m.produto_id
    JOIN categorias c ON c.id = p.categoria_id
    LEFT JOIN usuarios u ON u.id = m.usuario_id`;

// Monta o WHERE a partir dos filtros da query string (reaproveitado pelos relatórios)
function montarFiltros(query) {
  const condicoes = [];
  const valores = [];
  const adicionar = (sql, valor) => { condicoes.push(sql); valores.push(valor); };

  if (query.produto_id) {
    const produtoId = Number(query.produto_id);
    if (!ehInteiroPositivo(produtoId)) throw new AppError('produto_id inválido', 400);
    adicionar('m.produto_id = ?', produtoId);
  }
  if (query.tipo) {
    const tipo = String(query.tipo).toUpperCase();
    if (!TIPOS.includes(tipo)) throw new AppError('tipo deve ser ENTRADA ou SAIDA', 400);
    adicionar('m.tipo = ?', tipo);
  }
  if (query.categoria) adicionar('c.nome = ?', query.categoria);

  const inicio = dataDoFiltro(query.data_inicio, 'data_inicio');
  const fim = dataDoFiltro(query.data_fim, 'data_fim');
  if (inicio && fim && inicio > fim) throw new AppError('data_inicio não pode ser depois de data_fim', 400);
  if (inicio) adicionar('m.data >= ?', inicio);
  if (fim) adicionar('m.data < DATE_ADD(?, INTERVAL 1 DAY)', fim); // data_fim inclusiva

  return { where: condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '', valores };
}

async function listar(query) {
  const { pagina, limite, offset } = paginacao(query, 20);
  const { where, valores } = montarFiltros(query);

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM movimentacoes m
       JOIN produtos p ON p.id = m.produto_id JOIN categorias c ON c.id = p.categoria_id ${where}`,
    valores
  );

  const [linhas] = await pool.query(
    `${SELECT_MOVIMENTACAO} ${where} ORDER BY m.data DESC, m.id DESC LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return {
    dados: linhas,
    paginacao: { pagina, limite, total, totalPaginas: Math.max(1, Math.ceil(total / limite)) }
  };
}

async function buscarPorId(id) {
  const [linhas] = await pool.query(`${SELECT_MOVIMENTACAO} WHERE m.id = ?`, [id]);
  if (!linhas.length) throw new AppError('Movimentação não encontrada', 404);
  return linhas[0];
}

// Registra entrada/saída e atualiza o saldo do produto NA MESMA TRANSAÇÃO
async function registrar(corpo) {
  const tipo = String(corpo.tipo || '').toUpperCase();
  const produtoId = Number(corpo.produto_id);
  const quantidade = Number(corpo.quantidade);
  const observacao = corpo.observacao == null ? null : String(corpo.observacao).trim() || null;
  const usuarioId = corpo.usuario_id == null ? null : Number(corpo.usuario_id);
  const data = corpo.data ? new Date(corpo.data) : new Date();

  validar([
    [ehInteiroPositivo(produtoId), 'produto_id é obrigatório'],
    [TIPOS.includes(tipo), 'tipo deve ser ENTRADA ou SAIDA'],
    [ehInteiroPositivo(quantidade), 'quantidade deve ser um número inteiro maior que zero'],
    [!Number.isNaN(data.getTime()), 'data inválida (use o formato ISO, ex.: 2026-11-30T14:30:00-03:00)'],
    [Number.isNaN(data.getTime()) || data.getTime() <= Date.now() + 5 * 60 * 1000, 'data não pode estar no futuro'],
    [observacao === null || observacao.length <= 255, 'observacao deve ter até 255 caracteres'],
    [usuarioId === null || ehInteiroPositivo(usuarioId), 'usuario_id inválido']
  ]);

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    // FOR UPDATE trava a linha do produto: duas saídas simultâneas não "furam" o estoque
    const [linhas] = await conexao.query(
      'SELECT id, nome, quantidade, estoque_minimo FROM produtos WHERE id = ? AND ativo = 1 FOR UPDATE',
      [produtoId]
    );
    if (!linhas.length) throw new AppError('Produto não encontrado', 404);
    const produto = linhas[0];

    // RF07: a saída não pode deixar o estoque negativo
    if (tipo === 'SAIDA' && quantidade > produto.quantidade) {
      throw new AppError(`Saída maior que o estoque disponível (${produto.quantidade})`, 422);
    }

    const novoSaldo = tipo === 'ENTRADA' ? produto.quantidade + quantidade : produto.quantidade - quantidade;
    await conexao.query(
      'UPDATE produtos SET quantidade = ?, atualizado_em = NOW() WHERE id = ?',
      [novoSaldo, produtoId]
    );
    const [inserida] = await conexao.query(
      `INSERT INTO movimentacoes (produto_id, usuario_id, tipo, quantidade, data, observacao)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [produtoId, usuarioId, tipo, quantidade, data, observacao]
    );

    await conexao.commit();

    const movimentacao = await buscarPorId(inserida.insertId);
    return {
      movimentacao,
      estoque: {
        anterior: produto.quantidade,
        atual: novoSaldo,
        abaixo_do_minimo: novoSaldo <= produto.estoque_minimo
      }
    };
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

module.exports = { listar, buscarPorId, registrar, montarFiltros };
