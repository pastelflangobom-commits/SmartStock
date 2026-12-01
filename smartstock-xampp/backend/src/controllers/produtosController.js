// Controllers: recebem a requisição HTTP, chamam o service e devolvem a resposta.
// (No Express 5, erros lançados em funções async vão direto para o middleware de erros.)
const service = require('../services/produtosService');
const { idDaRota } = require('../utils/validacao');

module.exports = {
  async listar(req, res) {
    res.json(await service.listar(req.query));
  },

  async buscarPorId(req, res) {
    res.json(await service.buscarPorId(idDaRota(req.params.id)));
  },

  async criar(req, res) {
    const produto = await service.criar(req.body ?? {}, req.body?.usuario_id ?? null);
    res.status(201).json(produto);
  },

  async atualizar(req, res) {
    res.json(await service.atualizar(idDaRota(req.params.id), req.body ?? {}));
  },

  async excluir(req, res) {
    await service.excluir(idDaRota(req.params.id));
    res.status(204).end();
  }
};
