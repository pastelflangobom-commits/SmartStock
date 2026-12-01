-- =====================================================================
-- SmartStock - Modelo do banco de dados (MySQL / MariaDB do XAMPP)
-- Executar com:  npm run db:setup
-- ou colar no phpMyAdmin (aba SQL) e clicar em "Executar"
-- =====================================================================

CREATE DATABASE IF NOT EXISTS smartstock
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smartstock;

DROP TABLE IF EXISTS movimentacoes;
DROP TABLE IF EXISTS produtos;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS usuarios;

-- Usuários que acessam o sistema
CREATE TABLE usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  VARCHAR(100) NOT NULL,                    -- senha criptografada (bcrypt)
  criado_em   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Categorias de produtos (1 categoria -> N produtos)
CREATE TABLE categorias (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  nome  VARCHAR(60) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- Produtos do estoque
CREATE TABLE produtos (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  nome            VARCHAR(120)  NOT NULL,
  descricao       TEXT,
  categoria_id    INT           NOT NULL,
  quantidade      INT           NOT NULL DEFAULT 0,
  estoque_minimo  INT           NOT NULL DEFAULT 0,
  preco           DECIMAL(12,2) NOT NULL,
  ativo           TINYINT(1)    NOT NULL DEFAULT 1,    -- exclusão lógica: preserva o histórico
  data_cadastro   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_produto_categoria FOREIGN KEY (categoria_id) REFERENCES categorias(id),
  CONSTRAINT ck_quantidade CHECK (quantidade >= 0),       -- RF07: nunca negativo
  CONSTRAINT ck_minimo     CHECK (estoque_minimo >= 0),
  CONSTRAINT ck_preco      CHECK (preco > 0)
) ENGINE=InnoDB;

-- Movimentações de estoque (1 produto -> N movimentações)
CREATE TABLE movimentacoes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  produto_id  INT          NOT NULL,
  usuario_id  INT          NULL,
  tipo        ENUM('ENTRADA', 'SAIDA') NOT NULL,
  quantidade  INT          NOT NULL,
  data        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  observacao  VARCHAR(255),
  CONSTRAINT fk_mov_produto FOREIGN KEY (produto_id) REFERENCES produtos(id),
  CONSTRAINT fk_mov_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
  CONSTRAINT ck_mov_quantidade CHECK (quantidade > 0),
  INDEX idx_mov_data (data),
  INDEX idx_mov_produto (produto_id)
) ENGINE=InnoDB;
