// Login e perfil de usuário (senhas guardadas com hash bcrypt, nunca em texto puro)
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { validar, ehEmail, ehTextoPreenchido } = require('../utils/validacao');

const CAMPOS_PUBLICOS = 'id, nome, email, criado_em';

async function login({ email, senha } = {}) {
  validar([
    [ehEmail(email), 'Informe um e-mail válido'],
    [typeof senha === 'string' && senha.length > 0, 'Informe a senha']
  ]);

  const [linhas] = await pool.query('SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?)', [email.trim()]);
  const usuario = linhas[0];
  // Mesma mensagem para e-mail inexistente e senha errada (não revela quais e-mails existem)
  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
    throw new AppError('E-mail ou senha incorretos', 401);
  }
  const { senha_hash, ...publico } = usuario;
  return publico;
}

async function buscarPorId(id) {
  const [linhas] = await pool.query(`SELECT ${CAMPOS_PUBLICOS} FROM usuarios WHERE id = ?`, [id]);
  if (!linhas.length) throw new AppError('Usuário não encontrado', 404);
  return linhas[0];
}

async function atualizar(id, { nome, email, senha } = {}) {
  await buscarPorId(id);
  validar([
    [ehTextoPreenchido(nome, 100), 'nome é obrigatório (até 100 caracteres)'],
    [ehEmail(email), 'e-mail inválido'],
    [senha === undefined || senha === '' || (typeof senha === 'string' && senha.length >= 6),
      'a nova senha deve ter ao menos 6 caracteres']
  ]);

  const [emUso] = await pool.query(
    'SELECT 1 FROM usuarios WHERE LOWER(email) = LOWER(?) AND id <> ?', [email.trim(), id]
  );
  if (emUso.length) throw new AppError('Este e-mail já está em uso', 409);

  if (senha) {
    await pool.query('UPDATE usuarios SET nome = ?, email = ?, senha_hash = ? WHERE id = ?',
      [nome.trim(), email.trim(), await bcrypt.hash(senha, 10), id]);
  } else {
    await pool.query('UPDATE usuarios SET nome = ?, email = ? WHERE id = ?', [nome.trim(), email.trim(), id]);
  }
  return buscarPorId(id);
}

module.exports = { login, buscarPorId, atualizar };
