import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useAuth } from "./auth"
import { useHistorico } from "./historico"
import { useEstadoPersistente } from "./armazenamento"

export type AcaoSensivel = "estoque.ajuste" | "taxas.editar" | "cadastro.excluir"
export type TipoSolicitacao = "autorizacao" | "atualizacao"
export type StatusSolicitacao = "pendente" | "autorizada" | "usada" | "expirada" | "recusada" | "cancelada" | "aplicada"
export interface Solicitacao {
  id: string; tipo: TipoSolicitacao; acao: AcaoSensivel; alvoId: string; alvoRotulo: string; descricao: string
  motivo?: string; proposta?: unknown; solicitanteId: string; solicitanteNome: string; criadaEm: string
  status: StatusSolicitacao; respondidaPor?: string; respondidaEm?: string; expiraEm?: string; usadaEm?: string
  lidaPeloSolicitante: boolean; lidaPeloGestor: boolean
}
export const TTL_AUTORIZACAO_MIN = 15
type Req = { acao: AcaoSensivel; alvoId: string; alvoRotulo: string; descricao: string }
type Intent = { acao: AcaoSensivel; alvoId: string; nonce: number } | null
type ContextValue = {
  exigir: (req: Req, aoLiberar: () => void) => void; consumir: (acao: AcaoSensivel, alvoId: string) => void
  autorizacaoValida: (acao: AcaoSensivel, alvoId: string) => Solicitacao | null; solicitar: (dados: Partial<Solicitacao> & Req & { tipo: TipoSolicitacao }) => void
  autorizar: (id: string) => void; recusar: (id: string) => void; aplicarAtualizacao: (id: string) => void; cancelar: (id: string) => void
  pendentesParaGestor: Solicitacao[]; doUsuarioAtual: Solicitacao[]; temNaoLidas: boolean; marcarLidas: () => void
  intencao: Intent; pedirIntencao: (acao: AcaoSensivel, alvoId: string) => void
  registrarAplicador: (acao: AcaoSensivel, fn: (solicitacao: Solicitacao) => void) => () => void
}
const Context = createContext<ContextValue | null>(null)

