-- =====================================================================
-- SmartStock - Dados iniciais (os mesmos do protótipo da Atividade 7)
-- Usuário de teste:  lazaro@empresa.com  /  senha: smartstock123
-- =====================================================================
USE smartstock;

INSERT INTO usuarios (nome, email, senha_hash) VALUES
  ('Lazaro Rezende', 'lazaro@empresa.com', '$2b$10$jlfxRRAvsHdTv2jspa2qVevjvW.szTkGORhDi8vyP7kgzvQ.LWEDm');

INSERT INTO categorias (nome) VALUES
  ('Ferragens'), ('EPI'), ('Lubrificantes'), ('Elétrica'), ('Peças');

INSERT INTO produtos (nome, descricao, categoria_id, quantidade, estoque_minimo, preco) VALUES
  ('Parafuso M8',           'Parafuso sextavado M8 em aço zincado',      (SELECT id FROM categorias WHERE nome = 'Ferragens'),     450, 100,   0.35),
  ('Luva de proteção',      'Luva de segurança em nitrílica, tamanho G', (SELECT id FROM categorias WHERE nome = 'EPI'),            18,  30,  12.90),
  ('Óleo hidráulico 20L',   'Óleo hidráulico ISO VG 68, balde de 20 L',  (SELECT id FROM categorias WHERE nome = 'Lubrificantes'),  12,  10, 289.00),
  ('Fita isolante',         'Fita isolante preta 19 mm x 20 m',          (SELECT id FROM categorias WHERE nome = 'Elétrica'),        5,  20,   6.50),
  ('Capacete de segurança', 'Capacete classe B com jugular',             (SELECT id FROM categorias WHERE nome = 'EPI'),            42,  15,  39.90),
  ('Filtro de ar',          'Filtro de ar para compressor',              (SELECT id FROM categorias WHERE nome = 'Peças'),           8,  10,  74.00);

-- Histórico distribuído nos últimos dias (alimenta o gráfico do Dashboard)
-- Os IDs dos produtos seguem a ordem do INSERT acima (1 = Parafuso M8 ... 6 = Filtro de ar)
INSERT INTO movimentacoes (produto_id, usuario_id, tipo, quantidade, data, observacao) VALUES
  (3, 1, 'SAIDA',     3, NOW() - INTERVAL 147 HOUR, 'Manutenção da prensa 2'),
  (1, 1, 'ENTRADA', 150, NOW() - INTERVAL 125 HOUR, 'NF 10233'),
  (6, 1, 'SAIDA',     4, NOW() - INTERVAL 98 HOUR,  NULL),
  (5, 1, 'ENTRADA',  30, NOW() - INTERVAL 78 HOUR,  'Compra trimestral de EPI'),
  (2, 1, 'SAIDA',    20, NOW() - INTERVAL 52 HOUR,  'Equipe de montagem'),
  (4, 1, 'SAIDA',    15, NOW() - INTERVAL 25 HOUR,  NULL),
  (1, 1, 'ENTRADA', 200, NOW() - INTERVAL 3 HOUR,   'NF 10251'),
  (2, 1, 'SAIDA',    12, NOW() - INTERVAL 1 HOUR,   'Equipe de manutenção');
