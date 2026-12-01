import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useHistorico, type EntradaHistorico } from "./historico"
import { usePermissoes } from "./permissoes"
import { useEstadoPersistente } from "./armazenamento"

export type GrupoTaxa = "cartao" | "pix" | "boleto" | "link_marketplace" | "antecipacao" | "outras"
export type TaxaPagamento = { id: string; grupo: GrupoTaxa; nome: string; percentual: number; parcelasDe?: number; parcelasAte?: number; operadora?: string; aplicada: boolean }
export const TAXAS_INICIAIS: TaxaPagamento[] = [
  { id: "tax-1", grupo: "cartao", nome: "Crédito à vista", percentual: 3.2, operadora: "Operadora principal", aplicada: true },
  { id: "tax-2", grupo: "cartao", nome: "Débito (exemplo)", percentual: 1.5, aplicada: false },
  { id: "tax-3", grupo: "cartao", nome: "Crédito parcelado 2–6x (exemplo)", percentual: 4.2, parcelasDe: 2, parcelasAte: 6, aplicada: false },
  { id: "tax-4", grupo: "cartao", nome: "Crédito parcelado 7–12x (exemplo)", percentual: 5.6, parcelasDe: 7, parcelasAte: 12, aplicada: false },
  { id: "tax-5", grupo: "pix", nome: "PIX (exemplo)", percentual: 0.99, aplicada: false },
  { id: "tax-6", grupo: "boleto", nome: "Boleto (exemplo)", percentual: 1.5, aplicada: false },
  { id: "tax-7", grupo: "link_marketplace", nome: "Link / marketplace (exemplo)", percentual: 4.9, aplicada: false },
  { id: "tax-8", grupo: "antecipacao", nome: "Antecipação (exemplo)", percentual: 1.8, aplicada: false },
]
export const totalTaxasAplicado = (taxas: TaxaPagamento[]) => taxas.filter((taxa) => taxa.aplicada).reduce((total, taxa) => total + taxa.percentual, 0)
type ContextValue = { taxas: TaxaPagamento[]; aplicar: (id: string, aplicada: boolean) => void; salvar: (taxa: TaxaPagamento) => void; excluir: (id: string) => void }
const Context = createContext<ContextValue | null>(null)
export function TaxasProvider({ children }: { children: ReactNode }) {
  const [taxas, setTaxas] = useEstadoPersistente<TaxaPagamento[]>("taxas.pagamento", [])
  const { registrar, registrarReversor } = useHistorico()
  const { registrarAplicador } = usePermissoes()
  const aplicar = (id: string, aplicada: boolean) => {
    const antes = taxas.find((item) => item.id === id); if (!antes) return
    const depois = { ...antes, aplicada }; setTaxas((current) => current.map((item) => item.id === id ? depois : item))
    registrar({ modulo: "Taxas de pagamento", acao: "aplicou taxa", alvoId: id, alvoRotulo: antes.nome, resumo: `${aplicada ? "Aplicou" : "Removeu"} ${antes.nome} da precificação`, antes, depois, reversivel: true })
  }
  const salvar = (taxa: TaxaPagamento) => {
    const antes = taxas.find((item) => item.id === taxa.id)
    setTaxas((current) => antes ? current.map((item) => item.id === taxa.id ? taxa : item) : [...current, taxa])
    registrar({ modulo: "Taxas de pagamento", acao: antes ? "editou taxa" : "criou taxa", alvoId: taxa.id, alvoRotulo: taxa.nome, resumo: `${antes ? "Editou" : "Criou"} taxa ${taxa.nome}`, antes, depois: taxa, reversivel: true })
  }
  const excluir = (id: string) => {
    const index = taxas.findIndex((item) => item.id === id); if (index < 0) return
    const antes = taxas[index]; setTaxas((current) => current.filter((item) => item.id !== id))
    registrar({ modulo: "Taxas de pagamento", acao: "excluiu taxa", alvoId: id, alvoRotulo: antes.nome, resumo: `Excluiu taxa ${antes.nome}`, antes: { taxa: antes, index }, reversivel: true })
  }
  useEffect(() => registrarReversor("Taxas de pagamento", (entrada: EntradaHistorico) => {
    const antes = entrada.antes as TaxaPagamento | { taxa: TaxaPagamento; index: number } | undefined
    const depois = entrada.depois as TaxaPagamento | undefined
    if (entrada.acao === "criou taxa" && depois) setTaxas((current) => current.filter((item) => item.id !== depois.id))
    else if (entrada.acao === "excluiu taxa" && antes && "taxa" in antes) setTaxas((current) => { const next = [...current]; next.splice(antes.index, 0, antes.taxa); return next })
    else if (antes && !("taxa" in antes)) setTaxas((current) => current.map((item) => item.id === antes.id ? antes : item))
    return null
  }), [])
  useEffect(() => registrarAplicador("taxas.editar", (solicitacao) => {
    const proposta = solicitacao.proposta as Partial<TaxaPagamento>
    if (solicitacao.alvoId === "nova") salvar({ id: `tax-${Date.now()}`, grupo: proposta.grupo ?? "outras", nome: proposta.nome ?? "Nova taxa", percentual: proposta.percentual ?? 0, aplicada: false })
    else {
      const atual = taxas.find((item) => item.id === solicitacao.alvoId)
      if (atual) salvar({ ...atual, percentual: proposta.percentual ?? atual.percentual })
    }
  }), [taxas])
  return <Context.Provider value={useMemo(() => ({ taxas, aplicar, salvar, excluir }), [taxas])}>{children}</Context.Provider>
}
export function useTaxas() { const context = useContext(Context); if (!context) throw new Error("useTaxas requer TaxasProvider"); return context }
