import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useHistorico, type EntradaHistorico, type ModuloHistorico } from "./historico"
import { useEstoque } from "./estoque"
import { useEstadoPersistente } from "./armazenamento"

export const NOMES_CADASTRO = ["Tecidos", "Aviamentos", "Modelagem", "Beneficiamentos", "Fornecedores", "Clientes"] as const
export type NomeCadastro = typeof NOMES_CADASTRO[number]
type State = Record<string, { rows: string[][]; excluidos: { row: string[]; index: number }[] }>
type ContextValue = { dados: State; inicializar: (nome: NomeCadastro, rows: string[][]) => void; criar: (nome: NomeCadastro, row: string[]) => void; excluir: (nome: NomeCadastro, codigo: string) => void; restaurar: (nome: NomeCadastro, codigo: string) => void; atualizarStatus: (nome: NomeCadastro, codigo: string, status: string, dateIndex?: number) => void }
const Context = createContext<ContextValue | null>(null)
export function CadastrosProvider({ children }: { children: ReactNode }) {
  const [dados, setDados] = useEstadoPersistente<State>("cadastros.dados", {})
  const { registrar, registrarReversor } = useHistorico()
  const { marcarExcluido } = useEstoque()
  const inicializar = (nome: NomeCadastro, rows: string[][]) => setDados((current) => current[nome] ? current : { ...current, [nome]: { rows: rows.map((row) => [...row]), excluidos: [] } })
  const criar = (nome: NomeCadastro, row: string[]) => {
    setDados((current) => ({ ...current, [nome]: { ...current[nome], rows: [...current[nome].rows, row] } }))
    registrar({ modulo: nome, acao: "criou", alvoId: `${nome}:${row[0]}`, alvoRotulo: `${row[0]} · ${row[1]}`, resumo: `Criou ${row[0]} · ${row[1]}`, depois: row, reversivel: true })
  }
  const excluir = (nome: NomeCadastro, codigo: string) => {
    const state = dados[nome]; const index = state?.rows.findIndex((row) => row[0] === codigo) ?? -1; if (index < 0) return
    const row = state.rows[index]; if (nome === "Tecidos" || nome === "Aviamentos") marcarExcluido(codigo, true)
    registrar({ modulo: nome, acao: "excluiu", alvoId: `${nome}:${codigo}`, alvoRotulo: `${codigo} · ${row[1]}`, resumo: `Excluiu ${codigo} · ${row[1]}`, antes: { row, index }, reversivel: true })
    setDados((current) => ({ ...current, [nome]: { rows: current[nome].rows.filter((item) => item[0] !== codigo), excluidos: [...current[nome].excluidos, { row, index }] } }))
  }
  const restaurar = (nome: NomeCadastro, codigo: string) => setDados((current) => {
    const state = current[nome]; const deleted = state.excluidos.find((item) => item.row[0] === codigo); if (!deleted) return current
    const rows = [...state.rows]; rows.splice(deleted.index, 0, deleted.row); if (nome === "Tecidos" || nome === "Aviamentos") marcarExcluido(codigo, false)
    return { ...current, [nome]: { rows, excluidos: state.excluidos.filter((item) => item.row[0] !== codigo) } }
  })
  const atualizarStatus = (nome: NomeCadastro, codigo: string, status: string, dateIndex?: number) => {
    const state = dados[nome]; const original = state?.rows.find((row) => row[0] === codigo); if (!original) return
    const row = [...original]; const antes = { status: row[row.length - 1], data: dateIndex !== undefined ? row[dateIndex] : undefined }; row[row.length - 1] = status
    if (dateIndex !== undefined) row[dateIndex] = new Date().toLocaleDateString("pt-BR")
    registrar({ modulo: nome, acao: "alterou status", alvoId: `${nome}:${codigo}`, alvoRotulo: `${codigo} · ${row[1]}`, resumo: `Status de ${codigo} alterado para ${status}`, antes, depois: { status, data: dateIndex !== undefined ? row[dateIndex] : undefined }, reversivel: true })
    setDados((current) => ({ ...current, [nome]: { ...current[nome], rows: current[nome].rows.map((item) => item[0] === codigo ? row : item) } }))
  }
  useEffect(() => {
    const cleanups = NOMES_CADASTRO.map((nome) => registrarReversor(nome as ModuloHistorico, (entrada: EntradaHistorico) => {
      const codigo = entrada.alvoId.split(":").slice(1).join(":")
      if (entrada.acao === "criou") excluirSemHistorico(nome, codigo)
      else if (entrada.acao === "excluiu") restaurar(nome, codigo)
      else if (entrada.acao === "alterou status") {
        const antes = entrada.antes as { status: string; data?: string }
        setDados((current) => ({ ...current, [nome]: { ...current[nome], rows: current[nome].rows.map((row) => row[0] === codigo ? row.map((cell, index) => index === row.length - 1 ? antes.status : index === row.length - 2 && antes.data ? antes.data : cell) : row) } }))
      }
      return null
    }))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [dados])
  const excluirSemHistorico = (nome: NomeCadastro, codigo: string) => setDados((current) => ({ ...current, [nome]: { ...current[nome], rows: current[nome].rows.filter((row) => row[0] !== codigo) } }))
  return <Context.Provider value={useMemo(() => ({ dados, inicializar, criar, excluir, restaurar, atualizarStatus }), [dados])}>{children}</Context.Provider>
}
export function useCadastro(nome: NomeCadastro, seed: string[][]) {
  const context = useContext(Context); if (!context) throw new Error("useCadastro requer CadastrosProvider")
  useEffect(() => context.inicializar(nome, seed), [nome])
  return { rows: context.dados[nome]?.rows ?? seed, excluidos: context.dados[nome]?.excluidos.map((item) => item.row) ?? [], criar: (row: string[]) => context.criar(nome, row), excluir: (codigo: string) => context.excluir(nome, codigo), restaurar: (codigo: string) => context.restaurar(nome, codigo), atualizarStatus: (codigo: string, status: string, dateIndex?: number) => context.atualizarStatus(nome, codigo, status, dateIndex) }
}
