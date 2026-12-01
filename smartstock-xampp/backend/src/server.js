// Ponto de entrada: sobe o servidor HTTP
require('dotenv').config({ quiet: true });
const app = require('./app');

const PORTA = process.env.PORT || 3000;

app.listen(PORTA, () => {
  console.log(`SmartStock rodando em http://localhost:${PORTA}`);
  console.log(`Documentação Swagger:  http://localhost:${PORTA}/api-docs`);
});
