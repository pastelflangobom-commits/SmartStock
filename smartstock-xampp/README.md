# SmartStock 📦

Plataforma inteligente de gestão de estoque — **Projeto Integrador do Programa de Estágio de Férias (DEV)**.

| Etapa | Conteúdo | Status |
|---|---|---|
| Atividade 6 | Planejamento, requisitos e arquitetura | ✅ Concluída |
| Atividade 7 | Front-end (protótipo navegável) | ✅ Concluída |
| **Atividade 8** | **Back-end (API REST) + Banco de Dados MySQL + integração** | ✅ **Atual** |
| Atividade 9 | Integração com Inteligência Artificial e N8N | ⏳ Em breve |

---

## 🧱 Arquitetura

```
Usuário ──► Front-end (HTML/CSS/JS) ──HTTP/JSON──► API REST (Node.js + Express) ──SQL──► MySQL (XAMPP)
```

O próprio servidor Express entrega o front-end, a API (`/api`) e a documentação Swagger (`/api-docs`).

## 🛠️ Tecnologias

- **Node.js + Express 5** — API REST e roteamento HTTP
- **MySQL / MariaDB via XAMPP** (driver `mysql2`) — banco de dados relacional
- **Swagger** (`swagger-jsdoc` + `swagger-ui-express`) — documentação e testes das rotas
- **bcryptjs** — criptografia das senhas
- **HTML, CSS e JavaScript** puro — front-end da Atividade 7, agora consumindo a API com `fetch`

## 📁 Estrutura de pastas

```
smartstock/
├── backend/
│   ├── database/
│   │   ├── schema.sql          # criação das tabelas (modelo do banco)
│   │   ├── seed.sql            # dados iniciais
│   │   └── setup.js            # cria o banco e roda schema + seed (npm run db:setup)
│   ├── src/
│   │   ├── config/db.js        # conexão com o MySQL
│   │   ├── routes/             # rotas + anotações Swagger
│   │   ├── controllers/        # recebem a requisição e devolvem a resposta
│   │   ├── services/           # regras de negócio e consultas SQL
│   │   ├── middlewares/        # tratamento centralizado de erros
│   │   ├── utils/              # validações e classe AppError
│   │   ├── docs/swagger.js     # configuração do Swagger
│   │   ├── app.js              # configuração do Express
│   │   └── server.js           # ponto de entrada
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── api.js              # função única de comunicação com a API
│       └── app.js              # telas e ações
├── docs/
│   ├── DER.png                 # Diagrama Entidade-Relacionamento
│   └── prints/                 # capturas do Swagger e do sistema
└── README.md
```

Fluxo de uma requisição: **route → controller → service → banco**. Erros lançados em qualquer camada chegam ao middleware `errorHandler`, que devolve um JSON padronizado: `{ "erro": "...", "detalhes": [...] }`.

## 🚀 Como rodar

