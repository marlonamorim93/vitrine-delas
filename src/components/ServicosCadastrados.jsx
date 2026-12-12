import { useEffect, useMemo, useState } from "react"; // Hooks do React para carregar dados e controlar formulários/estados
import { cadastrarServico, listarServicos } from "../services/api"; // Funções que falam com o backend Java

const CHAVE_FORMULARIO_SERVICO = "vitrine_delas_form_servico_aberto";

function obterFormularioSalvo() {
  try {
    return sessionStorage.getItem(CHAVE_FORMULARIO_SERVICO) === "true";
  } catch {
    return false;
  }
}

// Categorias alinhadas à esteira da página inicial, em ordem alfabética
const CATEGORIAS = [
  "Assistência Técnica",
  "Aulas e Reforço",
  "Beleza e Bem-estar",
  "Consultoria e Jurídico",
  "Cuidados e Acompanhamento",
  "Design e Criação",
  "Eventos e Festas",
  "Pet",
  "Reformas e Reparos",
  "Saúde e Treino",
  "Serviços Domésticos",
  "Tecnologia e TI",
].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));

// Relação obrigatória entre cada serviço sugerido e sua categoria correspondente
const SERVICOS_COM_CATEGORIA = [
  { titulo: "Acompanhamento de idosos", categoria: "Cuidados e Acompanhamento" },
  { titulo: "Alongamento de unhas", categoria: "Beleza e Bem-estar" },
  { titulo: "Aulas de idiomas", categoria: "Aulas e Reforço" },
  { titulo: "Aulas particulares", categoria: "Aulas e Reforço" },
  { titulo: "Corte e escova", categoria: "Beleza e Bem-estar" },
  { titulo: "Criação de sites e landing pages", categoria: "Tecnologia e TI" },
  { titulo: "Decoração de festas", categoria: "Eventos e Festas" },
  { titulo: "Design de sobrancelhas", categoria: "Beleza e Bem-estar" },
  { titulo: "Design gráfico e identidade visual", categoria: "Design e Criação" },
  { titulo: "Limpeza residencial", categoria: "Serviços Domésticos" },
  { titulo: "Manicure e pedicure", categoria: "Beleza e Bem-estar" },
  { titulo: "Maquiagem social", categoria: "Beleza e Bem-estar" },
  { titulo: "Massagem relaxante", categoria: "Beleza e Bem-estar" },
  { titulo: "Médica veterinária", categoria: "Pet" },
  { titulo: "Organização de eventos", categoria: "Eventos e Festas" },
  { titulo: "Passadoria de roupas", categoria: "Serviços Domésticos" },
  { titulo: "Pequenos reparos e reformas", categoria: "Reformas e Reparos" },
  { titulo: "Reforço escolar", categoria: "Aulas e Reforço" },
  { titulo: "Suporte técnico e TI", categoria: "Assistência Técnica" },
  { titulo: "Tatuadora", categoria: "Beleza e Bem-estar" },
  { titulo: "Treino funcional", categoria: "Saúde e Treino" },
].sort((a, b) =>
  a.titulo.localeCompare(b.titulo, "pt-BR", { sensitivity: "base" })
);

// Lista completa de todos os 26 estados + Distrito Federal (UF) do Brasil
const ESTADOS_BRASIL = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));

