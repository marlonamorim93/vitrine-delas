import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  PartyPopper,
  Laptop,
  Scissors,
  Home,
  Wrench,
  Palette,
  Heart,
  Scale,
  Hammer,
  Handshake,
  PawPrint,
  Search,
  Menu,
  X,
} from "lucide-react";
import "./index.css";
import AcessoProfissional from "./components/AcessoProfissional";
import ServicosCadastrados from "./components/ServicosCadastrados";
import VitrineProfissionais from "./components/VitrineProfissionais";

// URL base da API Java/Spring Boot na porta 8080
const API_URL = "http://localhost:8080/api/servicos";

// Chave usada no localStorage para manter a sessão ativa ao atualizar a página (F5)
const CHAVE_SESSAO_USUARIA = "vitrine_delas_usuaria_logada";

// Chaves usadas no sessionStorage para manter tela e modo de acesso ativos ao apertar F5
const CHAVE_TELA_ATUAL = "vitrine_delas_tela_atual";
const CHAVE_MODO_ACESSO = "vitrine_delas_modo_acesso";

// Telas válidas da aplicação
const TELAS_VALIDAS = [
  "inicial",
  "acesso",
  "cadastro-pendente",
  "servicos",
  "vitrine-profissionais",
  "como-funciona",
  "seguranca",
];

// Categorias exibidas na esteira horizontal superior da página inicial
const CATEGORIAS = [
  { nome: "Aulas e Reforço", Icone: BookOpen },
  { nome: "Eventos e Festas", Icone: PartyPopper },
  { nome: "Tecnologia e TI", Icone: Laptop },
  { nome: "Beleza e Bem-estar", Icone: Scissors },
  { nome: "Pet", Icone: PawPrint },
  { nome: "Serviços Domésticos", Icone: Home },
  { nome: "Assistência Técnica", Icone: Wrench },
  { nome: "Design e Criação", Icone: Palette },
  { nome: "Saúde e Treino", Icone: Heart },
  { nome: "Consultoria e Jurídico", Icone: Scale },
  { nome: "Reformas e Reparos", Icone: Hammer },
  { nome: "Cuidados e Acompanhamento", Icone: Handshake },
];

// Mesmos nomes de serviços sugeridos/cadastrados na área de cadastro das profissionais, em ordem alfabética
const SUGESTOES_SERVICOS = [
  "Acompanhamento de idosos",
  "Alongamento de unhas",
  "Aulas de idiomas",
  "Aulas particulares",
  "Corte e escova",
  "Criação de sites e landing pages",
  "Decoração de festas",
  "Design de sobrancelhas",
  "Design gráfico e identidade visual",
  "Limpeza residencial",
  "Manicure e pedicure",
  "Maquiagem social",
  "Massagem relaxante",
  "Médica veterinária",
  "Organização de eventos",
  "Passadoria de roupas",
  "Pequenos reparos e reformas",
  "Reforço escolar",
  "Suporte técnico e TI",
  "Tatuadora",
  "Treino funcional",
].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));

// Cidades por estado (mínimo de 2 cidades em cada UF do Brasil)
const CIDADES_POR_ESTADO = {
  AC: ["Rio Branco", "Cruzeiro do Sul", "Sena Madureira"],
  AL: ["Maceió", "Arapiraca", "Palmeira dos Índios"],
  AP: ["Macapá", "Santana", "Laranjal do Jari"],
  AM: ["Manaus", "Parintins", "Itacoatiara"],
  BA: ["Salvador", "Feira de Santana", "Vitória da Conquista"],
  CE: ["Fortaleza", "Caucaia", "Juazeiro do Norte"],
  DF: ["Brasília", "Taguatinga", "Ceilândia"],
  ES: ["Vitória", "Vila Velha", "Serra"],
  GO: ["Goiânia", "Aparecida de Goiânia", "Anápolis"],
  MA: ["São Luís", "Imperatriz", "Timon"],
  MT: ["Cuiabá", "Várzea Grande", "Rondonópolis"],
  MS: ["Campo Grande", "Dourados", "Três Lagoas"],
  MG: ["Belo Horizonte", "Uberlândia", "Contagem"],
  PA: ["Belém", "Ananindeua", "Santarém"],
  PB: ["João Pessoa", "Campina Grande", "Santa Rita"],
  PR: ["Curitiba", "Londrina", "Maringá"],
  PE: ["Recife", "Jaboatão dos Guararapes", "Olinda"],
  PI: ["Teresina", "Parnaíba", "Picos"],
  RJ: ["Rio de Janeiro", "São Gonçalo", "Niterói"],
  RN: ["Natal", "Mossoró", "Parnamirim"],
  RS: ["Porto Alegre", "Caxias do Sul", "Canoas"],
  RO: ["Porto Velho", "Ji-Paraná", "Ariquemes"],
  RR: ["Boa Vista", "Rorainópolis", "Caracaraí"],
  SC: ["Florianópolis", "Joinville", "Blumenau"],
  SP: ["São Paulo", "Guarulhos", "Campinas", "Santo André"],
  SE: ["Aracaju", "Nossa Senhora do Socorro", "Lagarto"],
  TO: ["Palmas", "Araguaína", "Gurupi"],
};

