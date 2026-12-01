import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useAuth } from "./auth"
import { useHistorico, type EntradaHistorico } from "./historico"
import { useEstadoPersistente } from "./armazenamento"

export type CategoriaEstoque = "Tecidos" | "Aviamentos"
export type StatusItem = "OK" | "Baixo" | "Crítico"

export interface ItemEstoque {
  id: string
  nome: string
  categoria: CategoriaEstoque
  unidade: "m" | "un"
  saldo: number
  minimo: number
  criticoPercent: number
  excluido?: boolean
}

export type TipoMovimentacao = "entrada" | "saida" | "limite"

export interface MovimentacaoEstoque {
  id: string
  itemId: string
  tipo: TipoMovimentacao
  quantidade?: number
  saldoAnterior?: number
  saldoPosterior?: number
  motivo?: string
  fornecedor?: string
  observacao?: string
  descricao?: string
  usuario: string
  criadoEm: string
}

export type ConfigAlertas = {
  email: boolean
  whatsapp: boolean
  destinatarios: "admins" | "todos"
}

const SEED: ItemEstoque[] = [
  { id: "TEC-001", nome: "Meia malha algodão", categoria: "Tecidos", unidade: "m", saldo: 842, minimo: 250, criticoPercent: 50 },
  { id: "TEC-002", nome: "Ribana 2x1", categoria: "Tecidos", unidade: "m", saldo: 126, minimo: 150, criticoPercent: 50 },
  { id: "TEC-003", nome: "Moletom flanelado", categoria: "Tecidos", unidade: "m", saldo: 64, minimo: 180, criticoPercent: 50 },
  { id: "TEC-004", nome: "Piquet", categoria: "Tecidos", unidade: "m", saldo: 318, minimo: 200, criticoPercent: 50 },
  { id: "AVI-001", nome: "Botão 4 furos", categoria: "Aviamentos", unidade: "un", saldo: 4820, minimo: 1000, criticoPercent: 50 },
  { id: "AVI-002", nome: "Zíper 20 cm", categoria: "Aviamentos", unidade: "un", saldo: 148, minimo: 200, criticoPercent: 50 },
  { id: "AVI-003", nome: "Etiqueta tecida", categoria: "Aviamentos", unidade: "un", saldo: 2360, minimo: 500, criticoPercent: 50 },
  { id: "AVI-004", nome: "Elástico", categoria: "Aviamentos", unidade: "m", saldo: 82, minimo: 180, criticoPercent: 50 },
]

export function calcularStatus(item: ItemEstoque): StatusItem {
  if (item.minimo <= 0) return item.saldo <= 0 ? "Crítico" : "OK"
  if (item.saldo <= item.minimo * (item.criticoPercent / 100)) return "Crítico"
  if (item.saldo < item.minimo) return "Baixo"
  return "OK"
}

export const itemAbaixoDoMinimo = (item: ItemEstoque) => calcularStatus(item) !== "OK"
export const nivel = (item: ItemEstoque) =>
  item.minimo <= 0 ? 100 : Math.round(Math.min(item.saldo / item.minimo, 1) * 100)

type EstoqueContextValue = {
  itens: ItemEstoque[]
  movimentacoes: MovimentacaoEstoque[]
  abaixoDoMinimo: ItemEstoque[]
  registrarEntrada: (itemId: string, quantidade: number, fornecedor: string, observacao?: string) => ItemEstoque
  registrarSaida: (itemId: string, quantidade: number, motivo: string, observacao?: string) => ItemEstoque
  ajustarLimites: (itemId: string, minimo: number, criticoPercent: number) => ItemEstoque
  config: ConfigAlertas
  setConfig: (config: ConfigAlertas) => void
  alertasNaoLidos: boolean
  marcarLidos: () => void
  alertasSimulados: string[]
  foco: { itemId: string; nonce: number } | null
  pedirFoco: (itemId: string) => void
  marcarExcluido: (itemId: string, excluido: boolean) => void
}

const EstoqueContext = createContext<EstoqueContextValue | null>(null)
const rank: Record<StatusItem, number> = { OK: 0, Baixo: 1, Crítico: 2 }

