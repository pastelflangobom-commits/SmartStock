// Funções pequenas de validação de entrada, reaproveitadas pelos services
const AppError = require('./AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Junta todos os erros encontrados e devolve 400 com a lista
function validar(regras) {
  const erros = regras.filter(([condicaoOk]) => !condicaoOk).map(([, mensagem]) => mensagem);
  if (erros.length) throw new AppError('Dados inválidos', 400, erros);
}

const ehInteiroNaoNegativo = (v) => Number.isInteger(v) && v >= 0;
const ehInteiroPositivo = (v) => Number.isInteger(v) && v > 0;
const ehTextoPreenchido = (v, max = 255) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const ehEmail = (v) => typeof v === 'string' && EMAIL_REGEX.test(v.trim());

// Converte e valida o :id da URL
function idDaRota(valor) {
  const id = Number(valor);
  if (!ehInteiroPositivo(id)) throw new AppError('ID inválido', 400);
  return id;
}

// Lê ?pagina=&limite= com valores padrão e limites seguros
function paginacao(query, limitePadrao = 10) {
  const pagina = Math.max(1, parseInt(query.pagina, 10) || 1);
  const limite = Math.min(100, Math.max(1, parseInt(query.limite, 10) || limitePadrao));
  return { pagina, limite, offset: (pagina - 1) * limite };
}

// Valida datas no formato AAAA-MM-DD (usadas nos filtros de período)
function dataDoFiltro(valor, nome) {
  if (valor === undefined || valor === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || Number.isNaN(Date.parse(valor))) {
    throw new AppError(`${nome} deve estar no formato AAAA-MM-DD`, 400);
  }
  return valor;
}

module.exports = {
  validar, idDaRota, paginacao, dataDoFiltro,
  ehInteiroNaoNegativo, ehInteiroPositivo, ehTextoPreenchido, ehEmail
};
