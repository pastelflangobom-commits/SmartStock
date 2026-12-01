const { Router } = require('express');
const controller = require('../controllers/produtosController');

const router = Router();

/**
 * @openapi
 * /api/produtos:
 *   get:
 *     tags: [Produtos]
 *     summary: Lista e pesquisa produtos (com filtros e paginação)
 *     parameters:
 *       - { in: query, name: busca, schema: { type: string }, description: Trecho do nome ou da descrição }
 *       - { in: query, name: categoria, schema: { type: string }, example: EPI }
 *       - { in: query, name: status, schema: { type: string, enum: [NORMAL, REPOR] } }
 *       - { in: query, name: pagina, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limite, schema: { type: integer, default: 10, maximum: 100 } }
 *     responses:
 *       200:
 *         description: Lista paginada de produtos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/Produto' } }
 *                 paginacao: { $ref: '#/components/schemas/Paginacao' }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *   post:
 *     tags: [Produtos]
 *     summary: Cadastra um produto
 *     description: Se a quantidade inicial for maior que zero, é registrada automaticamente uma ENTRADA "Estoque inicial". Categorias novas são criadas automaticamente.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ProdutoEntrada' }
 *     responses:
 *       201:
 *         description: Produto criado
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Produto' } } }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *       409: { $ref: '#/components/responses/Conflito' }
 */
router.get('/', controller.listar);
router.post('/', controller.criar);

/**
 * @openapi
 * /api/produtos/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer }, example: 1 }
 *   get:
 *     tags: [Produtos]
 *     summary: Busca um produto pelo ID
 *     responses:
 *       200:
 *         description: Produto encontrado
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Produto' } } }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 *   put:
 *     tags: [Produtos]
 *     summary: Atualiza os dados de um produto
 *     description: A quantidade NÃO é alterada por aqui — o saldo só muda por movimentações, para manter o histórico coerente.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ProdutoAtualizacao' }
 *     responses:
 *       200:
 *         description: Produto atualizado
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Produto' } } }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 *       409: { $ref: '#/components/responses/Conflito' }
 *   delete:
 *     tags: [Produtos]
 *     summary: Exclui um produto
 *     description: Exclusão lógica — o produto sai das listagens, mas seu histórico de movimentações é preservado.
 *     responses:
 *       204: { description: Produto excluído }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 */
router.get('/:id', controller.buscarPorId);
router.put('/:id', controller.atualizar);
router.delete('/:id', controller.excluir);

module.exports = router;
