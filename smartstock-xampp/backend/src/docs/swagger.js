// Gera a especificação OpenAPI a partir dos comentários @openapi das rotas
const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const erro = (exemplo) => ({
  description: exemplo.erro,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' }, example: exemplo } }
});

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'SmartStock API',
      version: '1.0.0',
      description: 'API REST da plataforma SmartStock — gestão de produtos, movimentações de estoque, dashboard e relatórios. Node.js + Express + MySQL (XAMPP).'
    },
    servers: [{ url: '/', description: 'Servidor atual' }],
    tags: [
      { name: 'Produtos', description: 'CRUD e pesquisa de produtos' },
      { name: 'Movimentações', description: 'Entradas, saídas e histórico' },
      { name: 'Dashboard', description: 'Indicadores do estoque' },
      { name: 'Relatórios' },
      { name: 'Categorias' },
      { name: 'Usuários', description: 'Login e perfil' },
      { name: 'Sistema' }
    ],
    components: {
      schemas: {
        Produto: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 2 },
            nome: { type: 'string', example: 'Luva de proteção' },
            descricao: { type: 'string', nullable: true, example: 'Luva de segurança em nitrílica, tamanho G' },
            categoria: { type: 'string', example: 'EPI' },
            categoria_id: { type: 'integer', example: 2 },
            quantidade: { type: 'integer', example: 18 },
            estoque_minimo: { type: 'integer', example: 30 },
            preco: { type: 'number', example: 12.9 },
            valor_total: { type: 'number', example: 232.2 },
            status: { type: 'string', enum: ['NORMAL', 'REPOR'], example: 'REPOR' },
            data_cadastro: { type: 'string', format: 'date-time' },
            atualizado_em: { type: 'string', format: 'date-time' }
          }
        },
        ProdutoAtualizacao: {
          type: 'object',
          required: ['nome', 'categoria', 'preco'],
          properties: {
            nome: { type: 'string', example: 'Luva de proteção' },
            categoria: { type: 'string', example: 'EPI', description: 'Nome da categoria (criada se não existir)' },
            descricao: { type: 'string', example: 'Luva de segurança em nitrílica, tamanho G' },
            estoque_minimo: { type: 'integer', minimum: 0, example: 30 },
            preco: { type: 'number', minimum: 0.01, example: 12.9 }
          }
        },
        ProdutoEntrada: {
          allOf: [
            { $ref: '#/components/schemas/ProdutoAtualizacao' },
            { type: 'object', properties: { quantidade: { type: 'integer', minimum: 0, example: 50, description: 'Estoque inicial' } } }
          ]
        },
        Movimentacao: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 9 },
            produto_id: { type: 'integer', example: 2 },
            produto: { type: 'string', example: 'Luva de proteção' },
            categoria: { type: 'string', example: 'EPI' },
            tipo: { type: 'string', enum: ['ENTRADA', 'SAIDA'], example: 'SAIDA' },
            quantidade: { type: 'integer', example: 10 },
            data: { type: 'string', format: 'date-time' },
            observacao: { type: 'string', nullable: true, example: 'Equipe de manutenção' },
            usuario_id: { type: 'integer', nullable: true, example: 1 },
            usuario: { type: 'string', nullable: true, example: 'Lazaro Rezende' }
          }
        },
        MovimentacaoEntrada: {
          type: 'object',
          required: ['produto_id', 'tipo', 'quantidade'],
          properties: {
            produto_id: { type: 'integer', example: 2 },
            tipo: { type: 'string', enum: ['ENTRADA', 'SAIDA'], example: 'SAIDA' },
            quantidade: { type: 'integer', minimum: 1, example: 10 },
            data: { type: 'string', format: 'date-time', description: 'Opcional (padrão: agora). Não pode ser futura.' },
            observacao: { type: 'string', maxLength: 255, example: 'Equipe de manutenção' },
            usuario_id: { type: 'integer', example: 1, description: 'Opcional: quem registrou' }
          }
        },
        Dashboard: {
          type: 'object',
          properties: {
            total_produtos: { type: 'integer', example: 6 },
            quantidade_total_estoque: { type: 'integer', example: 535 },
            valor_total_estoque: { type: 'number', example: 6328.1 },
            produtos_estoque_baixo: { type: 'integer', example: 3 },
            movimentacoes_hoje: { type: 'integer', example: 2 },
            alertas_reposicao: { type: 'array', items: { $ref: '#/components/schemas/Produto' } },
            ultimas_movimentacoes: { type: 'array', items: { $ref: '#/components/schemas/Movimentacao' } },
            entradas_saidas_7_dias: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dia: { type: 'string', example: '2026-11-30' },
                  entradas: { type: 'integer', example: 200 },
                  saidas: { type: 'integer', example: 12 }
                }
              }
            }
          }
        },
        Usuario: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nome: { type: 'string', example: 'Lazaro Rezende' },
            email: { type: 'string', example: 'lazaro@empresa.com' },
            criado_em: { type: 'string', format: 'date-time' }
          }
        },
        Paginacao: {
          type: 'object',
          properties: {
            pagina: { type: 'integer', example: 1 },
            limite: { type: 'integer', example: 10 },
            total: { type: 'integer', example: 6 },
            totalPaginas: { type: 'integer', example: 1 }
          }
        },
        Erro: {
          type: 'object',
          properties: {
            erro: { type: 'string' },
            detalhes: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      responses: {
        ErroValidacao: erro({ erro: 'Dados inválidos', detalhes: ['preco deve ser um número maior que zero'] }),
        NaoEncontrado: erro({ erro: 'Produto não encontrado' }),
        Conflito: erro({ erro: 'Já existe um produto chamado "Parafuso M8"' })
      }
    },
    paths: {
      '/api/health': {
        get: {
          tags: ['Sistema'],
          summary: 'Verifica se a API e o banco de dados estão no ar',
          responses: {
            200: { description: 'Tudo funcionando', content: { 'application/json': { example: { api: 'ok', banco: 'ok' } } } },
            503: { description: 'Banco de dados indisponível' }
          }
        }
      }
    }
  },
  apis: [path.join(__dirname, '../routes/*.js')]
});
