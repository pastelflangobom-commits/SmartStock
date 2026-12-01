const service = require('../services/usuariosService');
const { idDaRota } = require('../utils/validacao');

module.exports = {
  async login(req, res) {
    res.json(await service.login(req.body));
  },

  async buscarPorId(req, res) {
    res.json(await service.buscarPorId(idDaRota(req.params.id)));
  },

  async atualizar(req, res) {
    res.json(await service.atualizar(idDaRota(req.params.id), req.body));
  }
};
