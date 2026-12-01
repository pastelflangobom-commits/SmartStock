// Tratamento centralizado de erros: toda falha chega aqui e vira um JSON padronizado
const AppError = require('../utils/AppError');

// Rotas /api que não existem
function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota ${req.method} ${req.originalUrl} não encontrada` });
}

// eslint-disable-next-line no-unused-vars
function tratarErros(erro, req, res, next) {
  // Erros previstos pela aplicação (validação, não encontrado, regra de negócio)
  if (erro instanceof AppError) {
    return res.status(erro.status).json({ erro: erro.message, detalhes: erro.detalhes });
  }

  // JSON mal formatado no corpo da requisição
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }

  // Erros vindos do MySQL/MariaDB
  switch (erro.code) {
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ erro: 'Registro duplicado' });
    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_ROW_IS_REFERENCED_2':
      return res.status(409).json({ erro: 'Registro relacionado não encontrado ou em uso' });
    case 'ER_CONSTRAINT_FAILED':          // MariaDB (XAMPP)
    case 'ER_CHECK_CONSTRAINT_VIOLATED':  // MySQL 8
      return res.status(400).json({ erro: 'Valor fora das regras do banco de dados' });
    case 'ECONNREFUSED':
    case 'ER_ACCESS_DENIED_ERROR':
    case 'ER_BAD_DB_ERROR':
    case 'PROTOCOL_CONNECTION_LOST':
      console.error('Falha ao conectar no banco:', erro.message);
      return res.status(503).json({ erro: 'Banco de dados indisponível (o MySQL está ligado no XAMPP?)' });
  }

  // Qualquer outra coisa: erro interno (detalhe só no log do servidor)
  console.error(erro);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
}

module.exports = { rotaNaoEncontrada, tratarErros };
