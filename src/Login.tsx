import { useState, type FormEvent } from "react"
import { ROTULO_PERFIL, USUARIOS_MOCK, useAuth, type Perfil } from "./auth"
import logoFabrika from "./assets/fabrika-logo.svg"

export default function Login() {
  const { entrar } = useAuth()
  const [perfil, setPerfil] = useState<Perfil>("funcionario")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState("")
  const [carregando, setCarregando] = useState(false)
  const [aviso, setAviso] = useState(false)

  const submit = (event?: FormEvent, credenciais?: { email: string; senha: string; perfil: Perfil }) => {
    event?.preventDefault()
    const dados = credenciais ?? { email, senha, perfil }
    setEmail(dados.email)
    setSenha(dados.senha)
    setPerfil(dados.perfil)
    setErro("")
    setCarregando(true)
    window.setTimeout(() => {
      const mensagem = entrar(dados.email, dados.senha, dados.perfil)
      setErro(mensagem ?? "")
      setCarregando(false)
    }, 600)
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <img className="login-brand-logo" src={logoFabrika} alt="FBK Fabrika" />
          <span className="login-brand-tagline">produção inteligente</span>
        </div>
        <div className="login-heading"><h1>Entrar</h1><p>Acesse o sistema de produção</p></div>
        <div className="profile-selector" role="radiogroup" aria-label="Perfil de acesso">
          {(["admin", "funcionario"] as Perfil[]).map((item) => (
            <button type="button" role="radio" aria-checked={perfil === item} className={perfil === item ? "active" : ""} onClick={() => setPerfil(item)} key={item}>
              {ROTULO_PERFIL[item]}
            </button>
          ))}
        </div>
        <label><span>Usuário ou e-mail</span><input autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label><span>Senha</span><div className="password-field"><input type={mostrarSenha ? "text" : "password"} autoComplete="current-password" value={senha} onChange={(event) => setSenha(event.target.value)} required /><button type="button" onClick={() => setMostrarSenha(!mostrarSenha)}>{mostrarSenha ? "Ocultar" : "Mostrar"}</button></div></label>
        <button type="button" className="forgot-password" onClick={() => { setAviso(true); window.setTimeout(() => setAviso(false), 2400) }}>Esqueci minha senha</button>
        <div className="login-error" aria-live="polite">{erro}</div>
        <button className="primary-action login-submit" disabled={carregando}>{carregando ? "Entrando..." : "Entrar"}</button>
        <div className="demo-access">
          <b>Acesso de demonstração (somente protótipo)</b>
          <button type="button" onClick={() => submit(undefined, { email: USUARIOS_MOCK[0].email, senha: USUARIOS_MOCK[0].senha, perfil: "admin" })}>Entrar como Administrador</button>
          <button type="button" onClick={() => submit(undefined, { email: USUARIOS_MOCK[1].email, senha: USUARIOS_MOCK[1].senha, perfil: "funcionario" })}>Entrar como Funcionário</button>
        </div>
      </form>
      {aviso && <div className="module-toast">Disponível na versão final</div>}
    </main>
  )
}
