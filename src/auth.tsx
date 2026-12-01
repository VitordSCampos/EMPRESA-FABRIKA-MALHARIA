import { createContext, useContext, useMemo, useState, type ReactNode } from "react"

export type Perfil = "admin" | "funcionario"

export interface Usuario {
  id: string
  nome: string
  cargo: string
  email: string
  senha: string
  perfil: Perfil
}

export const USUARIOS_MOCK: Usuario[] = [
  // Senhas em texto puro existem somente neste protótipo sem backend.
  { id: "u1", nome: "Gestora (demonstração)", cargo: "Gestora", email: "ana@fabrika.demo", senha: "admin123", perfil: "admin" },
  { id: "u2", nome: "Funcionário (demonstração)", cargo: "Cooperador", email: "coop@fabrika.demo", senha: "coop123", perfil: "funcionario" },
]

export const ROTULO_PERFIL: Record<Perfil, string> = {
  admin: "Administrador",
  funcionario: "Funcionário / Cooperador",
}

export type Acao =
  | "estoque.ver"
  | "estoque.entrada"
  | "estoque.saida"
  | "estoque.ajuste"
  | "estoque.alertas"
  | "taxas.aplicar"
  | "taxas.editar"
  | "cadastro.excluir"
  | "historico.desfazer"
  | "solicitacoes.responder"

export function can(perfil: Perfil, acao: Acao) {
  if (perfil === "admin") return true
  return ["estoque.ver", "estoque.entrada", "estoque.saida", "taxas.aplicar"].includes(acao)
}

type AuthContextValue = {
  usuario: Usuario | null
  entrar: (email: string, senha: string, perfilSelecionado: Perfil) => string | null
  sair: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const SESSION_KEY = "fabrika.usuario"

function readSession() {
  try {
    const id = sessionStorage.getItem(SESSION_KEY)
    return USUARIOS_MOCK.find((usuario) => usuario.id === id) ?? null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(readSession)

  const entrar = (email: string, senha: string, perfilSelecionado: Perfil) => {
    const conta = USUARIOS_MOCK.find(
      (item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.senha === senha,
    )
    if (!conta) return "Usuário ou senha incorretos."
    if (perfilSelecionado === "admin" && conta.perfil !== "admin")
      return "Esta conta não tem acesso de administrador."
    if (perfilSelecionado === "funcionario" && conta.perfil === "admin")
      return 'Esta conta é de administrador. Selecione "Administrador" para entrar.'
    setUsuario(conta)
    try {
      sessionStorage.setItem(SESSION_KEY, conta.id)
    } catch {
      // A sessão continua em memória quando o armazenamento não está disponível.
    }
    return null
  }

  const sair = () => {
    setUsuario(null)
    try {
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // Sem ação: o estado em memória já foi encerrado.
    }
  }

  const value = useMemo(() => ({ usuario, entrar, sair }), [usuario])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider")
  return context
}
