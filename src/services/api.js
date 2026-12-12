// Endereço base do nosso backend Java (Spring Boot rodando na porta 8080)
const BASE_URL = "http://localhost:8080/api";

// Mensagem padrão quando o navegador não consegue conectar ao backend (servidor desligado ou porta diferente)
const ERRO_CONEXAO_BACKEND =
  "Não foi possível conectar ao servidor backend (http://localhost:8080). Verifique se o Spring Boot e o MySQL estão em execução.";

// Helper para chamadas fetch com mensagem amigável em falha de rede
async function requisitarJson(url, opcoes = {}, mensagemFalhaPadrao = "") {
  let resposta;
  try {
    resposta = await fetch(url, opcoes);
  } catch {
    throw new Error(ERRO_CONEXAO_BACKEND);
  }

  const texto = await resposta.text();
  if (!resposta.ok) {
    throw new Error(texto || mensagemFalhaPadrao || "Erro na requisição.");
  }

  if (!texto) return null;
  return JSON.parse(texto);
}

// Busca todos os serviços cadastrados no banco de dados (GET /api/servicos)
export async function listarServicos() {
  const dados = await requisitarJson(
    `${BASE_URL}/servicos`,
    {},
    "Não foi possível carregar os serviços."
  );
  return Array.isArray(dados) ? dados : [];
}

// Cadastra um novo serviço no banco de dados (POST /api/servicos)
// Deve incluir usuariaId (ou emailUsuaria) junto com titulo, categoria, descricao, preco, regiao e bio
export async function cadastrarServico(dadosServico) {
  return requisitarJson(
    `${BASE_URL}/servicos`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dadosServico),
    },
    "Não foi possível cadastrar o serviço."
  );
}

// Faz login de uma usuária na tabela "usuarias" (POST /api/usuarias/login)
export async function loginUsuaria(credenciais) {
  return requisitarJson(
    `${BASE_URL}/usuarias/login`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credenciais),
    },
    "E-mail ou senha inválidos."
  );
}

// Cadastra uma nova usuária na tabela "usuarias" (POST /api/usuarias/cadastrar)
export async function cadastrarUsuaria(dadosUsuaria) {
  return requisitarJson(
    `${BASE_URL}/usuarias/cadastrar`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dadosUsuaria),
    },
    "Não foi possível concluir o cadastro."
  );
}