// Base local de apoio com todos os estados + cidades/bairros principais para complementar os dados do banco
const REGIOES_BASE = [
  { estado: "AC", cidade: "Rio Branco", bairro: "Bosque" },
  { estado: "AC", cidade: "Cruzeiro do Sul", bairro: "Centro" },
  { estado: "AL", cidade: "Maceió", bairro: "Pajuçara" },
  { estado: "AL", cidade: "Arapiraca", bairro: "Centro" },
  { estado: "AP", cidade: "Macapá", bairro: "Santa Rita" },
  { estado: "AP", cidade: "Santana", bairro: "Comercial" },
  { estado: "AM", cidade: "Manaus", bairro: "Adrianópolis" },
  { estado: "AM", cidade: "Parintins", bairro: "Centro" },
  { estado: "BA", cidade: "Salvador", bairro: "Barra" },
  { estado: "BA", cidade: "Feira de Santana", bairro: "Kalilândia" },
  { estado: "CE", cidade: "Fortaleza", bairro: "Aldeota" },
  { estado: "CE", cidade: "Juazeiro do Norte", bairro: "Centro" },
  { estado: "DF", cidade: "Brasília", bairro: "Asa Sul" },
  { estado: "DF", cidade: "Taguatinga", bairro: "Centro" },
  { estado: "ES", cidade: "Vitória", bairro: "Jardim da Penha" },
  { estado: "ES", cidade: "Vila Velha", bairro: "Praia da Costa" },
  { estado: "GO", cidade: "Goiânia", bairro: "Setor Bueno" },
  { estado: "GO", cidade: "Anápolis", bairro: "Jundiaí" },
  { estado: "MA", cidade: "São Luís", bairro: "Renascença" },
  { estado: "MA", cidade: "Imperatriz", bairro: "Centro" },
  { estado: "MT", cidade: "Cuiabá", bairro: "Goiabeiras" },
  { estado: "MT", cidade: "Rondonópolis", bairro: "Vila Aurora" },
  { estado: "MS", cidade: "Campo Grande", bairro: "Santa Fé" },
  { estado: "MS", cidade: "Dourados", bairro: "Centro" },
  { estado: "MG", cidade: "Belo Horizonte", bairro: "Savassi" },
  { estado: "MG", cidade: "Uberlândia", bairro: "Santa Mônica" },
  { estado: "PA", cidade: "Belém", bairro: "Nazaré" },
  { estado: "PA", cidade: "Santarém", bairro: "Santa Clara" },
  { estado: "PB", cidade: "João Pessoa", bairro: "Manaíra" },
  { estado: "PB", cidade: "Campina Grande", bairro: "Catolé" },
  { estado: "PR", cidade: "Curitiba", bairro: "Batel" },
  { estado: "PR", cidade: "Londrina", bairro: "Gleba Palhano" },
  { estado: "PE", cidade: "Recife", bairro: "Boa Viagem" },
  { estado: "PE", cidade: "Caruaru", bairro: "Maurício de Nassau" },
  { estado: "PI", cidade: "Teresina", bairro: "Jóquei" },
  { estado: "PI", cidade: "Parnaíba", bairro: "Centro" },
  { estado: "RJ", cidade: "Rio de Janeiro", bairro: "Copacabana" },
  { estado: "RJ", cidade: "Rio de Janeiro", bairro: "Botafogo" },
  { estado: "RJ", cidade: "Niterói", bairro: "Icaraí" },
  { estado: "RN", cidade: "Natal", bairro: "Petrópolis" },
  { estado: "RN", cidade: "Mossoró", bairro: "Centro" },
  { estado: "RS", cidade: "Porto Alegre", bairro: "Moinhos de Vento" },
  { estado: "RS", cidade: "Caxias do Sul", bairro: "Centro" },
  { estado: "RO", cidade: "Porto Velho", bairro: "Caiari" },
  { estado: "RO", cidade: "Ji-Paraná", bairro: "Centro" },
  { estado: "RR", cidade: "Boa Vista", bairro: "Caçari" },
  { estado: "RR", cidade: "Rorainópolis", bairro: "Centro" },
  { estado: "SC", cidade: "Florianópolis", bairro: "Trindade" },
  { estado: "SC", cidade: "Joinville", bairro: "Atiradores" },
  { estado: "SP", cidade: "São Paulo", bairro: "Grajaú" },
  { estado: "SP", cidade: "São Paulo", bairro: "Guaianases" },
  { estado: "SP", cidade: "São Paulo", bairro: "Glicério" },
  { estado: "SP", cidade: "São Paulo", bairro: "Granja Julieta" },
  { estado: "SP", cidade: "São Paulo", bairro: "Interlagos" },
  { estado: "SP", cidade: "São Paulo", bairro: "Moema" },
  { estado: "SP", cidade: "São Paulo", bairro: "Pinheiros" },
  { estado: "SP", cidade: "São Paulo", bairro: "Santana" },
  { estado: "SP", cidade: "São Paulo", bairro: "Santo Amaro" },
  { estado: "SP", cidade: "São Paulo", bairro: "Saúde" },
  { estado: "SP", cidade: "São Paulo", bairro: "Tatuapé" },
  { estado: "SP", cidade: "Santos", bairro: "Gonzaga" },
  { estado: "SP", cidade: "Santos", bairro: "Guarujá (Vicente de Carvalho)" },
  { estado: "SP", cidade: "Sorocaba", bairro: "Campolim" },
  { estado: "SP", cidade: "São Bernardo do Campo", bairro: "Centro" },
  { estado: "SP", cidade: "São Caetano do Sul", bairro: "Barcelona" },
  { estado: "SP", cidade: "São José dos Campos", bairro: "Jardim Aquarius" },
  { estado: "SE", cidade: "Aracaju", bairro: "Jardins" },
  { estado: "SE", cidade: "Nossa Senhora do Socorro", bairro: "Marcos Freire" },
  { estado: "TO", cidade: "Palmas", bairro: "Plano Diretor Sul" },
  { estado: "TO", cidade: "Araguaína", bairro: "Centro" },
];

