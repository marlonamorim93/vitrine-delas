import { useEffect, useRef, useState } from "react"; // Hooks do React para controlar os estados do formulário e câmera
import { cadastrarUsuaria, loginUsuaria } from "../services/api"; // Funções que falam com /api/usuarias

const CHAVE_MODO_ACESSO = "vitrine_delas_modo_acesso";

function obterModoSalvo() {
  try {
    return sessionStorage.getItem(CHAVE_MODO_ACESSO) === "cadastro"
      ? "cadastro"
      : "login";
  } catch {
    return "login";
  }
}

// Tela de cadastro/login: autentica na tabela "usuarias" e decide o destino final após acessar
export default function AcessoProfissional({
  destinoAposLogin = "inicial", // "inicial" (quando clica em Cadastrar/Login) ou "servicos" (quando veio redirecionada)
  modoAcesso, // Modo atual ("login" ou "cadastro") controlado pelo App/histórico
  onAlterarModoAcesso, // Alterna entre "login" e "cadastro" registrando no histórico do navegador
  onConcluirAcesso, // Função que leva a usuária para o destino definido e salva os dados de quem entrou
  onVoltarInicial, // Volta para a página inicial quando já está na tela de login
}) {
  const [modoLocal, setModoLocal] = useState(() =>
    modoAcesso === "login" || modoAcesso === "cadastro"
      ? modoAcesso
      : obterModoSalvo()
  );

  useEffect(() => {
    if (modoAcesso === "login" || modoAcesso === "cadastro") {
      setModoLocal(modoAcesso);
      if (modoAcesso !== "cadastro") {
        pararCamera();
      }
    }
  }, [modoAcesso]);

  const modoCadastro = modoLocal === "cadastro";

  // Campos de login e cadastro
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [regiao, setRegiao] = useState("");

  // Campos de verificação de identidade (apenas para novas contas)
  const [documentoArquivo, setDocumentoArquivo] = useState(null);
  const [documentoPreview, setDocumentoPreview] = useState("");
  const [fotoFacial, setFotoFacial] = useState("");
  const [cameraAberta, setCameraAberta] = useState(false);
  const [erroCamera, setErroCamera] = useState("");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [enviando, setEnviando] = useState(false); // Evita envios duplicados durante a requisição
  const [erro, setErro] = useState(""); // Mensagem de erro vinda da API ou da validação

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE_MODO_ACESSO, modoCadastro ? "cadastro" : "login");
    } catch {
      // Ignora caso o sessionStorage esteja indisponível
    }
  }, [modoCadastro]);

  // Encerra o stream da câmera com segurança
  function pararCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraAberta(false);
  }

  // Alterna entre "cadastro" e "login" registrando no histórico para 1 clique no voltar
  function trocarModo(novoModo) {
    setErro("");
    if (novoModo !== "cadastro") {
      pararCamera();
    }
    setModoLocal(novoModo);
    if (onAlterarModoAcesso) {
      onAlterarModoAcesso(novoModo);
    }
  }

  // Botão "← Voltar" interno: se estiver no cadastro, volta para o login com 1 clique; se já estiver no login, volta para a inicial
  function lidarComBotaoVoltar() {
    setErro("");
    pararCamera();

    if (modoCadastro) {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        trocarModo("login");
      }
      return;
    }

    onVoltarInicial();
  }

  // Liga a câmera frontal/usuária diretamente na página/aplicativo
  async function iniciarCamera() {
    setErroCamera("");
    setErro("");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErroCamera("Seu navegador não suporta acesso direto à câmera.");
      return;
    }

    try {
      pararCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraAberta(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setErroCamera(
        "Não foi possível acessar a câmera. Permita o uso da câmera no navegador e tente novamente."
      );
    }
  }

  // Captura o quadro atual do vídeo como imagem para o reconhecimento facial
  function capturarFotoFacial() {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const largura = video.videoWidth || 640;
    const altura = video.videoHeight || 480;

    canvas.width = largura;
    canvas.height = altura;

    const contexto = canvas.getContext("2d");
    contexto.drawImage(video, 0, 0, largura, altura);

    const imagemBase64 = canvas.toDataURL("image/jpeg", 0.85);
    setFotoFacial(imagemBase64);
    pararCamera();
  }

  // Trata upload ou foto do documento
  function aoSelecionarDocumento(e) {
    const arquivo = e.target.files?.[0] || null;
    setErro("");

    if (documentoPreview && documentoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(documentoPreview);
    }

    if (!arquivo) {
      setDocumentoArquivo(null);
      setDocumentoPreview("");
      return;
    }

    setDocumentoArquivo(arquivo);
    if (arquivo.type.startsWith("image/")) {
      setDocumentoPreview(URL.createObjectURL(arquivo));
    } else {
      setDocumentoPreview("");
    }
  }

  // Limpa câmera e URLs temporárias ao desmontar o componente ou alternar entre login e cadastro
  useEffect(() => {
    return () => {
      pararCamera();
      if (documentoPreview && documentoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(documentoPreview);
      }
    };
  }, [documentoPreview]);

  useEffect(() => {
    if (!modoCadastro) {
      pararCamera();
    }
  }, [modoCadastro]);

  // Envia os dados para o backend e redireciona conforme o destino esperado
  async function handleSubmit(evento) {
    evento.preventDefault(); // Evita recarregar a página
    setErro("");

    if (modoCadastro) {
      if (!documentoArquivo) {
        setErro(
          "Envie a foto ou arquivo do documento (RG frente e verso + CPF ou carteira de habilitação frente e verso)."
        );
        return;
      }
      if (!fotoFacial) {
        setErro("Realize a captura facial na câmera para concluir a verificação.");
        return;
      }
    }

    setEnviando(true);

    try {
      let usuaria;

      if (modoCadastro) {
        // Cadastra na tabela "usuarias" via POST /api/usuarias/cadastrar
        const respostaCadastro = await cadastrarUsuaria({
          nome,
          email,
          senha,
          telefone,
        });

        usuaria = {
          ...(respostaCadastro && typeof respostaCadastro === "object"
            ? respostaCadastro
            : {}),
          nome: respostaCadastro?.nome || nome,
          email: respostaCadastro?.email || email,
          telefone: respostaCadastro?.telefone || telefone,
          regiao,
          statusVerificacao: "CONFIRMACAO_PENDENTE",
          verificacaoAprovada: false,
        };

        pararCamera();
        setModoLocal("login");
        onConcluirAcesso(usuaria, "cadastro-pendente");
        return;
      }

      // Valida credenciais na tabela "usuarias" via POST /api/usuarias/login
      const respostaLogin = await loginUsuaria({ email, senha });

      usuaria = {
        ...(respostaLogin && typeof respostaLogin === "object"
          ? respostaLogin
          : {}),
        email: respostaLogin?.email || email,
      };

      const destinoFinal =
        destinoAposLogin === "servicos" || destinoAposLogin === "vitrine-profissionais"
          ? destinoAposLogin
          : "inicial";

      onConcluirAcesso(usuaria, destinoFinal);
    } catch (err) {
      setErro(err.message || "Não foi possível concluir o acesso.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section style={{ maxWidth: "460px", margin: "0 auto", padding: "24px" }}>
      <div style={{ marginBottom: "16px" }}>
        <button
          type="button"
          className="link-topo"
          onClick={lidarComBotaoVoltar}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            color: "inherit",
            font: "inherit",
            cursor: "pointer",
          }}
        >
          ← Voltar
        </button>
      </div>

      <h1 style={{ margin: "0 0 8px", fontSize: "1.6rem" }}>
        {modoCadastro ? "Cadastrar" : "Login"}
      </h1>

      <p style={{ margin: "0 0 20px", opacity: 0.85 }}>
        {(destinoAposLogin === "servicos" ||
          destinoAposLogin === "vitrine-profissionais") &&
        !modoCadastro
          ? "Faça login para acessar a plataforma e continuar para os serviços."
          : modoCadastro
          ? "Preencha seus dados, envie seu documento e realize a captura facial para análise com confirmação pendente."
          : "Preencha seus dados de login para continuar."}
      </p>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px" }}>
        {modoCadastro && (
          <>
            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Nome</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Telefone</label>
              <input
                type="text"
                required
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="Ex.: 11999998888"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px" }}>Região</label>
              <input
                type="text"
                required
                value={regiao}
                onChange={(e) => setRegiao(e.target.value)}
                placeholder="Ex.: Zona Sul"
                style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
              />
            </div>

            {/* Bloco 1: Envio / foto do documento */}
            <div
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "12px",
                display: "grid",
                gap: "8px",
              }}
            >
              <label style={{ display: "block", fontWeight: "bold" }}>
                Foto ou upload do documento (RG frente e verso + CPF ou carteira de habilitação frente e verso)
              </label>
              <p style={{ margin: 0, fontSize: "0.82rem", opacity: 0.85 }}>
                Envie RG frente e verso + CPF ou carteira de habilitação frente e verso.
              </p>
              <input
                type="file"
                accept="image/*,application/pdf"
                capture="environment"
                required
                onChange={aoSelecionarDocumento}
              />
              {documentoArquivo && (
                <div style={{ fontSize: "0.85rem" }}>
                  Arquivo selecionado: <strong>{documentoArquivo.name}</strong>
                </div>
              )}
              {documentoPreview && (
                <img
                  src={documentoPreview}
                  alt="Prévia do documento"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "160px",
                    objectFit: "contain",
                    borderRadius: "6px",
                    border: "1px solid #eee",
                  }}
                />
              )}
            </div>

            {/* Bloco 2: Reconhecimento facial direto na câmera */}
            <div
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "12px",
                display: "grid",
                gap: "8px",
              }}
            >
              <label style={{ display: "block", fontWeight: "bold" }}>
                Reconhecimento facial (câmera)
              </label>

              {!cameraAberta && !fotoFacial && (
                <button
                  type="button"
                  onClick={iniciarCamera}
                  style={{
                    padding: "10px",
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                >
                  Abrir câmera para reconhecimento facial
                </button>
              )}

              {cameraAberta && (
                <div style={{ display: "grid", gap: "8px" }}>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    style={{
                      width: "100%",
                      borderRadius: "8px",
                      background: "#000",
                    }}
                  />
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={capturarFotoFacial}
                      style={{
                        flex: 1,
                        padding: "10px",
                        cursor: "pointer",
                        fontWeight: "bold",
                      }}
                    >
                      Capturar rosto
                    </button>
                    <button
                      type="button"
                      onClick={pararCamera}
                      style={{ padding: "10px", cursor: "pointer" }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <canvas ref={canvasRef} style={{ display: "none" }} />

              {fotoFacial && (
                <div style={{ display: "grid", gap: "8px" }}>
                  <img
                    src={fotoFacial}
                    alt="Captura facial para verificação"
                    style={{
                      width: "100%",
                      maxHeight: "200px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      border: "1px solid #eee",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFotoFacial("");
                      iniciarCamera();
                    }}
                    style={{ padding: "8px", cursor: "pointer" }}
                  >
                    Refazer captura facial
                  </button>
                </div>
              )}

              {erroCamera && (
                <p style={{ color: "crimson", margin: 0, fontSize: "0.85rem" }}>
                  {erroCamera}
                </p>
              )}

              <p style={{ margin: 0, fontSize: "0.82rem", opacity: 0.8 }}>
                Status inicial: <strong>confirmação pendente</strong> até a
                validação da sua identidade.
              </p>
            </div>
          </>
        )}

        <div>
          <label style={{ display: "block", marginBottom: "4px" }}>E-mail</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seuemail@exemplo.com"
            style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "4px" }}>Senha</label>
          <input
            type="password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="Sua senha"
            style={{ width: "100%", padding: "10px", boxSizing: "border-box" }}
          />
        </div>

        {erro && <p style={{ color: "crimson", margin: 0 }}>{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          style={{ padding: "12px", fontWeight: "bold", cursor: "pointer", marginTop: "4px" }}
        >
          {enviando
            ? "Enviando..."
            : modoCadastro
            ? "Concluir cadastro (confirmação pendente)"
            : "Entrar"}
        </button>
      </form>

      <div style={{ marginTop: "16px", textAlign: "center" }}>
        <button
          type="button"
          onClick={() => trocarModo(modoCadastro ? "login" : "cadastro")}
          style={{
            background: "none",
            border: "none",
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          {modoCadastro ? "Já tem conta? Fazer login" : "Não tem conta? Cadastrar"}
        </button>
      </div>
    </section>
  );
}