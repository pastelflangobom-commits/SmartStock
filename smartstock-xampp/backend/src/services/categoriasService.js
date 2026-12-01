const pool = require('../config/db');

async function listar() {
  const [linhas] = await pool.query(`
    SELECT c.id, c.nome, COUNT(p.id) AS total_produtos
      FROM categorias c
      LEFT JOIN produtos p ON p.categoria_id = c.id AND p.ativo = 1
     GROUP BY c.id, c.nome
     ORDER BY c.nome`);
  return linhas;
}

// Devolve o id da categoria pelo nome; cria a categoria se ela ainda não existir
async function obterOuCriarId(nome, conexao = pool) {
  const nomeLimpo = nome.trim();
  await conexao.query('INSERT IGNORE INTO categorias (nome) VALUES (?)', [nomeLimpo]);
  const [linhas] = await conexao.query('SELECT id FROM categorias WHERE nome = ?', [nomeLimpo]);
  return linhas[0].id;
}

module.exports = { listar, obterOuCriarId };
