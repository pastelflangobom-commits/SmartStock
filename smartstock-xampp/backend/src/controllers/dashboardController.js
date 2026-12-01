const service = require('../services/dashboardService');
const categoriasService = require('../services/categoriasService');

module.exports = {
  async resumo(req, res) {
    res.json(await service.resumo());
  },

  async relatorio(req, res) {
    res.json(await service.relatorio(req.query));
  },

  async categorias(req, res) {
    res.json(await categoriasService.listar());
  }
};
