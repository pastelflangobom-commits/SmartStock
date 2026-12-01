// Configuração do Express: middlewares, rotas, Swagger e front-end
const path = require('path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const rotas = require('./routes');
const swaggerSpec = require('./docs/swagger');
const { rotaNaoEncontrada, tratarErros } = require('./middlewares/errorHandler');

const app = express();

app.use(cors());                          // permite o front-end rodar em outra porta (ex.: Live Server)
app.use(express.json({ limit: '100kb' })); // lê JSON do corpo das requisições

// Documentação Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'SmartStock API' }));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));

// API REST
app.use('/api', rotas);
app.use('/api', rotaNaoEncontrada);

// Front-end (Atividade 7) servido pelo mesmo servidor: http://localhost:3000
app.use(express.static(path.join(__dirname, '../../frontend')));

app.use(tratarErros);

module.exports = app;
