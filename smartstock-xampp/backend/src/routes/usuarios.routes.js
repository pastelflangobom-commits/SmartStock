const { Router } = require('express');
const controller = require('../controllers/usuariosController');

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Usuários]
 *     summary: Faz login com e-mail e senha
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, senha]
 *             properties:
 *               email: { type: string, example: lazaro@empresa.com }
 *               senha: { type: string, example: smartstock123 }
 *     responses:
 *       200:
 *         description: Login realizado
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Usuario' } } }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *       401:
 *         description: E-mail ou senha incorretos
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 */
router.post('/auth/login', controller.login);

/**
 * @openapi
 * /api/usuarios/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer }, example: 1 }
 *   get:
 *     tags: [Usuários]
 *     summary: Busca o perfil do usuário
 *     responses:
 *       200:
 *         description: Usuário
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Usuario' } } }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 *   put:
 *     tags: [Usuários]
 *     summary: Atualiza nome, e-mail e (opcionalmente) a senha
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nome, email]
 *             properties:
 *               nome: { type: string, example: Lazaro Rezende }
 *               email: { type: string, example: lazaro@empresa.com }
 *               senha: { type: string, description: 'Opcional, mínimo 6 caracteres' }
 *     responses:
 *       200:
 *         description: Perfil atualizado
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Usuario' } } }
 *       400: { $ref: '#/components/responses/ErroValidacao' }
 *       404: { $ref: '#/components/responses/NaoEncontrado' }
 *       409: { $ref: '#/components/responses/Conflito' }
 */
router.get('/usuarios/:id', controller.buscarPorId);
router.put('/usuarios/:id', controller.atualizar);

module.exports = router;