export function EstoqueProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  const { registrar: registrarHistorico, registrarReversor } = useHistorico()
  const [itens, setItens] = useEstadoPersistente<ItemEstoque[]>("estoque.itens", [])
  const [movimentacoes, setMovimentacoes] = useEstadoPersistente<MovimentacaoEstoque[]>("estoque.movimentacoes", [])
  const [config, setConfigState] = useEstadoPersistente<ConfigAlertas>("estoque.alertas.configuracao", { email: false, whatsapp: false, destinatarios: "admins" })
  const [alertasNaoLidos, setAlertasNaoLidos] = useEstadoPersistente("estoque.alertas.naoLidos", false)
  const [alertasSimulados, setAlertasSimulados] = useEstadoPersistente<string[]>("estoque.alertas.simulados", [])
  const [foco, setFoco] = useState<{ itemId: string; nonce: number } | null>(null)

  const registrar = (
    itemId: string,
    update: (item: ItemEstoque) => ItemEstoque,
    movement: Omit<MovimentacaoEstoque, "id" | "usuario" | "criadoEm">,
  ) => {
    const atual = itens.find((item) => item.id === itemId)!
    const atualizado = update(atual)
    setItens((current) => current.map((item) => (item.id === itemId ? atualizado : item)))
    setMovimentacoes((current) => [{
      ...movement,
      id: `MOV-${Date.now()}`,
      usuario: usuario?.nome ?? "Usuário",
      criadoEm: new Date().toISOString(),
    }, ...current])
    registrarHistorico({
      modulo: "Estoque", acao: movement.tipo === "entrada" ? "registrou entrada" : movement.tipo === "saida" ? "registrou saída" : "alterou mínimo",
      alvoId: itemId, alvoRotulo: atual.nome,
      resumo: movement.tipo === "entrada" ? `Entrada de ${movement.quantidade} ${atual.unidade} em ${atual.nome}` : movement.tipo === "saida" ? `Saída de ${movement.quantidade} ${atual.unidade} em ${atual.nome}` : `Alterou mínimo de ${atual.nome}`,
      antes: movement.tipo === "limite" ? { minimo: atual.minimo, criticoPercent: atual.criticoPercent } : undefined,
      depois: movement.tipo === "limite" ? { minimo: atualizado.minimo, criticoPercent: atualizado.criticoPercent } : undefined,
      reversivel: movement.tipo === "limite",
    })
    if (rank[calcularStatus(atualizado)] > rank[calcularStatus(atual)]) {
      setAlertasNaoLidos(true)
      const canais = [
        config.email ? "Alerta enviado por e-mail (simulado)" : "",
        config.whatsapp ? "Alerta enviado por WhatsApp (simulado)" : "",
      ].filter(Boolean)
      if (canais.length) setAlertasSimulados((current) => [...canais, ...current].slice(0, 5))
    }
    return atualizado
  }

  const registrarEntrada = (itemId: string, quantidade: number, fornecedor: string, observacao?: string) => {
    const atual = itens.find((item) => item.id === itemId)!
    return registrar(itemId, (item) => ({ ...item, saldo: item.saldo + quantidade }), {
      itemId, tipo: "entrada", quantidade, fornecedor, observacao,
      saldoAnterior: atual.saldo, saldoPosterior: atual.saldo + quantidade,
    })
  }

  const registrarSaida = (itemId: string, quantidade: number, motivo: string, observacao?: string) => {
    const atual = itens.find((item) => item.id === itemId)!
    return registrar(itemId, (item) => ({ ...item, saldo: item.saldo - quantidade }), {
      itemId, tipo: "saida", quantidade, motivo, observacao,
      saldoAnterior: atual.saldo, saldoPosterior: atual.saldo - quantidade,
    })
  }

  const ajustarLimites = (itemId: string, minimo: number, criticoPercent: number) => {
    const atual = itens.find((item) => item.id === itemId)!
    return registrar(itemId, (item) => ({ ...item, minimo, criticoPercent }), {
      itemId, tipo: "limite",
      descricao: `Mínimo de ${atual.minimo} ${atual.unidade} para ${minimo} ${atual.unidade}; ponto crítico ${criticoPercent}%`,
    })
  }

  useEffect(() => registrarReversor("Estoque", (entrada: EntradaHistorico) => {
    if (entrada.acao !== "alterou mínimo") return "Esta movimentação não pode ser desfeita."
    const antes = entrada.antes as { minimo: number; criticoPercent: number }
    setItens((current) => current.map((item) => item.id === entrada.alvoId ? { ...item, ...antes } : item))
    return null
  }), [])

  const abaixoDoMinimo = useMemo(() => itens.filter((item) => !item.excluido && itemAbaixoDoMinimo(item)).sort((a, b) => {
    const status = rank[calcularStatus(b)] - rank[calcularStatus(a)]
    return status || a.saldo / a.minimo - b.saldo / b.minimo
  }), [itens])

  const value = useMemo<EstoqueContextValue>(() => ({
    itens, movimentacoes, abaixoDoMinimo, registrarEntrada, registrarSaida,
    ajustarLimites, config,
    setConfig: (next) => setConfigState(next),
    alertasNaoLidos, marcarLidos: () => setAlertasNaoLidos(false),
    alertasSimulados, foco, pedirFoco: (itemId) => setFoco({ itemId, nonce: Date.now() }),
    marcarExcluido: (itemId, excluido) => setItens((current) => current.map((item) => item.id === itemId ? { ...item, excluido } : item)),
  }), [itens, movimentacoes, abaixoDoMinimo, config, alertasNaoLidos, alertasSimulados, foco])

  return <EstoqueContext.Provider value={value}>{children}</EstoqueContext.Provider>
}

export function useEstoque() {
  const context = useContext(EstoqueContext)
  if (!context) throw new Error("useEstoque deve ser usado dentro de EstoqueProvider")
  return context
}

export const formatarQuantidade = (valor: number, unidade: string) =>
  `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} ${unidade}`
