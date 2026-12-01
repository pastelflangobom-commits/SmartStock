const { Router } = require('express');
const controller = require('../controllers/dashboardController');

const router = Router();

/**
 * @openapi
 * /api/dashboard:
 *   get:
 *     tags: [Dashboard]
 *     summary: Indicadores do Dashboard
 *     description: Total de produtos, quantidade e valor em estoque, produtos com estoque baixo, últimas movimentações e gráfico de entradas x saídas dos últimos 7 dias.
 *     responses:
 *       200:
 *         description: Indicadores calculados em tempo real
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Dashboard' } } }
 */
router.get('/dashboard', controller.resumo);

/**
 * @openapi
 * /api/relatorios:
 *   get:
 *     tags: [Relatórios]
 *     summary: Relatório gerencial de estoque
 *     parameters:
 *       - { in: query, name: tipo, schema: { type: string, enum: [posicao, movimentacoes, abaixo_minimo], default: posicao } }
 *       - { in: query, name: data_inicio, schema: { type: string, format: date } }
 *       - { in: query, name: data_fim, schema: { type: string, format: date } }
 *       - { in: query, name: categoria, schema: { type: string } }
 *     responses:
 *       200:
 *         description: Totais do período e itens do relatório
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 tipo: { type: string, example: posicao }
 *                 periodo: { type: object, properties: { inicio: { type: string, nullable: true }, fim: { type: string, nullable: true } } }
 *                 totais:
 *                   type: object
 *                   properties:
 *                     entradas: { type: integer, example: 380 }
 *                     saidas: { type: integer, example: 54 }
 *                     produtos_para_repor: { type: integer, example: 3 }
 *                 itens: { type: array, items: { type: object }, description: Produtos (posicao/abaixo_minimo) ou movimentações }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 */
router.get('/relatorios', controller.relatorio);

/**
 * @openapi
 * /api/categorias:
 *   get:
 *     tags: [Categorias]
 *     summary: Lista as categorias com a quantidade de produtos de cada uma
 *     responses:
 *       200:
 *         description: Categorias
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id: { type: integer, example: 2 }
 *                   nome: { type: string, example: EPI }
 *                   total_produtos: { type: integer, example: 2 }
 */
router.get('/categorias', controller.categorias);

module.exports = router;
