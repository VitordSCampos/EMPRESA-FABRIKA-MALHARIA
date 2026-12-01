import { createContext, useContext, useMemo, type ReactNode } from "react"
import { useEstadoPersistente } from "./armazenamento"

export type CategoriaMaterial = "tecido" | "aviamento" | "beneficiamento"

export type Material = {
  nome: string
  codigo: string
  unidade: string
  preco: number
}

export type ProdutoGlobal = {
  nome: string
  codigo: string
  versao: string
}

export type ParametrosGlobais = {
  perdaPercentual: number
  reaproveitamentoPercentual: number
  reciclagemPercentual: number
  impostosPercentual: number
  comissaoPercentual: number
  fretePorPeca: number
  margemPercentual: number
  taxaCartaoPercentual: number
  custoReferencia: number
}

export const CATALOGO_MATERIAIS: Record<CategoriaMaterial, Material[]> = {
  tecido: [
    { nome: "Meia malha algodão", codigo: "TEC-001", unidade: "m", preco: 32 },
    { nome: "Ribana 2x1", codigo: "TEC-002", unidade: "m", preco: 28 },
    { nome: "Moletom flanelado", codigo: "TEC-003", unidade: "m", preco: 45 },
    { nome: "Piquet", codigo: "TEC-004", unidade: "m", preco: 36 },
  ],
  aviamento: [
    { nome: "Botão 4 furos", codigo: "AVI-001", unidade: "un", preco: 0.35 },
    { nome: "Zíper 20 cm", codigo: "AVI-002", unidade: "un", preco: 2.1 },
    { nome: "Etiqueta tecida", codigo: "AVI-003", unidade: "un", preco: 0.6 },
    { nome: "Elástico", codigo: "AVI-004", unidade: "m", preco: 1.2 },
  ],
  beneficiamento: [
    { nome: "Estampa silk", codigo: "BEN-001", unidade: "peça", preco: 4.5 },
    { nome: "Bordado", codigo: "BEN-002", unidade: "peça", preco: 6 },
    { nome: "Tingimento", codigo: "BEN-003", unidade: "peça", preco: 3.2 },
  ],
}

const PRODUTO_INICIAL: ProdutoGlobal = {
  nome: "",
  codigo: "",
  versao: "1.0",
}

const PARAMETROS_INICIAIS: ParametrosGlobais = {
  perdaPercentual: 0,
  reaproveitamentoPercentual: 0,
  reciclagemPercentual: 0,
  impostosPercentual: 0,
  comissaoPercentual: 0,
  fretePorPeca: 0,
  margemPercentual: 0,
  taxaCartaoPercentual: 0,
  custoReferencia: 0,
}

type ConfiguracaoGlobalContexto = {
  materiais: typeof CATALOGO_MATERIAIS
  produto: ProdutoGlobal
  parametros: ParametrosGlobais
  atualizarProduto: (alteracoes: Partial<ProdutoGlobal>) => void
  atualizarParametros: (alteracoes: Partial<ParametrosGlobais>) => void
  adicionarMaterial: (categoria: CategoriaMaterial, material: Material) => void
}

const ContextoConfiguracaoGlobal = createContext<ConfiguracaoGlobalContexto | null>(null)

export function ConfiguracaoGlobalProvider({ children }: { children: ReactNode }) {
  const [produto, setProduto] = useEstadoPersistente("configuracao.produto", PRODUTO_INICIAL)
  const [parametros, setParametros] = useEstadoPersistente("configuracao.parametros", PARAMETROS_INICIAIS)
  const [materiais, setMateriais] = useEstadoPersistente<Record<CategoriaMaterial, Material[]>>("configuracao.materiais", { tecido: [], aviamento: [], beneficiamento: [] })

  const value = useMemo<ConfiguracaoGlobalContexto>(() => ({
    materiais,
    produto,
    parametros,
    atualizarProduto: (alteracoes) => setProduto((atual) => ({ ...atual, ...alteracoes })),
    atualizarParametros: (alteracoes) => setParametros((atual) => ({ ...atual, ...alteracoes })),
    adicionarMaterial: (categoria, material) => setMateriais((atual) => ({ ...atual, [categoria]: [...atual[categoria], material] })),
  }), [produto, parametros, materiais])

  return <ContextoConfiguracaoGlobal.Provider value={value}>{children}</ContextoConfiguracaoGlobal.Provider>
}

export function useConfiguracaoGlobal() {
  const contexto = useContext(ContextoConfiguracaoGlobal)
  if (!contexto) throw new Error("useConfiguracaoGlobal deve ser usado dentro de ConfiguracaoGlobalProvider")
  return contexto
}