// Lista de UFs brasileiras para o seletor de Estado
const UFS_BRASIL = Object.keys(CIDADES_POR_ESTADO);

// Normaliza texto removendo acentos, espaços extras e deixando minúsculo para busca sem acentuação
function normalizarTexto(valor = "") {
  return String(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Helpers para ler campos tanto do novo modelo relacional (profissional / usuaria) quanto de formatos antigos
function obterNomeProfissionalServico(item) {
  return (
    item?.profissional?.usuaria?.nome ||
    item?.profissionalNome ||
    "Profissional"
  );
}

function obterRegiaoServico(item) {
  return item?.profissional?.regiao || item?.regiao || "";
}

// Extrai { estado, cidade } de textos de região como "Grajaú - São Paulo/SP", "São Paulo - SP" ou "São Paulo/SP"
function extrairEstadoCidade(regiaoTexto = "") {
  const limpo = String(regiaoTexto).trim();
  if (!limpo) return { estado: "", cidade: "" };

  let estado = "";
  let cidade = "";

  const matchBarraUf = limpo.match(/\/([A-Za-z]{2})$/);
  const matchHifenUf = limpo.match(/[-–]\s*([A-Za-z]{2})$/);

  if (matchBarraUf) {
    estado = matchBarraUf[1].toUpperCase();
    const antesDaBarra = limpo.slice(0, matchBarraUf.index).trim();
    const partesHifen = antesDaBarra.split(/\s*[-–]\s*/);
    cidade = partesHifen[partesHifen.length - 1]?.trim() || antesDaBarra;
  } else if (matchHifenUf) {
    estado = matchHifenUf[1].toUpperCase();
    const antesDoUf = limpo.slice(0, matchHifenUf.index).trim();
    const partesHifen = antesDoUf.split(/\s*[-–]\s*/);
    cidade = partesHifen[partesHifen.length - 1]?.trim() || antesDoUf;
  } else {
    const partesHifen = limpo.split(/\s*[-–]\s*/);
    cidade = partesHifen[partesHifen.length - 1]?.trim() || limpo;
  }

  return { estado, cidade };
}

function obterContatoServico(item) {
  return (
    item?.profissional?.usuaria?.telefone ||
    item?.profissional?.usuaria?.email ||
    item?.contato ||
    ""
  );
}

// Identifica se a conta é uma nova conta com confirmação pendente; contas antigas permanecem sem essa restrição
function contaEstaPendente(usuaria) {
  if (!usuaria || typeof usuaria !== "object") return false;
  return (
    usuaria.statusVerificacao === "CONFIRMACAO_PENDENTE" ||
    usuaria.verificacaoAprovada === false
  );
}

// Lê a usuária salva no localStorage ao iniciar/atualizar a página
function obterUsuariaSalva() {
  try {
    const dadoSalvo = localStorage.getItem(CHAVE_SESSAO_USUARIA);
    return dadoSalvo ? JSON.parse(dadoSalvo) : null;
  } catch {
    return null;
  }
}

// Lê a tela salva ao recarregar a página (F5) para permanecer nela
function obterTelaSalva() {
  try {
    const telaSalva = sessionStorage.getItem(CHAVE_TELA_ATUAL);
    return TELAS_VALIDAS.includes(telaSalva) ? telaSalva : "inicial";
  } catch {
    return "inicial";
  }
}

// Lê o modo de acesso ("login" ou "cadastro") salvo na sessão ao recarregar a página (F5)
function obterModoAcessoSalvo() {
  try {
    const modoSalvo = sessionStorage.getItem(CHAVE_MODO_ACESSO);
    return modoSalvo === "cadastro" ? "cadastro" : "login";
  } catch {
    return "login";
  }
}

export default function App() {
  // Dados da usuária após login ou cadastro (null quando não logada)
  const [usuariaLogada, setUsuariaLogada] = useState(() => obterUsuariaSalva());

  // Estado do menu hambúrguer em telas mobile
  const [menuAberto, setMenuAberto] = useState(false);

  // Telas da aplicação
  const [telaAtual, setTelaAtual] = useState(() => {
    const telaInicial = obterTelaSalva();
    const usuariaInicial = obterUsuariaSalva();
    const pendenteInicial = contaEstaPendente(usuariaInicial);
    const aprovadaInicial = Boolean(usuariaInicial) && !pendenteInicial;

    if (telaInicial === "servicos" && !aprovadaInicial) {
      return pendenteInicial ? "cadastro-pendente" : "inicial";
    }
    if (telaInicial === "cadastro-pendente" && !pendenteInicial) {
      return "inicial";
    }
    return telaInicial;
  });

  // Destino após autenticar: "inicial" ou "servicos" (quando veio redirecionada ao tentar cadastrar/ver serviços)
  const [destinoAposLogin, setDestinoAposLogin] = useState("inicial");

  // Modo atual da tela de acesso ("login" ou "cadastro"), persistido no sessionStorage e sincronizado com o histórico
  const [modoAcesso, setModoAcesso] = useState(() => obterModoAcessoSalvo());

  // Serviços carregados do backend Java/MySQL; busca e filtros iniciam limpos no F5
  const [servicos, setServicos] = useState([]);
  const [termoBusca, setTermoBusca] = useState("");
  const [categoriaSelecionada, setCategoriaSelecionada] = useState("");
  const [estadoSelecionado, setEstadoSelecionado] = useState("");
  const [cidadeSelecionada, setCidadeSelecionada] = useState("");
  const [mostrarCadastro, setMostrarCadastro] = useState(false);

  // Campos do formulário de novo serviço alinhados ao NovoServicoRequest do backend
  const [novoServico, setNovoServico] = useState({
    titulo: "",
    categoria: "Beleza e Bem-estar",
    descricao: "",
    preco: "",
    regiao: "",
    bio: "",
  });

  const [mensagem, setMensagem] = useState("");

  const esteiraRef = useRef(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const cadastroPendente = contaEstaPendente(usuariaLogada);
  const usuariaAprovada = Boolean(usuariaLogada) && !cadastroPendente;

  // Fecha o menu hambúrguer ao apertar Esc ou redimensionar para desktop
  useEffect(() => {
    if (!menuAberto) return;

    function aoPressionarTecla(e) {
      if (e.key === "Escape") {
        setMenuAberto(false);
      }
    }

    function aoRedimensionar() {
      if (window.innerWidth > 768) {
        setMenuAberto(false);
      }
    }

    window.addEventListener("keydown", aoPressionarTecla);
    window.addEventListener("resize", aoRedimensionar);
    return () => {
      window.removeEventListener("keydown", aoPressionarTecla);
      window.removeEventListener("resize", aoRedimensionar);
    };
  }, [menuAberto]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE_TELA_ATUAL, telaAtual);
    } catch {
      // Ignora caso o sessionStorage esteja indisponível
    }
  }, [telaAtual]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE_MODO_ACESSO, modoAcesso);
    } catch {
      // Ignora caso o sessionStorage esteja indisponível
    }
  }, [modoAcesso]);

  const navegarParaTela = useCallback(
    (novaTela, substituir = false, modo = null) => {
      const telaDestino = TELAS_VALIDAS.includes(novaTela)
        ? novaTela
        : "inicial";
      const modoAlvo =
        modo === "login" || modo === "cadastro" ? modo : modoAcesso;

      const estadoHistorico = {
        tela: telaDestino,
        ...(telaDestino === "acesso" ? { modo: modoAlvo } : {}),
      };

      try {
        if (substituir) {
          window.history.replaceState(estadoHistorico, "", window.location.href);
        } else {
          window.history.pushState(estadoHistorico, "", window.location.href);
        }
      } catch {
        // Ignora caso o histórico esteja indisponível
      }

      if (modo === "login" || modo === "cadastro") {
        setModoAcesso(modo);
      }
      setMenuAberto(false);
      setTelaAtual(telaDestino);
    },
    [modoAcesso]
  );

  // Altera entre "login" e "cadastro" registrando no histórico do navegador para voltar com 1 clique
  const alterarModoAcesso = useCallback(
    (novoModo, substituir = false) => {
      if (novoModo !== "login" && novoModo !== "cadastro") return;
      if (novoModo === modoAcesso && !substituir) return;

      const estadoHistorico = { tela: "acesso", modo: novoModo };
      try {
        if (substituir) {
          window.history.replaceState(estadoHistorico, "", window.location.href);
        } else {
          window.history.pushState(estadoHistorico, "", window.location.href);
        }
      } catch {
        // Ignora caso o histórico esteja indisponível
      }

      setModoAcesso(novoModo);
      setMenuAberto(false);
      setTelaAtual("acesso");
    },
    [modoAcesso]
  );

  const voltarMenuAnterior = useCallback(() => {
    setMensagem("");
    setMenuAberto(false);
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navegarParaTela("inicial");
    }
  }, [navegarParaTela]);

  useEffect(() => {
    const telaInicial = obterTelaSalva();
    const modoInicial = obterModoAcessoSalvo();
    try {
      if (!window.history.state?.tela) {
        window.history.replaceState(
          {
            tela: telaInicial,
            ...(telaInicial === "acesso" ? { modo: modoInicial } : {}),
          },
          "",
          window.location.href
        );
      }
    } catch {
      // Ignora caso o histórico esteja indisponível
    }

    function aoMudarHistorico(evento) {
      const estado = evento.state || {};
      const telaDoHistorico = estado.tela;
      setMensagem("");
      setMenuAberto(false);
      if (estado.modo === "login" || estado.modo === "cadastro") {
        setModoAcesso(estado.modo);
      } else if (telaDoHistorico === "acesso") {
        setModoAcesso(obterModoAcessoSalvo());
      }
      setTelaAtual(
        TELAS_VALIDAS.includes(telaDoHistorico) ? telaDoHistorico : "inicial"
      );
    }

    window.addEventListener("popstate", aoMudarHistorico);
    return () => window.removeEventListener("popstate", aoMudarHistorico);
  }, []);

  // Requisição GET para listar os serviços do banco
  const carregarServicos = useCallback(async () => {
    try {
      const resposta = await fetch(API_URL);
      const dados = await resposta.json();
      setServicos(Array.isArray(dados) ? dados : []);
    } catch {
      setMensagem(
        "Não foi possível carregar os serviços. Verifique se o backend Java está rodando."
      );
    }
  }, []);

  useEffect(() => {
    if (telaAtual === "inicial") {
      carregarServicos();
    }
  }, [telaAtual, carregarServicos]);

  // Salva ou remove a usuária logada no localStorage para manter após F5
  useEffect(() => {
    try {
      if (usuariaLogada) {
        localStorage.setItem(
          CHAVE_SESSAO_USUARIA,
          JSON.stringify(usuariaLogada)
        );
      } else {
        localStorage.removeItem(CHAVE_SESSAO_USUARIA);
      }
    } catch {
      // Ignora caso o localStorage esteja indisponível
    }
  }, [usuariaLogada]);

  function irParaPaginaInicial() {
    setMensagem("");
    setCategoriaSelecionada("");
    setTermoBusca("");
    setEstadoSelecionado("");
    setCidadeSelecionada("");
    setMostrarCadastro(false);
    setMenuAberto(false);
    navegarParaTela("inicial");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function abrirCadastroOuLogin() {
    setMensagem("");
    setMenuAberto(false);
    setDestinoAposLogin("inicial");
    navegarParaTela("acesso", false, "login");
  }

  // Redireciona para login e, após autenticar, leva direto para o cadastro de serviços ("servicos")
  const redirecionarParaLoginDeServicos = useCallback(() => {
    if (cadastroPendente) {
      setMensagem(
        "Seu cadastro está com confirmação pendente. Enquanto aguarda a resposta por e-mail, você pode navegar com os mesmos limites de visitante."
      );
      navegarParaTela("cadastro-pendente", true);
      return;
    }
    setDestinoAposLogin("servicos");
    navegarParaTela("acesso", true, "login");
  }, [cadastroPendente, navegarParaTela]);

  function abrirServicosCadastrados() {
    setMensagem("");
    setMenuAberto(false);
    if (!usuariaLogada) {
      redirecionarParaLoginDeServicos();
      return;
    }
    if (cadastroPendente) {
      setMensagem(
        "Seu cadastro está com confirmação pendente. Enquanto aguarda a resposta por e-mail, você pode navegar pela interface com os mesmos limites de quem não está logada."
      );
      navegarParaTela("cadastro-pendente");
      return;
    }
    navegarParaTela("servicos");
  }

  function abrirComoFunciona() {
    setMensagem("");
    setMenuAberto(false);
    navegarParaTela("como-funciona");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function abrirSeguranca() {
    setMensagem("");
    setMenuAberto(false);
    navegarParaTela("seguranca");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function concluirAcesso(usuaria, destinoCalculado) {
    setUsuariaLogada(usuaria);
    setMenuAberto(false);
    navegarParaTela(destinoCalculado, true);
    setDestinoAposLogin("inicial");
    if (destinoCalculado === "inicial") {
      setMensagem(
        `Acesso concluído! Bem-vinda, ${usuaria.nome || usuaria.email}.`
      );
    }
  }

  function sairDaConta() {
    setUsuariaLogada(null);
    setDestinoAposLogin("inicial");
    setMenuAberto(false);
    navegarParaTela("inicial");
  }

  function rolarEsteira(direcao) {
    if (!esteiraRef.current) return;
    const deslocamento = direcao === "esquerda" ? -280 : 280;
    esteiraRef.current.scrollBy({ left: deslocamento, behavior: "smooth" });
  }

  function aoPressionarMouse(e) {
    if (!esteiraRef.current) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - esteiraRef.current.offsetLeft;
    scrollLeftRef.current = esteiraRef.current.scrollLeft;
  }

  function aoSoltarMouse() {
    isDraggingRef.current = false;
  }

  function aoMoverMouse(e) {
    if (!isDraggingRef.current || !esteiraRef.current) return;
    e.preventDefault();
    const x = e.pageX - esteiraRef.current.offsetLeft;
    const caminhada = (x - startXRef.current) * 1.4;
    esteiraRef.current.scrollLeft = scrollLeftRef.current - caminhada;
  }

  function selecionarCategoria(nomeCategoria) {
    setCategoriaSelecionada((atual) =>
      atual === nomeCategoria ? "" : nomeCategoria
    );
  }

  function aoSelecionarEstado(e) {
    const novoEstado = e.target.value;
    setMensagem("");
    setEstadoSelecionado(novoEstado);
    setCidadeSelecionada("");
  }

  function aoSelecionarCidade(e) {
    setMensagem("");
    setCidadeSelecionada(e.target.value);
  }

  function aoBuscar(e) {
    e.preventDefault();
    if (
      !termoBusca.trim() &&
      !categoriaSelecionada &&
      !estadoSelecionado &&
      !cidadeSelecionada
    ) {
      setMensagem(
        "Digite o serviço ou selecione o estado e a cidade que você precisa."
      );
      return;
    }
    setMensagem("");
    const secaoVitrine = document.getElementById("vitrine-resultados");
    if (secaoVitrine) {
      secaoVitrine.scrollIntoView({ behavior: "smooth" });
    }
  }

  function aoAlterarCampo(e) {
    const { name, value } = e.target;
    setNovoServico((anterior) => ({ ...anterior, [name]: value }));
  }

  // Envia novo serviço via POST enviando usuariaId/emailUsuaria para o backend criar/vincular Profissional
  async function aoCadastrarServico(e) {
    e.preventDefault();
    setMensagem("");

    if (!usuariaLogada) {
      redirecionarParaLoginDeServicos();
      return;
    }

    try {
      const precoConvertido =
        novoServico.preco !== "" && novoServico.preco !== undefined
          ? Number(novoServico.preco)
          : null;

      const payload = {
        usuariaId: usuariaLogada.id ?? null,
        emailUsuaria: usuariaLogada.email ?? "",
        titulo: novoServico.titulo,
        categoria: novoServico.categoria,
        descricao: novoServico.descricao,
        preco: Number.isNaN(precoConvertido) ? null : precoConvertido,
        regiao: novoServico.regiao || usuariaLogada.regiao || "",
        bio: novoServico.bio || "",
      };

      const resposta = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!resposta.ok) {
        const erroTexto = await resposta.text();
        throw new Error(erroTexto || "Erro ao salvar");
      }

      setNovoServico({
        titulo: "",
        categoria: "Beleza e Bem-estar",
        descricao: "",
        preco: "",
        regiao: "",
        bio: "",
      });

      await carregarServicos();
      setMensagem("Serviço cadastrado com sucesso na vitrine!");
      setMostrarCadastro(false);
    } catch (erro) {
      setMensagem(
        erro.message ||
          "Erro ao cadastrar serviço. Confira os campos e o servidor Java."
      );
    }
  }

  // Opções de Estado (UFs cadastradas nos serviços primeiro, seguidas das demais UFs do Brasil)
  const opcoesEstado = useMemo(() => {
    const estadosDosServicos = new Set();
    servicos.forEach((item) => {
      const { estado } = extrairEstadoCidade(obterRegiaoServico(item));
      if (estado) estadosDosServicos.add(estado);
    });

    const ordenadosCadastrados = Array.from(estadosDosServicos).sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
    const restantes = UFS_BRASIL.filter((uf) => !estadosDosServicos.has(uf));
    return [...ordenadosCadastrados, ...restantes];
  }, [servicos]);

  // Opções de Cidade (mínimo 2 por estado + cidades vindas dos serviços cadastrados)
  const opcoesCidade = useMemo(() => {
    const cidadesSet = new Set();

    if (estadoSelecionado) {
      (CIDADES_POR_ESTADO[estadoSelecionado] || []).forEach((c) =>
        cidadesSet.add(c)
      );
    } else {
      Object.values(CIDADES_POR_ESTADO).forEach((lista) =>
        lista.forEach((c) => cidadesSet.add(c))
      );
    }

    servicos.forEach((item) => {
      const { estado, cidade } = extrairEstadoCidade(obterRegiaoServico(item));
      if (!cidade) return;
      if (
        estadoSelecionado &&
        normalizarTexto(estado) !== normalizarTexto(estadoSelecionado)
      ) {
        return;
      }
      cidadesSet.add(cidade);
    });

    return Array.from(cidadesSet).sort((a, b) =>
      a.localeCompare(b, "pt-BR", { sensitivity: "base" })
    );
  }, [servicos, estadoSelecionado]);

  const buscaNormalizada = normalizarTexto(termoBusca);
  const temBuscaDigitada = Boolean(buscaNormalizada);

  const opcoesSugestaoBusca = Array.from(
    new Set([
      ...SUGESTOES_SERVICOS,
      ...servicos.map((item) => item.titulo).filter(Boolean),
    ])
  )
    .filter((opcao) => normalizarTexto(opcao).includes(buscaNormalizada))
    .sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" }));

  const servicosFiltrados = servicos.filter((item) => {
    const nomeProf = obterNomeProfissionalServico(item);
    const regiaoProf = obterRegiaoServico(item);
    const { estado, cidade } = extrairEstadoCidade(regiaoProf);

    const bateCategoria =
      !categoriaSelecionada ||
      (item.categoria &&
        normalizarTexto(item.categoria) === normalizarTexto(categoriaSelecionada));

    const bateEstado =
      !estadoSelecionado ||
      (estado &&
        normalizarTexto(estado) === normalizarTexto(estadoSelecionado)) ||
      normalizarTexto(regiaoProf).includes(normalizarTexto(estadoSelecionado));

    const bateCidade =
      !cidadeSelecionada ||
      (cidade &&
        normalizarTexto(cidade) === normalizarTexto(cidadeSelecionada)) ||
      normalizarTexto(regiaoProf).includes(normalizarTexto(cidadeSelecionada));

    const bateBusca =
      !buscaNormalizada ||
      (item.titulo && normalizarTexto(item.titulo).includes(buscaNormalizada)) ||
      (item.descricao &&
        normalizarTexto(item.descricao).includes(buscaNormalizada)) ||
      (item.categoria &&
        normalizarTexto(item.categoria).includes(buscaNormalizada)) ||
      normalizarTexto(nomeProf).includes(buscaNormalizada) ||
      normalizarTexto(regiaoProf).includes(buscaNormalizada);

    return bateCategoria && bateEstado && bateCidade && bateBusca;
  });

  const mostrarVitrineNaHome =
    temBuscaDigitada ||
    Boolean(categoriaSelecionada) ||
    Boolean(estadoSelecionado) ||
    Boolean(cidadeSelecionada);

  return (
    <div className="pagina">
      <header className="topo">
        <div className="topo-barra">
          <div className="marca">
            <button
              type="button"
              className="botao-logo"
              onClick={irParaPaginaInicial}
              aria-label="Vitrine Delas - Ir para a página inicial"
            >
              <img
                src="/logo-vitrine-delas.png"
                alt="Vitrine Delas"
                className="logo-marca"
              />
            </button>
          </div>

          <button
            type="button"
            className="botao-hamburguer"
            onClick={() => setMenuAberto((atual) => !atual)}
            aria-expanded={menuAberto}
            aria-controls="menu-navegacao-principal"
            aria-label={
              menuAberto ? "Fechar menu de navegação" : "Abrir menu de navegação"
            }
          >
            {menuAberto ? (
              <X size={24} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Menu size={24} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>

        <nav
          id="menu-navegacao-principal"
          className={`menu-topo ${menuAberto ? "aberto" : ""}`}
          aria-label="Menu principal"
        >
          <button
            type="button"
            className="link-topo"
            onClick={abrirServicosCadastrados}
          >
            Serviços Cadastrados
          </button>
          <button
            type="button"
            className="link-topo"
            onClick={abrirComoFunciona}
          >
            Como funciona?
          </button>
          <button
            type="button"
            className="link-topo"
            onClick={abrirSeguranca}
          >
            Segurança
          </button>

          {usuariaLogada ? (
            <button
              type="button"
              className="botao-entrar"
              onClick={sairDaConta}
            >
              Sair ({usuariaLogada.nome || usuariaLogada.email})
            </button>
          ) : (
            <button
              type="button"
              className="botao-entrar"
              onClick={abrirCadastroOuLogin}
            >
              Cadastrar / Login
            </button>
          )}
        </nav>
      </header>

      {mensagem && <div className="aviso">{mensagem}</div>}

      {telaAtual === "cadastro-pendente" && (
        <main className="pagina-como-funciona">
          <div className="como-funciona-topo">
            <button
              type="button"
              className="link-topo"
              onClick={irParaPaginaInicial}
            >
              ← Página inicial
            </button>
            <span className="badge-filtro">Confirmação pendente</span>
          </div>

          <section className="como-funciona-painel">
            <p className="como-funciona-kicker">Vitrine Delas</p>
            <h1>Cadastro em análise — confirmação pendente</h1>
            <p className="como-funciona-lead">
              Recebemos seus documentos e sua captura facial. No momento, seu
              cadastro está com <strong>confirmação pendente</strong> e você
              receberá um <strong>e-mail</strong> (
              <strong>{usuariaLogada?.email || "seu e-mail cadastrado"}</strong>)
              informando o status do seu cadastro assim que houver uma resposta (
              <strong>aprovado</strong> ou <strong>rejeitado</strong>).
            </p>
            <p className="como-funciona-lead">
              Enquanto aguarda a confirmação, você já pode navegar pela
              interface do site com os <strong>mesmos limites de uma pessoa que
              não está logada</strong> no sistema.
            </p>

            <div className="acoes-form" style={{ marginTop: "20px" }}>
              <button
                type="button"
                className="botao-buscar"
                onClick={irParaPaginaInicial}
              >
                Navegar pelo site
              </button>
              <button
                type="button"
                className="botao-secundario"
                onClick={sairDaConta}
              >
                Sair da conta
              </button>
            </div>
          </section>
        </main>
      )}

      {telaAtual === "acesso" && (
        <AcessoProfissional
          destinoAposLogin={destinoAposLogin}
          modoAcesso={modoAcesso}
          onAlterarModoAcesso={alterarModoAcesso}
          onConcluirAcesso={concluirAcesso}
          onVoltarInicial={irParaPaginaInicial}
        />
      )}

      {telaAtual === "servicos" && (
        <ServicosCadastrados
          usuariaLogada={usuariaAprovada ? usuariaLogada : null}
          onExigirLogin={redirecionarParaLoginDeServicos}
          onVoltarInicial={irParaPaginaInicial}
          onIrVitrineProfissionais={() => navegarParaTela("vitrine-profissionais")}
        />
      )}

      {telaAtual === "vitrine-profissionais" && (
        <VitrineProfissionais
          usuariaLogada={usuariaAprovada ? usuariaLogada : null}
          onVoltarInicial={irParaPaginaInicial}
          onIrServicos={abrirServicosCadastrados}
        />
      )}

      {telaAtual === "como-funciona" && (
        <main className="pagina-como-funciona">
          <div className="como-funciona-topo">
            <button
              type="button"
              className="link-topo"
              onClick={voltarMenuAnterior}
            >
              ← Voltar
            </button>
            <span className="badge-filtro">Sobre a plataforma</span>
          </div>

          <section className="como-funciona-painel">
            <p className="como-funciona-kicker">Vitrine Delas</p>
            <h1>Como funciona a plataforma</h1>
            <p className="como-funciona-lead">
              Hoje, muitas clientes têm dificuldade de encontrar profissionais
              de confiança perto de casa para resolver demandas do dia a dia,
              enquanto muitas trabalhadoras autônomas têm pouco espaço para
              divulgar seus serviços com segurança e proximidade. O{" "}
              <strong>Vitrine Delas</strong> resolve isso conectando
              diretamente mulheres que oferecem serviços a mulheres que precisam
              de atendimento na sua região, de forma simples e organizada.
            </p>

            <div className="como-funciona-grade">
              <article className="como-funciona-card">
                <span className="como-funciona-passo">01</span>
                <h2>Para quem busca um serviço</h2>
                <p>
                  Digite o que você precisa na barra de busca (ou use as
                  sugestões) para ver as opções disponíveis, com detalhes do
                  serviço, profissional e região.
                </p>
              </article>

              <article className="como-funciona-card">
                <span className="como-funciona-passo">02</span>
                <h2>Contato protegido</h2>
                <p>
                  Para acessar os dados de contato da profissional, basta fazer
                  login ou criar seu cadastro na plataforma e ter a conta
                  confirmada.
                </p>
              </article>

              <article className="como-funciona-card">
                <span className="como-funciona-passo">03</span>
                <h2>Para quem presta serviços</h2>
                <p>
                  Faça seu acesso, cadastre seus serviços com categoria,
                  descrição, valor e contato, e acompanhe o que está publicado
                  no sistema.
                </p>
              </article>
            </div>
          </section>
        </main>
      )}

      {telaAtual === "seguranca" && (
        <main className="pagina-como-funciona">
          <div className="como-funciona-topo">
            <button
              type="button"
              className="link-topo"
              onClick={voltarMenuAnterior}
            >
              ← Voltar
            </button>
            <span className="badge-filtro">Compromisso e transparência</span>
          </div>

          <section className="como-funciona-painel">
            <p className="como-funciona-kicker">Vitrine Delas</p>
            <h1>Segurança e Boas Práticas</h1>
            <p className="como-funciona-lead">
              O <strong>Vitrine Delas</strong> atua exclusivamente como uma
              plataforma digital de divulgação e conexão entre mulheres que
              oferecem serviços e clientes interessadas, não sendo responsável
              pela execução, qualidade, prazos, pagamentos ou garantias dos
              serviços combinados entre as partes.
            </p>

            <div className="como-funciona-grade">
              <article className="como-funciona-card">
                <span className="como-funciona-passo">01</span>
                <h2>Valide as informações</h2>
                <p>
                  Antes de fechar qualquer atendimento, confirme detalhes do
                  serviço, valores, forma de pagamento e experiência diretamente
                  com a profissional.
                </p>
              </article>

              <article className="como-funciona-card">
                <span className="como-funciona-passo">02</span>
                <h2>Mantenha registros</h2>
                <p>
                  Prefira combinar horários, endereços e condições por escrito
                  (como mensagens) para maior clareza e segurança de ambos os
                  lados.
                </p>
              </article>

              <article className="como-funciona-card">
                <span className="como-funciona-passo">03</span>
                <h2>Atendimentos presenciais</h2>
                <p>
                  Sempre que possível, informe alguém de sua confiança sobre o
                  horário e o local do atendimento, especialmente no primeiro
                  encontro.
                </p>
              </article>

              <article className="como-funciona-card">
                <span className="como-funciona-passo">04</span>
                <h2>Proteção de dados</h2>
                <p>
                  Os dados de contato ficam visíveis apenas para usuárias
                  cadastradas e confirmadas na plataforma, em conformidade com a
                  LGPD. Nunca compartilhe senhas ou dados bancários sensíveis
                  fora dos canais combinados.
                </p>
              </article>
            </div>
          </section>
        </main>
      )}

      {telaAtual === "inicial" && (
        <>
          <section className="secao-esteira" aria-label="Categorias de serviços">
            <button
              type="button"
              className="seta-esteira"
              onClick={() => rolarEsteira("esquerda")}
              aria-label="Rolar categorias para a esquerda"
            >
              ‹
            </button>

            <div
              ref={esteiraRef}
              className="esteira-categorias"
              onMouseDown={aoPressionarMouse}
              onMouseUp={aoSoltarMouse}
              onMouseLeave={aoSoltarMouse}
              onMouseMove={aoMoverMouse}
            >
              {CATEGORIAS.map(({ nome, Icone }) => {
                const ativa = categoriaSelecionada === nome;
                return (
                  <button
                    key={nome}
                    type="button"
                    className={`item-categoria ${ativa ? "ativa" : ""}`}
                    onClick={() => selecionarCategoria(nome)}
                    aria-pressed={ativa}
                  >
                    <span className="icone-categoria" aria-hidden="true">
                      <Icone size={20} strokeWidth={1.85} />
                    </span>
                    <span className="rotulo-categoria">{nome}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="seta-esteira"
              onClick={() => rolarEsteira("direita")}
              aria-label="Rolar categorias para a direita"
            >
              ›
            </button>
          </section>

          <main className="hero">
            <div className="hero-texto">
              <h1>
                Encontre a{" "}
                <span className="destaque-hero">profissional certa</span> para o
                que precisar.
              </h1>
              <p>
                De pequenas reformas a aulas particulares, conectamos você com
                mulheres especialistas da sua região com mais proximidade e
                confiança.
              </p>

              <form className="caixa-busca" onSubmit={aoBuscar}>
                <input
                  type="text"
                  list="sugestoes-servicos-home"
                  className="campo-busca"
                  placeholder="O que você está precisando?"
                  value={termoBusca}
                  onChange={(e) => {
                    setMensagem("");
                    setTermoBusca(e.target.value);
                  }}
                />
                <datalist id="sugestoes-servicos-home">
                  {opcoesSugestaoBusca.map((opcao) => (
                    <option key={opcao} value={opcao} />
                  ))}
                </datalist>

                <select
                  aria-label="Estado"
                  className="campo-busca"
                  value={estadoSelecionado}
                  onChange={aoSelecionarEstado}
                >
                  <option value="">Estado (UF)</option>
                  {opcoesEstado.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Cidade"
                  className="campo-busca"
                  value={cidadeSelecionada}
                  onChange={aoSelecionarCidade}
                >
                  <option value="">Cidade</option>
                  {opcoesCidade.map((cidade) => (
                    <option key={cidade} value={cidade}>
                      {cidade}
                    </option>
                  ))}
                </select>

                <button type="submit" className="botao-buscar">
                  <Search size={18} strokeWidth={2} aria-hidden="true" />
                  <span>Buscar</span>
                </button>
              </form>
            </div>
          </main>

          {mostrarCadastro && usuariaAprovada && (
            <section className="painel-cadastro">
              <h2>Cadastrar Serviço na Vitrine</h2>
              <form className="form-cadastro" onSubmit={aoCadastrarServico}>
                <input
                  type="text"
                  name="titulo"
                  placeholder="Título do serviço (ex.: Manicure e alongamento)"
                  value={novoServico.titulo}
                  onChange={aoAlterarCampo}
                  required
                />
                <select
                  name="categoria"
                  value={novoServico.categoria}
                  onChange={aoAlterarCampo}
                >
                  {CATEGORIAS.map(({ nome }) => (
                    <option key={nome} value={nome}>
                      {nome}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  name="preco"
                  placeholder="Valor (ex.: 150.00)"
                  value={novoServico.preco}
                  onChange={aoAlterarCampo}
                />
                <input
                  type="text"
                  name="regiao"
                  placeholder="Região de atendimento (ex.: Zona Sul)"
                  value={novoServico.regiao}
                  onChange={aoAlterarCampo}
                />
                <input
                  type="text"
                  name="bio"
                  placeholder="Apresentação profissional (opcional)"
                  value={novoServico.bio}
                  onChange={aoAlterarCampo}
                />
                <textarea
                  name="descricao"
                  placeholder="Descreva o serviço oferecido"
                  value={novoServico.descricao}
                  onChange={aoAlterarCampo}
                  required
                />
                <div className="acoes-form">
                  <button type="submit" className="botao-buscar">
                    Salvar serviço
                  </button>
                  <button
                    type="button"
                    className="botao-secundario"
                    onClick={() => setMostrarCadastro(false)}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </section>
          )}

          {mostrarVitrineNaHome && (
            <section id="vitrine-resultados" className="vitrine">
              <div className="vitrine-cabecalho">
                <h2>Serviços encontrados</h2>
                <div className="vitrine-titulo-grupo">
                  {categoriaSelecionada && (
                    <span className="badge-filtro">{categoriaSelecionada}</span>
                  )}
                  {estadoSelecionado && (
                    <span className="badge-filtro">{estadoSelecionado}</span>
                  )}
                  {cidadeSelecionada && (
                    <span className="badge-filtro">{cidadeSelecionada}</span>
                  )}
                </div>
              </div>

              {servicosFiltrados.length === 0 ? (
                <p className="vazio">
                  Nenhum serviço encontrado para o filtro atual.
                </p>
              ) : (
                <div className="grade-servicos">
                  {servicosFiltrados.map((item) => {
                    const nomeProf = obterNomeProfissionalServico(item);
                    const regiaoProf = obterRegiaoServico(item);
                    const contatoProf = obterContatoServico(item);

                    return (
                      <article key={item.id} className="cartao-servico">
                        <span className="tag-categoria">{item.categoria}</span>
                        <h3>{item.titulo}</h3>
                        <p>{item.descricao}</p>
                        {item.preco != null && (
                          <p className="preco-servico">
                            R$ {Number(item.preco).toFixed(2)}
                          </p>
                        )}
                        <div className="rodape-cartao">
                          <span>
                            <strong>{nomeProf}</strong>
                            {regiaoProf ? ` • ${regiaoProf}` : ""}
                          </span>
                          {usuariaAprovada && contatoProf ? (
                            <span>{contatoProf}</span>
                          ) : (
                            <button
                              type="button"
                              className="link-contato-login"
                              onClick={abrirCadastroOuLogin}
                            >
                              Faça login para ver contato
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      <footer className="rodape">
        <div className="rodape-bloco">
          <strong>Vitrine Delas</strong>
          <span>
            Projeto de conclusão de curso (TCC) desenvolvido no âmbito do
            programa de formação da Recode.
          </span>
        </div>

        <div className="rodape-bloco rodape-bloco-direita">
          <span>
            Plataforma de conexão entre mulheres prestadoras de serviços e
            clientes locais.
          </span>
          <span>Projeto acadêmico • Recode</span>
        </div>
      </footer>
    </div>
  );
}