import { useEffect, useState, type Dispatch, type SetStateAction } from "react"

// A versão de apresentação usa um espaço próprio e não apaga dados anteriores.
const PREFIXO = "fabrika.apresentacao.v1."

export function lerLocal<T>(chave: string, valorInicial: T): T {
  try {
    const salvo = localStorage.getItem(`${PREFIXO}${chave}`)
    return salvo ? (JSON.parse(salvo) as T) : valorInicial
  } catch {
    return valorInicial
  }
}

export function salvarLocal<T>(chave: string, valor: T) {
  try {
    localStorage.setItem(`${PREFIXO}${chave}`, JSON.stringify(valor))
  } catch {
    // O aplicativo segue funcional mesmo se o navegador bloquear o armazenamento.
  }
}

export function useEstadoPersistente<T>(chave: string, valorInicial: T): [T, Dispatch<SetStateAction<T>>] {
  const [valor, setValor] = useState<T>(() => lerLocal(chave, valorInicial))
  useEffect(() => salvarLocal(chave, valor), [chave, valor])
  return [valor, setValor]
}

export function limparDadosLocais() {
  try {
    Object.keys(localStorage)
      .filter((chave) => chave.startsWith(PREFIXO))
      .forEach((chave) => localStorage.removeItem(chave))
  } catch {
    // Não há dados persistidos para remover.
  }
}
