import { useCallback, useEffect, useState } from "react"; // Hooks do React para buscar dados e armazenar na tela
import { listarServicos } from "../services/api"; // Busca os serviços no backend para agrupar por profissional

// Helpers para ler dados tanto do novo modelo relacional (item.profissional / usuaria) quanto de formatos antigos
function obterNomeProfissionalItem(item) {
  return (
    item?.profissional?.usuaria?.nome ||
    item?.profissionalNome ||
    item?.nomeProfissional ||
    "Profissional cadastrada"
  );
}

function obterRegiaoItem(item) {
  return item?.profissional?.regiao || item?.regiao || "";
}

function obterTelefoneItem(item) {
  return (
    item?.profissional?.usuaria?.telefone ||
    item?.telefone ||
    item?.contato ||
    ""
  );
}

// Tela da vitrine de profissionais cadastradas na plataforma
export default function VitrineProfissionais({ usuariaLogada, onVoltarInicial, onIrServicos }) {
  const [servicos, setServicos] = useState([]); // Lista de serviços retornados do MySQL
  const [carregando, setCarregando] = useState(true); // Indica se ainda está carregando os dados
  const [erro, setErro] = useState(""); // Mensagem caso ocorra erro na requisição

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");
      const dados = await listarServicos();
      setServicos(Array.isArray(dados) ? dados : []);
    } catch (err) {
      setErro(err.message || "Erro ao carregar a vitrine de profissionais.");
    } finally {
      setCarregando(false);
    }
  }, []);

  // Busca os dados no backend assim que a tela abre ou é atualizada (inclusive após F5)
  useEffect(() => {
    carregar();
  }, [carregar]);

  // Agrupa os serviços por profissional (e inclui a usuária logada caso ela ainda não tenha serviço)
  const mapaProfissionais = new Map();

  if (usuariaLogada) {
    const chaveLogada = (usuariaLogada.nome || usuariaLogada.email || "Profissional").trim();
    mapaProfissionais.set(chaveLogada, {
      nome: chaveLogada,
      regiao: usuariaLogada.regiao || "",
      telefone: usuariaLogada.telefone || "",
      servicos: [],
    });
  }

  servicos.forEach((item) => {
    const nomeProf = obterNomeProfissionalItem(item).trim();
    const regiaoProf = obterRegiaoItem(item);
    const telefoneProf = obterTelefoneItem(item);

    if (!mapaProfissionais.has(nomeProf)) {
      mapaProfissionais.set(nomeProf, {
        nome: nomeProf,
        regiao: regiaoProf,
        telefone: telefoneProf,
        servicos: [],
      });
    } else {
      const atual = mapaProfissionais.get(nomeProf);
      if (!atual.regiao && regiaoProf) atual.regiao = regiaoProf;
      if (!atual.telefone && telefoneProf) atual.telefone = telefoneProf;
    }

    if (item.titulo) {
      mapaProfissionais.get(nomeProf).servicos.push(item.titulo);
    }
  });

  const profissionais = Array.from(mapaProfissionais.values());

  return (
    <section style={{ maxWidth: "960px", margin: "0 auto", padding: "24px" }}>
      {/* Navegação superior */}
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
        <button type="button" onClick={onVoltarInicial} style={{ cursor: "pointer" }}>
          ← Voltar para a página inicial
        </button>

        <button
          type="button"
          onClick={onIrServicos}
          style={{ cursor: "pointer", fontWeight: "bold" }}
        >
          Ir para serviços cadastrados →
        </button>
      </div>

      <h1 style={{ margin: "0 0 8px", fontSize: "1.7rem" }}>
        Vitrine de Profissionais Cadastradas
      </h1>
      <p style={{ margin: "0 0 24px", opacity: 0.85 }}>
        Conheça as profissionais cadastradas no Vitrine Delas.
      </p>

      {carregando && <p>Carregando profissionais cadastradas...</p>}
      {erro && <p style={{ color: "crimson" }}>{erro}</p>}

      {!carregando && !erro && profissionais.length === 0 && (
        <p>Nenhuma profissional exibida no momento.</p>
      )}

      {/* Cartões das profissionais */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "16px",
        }}
      >
        {profissionais.map((prof, index) => (
          <article
            key={`${prof.nome}-${index}`}
            style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "16px" }}
          >
            <h2 style={{ margin: "0 0 8px", fontSize: "1.2rem" }}>{prof.nome}</h2>

            {prof.regiao && (
              <p style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>
                <strong>Região:</strong> {prof.regiao}
              </p>
            )}

            {prof.telefone && (
              <p style={{ margin: "0 0 8px", fontSize: "0.9rem" }}>
                <strong>Contato:</strong> {prof.telefone}
              </p>
            )}

            <div>
              <strong style={{ fontSize: "0.9rem" }}>Serviços:</strong>
              {prof.servicos.length > 0 ? (
                <ul style={{ margin: "6px 0 0", paddingLeft: "18px" }}>
                  {prof.servicos.map((tituloServico, i) => (
                    <li key={i}>{tituloServico}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", opacity: 0.8 }}>
                  Perfil ativo na plataforma
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}