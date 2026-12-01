// Conexão com o MySQL/MariaDB do XAMPP (pool de conexões reutilizáveis)
require('dotenv').config({ quiet: true });
const mysql = require('mysql2/promise');

// Fuso de Brasília (o Brasil não tem mais horário de verão)
const FUSO = process.env.DB_TIMEZONE || '-03:00';

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',     // no XAMPP o root vem sem senha
  database: process.env.DB_NAME || 'smartstock',
  charset: 'utf8mb4',
  timezone: FUSO,
  decimalNumbers: true,                         // DECIMAL (preço, somas) chega como número
  waitForConnections: true,
  connectionLimit: 10
};

const pool = mysql.createPool(config);

// Cada conexão nova usa o mesmo fuso para NOW(), CURDATE() e filtros por data
pool.pool.on('connection', (conexao) => {
  conexao.query(`SET time_zone = '${FUSO.replace(/'/g, '')}'`);
});

module.exports = pool;
module.exports.config = config;
