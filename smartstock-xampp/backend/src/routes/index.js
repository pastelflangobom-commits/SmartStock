// Junta todas as rotas da API sob o prefixo /api
const { Router } = require('express');
const pool = require('../config/db');

const router = Router();

router.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', banco: 'ok' });
  } catch {
    res.status(503).json({ api: 'ok', banco: 'indisponível' });
  }
});

router.use('/produtos', require('./produtos.routes'));
router.use('/movimentacoes', require('./movimentacoes.routes'));
router.use('/', require('./dashboard.routes'));
router.use('/', require('./usuarios.routes'));

module.exports = router;