export function PermissoesProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  const { registrar } = useHistorico()
  const [solicitacoes, setSolicitacoes] = useEstadoPersistente<Solicitacao[]>("permissoes.solicitacoes", [])
  const [dialogo, setDialogo] = useState<Req | null>(null)
  const [enviado, setEnviado] = useState(false)
  const [motivo, setMotivo] = useState("")
  const [modoAtualizacao, setModoAtualizacao] = useState(false)
  const [percentual, setPercentual] = useState(0)
  const [nomeTaxa, setNomeTaxa] = useState("")
  const [grupoTaxa, setGrupoTaxa] = useState("outras")
  const [intencao, setIntencao] = useState<Intent>(null)
  const aplicadores = useRef(new Map<AcaoSensivel, (solicitacao: Solicitacao) => void>())

  const log = (acao: string, solicitacao: Solicitacao, resumo: string) => registrar({ modulo: "Acesso", acao, alvoId: solicitacao.id, alvoRotulo: solicitacao.alvoRotulo, resumo, reversivel: false })
  const autorizacaoValida = (acao: AcaoSensivel, alvoId: string) => solicitacoes.find((item) => item.acao === acao && item.alvoId === alvoId && item.solicitanteId === usuario?.id && item.status === "autorizada" && !!item.expiraEm && new Date(item.expiraEm).getTime() > Date.now()) ?? null
  const exigir = (req: Req, aoLiberar: () => void) => {
    if (usuario?.perfil === "admin" || autorizacaoValida(req.acao, req.alvoId)) return aoLiberar()
    setDialogo(req); setEnviado(false); setMotivo(""); setModoAtualizacao(false)
  }
  const solicitar = (dados: Partial<Solicitacao> & Req & { tipo: TipoSolicitacao }) => {
    if (!usuario) return
    const nova: Solicitacao = { ...dados, id: `SOL-${Date.now()}`, solicitanteId: usuario.id, solicitanteNome: usuario.nome, criadaEm: new Date().toISOString(), status: "pendente", lidaPeloSolicitante: true, lidaPeloGestor: false } as Solicitacao
    setSolicitacoes((current) => [nova, ...current]); log("solicitou", nova, `${usuario.nome} solicitou: ${nova.descricao}`); setEnviado(true)
  }
  const responder = (id: string, status: "autorizada" | "recusada") => setSolicitacoes((current) => current.map((item) => {
    if (item.id !== id) return item
    const atualizada = { ...item, status, respondidaPor: usuario?.nome, respondidaEm: new Date().toISOString(), expiraEm: status === "autorizada" ? new Date(Date.now() + TTL_AUTORIZACAO_MIN * 60000).toISOString() : undefined, lidaPeloSolicitante: false, lidaPeloGestor: true }
    log(status === "autorizada" ? "autorizou" : "recusou", atualizada, `${usuario?.nome} ${status === "autorizada" ? "autorizou" : "recusou"}: ${item.descricao}`)
    return atualizada
  }))
  const aplicarAtualizacao = (id: string) => {
    const solicitacao = solicitacoes.find((item) => item.id === id)
    if (!solicitacao) return
    aplicadores.current.get(solicitacao.acao)?.(solicitacao)
    setSolicitacoes((current) => current.map((item) => item.id === id ? { ...item, status: "aplicada", respondidaPor: usuario?.nome, respondidaEm: new Date().toISOString(), lidaPeloSolicitante: false, lidaPeloGestor: true } : item))
    log("aplicou sugestão", solicitacao, `${usuario?.nome} aplicou sugestão de ${solicitacao.solicitanteNome}`)
  }
  useEffect(() => {
    if (!solicitacoes.some((item) => item.status === "autorizada")) return
    const interval = window.setInterval(() => setSolicitacoes((current) => current.map((item) => {
      if (item.status === "autorizada" && item.expiraEm && new Date(item.expiraEm).getTime() <= Date.now()) {
        const expirada = { ...item, status: "expirada" as const, lidaPeloSolicitante: false }
        log("expirou", expirada, `Autorização expirada: ${item.descricao}`)
        return expirada
      }
      return item
    })), 1000)
    return () => window.clearInterval(interval)
  }, [solicitacoes.some((item) => item.status === "autorizada")])
  const pendenteExistente = dialogo && solicitacoes.find((item) => item.solicitanteId === usuario?.id && item.acao === dialogo.acao && item.alvoId === dialogo.alvoId && item.status === "pendente")
  const pendentesParaGestor = usuario?.perfil === "admin" ? solicitacoes.filter((item) => item.status === "pendente") : []
  const doUsuarioAtual = solicitacoes.filter((item) => item.solicitanteId === usuario?.id).slice(0, 5)
  const temNaoLidas = usuario?.perfil === "admin" ? pendentesParaGestor.some((item) => !item.lidaPeloGestor) : doUsuarioAtual.some((item) => !item.lidaPeloSolicitante)
  const value = useMemo<ContextValue>(() => ({
    exigir, autorizacaoValida,
    consumir: (acao, alvoId) => {
      if (usuario?.perfil === "admin") return
      const valida = autorizacaoValida(acao, alvoId)
      if (!valida) return
      setSolicitacoes((current) => current.map((item) => item.id === valida.id ? { ...item, status: "usada", usadaEm: new Date().toISOString() } : item))
      log("usou autorização", valida, `${usuario?.nome} usou autorização: ${valida.descricao}`)
    },
    solicitar, autorizar: (id) => responder(id, "autorizada"), recusar: (id) => responder(id, "recusada"), aplicarAtualizacao,
    cancelar: (id) => setSolicitacoes((current) => current.map((item) => item.id === id && item.solicitanteId === usuario?.id && item.status === "pendente" ? { ...item, status: "cancelada" } : item)),
    pendentesParaGestor, doUsuarioAtual, temNaoLidas,
    marcarLidas: () => setSolicitacoes((current) => current.map((item) => usuario?.perfil === "admin" ? { ...item, lidaPeloGestor: true } : item.solicitanteId === usuario?.id ? { ...item, lidaPeloSolicitante: true } : item)),
    intencao, pedirIntencao: (acao, alvoId) => setIntencao({ acao, alvoId, nonce: Date.now() }),
    registrarAplicador: (acao, fn) => { aplicadores.current.set(acao, fn); return () => { if (aplicadores.current.get(acao) === fn) aplicadores.current.delete(acao) } },
  }), [solicitacoes, usuario, intencao])
  return <Context.Provider value={value}>{children}{dialogo && <div className="modal-layer"><button className="modal-backdrop" onClick={() => setDialogo(null)} aria-label="Fechar" /><div className="form-modal permission-dialog"><div className="drawer-head"><div><span>ACESSO</span><h2>Autorização do gestor(a) necessária</h2></div><button onClick={() => setDialogo(null)}>×</button></div>{enviado ? <><p>Notificação enviada. Você será avisado aqui quando o gestor(a) responder.</p><div className="drawer-actions"><button onClick={() => setDialogo(null)}>Fechar</button></div></> : pendenteExistente ? <><p>Solicitação enviada às {new Date(pendenteExistente.criadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Aguardando o gestor(a).</p><div className="drawer-actions"><button onClick={() => { value.cancelar(pendenteExistente.id); setDialogo(null) }}>Cancelar solicitação</button><button onClick={() => setDialogo(null)}>Fechar</button></div></> : <><p>{dialogo.descricao} precisa de permissão do gestor(a).</p><p>Deseja enviar uma notificação ao gestor(a) dentro do aplicativo?</p><small>A autorização vale para uma única alteração e expira em 15 minutos.</small><label><span>Motivo (opcional)</span><textarea value={motivo} onChange={(event) => setMotivo(event.target.value)} /></label>{dialogo.acao === "taxas.editar" && <div className="update-request"><button onClick={() => setModoAtualizacao(!modoAtualizacao)}>Pedir que o gestor(a) atualize</button>{modoAtualizacao && (dialogo.alvoId === "nova" ? <><label><span>Grupo</span><select value={grupoTaxa} onChange={(event) => setGrupoTaxa(event.target.value)}><option value="cartao">Cartão</option><option value="pix">PIX</option><option value="boleto">Boleto</option><option value="outras">Outras</option></select></label><label><span>Nome</span><input value={nomeTaxa} onChange={(event) => setNomeTaxa(event.target.value)} /></label></> : null)}{modoAtualizacao && <label><span>Novo percentual</span><input type="number" value={percentual} onChange={(event) => setPercentual(Number(event.target.value))} /></label>}</div>}<div className="drawer-actions"><button onClick={() => setDialogo(null)}>Cancelar</button><button onClick={() => solicitar({ ...dialogo, tipo: modoAtualizacao ? "atualizacao" : "autorizacao", motivo, proposta: modoAtualizacao ? dialogo.alvoId === "nova" ? { grupo: grupoTaxa, nome: nomeTaxa, percentual } : { percentual } : undefined })}>Enviar notificação</button></div></>}</div></div>}</Context.Provider>
}
export function usePermissoes() { const context = useContext(Context); if (!context) throw new Error("usePermissoes requer PermissoesProvider"); return context }
