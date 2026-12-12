import { useCallback, useEffect, useState } from "react"; // Hooks do React para ciclo de vida (carregar dados) e estado da tela
import { listarServicos } from "../services/api"; // Função que busca os serviços no backend Java/MySQL

const CHAVE_BUSCA_VITRINE_PUBLICA = "vitrine_delas_busca_vitrine_publica";

function obterBuscaSalva() {
  try {
    return sessionStorage.getItem(CHAVE_BUSCA_VITRINE_PUBLICA) || "";
  } catch {
    return "";
  }
}

// Componente da vitrine pública: exibe os serviços disponíveis para clientes mulheres
export default function VitrinePublica({ onIrParaProfissional, profissionalLogada }) {
  const [servicos, setServicos] = useState([]); // Lista de serviços vindos do banco de dados
  const [busca, setBusca] = useState(() => obterBuscaSalva()); // Texto digitado na barra de busca (persistido na sessão)
  const [carregando, setCarregando] = useState(true); // Indica se ainda está buscando no servidor
  const [erro, setErro] = useState(""); // Mensagem caso a API não responda

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE_BUSCA_VITRINE_PUBLICA, busca);
    } catch {
      // Ignora caso o sessionStorage esteja indisponível
    }
  }, [busca]);

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");
      const dados = await listarServicos();
      setServicos(Array.isArray(dados) ? dados : []);
    } catch (err) {
      setErro(err.message || "Erro ao carregar a vitrine.");
    } finally {
      setCarregando(false);
    }
  }, []);

  // Assim que a tela abre ou é atualizada, busca os serviços salvos no MySQL via GET /api/servicos
  useEffect(() => {
    carregar();
  }, [carregar]);

  // Filtra os serviços pelo que a usuária digitar (título, categoria, profissional ou região)
  const servicosFiltrados = servicos.filter((item) => {
    const termo = busca.toLowerCase();
    return (
      (item.titulo || "").toLowerCase().includes(termo) ||
      (item.categoria || "").toLowerCase().includes(termo) ||
      (item.profissionalNome || item.nomeProfissional || "").toLowerCase().includes(termo) ||
      (item.regiao || "").toLowerCase().includes(termo)
    );
  });

  return (
    <section style={{ maxWidth: "960px", margin: "0 auto", padding: "24px" }}>
      {/* Cabeçalho da vitrine exclusiva para mulheres */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "1.8rem" }}>Vitrine Delas</h1>
          <p style={{ margin: "4px 0 0", opacity: 0.8 }}>
            Espaço exclusivo conectando mulheres profissionais a mulheres que buscam serviços.
          </p>
        </div>

        {/* Botão que inicia o fluxo: leva para o login/cadastro ou direto ao cadastro de serviço se já estiver logada */}
        <button
          type="button"
          onClick={onIrParaProfissional}
          style={{
            padding: "10px 18px",
            borderRadius: "8px",
            border: "none",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          {profissionalLogada
            ? `Cadastrar serviço (${profissionalLogada.nome})`
            : "Cadastrar como profissional"}
        </button>
      </header>

      {/* Campo de busca rápida para quem procura serviço */}
      <div style={{ marginBottom: "20px" }}>
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por serviço, categoria, profissional ou região..."
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "8px",
            border: "1px solid #ccc",
            boxSizing: "border-box",
          }}
        />
      </div>

      {/* Estados de carregamento, erro ou lista de serviços */}
      {carregando && <p>Carregando serviços da vitrine...</p>}
      {erro && <p style={{ color: "crimson" }}>{erro}</p>}

      {!carregando && !erro && servicosFiltrados.length === 0 && (
        <p>Nenhum serviço encontrado no momento.</p>
      )}

      {/* Grade de cartões dos serviços cadastrados no MySQL */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "16px",
        }}
      >
        {servicosFiltrados.map((servico, index) => (
          <article
            key={servico.id ?? index}
            style={{
              border: "1px solid #ddd",
              borderRadius: "10px",
              padding: "16px",
            }}
          >
            <h2 style={{ margin: "0 0 8px", fontSize: "1.2rem" }}>
              {servico.titulo || "Serviço"}
            </h2>
            {servico.categoria && (
              <p style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>
                <strong>Categoria:</strong> {servico.categoria}
              </p>
            )}
            {servico.descricao && (
              <p style={{ margin: "0 0 10px", fontSize: "0.95rem" }}>
                {servico.descricao}
              </p>
            )}
            {servico.preco != null && (
              <p style={{ margin: "0 0 6px", fontWeight: "bold" }}>
                R$ {Number(servico.preco).toFixed(2)}
              </p>
            )}
            {(servico.profissionalNome || servico.nomeProfissional) && (
              <p style={{ margin: "6px 0 0", fontSize: "0.85rem", opacity: 0.85 }}>
                Profissional: {servico.profissionalNome || servico.nomeProfissional}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}