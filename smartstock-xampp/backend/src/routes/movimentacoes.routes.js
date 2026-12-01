const { Router } = require('express');
const controller = require('../controllers/movimentacoesController');

const router = Router();

/**
 * @openapi
 * /api/movimentacoes:
 *   get:
 *     tags: [Movimentações]
 *     summary: Histórico de movimentações (com filtros e paginação)
 *     parameters:
 *       - { in: query, name: produto_id, schema: { type: integer } }
 *       - { in: query, name: tipo, schema: { type: string, enum: [ENTRADA, SAIDA] } }
 *       - { in: query, name: categoria, schema: { type: string } }
 *       - { in: query, name: data_inicio, schema: { type: string, format: date }, example: '2026-11-01' }
 *       - { in: query, name: data_fim, schema: { type: string, format: date }, example: '2026-11-30' }
 *       - { in: query, name: pagina, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limite, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200:
 *         description: Lista paginada, da mais recente para a mais antiga
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/Movimentacao' } }
 *                 paginacao: { $ref: '#/components/schemas/Paginacao' }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *   post:
 *     tags: [Movimentações]
 *     summary: Registra uma entrada ou saída e atualiza o estoque automaticamente
 *     description: Executado em transação. Uma SAÍDA maior que o saldo disponível é recusada (422).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/MovimentacaoEntrada' }
 *     responses:
 *       201:
 *         description: Movimentação registrada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 movimentacao: { $ref: '#/components/schemas/Movimentacao' }
 *                 estoque:
 *                   type: object
 *                   properties:
 *                     anterior: { type: integer, example: 18 }
 *                     atual: { type: integer, example: 8 }
 *                     abaixo_do_minimo: { type: boolean, example: true }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 *       422:
 *         description: Saída maior que o estoque disponível
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 */
router.get('/', controller.listar);
router.post('/', controller.registrar);

/**
 * @openapi
 * /api/movimentacoes/{id}:
 *   get:
 *     tags: [Movimentações]
 *     summary: Busca uma movimentação pelo ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Movimentação encontrada
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Movimentacao' } } }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 */
router.get('/:id', controller.buscarPorId);

module.exports = router;
