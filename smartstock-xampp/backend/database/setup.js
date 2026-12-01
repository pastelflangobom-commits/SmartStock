// Cria o banco "smartstock", as tabelas e insere os dados iniciais.
// Uso: npm run db:setup   (apaga e recria as tabelas!)
// Antes: abra o XAMPP Control Panel e clique em "Start" no MySQL.
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { config } = require('../src/config/db');

async function executar() {
  const nomeBanco = config.database;
  // Troca o nome "smartstock" dos arquivos SQL pelo nome definido no .env
  const ler = (arquivo) => fs.readFileSync(path.join(__dirname, arquivo), 'utf8')
    .replace('CREATE DATABASE IF NOT EXISTS smartstock', `CREATE DATABASE IF NOT EXISTS \`${nomeBanco}\``)
    .replace('USE smartstock;', `USE \`${nomeBanco}\`;`);

  let conexao;
  try {
    // Conecta sem escolher banco, porque ele talvez ainda não exista
    conexao = await mysql.createConnection({
      host: config.host, port: config.port, user: config.user, password: config.password,
      charset: 'utf8mb4', multipleStatements: true
    });
    await conexao.query(ler('schema.sql'));
    console.log(`✔ Banco "${nomeBanco}" e tabelas criados`);
    await conexao.query(ler('seed.sql'));
    console.log('✔ Dados iniciais inseridos');
    console.log('  Login de teste: lazaro@empresa.com / smartstock123');
  } catch (erro) {
    console.error('✖ Erro ao preparar o banco:', erro.message);
    if (erro.code === 'ECONNREFUSED') console.error('  O MySQL está ligado no XAMPP Control Panel?');
    process.exitCode = 1;
  } finally {
    if (conexao) await conexao.end();
    process.exit();
  }
}

executar();
