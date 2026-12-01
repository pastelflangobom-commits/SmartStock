// Camada de comunicação com a API REST (todas as telas usam esta função)

// Se o front for aberto pelo próprio servidor (http://localhost:3000) usa o mesmo endereço.
// Se for aberto direto do arquivo ou pelo Live Server (porta 5500), aponta para a API local.
const API_URL = (location.protocol === 'file:' || location.port === '5500')
  ? 'http://localhost:3000/api'
  : '/api';

async function api(caminho, { metodo = 'GET', corpo } = {}) {
  let resposta;
  try {
    resposta = await fetch(API_URL + caminho, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : {},
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o servidor está rodando.');
  }

  if (resposta.status === 204) return null;
  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    // Junta a mensagem principal com os detalhes de validação, se houver
    const detalhes = dados.detalhes ? ': ' + dados.detalhes.join('; ') : '';
    throw new Error((dados.erro || `Erro ${resposta.status}`) + detalhes);
  }
  return dados;
}

// Monta "?a=1&b=2" ignorando filtros vazios
function querystring(parametros) {
  const busca = new URLSearchParams();
  Object.entries(parametros).forEach(([chave, valor]) => {
    if (valor !== '' && valor !== null && valor !== undefined) busca.append(chave, valor);
  });
  const texto = busca.toString();
  return texto ? '?' + texto : '';
}
