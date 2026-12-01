import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { can, useAuth } from "./auth"
import { useEstadoPersistente } from "./armazenamento"

export type ModuloHistorico =
  | "Tecidos" | "Aviamentos" | "Modelagem" | "Beneficiamentos" | "Fornecedores" | "Clientes"
  | "Estoque" | "Taxas de pagamento" | "Resíduos" | "Acesso" | "Ficha técnica"

export interface EntradaHistorico {
  id: string
  quando: string
  usuarioId: string
  usuarioNome: string
  perfil: "admin" | "funcionario"
  modulo: ModuloHistorico
  acao: string
  alvoId: string
  alvoRotulo: string
  resumo: string
  antes?: unknown
  depois?: unknown
  reversivel: boolean
  revertidaEm?: string
  revertidaPor?: string
}

type NovaEntrada = Omit<EntradaHistorico, "id" | "quando" | "usuarioId" | "usuarioNome" | "perfil">
type HistoricoContextValue = {
  entradas: EntradaHistorico[]
  registrar: (entrada: NovaEntrada) => string
  registrarReversor: (modulo: ModuloHistorico, fn: (entrada: EntradaHistorico) => string | null) => () => void
  desfazer: (id: string) => string | null
  podeDesfazer: (entrada: EntradaHistorico) => boolean
}

const HistoricoContext = createContext<HistoricoContextValue | null>(null)

export function HistoricoProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  const [entradas, setEntradas] = useEstadoPersistente<EntradaHistorico[]>("historico.entradas", [])
  const reversores = useRef(new Map<ModuloHistorico, (entrada: EntradaHistorico) => string | null>())

  const registrar = (entrada: NovaEntrada) => {
    const id = `HIS-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const completa: EntradaHistorico = {
      ...entrada, id, quando: new Date().toISOString(),
      usuarioId: usuario?.id ?? "sistema", usuarioNome: usuario?.nome ?? "Sistema",
      perfil: usuario?.perfil ?? "admin",
    }
    setEntradas((current) => [completa, ...current])
    return id
  }

  const podeDesfazer = (entrada: EntradaHistorico) => {
    if (!usuario || !can(usuario.perfil, "historico.desfazer") || !entrada.reversivel || entrada.revertidaEm) return false
    return !entradas.some((item) => item.alvoId === entrada.alvoId && item.reversivel && !item.revertidaEm && item.quando > entrada.quando)
  }

  const desfazer = (id: string) => {
    const entrada = entradas.find((item) => item.id === id)
    if (!entrada || !usuario || !can(usuario.perfil, "historico.desfazer")) return "Você não tem permissão para desfazer."
    if (!entrada.reversivel || entrada.revertidaEm) return "Esta atividade não pode ser desfeita."
    if (entradas.some((item) => item.alvoId === entrada.alvoId && item.reversivel && !item.revertidaEm && item.quando > entrada.quando))
      return "Há alterações mais recentes neste registro. Desfaça-as primeiro."
    const reversor = reversores.current.get(entrada.modulo)
    if (!reversor) return "Não foi possível desfazer esta atividade."
    const erro = reversor(entrada)
    if (erro) return erro
    const agora = new Date().toISOString()
    setEntradas((current) => [
      {
        id: `HIS-${Date.now()}-undo`, quando: agora, usuarioId: usuario.id, usuarioNome: usuario.nome,
        perfil: usuario.perfil, modulo: entrada.modulo, acao: "desfez", alvoId: entrada.alvoId,
        alvoRotulo: entrada.alvoRotulo, resumo: `Desfez: ${entrada.resumo}`, reversivel: false,
      },
      ...current.map((item) => item.id === id ? { ...item, revertidaEm: agora, revertidaPor: usuario.nome } : item),
    ])
    return null
  }

  const value = useMemo<HistoricoContextValue>(() => ({
    entradas, registrar,
    registrarReversor: (modulo, fn) => {
      reversores.current.set(modulo, fn)
      return () => { if (reversores.current.get(modulo) === fn) reversores.current.delete(modulo) }
    },
    desfazer, podeDesfazer,
  }), [entradas, usuario])
  return <HistoricoContext.Provider value={value}>{children}</HistoricoContext.Provider>
}

export function useHistorico() {
  const context = useContext(HistoricoContext)
  if (!context) throw new Error("useHistorico deve ser usado dentro de HistoricoProvider")
  return context
}

export function HistoricoPanel({ aberto, onClose, moduloInicial }: { aberto: boolean; onClose: () => void; moduloInicial?: ModuloHistorico }) {
  const { entradas, desfazer, podeDesfazer } = useHistorico()
  const [modulo, setModulo] = useState(moduloInicial ?? "Todos")
  const [busca, setBusca] = useState("")
  const [aviso, setAviso] = useState("")
  useEffect(() => { if (aberto) setModulo(moduloInicial ?? "Todos") }, [aberto, moduloInicial])
  if (!aberto) return null
  const grupos: Record<string, ModuloHistorico[]> = {
    Cadastros: ["Tecidos", "Aviamentos", "Modelagem", "Beneficiamentos", "Fornecedores", "Clientes"],
    Estoque: ["Estoque"], Taxas: ["Taxas de pagamento"], Resíduos: ["Resíduos"], Acesso: ["Acesso"], Engenharia: ["Ficha técnica"],
  }
  const filtradas = entradas.filter((entrada) => {
    const porModulo = modulo === "Todos" || grupos[modulo]?.includes(entrada.modulo) || entrada.modulo === modulo
    return porModulo && `${entrada.resumo} ${entrada.usuarioNome} ${entrada.alvoRotulo}`.toLowerCase().includes(busca.toLowerCase())
  })
  return <div className="modal-layer"><button className="modal-backdrop" onClick={onClose} aria-label="Fechar histórico" /><aside className="history-panel activity-history"><div className="panel-head"><div><span>RASTREABILIDADE</span><h2>Histórico de atividades</h2></div><button onClick={onClose}>×</button></div><div className="history-filters"><select value={modulo} onChange={(event) => setModulo(event.target.value)}><option>Todos</option>{moduloInicial ? <option>{moduloInicial}</option> : ["Cadastros", "Engenharia", "Estoque", "Taxas", "Resíduos", "Acesso"].map((item) => <option key={item}>{item}</option>)}</select><input value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar atividade..." /></div><div className="activity-list">{filtradas.map((entrada) => <article className={entrada.revertidaEm ? "reverted" : ""} key={entrada.id}><div><span className="profile-badge">{entrada.perfil === "admin" ? "Administrador" : "Funcionário"}</span><time>{new Date(entrada.quando).toLocaleString("pt-BR")}</time></div><b>{entrada.resumo}</b><small>{entrada.usuarioNome} · {entrada.modulo}</small>{entrada.revertidaEm && <small>Desfeita por {entrada.revertidaPor} em {new Date(entrada.revertidaEm).toLocaleString("pt-BR")}</small>}{podeDesfazer(entrada) && <button onClick={() => { const erro = desfazer(entrada.id); setAviso(erro ?? "Ação desfeita."); window.setTimeout(() => setAviso(""), 2400) }}>Desfazer</button>}</article>)}{!filtradas.length && <p>Nenhuma atividade registrada.</p>}</div></aside>{aviso && <div className="module-toast">{aviso}</div>}</div>
}
