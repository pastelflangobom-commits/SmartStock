// Erro "esperado" da aplicação: já carrega o status HTTP que deve ser devolvido
class AppError extends Error {
  constructor(mensagem, status = 400, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }
}

module.exports = AppError;