### Pré-requisitos
- [XAMPP](https://www.apachefriends.org) (usamos só o **MySQL** dele)
- [Node.js](https://nodejs.org) 18 ou superior

### 1. Ligue o MySQL
Abra o **XAMPP Control Panel** e clique em **Start** na linha **MySQL** (o Apache não é necessário).

### 2. Instale e configure o back-end
```bash
cd backend
npm install
copy .env.example .env      # Linux/Mac: cp .env.example .env
```
O `.env.example` já vem com o padrão do XAMPP (usuário `root`, sem senha, porta `3306`).

### 3. Crie o banco
```bash
npm run db:setup
```
Esse comando cria o banco `smartstock`, as tabelas e os dados iniciais.
*(Alternativa: no phpMyAdmin, aba **SQL**, cole e execute o `database/schema.sql` e depois o `database/seed.sql`.)*

### 4. Inicie o servidor
```bash
npm run dev                 # ou: npm start
```

### 5. Acesse
| O quê | Endereço |
|---|---|
| Sistema (front-end) | http://localhost:3000 |
| Documentação Swagger | http://localhost:3000/api-docs |
| Saúde da API/banco | http://localhost:3000/api/health |
| Ver o banco (phpMyAdmin) | http://localhost/phpmyadmin *(precisa do Apache ligado no XAMPP)* |

**Login de teste:** `lazaro@empresa.com` / `smartstock123`

> ⚠️ `npm run db:setup` **apaga e recria** as tabelas. Use só na primeira vez ou para voltar aos dados iniciais.

## 🗄️ Modelo do banco de dados

![DER](docs/DER.png)

| Tabela | Descrição |
|---|---|
| `usuarios` | Quem acessa o sistema (senha guardada com hash bcrypt) |
| `categorias` | Categorias dos produtos (**1 categoria → N produtos**) |
| `produtos` | Nome, descrição, categoria, quantidade, estoque mínimo, preço, data de cadastro |
| `movimentacoes` | Entradas e saídas (**1 produto → N movimentações**; **1 usuário → N movimentações**) |

## 🔌 Rotas da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/produtos` | Lista produtos — filtros `busca`, `categoria`, `status` (NORMAL/REPOR), `pagina`, `limite` |
| GET | `/api/produtos/:id` | Busca um produto |
| POST | `/api/produtos` | Cadastra produto |
| PUT | `/api/produtos/:id` | Atualiza produto |
| DELETE | `/api/produtos/:id` | Exclui produto |
| GET | `/api/movimentacoes` | Histórico — filtros `produto_id`, `tipo`, `categoria`, `data_inicio`, `data_fim`, paginação |
| GET | `/api/movimentacoes/:id` | Busca uma movimentação |
| POST | `/api/movimentacoes` | Registra entrada/saída e **atualiza o estoque automaticamente** |
| GET | `/api/dashboard` | Total de produtos, quantidade e valor em estoque, estoque baixo, últimas movimentações, gráfico 7 dias |
| GET | `/api/relatorios` | Relatório por `tipo` (posicao, movimentacoes, abaixo_minimo), período e categoria |
| GET | `/api/categorias` | Lista categorias |
| POST | `/api/auth/login` | Login |
| GET/PUT | `/api/usuarios/:id` | Consulta e atualiza o perfil |
| GET | `/api/health` | Verifica API e banco |

Detalhes, exemplos e testes interativos: **http://localhost:3000/api-docs**

### Exemplo
```http
POST /api/movimentacoes
Content-Type: application/json

{ "produto_id": 2, "tipo": "SAIDA", "quantidade": 10, "observacao": "Equipe de manutenção" }
```
```json
{
  "movimentacao": { "id": 9, "produto": "Luva de proteção", "tipo": "SAIDA", "quantidade": 10, "...": "..." },
  "estoque": { "anterior": 18, "atual": 8, "abaixo_do_minimo": true }
}
```

## 📏 Regras de negócio

1. **Estoque nunca fica negativo (RF07):** uma saída maior que o saldo é recusada com `422`. A regra também existe no banco (`CONSTRAINT ck_quantidade CHECK (quantidade >= 0)`).
2. **Atualização automática do saldo:** a movimentação e a alteração da quantidade acontecem na **mesma transação**. Se algo falhar, nada é gravado.
3. **Sem "furo" em acessos simultâneos:** o produto é travado (`SELECT ... FOR UPDATE`) durante a movimentação. Testado com 5 saídas simultâneas: só as que cabiam no saldo foram aceitas.
4. **Quantidade só muda por movimentação:** no cadastro, a quantidade inicial gera automaticamente uma ENTRADA "Estoque inicial". Na edição (`PUT`), a quantidade não é alterada. Assim o histórico sempre explica o saldo.
5. **Exclusão lógica:** excluir um produto o remove das listas, mas mantém o histórico de movimentações.
6. **Nome único:** não pode haver dois produtos ativos com o mesmo nome (sem diferenciar maiúsculas).
7. **Status automático:** produto com `quantidade <= estoque_minimo` aparece como **REPOR** e entra nos alertas.
8. **Validações:** campos obrigatórios, números inteiros e não negativos, preço maior que zero, datas válidas e que não estejam no futuro.

## ⚠️ Tratamento de erros

| Código | Quando acontece |
|---|---|
| 400 | Dados inválidos, JSON mal formatado, ID ou filtro inválido |
| 401 | E-mail ou senha incorretos |
| 404 | Registro ou rota não encontrados |
| 409 | Nome de produto ou e-mail já cadastrado |
| 422 | Saída maior que o estoque disponível |
| 503 | Banco de dados indisponível (MySQL desligado no XAMPP) |
| 500 | Erro inesperado (o detalhe aparece só no log do servidor) |

## 🔮 Próximos passos (Atividade 9)

- Integração com Agente de IA e automações N8N (ex.: alertas de reposição por e-mail/WhatsApp)
- Autenticação com token (JWT) para proteger as rotas
