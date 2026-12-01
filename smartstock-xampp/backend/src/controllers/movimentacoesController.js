const service = require('../services/movimentacoesService');
const { idDaRota } = require('../utils/validacao');

module.exports = {
  async listar(req, res) {
    res.json(await service.listar(req.query));
  },

  async buscarPorId(req, res) {
    res.json(await service.buscarPorId(idDaRota(req.params.id)));
  },

  async registrar(req, res) {
    res.status(201).json(await service.registrar(req.body ?? {}));
  }
};
