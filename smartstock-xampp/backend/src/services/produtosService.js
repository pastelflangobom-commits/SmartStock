// Regras de negócio e acesso ao banco para PRODUTOS
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const categoriasService = require('./categoriasService');
const {
  validar, paginacao, ehTextoPreenchido, ehInteiroNaoNegativo
} = require('../utils/validacao');

// SELECT base: produto + nome da categoria + status calculado
const SELECT_PRODUTO = `
  SELECT p.id, p.nome, p.descricao, c.nome AS categoria, p.categoria_id,
         p.quantidade, p.estoque_minimo, p.preco,
         CAST(p.quantidade * p.preco AS DECIMAL(14,2)) AS valor_total,
         CASE WHEN p.quantidade <= p.estoque_minimo THEN 'REPOR' ELSE 'NORMAL' END AS status,
         p.data_cadastro, p.atualizado_em
    FROM produtos p
    JOIN categorias c ON c.id = p.categoria_id`;

// Valida e normaliza o corpo recebido em POST/PUT.
// No PUT a quantidade NÃO é aceita: o saldo só muda por movimentação (mantém o histórico coerente).
function validarDados(corpo, { comQuantidade }) {
  const dados = {
    nome: corpo.nome,
    categoria: corpo.categoria,
    descricao: corpo.descricao ?? null,
    quantidade: comQuantidade ? Number(corpo.quantidade ?? 0) : 0,
    estoque_minimo: Number(corpo.estoque_minimo ?? 0),
    preco: Number(corpo.preco)
  };

  validar([
    [ehTextoPreenchido(dados.nome, 120), 'nome é obrigatório (até 120 caracteres)'],
    [ehTextoPreenchido(dados.categoria, 60), 'categoria é obrigatória (até 60 caracteres)'],
    [dados.descricao === null || typeof dados.descricao === 'string', 'descricao deve ser texto'],
    [ehInteiroNaoNegativo(dados.quantidade), 'quantidade deve ser um número inteiro maior ou igual a zero'],
    [ehInteiroNaoNegativo(dados.estoque_minimo), 'estoque_minimo deve ser um número inteiro maior ou igual a zero'],
    [Number.isFinite(dados.preco) && dados.preco > 0, 'preco deve ser um número maior que zero']
  ]);

  dados.nome = dados.nome.trim();
  dados.descricao = dados.descricao?.trim() || null;
  dados.preco = Math.round(dados.preco * 100) / 100;
  return dados;
}

async function garantirNomeUnico(nome, ignorarId = 0) {
  const [linhas] = await pool.query(
    'SELECT 1 FROM produtos WHERE ativo = 1 AND LOWER(nome) = LOWER(?) AND id <> ?',
    [nome, ignorarId]
  );
  if (linhas.length) throw new AppError(`Já existe um produto chamado "${nome}"`, 409);
}

// Lista com pesquisa, filtros dinâmicos e paginação
async function listar(query) {
  const { pagina, limite, offset } = paginacao(query);
  const condicoes = ['p.ativo = 1'];
  const valores = [];

  if (query.busca) {
    condicoes.push('(p.nome LIKE ? OR p.descricao LIKE ?)');
    valores.push(`%${query.busca}%`, `%${query.busca}%`);
  }
  if (query.categoria) {
    condicoes.push('c.nome = ?');
    valores.push(query.categoria);
  }
  if (query.status) {
    const status = String(query.status).toUpperCase();
    if (!['NORMAL', 'REPOR'].includes(status)) throw new AppError('status deve ser NORMAL ou REPOR', 400);
    condicoes.push(status === 'REPOR' ? 'p.quantidade <= p.estoque_minimo' : 'p.quantidade > p.estoque_minimo');
  }

  const where = `WHERE ${condicoes.join(' AND ')}`;
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM produtos p JOIN categorias c ON c.id = p.categoria_id ${where}`, valores
  );

  const [linhas] = await pool.query(
    `${SELECT_PRODUTO} ${where} ORDER BY p.id LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return {
    dados: linhas,
    paginacao: { pagina, limite, total, totalPaginas: Math.max(1, Math.ceil(total / limite)) }
  };
}

async function buscarPorId(id) {
  const [linhas] = await pool.query(`${SELECT_PRODUTO} WHERE p.id = ? AND p.ativo = 1`, [id]);
  if (!linhas.length) throw new AppError('Produto não encontrado', 404);
  return linhas[0];
}

// Cadastro em transação: cria o produto e, se houver quantidade inicial,
// registra uma ENTRADA "Estoque inicial" para o histórico bater com o saldo
async function criar(corpo, usuarioId = null) {
  const d = validarDados(corpo, { comQuantidade: true });
  await garantirNomeUnico(d.nome);

  const conexao = await pool.getConnection();
  let novoId;
  try {
    await conexao.beginTransaction();
    const categoriaId = await categoriasService.obterOuCriarId(d.categoria, conexao);
    const [resultado] = await conexao.query(
      `INSERT INTO produtos (nome, descricao, categoria_id, quantidade, estoque_minimo, preco)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [d.nome, d.descricao, categoriaId, d.quantidade, d.estoque_minimo, d.preco]
    );
    novoId = resultado.insertId;
    if (d.quantidade > 0) {
      await conexao.query(
        `INSERT INTO movimentacoes (produto_id, usuario_id, tipo, quantidade, observacao)
         VALUES (?, ?, 'ENTRADA', ?, 'Estoque inicial')`,
        [novoId, usuarioId, d.quantidade]
      );
    }
    await conexao.commit();
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
  return buscarPorId(novoId);
}

async function atualizar(id, corpo) {
  await buscarPorId(id); // 404 se não existir
  const d = validarDados(corpo, { comQuantidade: false });
  await garantirNomeUnico(d.nome, id);
  const categoriaId = await categoriasService.obterOuCriarId(d.categoria);

  await pool.query(
    `UPDATE produtos
        SET nome = ?, descricao = ?, categoria_id = ?,
            estoque_minimo = ?, preco = ?, atualizado_em = NOW()
      WHERE id = ?`,
    [d.nome, d.descricao, categoriaId, d.estoque_minimo, d.preco, id]
  );
  return buscarPorId(id);
}

// Exclusão lógica: o produto some das listas, mas o histórico de movimentações é preservado
async function excluir(id) {
  const [resultado] = await pool.query(
    'UPDATE produtos SET ativo = 0, atualizado_em = NOW() WHERE id = ? AND ativo = 1', [id]
  );
  if (!resultado.affectedRows) throw new AppError('Produto não encontrado', 404);
}

module.exports = { listar, buscarPorId, criar, atualizar, excluir, SELECT_PRODUTO };