// Normaliza texto removendo acentos, espaços extras e deixando minúsculo para busca sem acentuação
function normalizarTexto(valor = "") {
  return String(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Filtra opções que começam com o prefixo digitado (se vazio, retorna todas em ordem alfabética)
function filtrarPorInicio(lista, prefixo) {
  const ordenadas = Array.from(new Set(lista.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "pt-BR", { sensitivity: "base" })
  );
  const termo = normalizarTexto(prefixo);
  if (!termo) return ordenadas;
  return ordenadas.filter((item) => normalizarTexto(item).startsWith(termo));
}

// Helpers para ler dados tanto do novo modelo relacional (servico.profissional / usuaria) quanto de formatos antigos
function obterRegiaoBrutaServico(servico) {
  return servico?.profissional?.regiao || servico?.regiao || "";
}

function obterNomeProfissional(servico) {
  return (
    servico?.profissional?.usuaria?.nome ||
    servico?.profissionalNome ||
    ""
  );
}

function obterContatoProfissional(servico) {
  return (
    servico?.profissional?.usuaria?.telefone ||
    servico?.profissional?.usuaria?.email ||
    servico?.contato ||
    ""
  );
}

// Extrai { estado, cidade, bairro } de um objeto serviço vindo do backend
function extrairLocalizacaoServico(servico) {
  let estado = (servico.estado || servico.uf || "").trim();
  let cidade = (servico.cidade || "").trim();
  let bairro = (servico.bairro || "").trim();

  const regiaoBruta = obterRegiaoBrutaServico(servico);

  if (!bairro && !cidade && regiaoBruta) {
    const partes = String(regiaoBruta)
      .split(/[-–,/]/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (partes.length >= 2) {
      bairro = partes[0];
      cidade = cidade || partes[1];
    } else if (partes.length === 1) {
      bairro = partes[0];
    }
  }

  return { estado, cidade, bairro };
}

// Converte o texto digitado em preço (ex.: "2", "250", "350", "2,50" ou "1.250,50") para Number
function converterPrecoParaNumero(valorTexto) {
  const limpo = String(valorTexto || "")
    .replace(/R\$/gi, "")
    .replace(/\s+/g, "")
    .trim();

  if (!limpo) return null;

  let normalizado = limpo;
  if (limpo.includes(",")) {
    normalizado = limpo.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+\.\d{1,2}$/.test(limpo)) {
    normalizado = limpo;
  } else {
    normalizado = limpo.replace(/\./g, "");
  }

  const numero = Number(normalizado);
  return Number.isNaN(numero) || numero < 0 ? null : numero;
}

// Formata sempre com vírgula e 2 casas decimais ao sair do campo (ex.: "2" -> "2,00", "350" -> "350,00")
function formatarPrecoComDuasCasas(valorTexto) {
  const numero = converterPrecoParaNumero(valorTexto);
  if (numero === null) return "";

  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Tela de serviços cadastrados: exibe os serviços já cadastrados por profissionais e permite abrir o cadastro quando necessário
export default function ServicosCadastrados({
  usuariaLogada, // Dados da usuária logada (ou null se ainda não fez login)
  onExigirLogin, // Redireciona automaticamente para a tela de login quando não há usuária logada
  onVoltarInicial, // Volta para a página inicial
}) {
  const [servicos, setServicos] = useState([]); // Lista de serviços salvos no banco MySQL
  const [carregando, setCarregando] = useState(true); // Indica se ainda está buscando os serviços
  const [erro, setErro] = useState(""); // Mensagem caso ocorra algum erro
  const [mostrarFormulario, setMostrarFormulario] = useState(() =>
    obterFormularioSalvo()
  ); // Mantém o estado do formulário persistido ao atualizar (F5)

  useEffect(() => {
    try {
      sessionStorage.setItem(
        CHAVE_FORMULARIO_SERVICO,
        String(mostrarFormulario)
      );
    } catch {
      // Ignora caso o sessionStorage esteja indisponível
    }
  }, [mostrarFormulario]);

  // Campos para cadastrar um novo serviço quando já estiver logada
  const [titulo, setTitulo] = useState("");
  const [sugestoesAberta, setSugestoesAberta] = useState(false);
  const [categoria, setCategoria] = useState(CATEGORIAS[0]);
  const [estado, setEstado] = useState("");
  const [cidade, setCidade] = useState("");
  const [bairro, setBairro] = useState("");
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  const [contato, setContato] = useState("");
  const [salvando, setSalvando] = useState(false); // Evita duplo envio ao salvar serviço

  // Guarda de acesso: se não estiver logada, redireciona imediatamente para a página de login
  useEffect(() => {
    if (!usuariaLogada) {
      onExigirLogin();
    }
  }, [usuariaLogada, onExigirLogin]);

  // Função para buscar os serviços cadastrados no backend via GET /api/servicos
  async function carregarServicos() {
    try {
      setCarregando(true);
      setErro("");
      const dados = await listarServicos();
      setServicos(Array.isArray(dados) ? dados : []);
    } catch (err) {
      setErro(err.message || "Erro ao buscar serviços cadastrados.");
    } finally {
      setCarregando(false);
    }
  }

  // Só carrega os serviços se houver usuária logada e preenche o contato padrão dela
  useEffect(() => {
    if (usuariaLogada) {
      setContato((atual) => atual || usuariaLogada.telefone || "");
      carregarServicos();
    }
  }, [usuariaLogada]);

  // Consolida localizações vindas do banco MySQL junto com a base local de apoio
  const todasLocalizacoes = useMemo(() => {
    const doBanco = servicos
      .map(extrairLocalizacaoServico)
      .filter((loc) => loc.estado || loc.cidade || loc.bairro);

    return [...doBanco, ...REGIOES_BASE];
  }, [servicos]);

  // Sugestões de Estado com todos os estados do Brasil + qualquer UF vinda do banco, filtradas por início
  const sugestoesEstado = useMemo(() => {
    const estadosDoBanco = todasLocalizacoes.map((loc) => loc.estado);
    return filtrarPorInicio([...ESTADOS_BRASIL, ...estadosDoBanco], estado);
  }, [todasLocalizacoes, estado]);

  // Sugestões de Cidade dentro do Estado selecionado (se houver estado) e iniciando com o digitado
  const sugestoesCidade = useMemo(() => {
    const estadoNorm = normalizarTexto(estado);
    const cidadesDoEstado = todasLocalizacoes
      .filter((loc) => !estadoNorm || normalizarTexto(loc.estado) === estadoNorm)
      .map((loc) => loc.cidade);

    return filtrarPorInicio(cidadesDoEstado, cidade);
  }, [todasLocalizacoes, estado, cidade]);

  // Sugestões de Bairro dentro da Cidade e Estado informados e iniciando com o digitado
  const sugestoesBairro = useMemo(() => {
    const estadoNorm = normalizarTexto(estado);
    const cidadeNorm = normalizarTexto(cidade);

    const bairrosDaRegiao = todasLocalizacoes
      .filter((loc) => {
        const bateEstado =
          !estadoNorm || normalizarTexto(loc.estado) === estadoNorm;
        const bateCidade =
          !cidadeNorm || normalizarTexto(loc.cidade) === cidadeNorm;
        return bateEstado && bateCidade;
      })
      .map((loc) => loc.bairro);

    return filtrarPorInicio(bairrosDaRegiao, bairro);
  }, [todasLocalizacoes, estado, cidade, bairro]);

  // Filtra as categorias permitidas de acordo com o título do serviço digitado/selecionado (sem acentos)
  const categoriasDisponiveis = useMemo(() => {
    const tituloNorm = normalizarTexto(titulo);
    if (!tituloNorm) return CATEGORIAS;

    const servicoExato = SERVICOS_COM_CATEGORIA.find(
      (item) => normalizarTexto(item.titulo) === tituloNorm
    );
    if (servicoExato) {
      return [servicoExato.categoria];
    }

    const compativeis = SERVICOS_COM_CATEGORIA.filter((item) =>
      normalizarTexto(item.titulo).includes(tituloNorm)
    ).map((item) => item.categoria);

    if (compativeis.length > 0) {
      return Array.from(new Set(compativeis)).sort((a, b) =>
        a.localeCompare(b, "pt-BR", { sensitivity: "base" })
      );
    }

    return CATEGORIAS;
  }, [titulo]);

  useEffect(() => {
    if (!categoriasDisponiveis.includes(categoria)) {
      setCategoria(categoriasDisponiveis[0]);
    }
  }, [categoriasDisponiveis, categoria]);

  const sugestoesFiltradas = useMemo(() => {
    const termo = normalizarTexto(titulo);
    const itens = !termo
      ? SERVICOS_COM_CATEGORIA
      : SERVICOS_COM_CATEGORIA.filter((item) =>
          normalizarTexto(item.titulo).includes(termo)
        );

    return [...itens].sort((a, b) =>
      a.titulo.localeCompare(b.titulo, "pt-BR", { sensitivity: "base" })
    );
  }, [titulo]);

  if (!usuariaLogada) {
    return null;
  }

  function selecionarSugestaoServico(item) {
    setTitulo(item.titulo);
    setCategoria(item.categoria);
    setSugestoesAberta(false);
  }

  function aoAlterarEstado(valor) {
    setEstado(valor);
    setCidade("");
    setBairro("");
  }

  function aoAlterarCidade(valor) {
    setCidade(valor);
    setBairro("");
  }

  // Envia novo serviço para o backend via POST /api/servicos enviando usuariaId/emailUsuaria
  async function handleCadastrarServico(evento) {
    evento.preventDefault();
    setErro("");
    setSalvando(true);

    const precoNumerico = converterPrecoParaNumero(preco);

    const regiaoFormatada = [
      bairro.trim(),
      cidade.trim() && estado.trim()
        ? `${cidade.trim()}/${estado.trim()}`
        : cidade.trim() || estado.trim(),
    ]
      .filter(Boolean)
      .join(" - ");

    try {
      await cadastrarServico({
        usuariaId: usuariaLogada.id ?? null,
        emailUsuaria: usuariaLogada.email ?? "",
        titulo,
        categoria,
        descricao,
        preco: precoNumerico,
        regiao: regiaoFormatada || usuariaLogada.regiao || "",
        bio: descricao,
      });

      setTitulo("");
      setSugestoesAberta(false);
      setCategoria(CATEGORIAS[0]);
      setEstado("");
      setCidade("");
      setBairro("");
      setDescricao("");
      setPreco("");
      setContato(usuariaLogada.telefone || "");
      setMostrarFormulario(false);
      await carregarServicos();
    } catch (err) {
      setErro(err.message || "Não foi possível salvar o serviço.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section style={{ maxWidth: "960px", margin: "0 auto", padding: "24px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <button
          type="button"
          onClick={onVoltarInicial}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            color: "inherit",
            font: "inherit",
            cursor: "pointer",
          }}
        >
          ← Página inicial
        </button>

        <button
          type="button"
          onClick={() => setMostrarFormulario((aberto) => !aberto)}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            color: "inherit",
            font: "inherit",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          {mostrarFormulario ? "Fechar cadastro" : "+ Cadastrar novo serviço"}
        </button>
      </div>

      <h1 style={{ margin: "0 0 6px", fontSize: "1.7rem" }}>Serviços Cadastrados</h1>
      <p style={{ margin: "0 0 24px", opacity: 0.85 }}>
        Logada como <strong>{usuariaLogada.nome || usuariaLogada.email}</strong>.
        Confira os serviços cadastrados por profissionais na plataforma.
      </p>

      {mostrarFormulario && (
        <form
          onSubmit={handleCadastrarServico}
          style={{
            border: "1px solid #ddd",
            borderRadius: "10px",
            padding: "16px",
            marginBottom: "28px",
            display: "grid",
            gap: "12px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Cadastrar novo serviço</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
            }}
          >
            <div style={{ position: "relative" }}>
              <label style={{ display: "block", marginBottom: "4px" }}>Título do serviço</label>
              <input
                type="text"
                autoComplete="off"
                required
                value={titulo}
                onFocus={() => setSugestoesAberta(true)}
                onBlur={() => setTimeout(() => setSugestoesAberta(false), 150)}
                onChange={(e) => {
                  setTitulo(e.target.value);
                  setSugestoesAberta(true);
                }}
                placeholder="Ex.: Médica veterinária ou veterinaria"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
              {sugestoesAberta && sugestoesFiltradas.length > 0 && (
                <ul
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    zIndex: 20,
                    margin: "4px 0 0",
                    padding: 0,
                    listStyle: "none",
                    background: "#fff",
                    border: "1px solid #ccc",
                    borderRadius: "8px",
                    maxHeight: "200px",
                    overflowY: "auto",
                    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
                  }}
                >
                  {sugestoesFiltradas.map((item) => (
                    <li key={item.titulo}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selecionarSugestaoServico(item);
                        }}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          padding: "9px 12px",
                          background: "transparent",
                          border: "none",
                          borderBottom: "1px solid #f0f0f0",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "8px",
                          color: "#222",
                          font: "inherit",
                          fontSize: "0.92rem",
                        }}
                      >
                        <span>{item.titulo}</span>
                        <span style={{ fontSize: "0.78rem", opacity: 0.65 }}>
                          {item.categoria}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Categoria</label>
              <select
                required
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                disabled={categoriasDisponiveis.length === 1}
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              >
                {categoriasDisponiveis.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Valor (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                onBlur={() => setPreco((atual) => formatarPrecoComDuasCasas(atual))}
                placeholder="Ex.: 350,00"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Contato</label>
              <input
                type="text"
                required
                value={contato}
                onChange={(e) => setContato(e.target.value)}
                placeholder="Ex.: 11999998888"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Estado (UF)</label>
              <input
                type="text"
                list="opcoes-estado-servico"
                required
                value={estado}
                onChange={(e) => aoAlterarEstado(e.target.value)}
                placeholder="Ex.: SP"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
              <datalist id="opcoes-estado-servico">
                {sugestoesEstado.map((uf) => (
                  <option key={uf} value={uf} />
                ))}
              </datalist>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Cidade</label>
              <input
                type="text"
                list="opcoes-cidade-servico"
                required
                value={cidade}
                onChange={(e) => aoAlterarCidade(e.target.value)}
                placeholder="Ex.: São Paulo"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
              <datalist id="opcoes-cidade-servico">
                {sugestoesCidade.map((cid) => (
                  <option key={cid} value={cid} />
                ))}
              </datalist>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Bairro</label>
              <input
                type="text"
                list="opcoes-bairro-servico"
                required
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                placeholder="Ex.: Grajaú"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
              <datalist id="opcoes-bairro-servico">
                {sugestoesBairro.map((br) => (
                  <option key={br} value={br} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "4px" }}>Descrição</label>
            <textarea
              rows="3"
              required
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva o serviço oferecido..."
              style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
            />
          </div>

          {erro && <p style={{ color: "crimson", margin: 0 }}>{erro}</p>}

          <button
            type="submit"
            disabled={salvando}
            style={{ padding: "12px", fontWeight: "bold", cursor: "pointer", width: "fit-content" }}
          >
            {salvando ? "Salvando..." : "Salvar serviço"}
          </button>
        </form>
      )}

      {!mostrarFormulario && (
        <>
          <h2 style={{ margin: "0 0 6px", fontSize: "1.3rem" }}>
            Vitrine de Profissionais Cadastradas
          </h2>
          <p style={{ margin: "0 0 16px", opacity: 0.85 }}>
            Conheça as profissionais cadastradas no Vitrine Delas.
          </p>

          {erro && <p style={{ color: "crimson" }}>{erro}</p>}

          {carregando && <p>Carregando serviços...</p>}

          {!carregando && servicos.length === 0 && (
            <p>Nenhum serviço cadastrado até o momento.</p>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: "16px",
            }}
          >
            {servicos.map((servico, index) => {
              const nomeProf = obterNomeProfissional(servico);
              const regiaoProf = obterRegiaoBrutaServico(servico);
              const contatoProf = obterContatoProfissional(servico);

              return (
                <article
                  key={servico.id ?? index}
                  style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "16px" }}
                >
                  <h3 style={{ margin: "0 0 8px", fontSize: "1.15rem" }}>{servico.titulo}</h3>
                  {servico.categoria && (
                    <p style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>
                      <strong>Categoria:</strong> {servico.categoria}
                    </p>
                  )}
                  {servico.descricao && (
                    <p style={{ margin: "0 0 10px", fontSize: "0.95rem" }}>{servico.descricao}</p>
                  )}
                  {servico.preco != null && (
                    <p style={{ margin: "0 0 6px", fontWeight: "bold" }}>
                      R${" "}
                      {Number(servico.preco).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  )}
                  {(nomeProf || regiaoProf) && (
                    <p style={{ margin: "6px 0 0", fontSize: "0.85rem", opacity: 0.85 }}>
                      {nomeProf && `Profissional: ${nomeProf}`}
                      {nomeProf && regiaoProf && " • "}
                      {regiaoProf && `Região: ${regiaoProf}`}
                    </p>
                  )}
                  {contatoProf && (
                    <p style={{ margin: "6px 0 0", fontSize: "0.85rem", opacity: 0.85 }}>
                      Contato: {contatoProf}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}