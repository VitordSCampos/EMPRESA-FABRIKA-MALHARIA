import { useEffect, useMemo, useState } from "react"
import ModuleScreen from "./Modules"
import { ROTULO_PERFIL, can, useAuth } from "./auth"
import { calcularStatus, formatarQuantidade, useEstoque, type ItemEstoque } from "./estoque"
import { HistoricoPanel, useHistorico } from "./historico"
import { usePermissoes } from "./permissoes"
import { totalTaxasAplicado, useTaxas, type GrupoTaxa, type TaxaPagamento } from "./taxas"
import logoFabrika from "./assets/fabrika-logo.svg"
import { useConfiguracaoGlobal, type CategoriaMaterial } from "./configuracao-global"
import { useEstadoPersistente } from "./armazenamento"

type IconName = "grid" | "orders" | "fabric" | "box" | "layers" | "spark" | "product" | "file" | "cost" | "history" | "settings" | "help" | "bell" | "chevron" | "plus" | "trash" | "save" | "play" | "menu" | "check" | "clock"

const icons: Record<IconName, React.ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  orders: (
    <>
      <path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h6.9a2 2 0 0 0 1.9-1.4L21 8H7" />
      <circle cx="10" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
    </>
  ),
  fabric: (
    <>
      <path d="M7 4c2 4 3 7 3 10a4 4 0 1 1-8 0c0-3 2-5 5-10Z" />
      <path d="M17 4c-2 4-3 7-3 10a4 4 0 1 0 8 0c0-3-2-5-5-10Z" />
      <path d="m9 10 6 3" />
    </>
  ),
  box: (
    <>
      <path d="m21 8-9-5-9 5 9 5 9-5Z" />
      <path d="m3 8 9 5 9-5v9l-9 5-9-5Z" />
      <path d="M12 13v9" />
    </>
  ),
  layers: (
    <>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 17 9 5 9-5" />
    </>
  ),
  spark: (
    <>
      <path d="m13 2-2 8-8 2 8 2 2 8 2-8 6-2-6-2-2-8Z" />
    </>
  ),
  product: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 3v4h8V3M8 12h8M8 16h5" />
    </>
  ),
  file: (
    <>
      <path d="M6 2h8l4 4v16H6V2Z" />
      <path d="M14 2v5h5M9 12h6M9 16h6" />
    </>
  ),
  cost: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M16 8.5c-.8-.8-2-1.2-3.5-1.2-2 0-3.5 1-3.5 2.5 0 3.7 7 1.8 7 5.2 0 1.4-1.4 2.3-3.5 2.3-1.5 0-2.9-.5-3.8-1.4M12.5 5v14" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V3h4v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.7 2.7 0 0 1 5.2 1c0 2-2.7 2.2-2.7 4M12 18h.01" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6" />
    </>
  ),
  save: (
    <>
      <path d="M4 3h14l2 2v16H4V3Z" />
      <path d="M8 3v6h8V3M8 21v-8h8v8" />
    </>
  ),
  play: <path d="m9 7 8 5-8 5V7Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const accessibleSize = Math.max(size, 24)
  return (
    <svg
      width={accessibleSize}
      height={accessibleSize}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  )
}

const groups: ReadonlyArray<{
  label: string
  items: ReadonlyArray<readonly [string, IconName, string?]>
}> = [
  { label: "Dashboard", items: [["Dashboard", "grid"]] },
  {
    label: "Cadastros",
    items: [
      ["Tecidos", "fabric"],
      ["Aviamentos", "box"],
      ["Modelagem", "layers"],
      ["Beneficiamentos", "spark"],
      ["Fornecedores", "orders"],
      ["Clientes", "product"],
    ],
  },
  {
    label: "Estoque",
    items: [
      ["Estoque · Tecidos", "fabric", "Tecidos"],
      ["Estoque · Aviamentos", "box", "Aviamentos"],
    ],
  },
  {
    label: "Engenharia de produção",
    items: [["Ficha técnica", "file"]],
  },
  { label: "Produtos", items: [["Produtos", "product"]] },
  { label: "Comercial", items: [["Pedidos", "orders"]] },
  {
    label: "Produção",
    items: [
      ["Produção · Pedidos", "orders", "Ordens de produção"],
      ["Apontamento", "check"],
      ["Máquinas", "settings"],
    ],
  },
  {
    label: "Sustentabilidade",
    items: [["Sustentabilidade", "fabric"]],
  },
  {
    label: "Análises",
    items: [
      ["Relatórios", "layers"],
      ["Integrações", "settings"],
    ],
  },
]

type MaterialKind = CategoriaMaterial
type Row = { id: number; index: number; qty: number }
type StatusFicha = "Rascunho" | "Em teste" | "Ajuste de modelagem" | "Aprovada"

const FLUXO_FICHA: StatusFicha[] = ["Rascunho", "Em teste", "Ajuste de modelagem", "Aprovada"]

const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    value,
  )

function App() {
  const { materiais, produto, parametros, atualizarProduto, atualizarParametros, adicionarMaterial } = useConfiguracaoGlobal()
  const { usuario, sair } = useAuth()
  const { registrar: registrarHistorico } = useHistorico()
  const { itens, abaixoDoMinimo, alertasNaoLidos, marcarLidos, alertasSimulados, pedirFoco } = useEstoque()
  const { taxas, aplicar: aplicarTaxa, salvar: salvarTaxa, excluir: excluirTaxa } = useTaxas()
  const { exigir, consumir, autorizacaoValida, pendentesParaGestor, doUsuarioAtual, temNaoLidas, marcarLidas, autorizar, recusar, aplicarAtualizacao, pedirIntencao, intencao } = usePermissoes()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const telaNaUrl = typeof window === "undefined" ? "" : decodeURIComponent(window.location.hash.replace(/^#\/?/, ""))
  const [activeNav, setActiveNav] = useEstadoPersistente("navegacao.telaAtiva", telaNaUrl || "Ficha técnica")
  const [rows, setRows] = useEstadoPersistente<Record<MaterialKind, Row[]>>("ficha.composicao", {
    tecido: [],
    aviamento: [],
    beneficiamento: [],
  })
  const [saved, setSaved] = useState(false)
  const [novoMaterial, setNovoMaterial] = useState<MaterialKind | null>(null)
  const [materialNome, setMaterialNome] = useState("")
  const [materialCodigo, setMaterialCodigo] = useState("")
  const [materialUnidade, setMaterialUnidade] = useState("un")
  const [materialPreco, setMaterialPreco] = useState("")
  const [materialErro, setMaterialErro] = useState("")
  const [approved, setApproved] = useState(false)
  const [statusFicha, setStatusFicha] = useEstadoPersistente<StatusFicha>("ficha.status", "Rascunho")
  const [historyOpen, setHistoryOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [activitiesOpen, setActivitiesOpen] = useState(false)
  const [requestToast, setRequestToast] = useState("")
  const [clock, setClock] = useState(Date.now())
  const [simulated, setSimulated] = useState(false)
  const [sheetTab, setSheetTab] = useEstadoPersistente("ficha.abaAtiva", "Composição")
  const [taxasOpen, setTaxasOpen] = useState(false)
  const [editingTaxa, setEditingTaxa] = useState<TaxaPagamento | null>(null)
  const [createdProducts, setCreatedProducts] = useEstadoPersistente<string[]>("produtos.aprovados", [])
  const { perdaPercentual: waste, impostosPercentual: tax, comissaoPercentual: commission, fretePorPeca: freight, margemPercentual: margin, reaproveitamentoPercentual: wasteReuse, reciclagemPercentual: wasteRecycle } = parametros
  const setWaste = (value: number) => atualizarParametros({ perdaPercentual: Math.max(0, value) })
  const setTax = (value: number) => atualizarParametros({ impostosPercentual: Math.max(0, value) })
  const setCommission = (value: number) => atualizarParametros({ comissaoPercentual: Math.max(0, value) })
  const setFreight = (value: number) => atualizarParametros({ fretePorPeca: Math.max(0, value) })
  const setMargin = (value: number) => atualizarParametros({ margemPercentual: Math.max(0, value) })
  const setWasteReuse = (value: number) => atualizarParametros({ reaproveitamentoPercentual: Math.max(0, Math.min(100, value)) })
  const setWasteRecycle = (value: number) => atualizarParametros({ reciclagemPercentual: Math.max(0, Math.min(100, value)) })
  const cardFee = totalTaxasAplicado(taxas)
  const activeItem = groups.flatMap((group) => group.items).find(([id]) => id === activeNav)
  const proximoStatus = FLUXO_FICHA[FLUXO_FICHA.indexOf(statusFicha) + 1]

  const avancarFicha = () => {
    if (!proximoStatus || !produto.nome.trim()) return
    setStatusFicha(proximoStatus)
    registrarHistorico({
      modulo: "Ficha técnica",
      acao: "alterou status",
      alvoId: produto.codigo,
      alvoRotulo: produto.nome,
      resumo: `Ficha ${produto.codigo} enviada para ${proximoStatus.toLowerCase()}.`,
      antes: { status: statusFicha },
      depois: { status: proximoStatus },
      reversivel: false,
    })
    if (proximoStatus === "Aprovada") {
      setApproved(true)
      setCreatedProducts((current) => current.includes(produto.nome) ? current : [...current, produto.nome])
      window.setTimeout(() => setApproved(false), 3000)
    }
  }

  useEffect(() => {
    const lerHash = () => {
      const tela = decodeURIComponent(window.location.hash.replace(/^#\/?/, ""))
      if (tela) setActiveNav(tela)
    }
    lerHash()
    window.addEventListener("hashchange", lerHash)
    return () => window.removeEventListener("hashchange", lerHash)
  }, [])

  useEffect(() => {
    const hashDaTela = `#/${encodeURIComponent(activeNav)}`
    if (window.location.hash !== hashDaTela) window.location.hash = hashDaTela
  }, [activeNav])

  const navigateToStockItem = (item: ItemEstoque) => {
    pedirFoco(item.id)
    setActiveNav(`Estoque · ${item.categoria}`)
    setNotificationsOpen(false)
  }
  const openTaxEditor = (taxa: TaxaPagamento) => exigir(
    { acao: "taxas.editar", alvoId: taxa.id, alvoRotulo: taxa.nome, descricao: `Alterar o percentual de ${taxa.nome}` },
    () => setEditingTaxa(taxa),
  )
  const newTax = () => exigir(
    { acao: "taxas.editar", alvoId: "nova", alvoRotulo: "Nova taxa", descricao: "Criar nova taxa de pagamento" },
    () => setEditingTaxa({ id: `tax-${Date.now()}`, grupo: "outras", nome: "", percentual: 0, aplicada: false }),
  )
  useEffect(() => {
    if (!intencao || intencao.acao !== "taxas.editar") return
    setActiveNav("Ficha técnica"); setSheetTab("Precificação"); setTaxasOpen(true)
    if (intencao.alvoId === "nova") newTax()
    else {
      const taxa = taxas.find((item) => item.id === intencao.alvoId)
      if (taxa) openTaxEditor(taxa)
    }
  }, [intencao?.nonce])
  useEffect(() => {
    if (!notificationsOpen) return
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [notificationsOpen])

  const categoryTotals = useMemo(() => {
    const total = (kind: MaterialKind) =>
      rows[kind].reduce(
        (sum, row) => sum + (materiais[kind][row.index]?.preco ?? 0) * row.qty,
        0,
      )
    return {
      tecido: total("tecido"),
      aviamento: total("aviamento"),
      beneficiamento: total("beneficiamento"),
    }
  }, [rows, materiais])

  const base =
    categoryTotals.tecido +
    categoryTotals.aviamento +
    categoryTotals.beneficiamento
  const wasteValue = base * (waste / 100)
  const taxValue = (base + wasteValue) * (tax / 100)
  const commissionValue = (base + wasteValue) * (commission / 100)
  const productionCost = base + wasteValue
  const finalCost = productionCost + taxValue + commissionValue + freight
  const divisorPreco = 1 - (tax + commission + cardFee + margin) / 100
  const salePrice = divisorPreco > 0 ? (base + wasteValue + freight) / divisorPreco : 0

  const updateRow = (
    kind: MaterialKind,
    id: number,
    field: "index" | "qty",
    value: number,
  ) => {
    setRows((current) => ({
      ...current,
      [kind]: current[kind].map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    }))
    setSimulated(false)
  }

  const addRow = (kind: MaterialKind) => {
    if (!materiais[kind].length) { setNovoMaterial(kind); setMaterialErro(""); return }
    setRows((current) => ({
      ...current,
      [kind]: [...current[kind], { id: Date.now(), index: 0, qty: 1 }],
    }))
  }

  const removeRow = (kind: MaterialKind, id: number) => {
    setRows((current) => ({
      ...current,
      [kind]: current[kind].filter((row) => row.id !== id),
    }))
  }

  const materialSection = (kind: MaterialKind, title: string, step: string) => (
    <section className="form-section">
      <div className="section-heading">
        <div className="step">{step}</div>
        <div>
          <h2>{title}</h2>
          <p>O valor vigente é preenchido automaticamente.</p>
        </div>
        <strong>{money(categoryTotals[kind])}</strong>
      </div>
      <div className="rows">
        <div className="row-labels">
          <span>Item</span>
          <span>Preço vigente</span>
          <span>Quantidade</span>
          <span>Subtotal</span>
          <span />
        </div>
        {rows[kind].map((row) => {
          const item = materiais[kind][row.index]
          if (!item) return null
          return (
            <div className="material-row" key={row.id}>
              <label>
                <span className="mobile-label">Item</span>
                <select
                  value={row.index}
                  onChange={(e) =>
                    updateRow(kind, row.id, "index", Number(e.target.value))
                  }
                >
                  {materiais[kind].map((option, index) => (
                    <option value={index} key={option.codigo}>
                      {option.nome}
                    </option>
                  ))}
                </select>
                <small>{item.codigo}</small>
              </label>
              <div className="price-cell">
                <span className="mobile-label">Preço vigente</span>
                {money(item.preco)} <small>/ {item.unidade}</small>
              </div>
              <label className="quantity">
                <span className="mobile-label">Quantidade</span>
                <input
                  min="0"
                  step="0.01"
                  type="number"
                  value={row.qty}
                  onChange={(e) =>
                    updateRow(kind, row.id, "qty", Number(e.target.value))
                  }
                />
                <span>{item.unidade}</span>
              </label>
              <div className="subtotal">
                <span className="mobile-label">Subtotal</span>
                {money(item.preco * row.qty)}
              </div>
              <button
                className="icon-button danger"
                onClick={() => removeRow(kind, row.id)}
                aria-label={`Remover ${item.nome}`}
              >
                <Icon name="trash" size={17} />
                <span>Remover</span>
              </button>
            </div>
          )
        })}
      </div>
      {!materiais[kind].length && <p>Nenhum material cadastrado nesta categoria.</p>}
      <button className="add-button" onClick={() => addRow(kind)}>
        <Icon name="plus" size={16} /> Adicionar {kind}
      </button>
      <button className="add-button" onClick={() => { setNovoMaterial(kind); setMaterialErro("") }}><Icon name="plus" size={16} /> Cadastrar {kind}</button>
      {novoMaterial === kind && <div className="product-fields">
        <label><span>Nome do material</span><input value={materialNome} onChange={(e) => setMaterialNome(e.target.value)} /></label>
        <label><span>Código</span><input value={materialCodigo} onChange={(e) => setMaterialCodigo(e.target.value)} /></label>
        <label><span>Unidade</span><input value={materialUnidade} onChange={(e) => setMaterialUnidade(e.target.value)} /></label>
        <label><span>Preço unitário (R$)</span><input type="number" min="0" step="0.01" value={materialPreco} onChange={(e) => setMaterialPreco(e.target.value)} /></label>
        {materialErro && <p role="alert">{materialErro}</p>}
        <button type="button" onClick={() => {
          if (!materialNome.trim() || !materialCodigo.trim() || !materialUnidade.trim() || materialPreco === "" || !Number.isFinite(Number(materialPreco)) || Number(materialPreco) < 0) { setMaterialErro("Preencha nome, código, unidade e preço válido."); return }
          if (materiais[kind].some((item) => item.codigo.toLowerCase() === materialCodigo.trim().toLowerCase())) { setMaterialErro("Já existe um material com este código nesta categoria."); return }
          adicionarMaterial(kind, { nome: materialNome.trim(), codigo: materialCodigo.trim(), unidade: materialUnidade.trim(), preco: Number(materialPreco) }); setMaterialNome(""); setMaterialCodigo(""); setMaterialPreco(""); setMaterialErro(""); setNovoMaterial(null)
        }}>Salvar material</button>
        <button type="button" onClick={() => setNovoMaterial(null)}>Cancelar</button>
      </div>}
    </section>
  )

  return (
    <div className="app-shell">
      <aside className={sidebarOpen ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <div className="brand-logo-frame">
            <img className="brand-logo" src={logoFabrika} alt="FBK Fabrika" />
          </div>
          <div className="brand-caption">
            <span>produção inteligente</span>
          </div>
          <button
            className="close-nav"
            onClick={() => setSidebarOpen(false)}
            aria-label="Fechar menu"
          >
            ×
          </button>
        </div>
        <nav>
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map(([id, icon, displayLabel]) => (
                <button
                  className={activeNav === id ? "active" : ""}
                  onClick={() => {
                    setActiveNav(id)
                    setSidebarOpen(false)
                  }}
                  key={id}
                >
                  <Icon name={icon} />
                  <span>{displayLabel ?? id}</span>
                  {id === "Ficha técnica" && (
                    <Icon name="chevron" size={15} />
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="user">
            <div className="avatar">{usuario?.nome.split(" ").map((parte) => parte[0]).slice(0, 2).join("")}</div>
            <div>
              <b>{usuario?.nome}</b>
              <span>{usuario?.cargo}</span>
            </div>
            <button className="user-menu-trigger" onClick={() => setUserMenuOpen(!userMenuOpen)} aria-label="Abrir menu do usuário"><Icon name="chevron" size={15} /></button>
            {userMenuOpen && (
              <div className="user-menu">
                <span>{usuario ? ROTULO_PERFIL[usuario.perfil] : ""}</span>
                <button className="neutral" onClick={() => { setActivitiesOpen(true); setUserMenuOpen(false) }}>Histórico de atividades</button>
                <button onClick={sair}>Sair</button>
              </div>
            )}
          </div>
        </div>
      </aside>
      {sidebarOpen && (
        <button
          className="backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-label="Fechar menu"
        />
      )}

      <main>
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menu"
          >
            <Icon name="menu" />
          </button>
          <div className="breadcrumb">
            <span>
              {groups.find((group) =>
                group.items.some(([label]) => label === activeNav),
              )?.label || "Fabrika"}
            </span>
            <b>/</b>
            <strong>{activeItem?.[2] ?? activeItem?.[0] ?? activeNav}</strong>
            {activeNav === "Ficha técnica" && (
              <>
                <b>/</b>
                <strong>Nova</strong>
              </>
            )}
          </div>
          <div className="top-actions">
            <label className="global-search">
              <span>⌕</span>
              <input placeholder="Buscar no sistema..." />
            </label>
            <div className="sync-status">
              <i />
              <span>Dados locais neste navegador</span>
            </div>
            <button
              className="icon-button notification-button"
              aria-label="Notificações"
              onClick={() => {
                const next = !notificationsOpen
                setNotificationsOpen(next)
                if (next) { marcarLidos(); marcarLidas() }
              }}
            >
              <Icon name="bell" />
              {(alertasNaoLidos || temNaoLidas) && <i />}
              <span>Notificações</span>
            </button>
            {notificationsOpen && (
              <div className="notification-popover">
                <span>SOLICITAÇÕES</span>
                {usuario?.perfil === "admin" ? pendentesParaGestor.map((solicitacao) => (
                  <div className="request-card" key={solicitacao.id}>
                    <b>{solicitacao.solicitanteNome} {solicitacao.tipo === "atualizacao" ? "sugere uma alteração" : "pede autorização"}</b>
                    <small>{solicitacao.descricao} · {new Date(solicitacao.criadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small>
                    {solicitacao.tipo === "atualizacao" && <small>Proposto: {(solicitacao.proposta as { percentual?: number })?.percentual?.toLocaleString("pt-BR") ?? "—"} %</small>}
                    {solicitacao.motivo && <small>Motivo: {solicitacao.motivo}</small>}
                    <div>{solicitacao.tipo === "atualizacao" ? <button onClick={() => aplicarAtualizacao(solicitacao.id)}>Aplicar</button> : <button onClick={() => { autorizar(solicitacao.id); setRequestToast(`Autorização concedida a ${solicitacao.solicitanteNome}. Válida por 15 minutos.`); window.setTimeout(() => setRequestToast(""), 2800) }}>Autorizar</button>}<button onClick={() => recusar(solicitacao.id)}>Recusar</button></div>
                  </div>
                )) : doUsuarioAtual.map((solicitacao) => (
                  <div className="request-card" key={solicitacao.id}>
                    <b>{solicitacao.status === "autorizada" ? "Autorização concedida" : solicitacao.status === "recusada" ? "Pedido recusado" : solicitacao.status === "aplicada" ? "O gestor(a) aplicou sua sugestão" : solicitacao.status === "expirada" ? "Autorização expirada" : solicitacao.status === "pendente" ? "Aguardando o gestor(a)" : "Autorização utilizada"} · {solicitacao.descricao}</b>
                    {solicitacao.status === "autorizada" && solicitacao.expiraEm && <small>Válida por mais {String(Math.floor(Math.max(0, new Date(solicitacao.expiraEm).getTime() - clock) / 60000)).padStart(2,"0")}:{String(Math.floor(Math.max(0, new Date(solicitacao.expiraEm).getTime() - clock) / 1000) % 60).padStart(2,"0")}</small>}
                    {solicitacao.status === "autorizada" && <button onClick={() => {
                      pedirIntencao(solicitacao.acao, solicitacao.alvoId)
                      if (solicitacao.acao === "estoque.ajuste") {
                        const item = itens.find((current) => current.id === solicitacao.alvoId)
                        if (item) navigateToStockItem(item)
                      }
                      if (solicitacao.acao === "cadastro.excluir") setActiveNav(solicitacao.alvoId.split(":")[0])
                      setNotificationsOpen(false)
                    }}>Usar agora</button>}
                  </div>
                ))}
                {(usuario?.perfil === "admin" ? pendentesParaGestor : doUsuarioAtual).length === 0 && <p>Nenhuma solicitação.</p>}
                <span>ALERTAS</span>
                {abaixoDoMinimo.length === 0 && <p>Nenhum alerta.</p>}
                {abaixoDoMinimo.slice(0, 5).map((item) => (
                  <button onClick={() => navigateToStockItem(item)} key={item.id}>
                    <b>{item.nome}: {calcularStatus(item)}</b>
                    <small>{formatarQuantidade(item.saldo, item.unidade)} · mínimo {formatarQuantidade(item.minimo, item.unidade)}</small>
                  </button>
                ))}
                {abaixoDoMinimo.length > 5 && (
                  <button onClick={() => { setActiveNav("Estoque · Tecidos"); setNotificationsOpen(false) }}>
                    <b>Ver todos os itens →</b>
                  </button>
                )}
                {alertasSimulados.map((alerta, index) => <small className="simulated-alert" key={`${alerta}-${index}`}>{alerta}</small>)}
              </div>
            )}
            {activeNav === "Ficha técnica" && (
              <button
                className="history-button"
                onClick={() => setHistoryOpen(true)}
              >
                <Icon name="history" /> Histórico de versões
              </button>
            )}
          </div>
        </header>

        {activeNav === "Ficha técnica" ? (
          <div className="page">
            <div className="page-title">
              <div>
                <span className="eyebrow">ENGENHARIA DE PRODUÇÃO</span>
                <h1>Nova ficha técnica</h1>
                <p>
                  Crie o produto, configure os insumos e defina o preço de venda.
                </p>
              </div>
              <div className="draft">
                <Icon name="clock" size={16} />
                <span>Rascunho salvo às 14:32</span>
              </div>
            </div>

            <div className="content-grid">
              <div className="form-card">
                <div className="sheet-tabs" role="tablist" aria-label="Seções da ficha técnica">
                  {["Composição", "Resíduo têxtil", "Custos", "Precificação"].map((tab) => (
                    <button
                      className={sheetTab === tab ? "active" : ""}
                      onClick={() => setSheetTab(tab)}
                      role="tab"
                      aria-selected={sheetTab === tab}
                      key={tab}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                {sheetTab === "Composição" && (
                  <>
                <section className="product-section">
                  <div className="section-heading">
                    <div className="step">01</div>
                    <div>
                      <h2>Produto final</h2>
                      <p>O produto será criado a partir desta ficha técnica.</p>
                    </div>
                  </div>
                  <div className="product-fields">
                    <label>
                      <span>Nome do produto final</span>
                      <input
                        value={produto.nome}
                        onChange={(e) => atualizarProduto({ nome: e.target.value })}
                        placeholder="Ex.: Camiseta básica"
                      />
                    </label>
                    <label>
                      <span>Código</span>
                      <input
                        value={produto.codigo}
                        onChange={(e) => atualizarProduto({ codigo: e.target.value.toUpperCase() })}
                        placeholder="Opcional"
                      />
                    </label>
                    <label>
                      <span>Foto</span>
                      <input type="file" accept="image/*" />
                    </label>
                  </div>
                </section>

                {materialSection("tecido", "Composição de tecidos", "02")}
                {materialSection("aviamento", "Aviamentos", "03")}
                {materialSection("beneficiamento", "Beneficiamentos", "04")}
                  </>
                )}

                {sheetTab === "Resíduo têxtil" && (
                <section className="form-section extras">
                  <div className="section-heading">
                    <div className="step">02</div>
                    <div>
                      <h2>Resíduo têxtil</h2>
                      <p>Previsão e destinação do resíduo gerado pelo tecido.</p>
                    </div>
                  </div>
                  <div className="extra-grid">
                    <label>
                      <span>Perda prevista</span>
                      <div>
                        <input
                          type="number"
                          value={waste}
                          onChange={(e) => setWaste(Number(e.target.value))}
                        />
                        <b>%</b>
                      </div>
                      <small>{(rows.tecido.reduce((sum, row) => sum + row.qty, 0) * waste / 100).toFixed(2)} m previstos</small>
                    </label>
                    <label>
                      <span>Reaproveitado na produção</span>
                      <div>
                        <input
                          type="number"
                          value={wasteReuse}
                          onChange={(e) => setWasteReuse(Number(e.target.value))}
                        />
                        <b>%</b>
                      </div>
                    </label>
                    <label>
                      <span>Reciclagem ou doação</span>
                      <div>
                        <input
                          type="number"
                          value={wasteRecycle}
                          onChange={(e) => setWasteRecycle(Number(e.target.value))}
                        />
                        <b>%</b>
                      </div>
                    </label>
                    <label>
                      <span>Aterro sanitário</span>
                      <div>
                        <input value={100 - wasteReuse - wasteRecycle} readOnly />
                        <b>%</b>
                      </div>
                      <small>Destinações somam 100%</small>
                    </label>
                  </div>
                  <div className="waste-cost">
                    <span>Custo da perda</span>
                    <strong>{money(wasteValue)}</strong>
                  </div>
                </section>
                )}

                {sheetTab === "Custos" && (
                  <section className="form-section">
                    <div className="section-heading">
                      <div className="step">03</div>
                      <div><h2>Custos de produção</h2><p>Resumo calculado em tempo real.</p></div>
                    </div>
                    <div className="cost-breakdown">
                      {[
                        ["Tecidos", categoryTotals.tecido],
                        ["Aviamentos", categoryTotals.aviamento],
                        ["Beneficiamentos", categoryTotals.beneficiamento],
                        ["Perda prevista", wasteValue],
                      ].map(([label, value]) => (
                        <div key={String(label)}><span>{label}</span><b>{money(Number(value))}</b></div>
                      ))}
                      <div className="grand-total"><span>CUSTO DE PRODUÇÃO</span><b>{money(productionCost)}</b></div>
                    </div>
                  </section>
                )}

                {sheetTab === "Precificação" && (
                  <section className="form-section">
                    <div className="section-heading">
                      <div className="step">04</div>
                      <div><h2>Precificação</h2><p>Defina os encargos e a margem desejada.</p></div>
                    </div>
                    <div className="extra-grid pricing-fields-inline">
                      {[
                        ["Impostos", tax, setTax],
                        ["Comissão", commission, setCommission],
                      ].map(([label, value, setter]) => (
                        <label key={String(label)}>
                          <span>{String(label)}</span>
                          <div><input type="number" value={Number(value)} onChange={(e) => (setter as (value: number) => void)(Number(e.target.value))} /><b>%</b></div>
                        </label>
                      ))}
                      <div className="payment-fees-cell">
                        <span>Taxas de pagamento</span>
                        <div><b>{cardFee.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} %</b><button onClick={() => setTaxasOpen(true)}>{usuario && can(usuario.perfil, "taxas.editar") ? "Editar taxas" : "Ver taxas"}</button></div>
                      </div>
                      <label>
                        <span>Margem desejada</span>
                        <div><input type="number" value={margin} onChange={(event) => setMargin(Number(event.target.value))} /><b>%</b></div>
                      </label>
                      <label><span>Frete</span><div><b>R$</b><input type="number" value={freight} onChange={(e) => setFreight(Number(e.target.value))} /></div></label>
                      <label><span>Custo de produção</span><input value={money(productionCost)} readOnly /></label>
                    </div>
                    <div className="suggested-price">
                      <span>PREÇO DE VENDA SUGERIDO</span>
                      <strong>{divisorPreco > 0 ? money(salePrice) : "—"}</strong>
                      {divisorPreco <= 0 && <small>A soma de impostos, comissão, taxas e margem deve ser menor que 100%.</small>}
                    </div>
                    <div className="price-composition" aria-label="Composição do preço">
                      <i style={{ width: `${salePrice > 0 ? (productionCost / salePrice) * 100 : 0}%` }} />
                      <i style={{ width: `${salePrice > 0 ? ((salePrice - productionCost) / salePrice) * 100 : 0}%` }} />
                    </div>
                    {simulated && <div className="scenario"><div><span>À vista</span><b>{money(salePrice * (1 - cardFee / 100))}</b></div><div><span>Cartão</span><b>{money(salePrice)}</b></div></div>}
                    <button className="simulate inline" onClick={() => setSimulated(!simulated)}><Icon name="play" /> Simular cenário</button>
                  </section>
                )}
              </div>

              <aside className="summary-card">
                <div className="summary-head">
                  <div>
                    <span>RESUMO DE CUSTOS</span>
                    <h2>Resumo da ficha</h2>
                  </div>
                  <div className="product-badge">{produto.nome.trim().slice(0, 2).toUpperCase() || "—"}</div>
                </div>
                <div className="summary-product">
                  <b>{produto.nome || "Produto não informado"}</b>
                  <span>{produto.codigo || "Sem código"} · versão {produto.versao}</span>
                </div>
                <div className="cost-list">
                  <div>
                    <span>
                      <i className="dot fabric-dot" />
                      Tecidos
                    </span>
                    <b>{money(categoryTotals.tecido)}</b>
                  </div>
                  <div>
                    <span>
                      <i className="dot trim-dot" />
                      Aviamentos
                    </span>
                    <b>{money(categoryTotals.aviamento)}</b>
                  </div>
                  <div>
                    <span>
                      <i className="dot benefit-dot" />
                      Beneficiamentos
                    </span>
                    <b>{money(categoryTotals.beneficiamento)}</b>
                  </div>
                  <div className="muted">
                    <span>Perda prevista ({waste}%)</span>
                    <b>{money(wasteValue)}</b>
                  </div>
                </div>
                <div className="total">
                  <div>
                    <span>Custo de produção</span>
                    <strong>{money(productionCost)}</strong>
                  </div>
                  <p>
                    Preço sugerido <b>{divisorPreco > 0 ? money(salePrice) : "—"}</b>{" "}
                    <span>margem {margin}%</span>
                  </p>
                </div>
                <button
                  className={simulated ? "simulate done" : "simulate"}
                  onClick={() => setSimulated(true)}
                >
                  <Icon name={simulated ? "check" : "play"} />
                  {simulated ? "Cenário atualizado" : "Simular cenário"}
                </button>
                <button
                  className="save"
                  onClick={() => {
                    setSaved(true)
                    registrarHistorico({
                      modulo: "Ficha técnica",
                      acao: "salvou rascunho",
                      alvoId: produto.codigo,
                      alvoRotulo: produto.nome,
                      resumo: `Salvou o rascunho da ficha ${produto.codigo}.`,
                      depois: { composicao: rows, custoProducao: productionCost, precoSugerido: salePrice },
                      reversivel: false,
                    })
                    setTimeout(() => setSaved(false), 3000)
                  }}
                >
                  <Icon name="save" /> Salvar rascunho
                </button>
                {statusFicha !== "Aprovada" ? (
                  <button className="approve" onClick={avancarFicha} disabled={!produto.nome.trim()} title={!produto.nome.trim() ? "Informe o nome do produto" : undefined}>
                    <Icon name="check" /> {statusFicha === "Rascunho" ? "Enviar para teste" : statusFicha === "Em teste" ? "Enviar para ajuste" : "Aprovar ficha"}
                  </button>
                ) : (
                  <p className="save-note"><b>Ficha aprovada.</b> O produto já está disponível no catálogo.</p>
                )}
                <p className="save-note">
                  Status atual: <b>{statusFicha}</b> · Rascunho → Em teste → Ajuste de modelagem → Aprovada.
                </p>
              </aside>
            </div>
          </div>
        ) : (
          <ModuleScreen name={activeNav} onNavigate={setActiveNav} createdProducts={createdProducts} />
        )}
      </main>

      {taxasOpen && (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Taxas de pagamento">
          <button className="modal-backdrop" onClick={() => { setTaxasOpen(false); setEditingTaxa(null) }} aria-label="Fechar taxas" />
          <div className="form-modal fees-modal">
            <div className="drawer-head"><div><span>PRECIFICAÇÃO</span><h2>Taxas de pagamento</h2></div><button onClick={() => { setTaxasOpen(false); setEditingTaxa(null) }}>×</button></div>
            <p className="panel-intro">Selecione as taxas que entram no cálculo do preço sugerido.</p>
            {usuario?.perfil === "funcionario" && <p className="permission-note">Alterar percentuais ou criar taxas exige autorização do gestor(a).</p>}
            {(["cartao", "pix", "boleto", "link_marketplace", "antecipacao", "outras"] as GrupoTaxa[]).map((grupo) => {
              const labels: Record<GrupoTaxa, string> = { cartao: "Cartão", pix: "PIX", boleto: "Boleto", link_marketplace: "Link de pagamento / marketplace", antecipacao: "Antecipação de recebíveis", outras: "Outras" }
              const groupFees = taxas.filter((taxa) => taxa.grupo === grupo)
              if (!groupFees.length) return null
              return (
                <section className="fees-group" key={grupo}>
                  <h3>{labels[grupo]}</h3>
                  {groupFees.map((taxa) => (
                    <div className="fee-row" key={taxa.id}>
                      <span><b>{taxa.nome}</b><small>{taxa.operadora || "Sem operadora"}{taxa.parcelasDe ? ` · ${taxa.parcelasDe}–${taxa.parcelasAte}x` : ""}</small></span>
                      <button className="fee-percent" onClick={() => openTaxEditor(taxa)}>{taxa.percentual.toLocaleString("pt-BR")} %</button>
                      <label className="fee-toggle"><input type="checkbox" checked={taxa.aplicada} disabled={!usuario || !can(usuario.perfil, "taxas.aplicar")} onChange={(event) => aplicarTaxa(taxa.id, event.target.checked)} /><span>Aplicar</span></label>
                      <><button onClick={() => openTaxEditor(taxa)}>Editar {usuario?.perfil === "funcionario" && <span className="lock-icon" aria-label="Requer autorização do gestor(a)" title="Requer autorização do gestor(a)" />}</button><button className="danger-text" onClick={() => exigir({ acao: "taxas.editar", alvoId: taxa.id, alvoRotulo: taxa.nome, descricao: `Excluir a taxa ${taxa.nome}` }, () => { if (window.confirm(`Excluir a taxa ${taxa.nome}?`)) { if (usuario?.perfil === "funcionario" && !autorizacaoValida("taxas.editar", taxa.id)) return; excluirTaxa(taxa.id); consumir("taxas.editar", taxa.id) } })}>Excluir {usuario?.perfil === "funcionario" && <span className="lock-icon" aria-label="Requer autorização do gestor(a)" title="Requer autorização do gestor(a)" />}</button></>
                    </div>
                  ))}
                </section>
              )
            })}
            {editingTaxa && (
              <div className="fee-editor">
                <label><span>Grupo</span><select value={editingTaxa.grupo} onChange={(event) => setEditingTaxa({ ...editingTaxa, grupo: event.target.value as GrupoTaxa })}><option value="cartao">Cartão</option><option value="pix">PIX</option><option value="boleto">Boleto</option><option value="link_marketplace">Link / marketplace</option><option value="antecipacao">Antecipação</option><option value="outras">Outras</option></select></label>
                <label><span>Nome</span><input value={editingTaxa.nome} onChange={(event) => setEditingTaxa({ ...editingTaxa, nome: event.target.value })} /></label>
                <label><span>Percentual</span><input type="number" min="0" max="100" step="0.01" value={editingTaxa.percentual} onChange={(event) => setEditingTaxa({ ...editingTaxa, percentual: Number(event.target.value) })} /></label>
                <label><span>Parcelas de</span><input type="number" min="1" value={editingTaxa.parcelasDe ?? ""} onChange={(event) => setEditingTaxa({ ...editingTaxa, parcelasDe: Number(event.target.value) || undefined })} /></label>
                <label><span>Parcelas até</span><input type="number" min="1" value={editingTaxa.parcelasAte ?? ""} onChange={(event) => setEditingTaxa({ ...editingTaxa, parcelasAte: Number(event.target.value) || undefined })} /></label>
                <label><span>Operadora</span><input value={editingTaxa.operadora ?? ""} onChange={(event) => setEditingTaxa({ ...editingTaxa, operadora: event.target.value })} /></label>
                <button onClick={() => {
                  if (!editingTaxa.nome.trim() || editingTaxa.percentual < 0 || editingTaxa.percentual > 100 || (editingTaxa.parcelasDe && editingTaxa.parcelasAte && editingTaxa.parcelasAte < editingTaxa.parcelasDe)) return
                  const alvoId = taxas.some((item) => item.id === editingTaxa.id) ? editingTaxa.id : "nova"
                  if (usuario?.perfil === "funcionario" && !autorizacaoValida("taxas.editar", alvoId)) { setRequestToast("A autorização expirou. Solicite novamente."); return }
                  salvarTaxa(editingTaxa)
                  consumir("taxas.editar", alvoId)
                  setEditingTaxa(null)
                }}>Salvar taxa</button>
              </div>
            )}
            <div className="drawer-actions">
              <button onClick={newTax}>Nova taxa {usuario?.perfil === "funcionario" && <span className="lock-icon" aria-label="Requer autorização do gestor(a)" title="Requer autorização do gestor(a)" />}</button>
              <button onClick={() => { setTaxasOpen(false); setEditingTaxa(null) }}>Concluir</button>
            </div>
          </div>
        </div>
      )}

      {saved && (
        <div className="toast">
          <div>
            <Icon name="check" />
          </div>
          <span>
            <b>Ficha salva com sucesso</b>
            <small>O status foi alterado nesta demonstração local.</small>
          </span>
        </div>
      )}

      {approved && (
        <div className="toast">
          <div><Icon name="check" /></div>
          <span><b>Ficha aprovada</b><small>Produto criado em Produtos.</small></span>
        </div>
      )}

      {historyOpen && (
        <div
          className="modal-layer"
          role="dialog"
          aria-modal="true"
          aria-label="Histórico de versões"
        >
          <button
            className="modal-backdrop"
            onClick={() => setHistoryOpen(false)}
            aria-label="Fechar histórico"
          />
          <div className="history-panel">
            <div className="panel-head">
              <div>
                <span>RASTREABILIDADE</span>
                <h2>Histórico de versões</h2>
              </div>
              <button onClick={() => setHistoryOpen(false)} aria-label="Fechar">
                ×
              </button>
            </div>
            <p className="panel-intro">O histórico de versões ainda não foi implementado nesta apresentação.</p>
            {([] as string[][]).map((version, index) => (
              <div className="version" key={version[0]}>
                <div className="version-icon">
                  <Icon name={index === 0 ? "file" : "history"} />
                </div>
                <div>
                  <b>
                    {version[0]} <span>{index === 0 ? "ATUAL" : ""}</span>
                  </b>
                  <p>{version[3]}</p>
                  <small>
                    {version[1]} · {version[2]}
                  </small>
                </div>
                {index > 0 && (
                  <button
                    onClick={() => {
                      setHistoryOpen(false)
                      setSimulated(false)
                    }}
                  >
                    Restaurar
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <HistoricoPanel aberto={activitiesOpen} onClose={() => setActivitiesOpen(false)} />
      {requestToast && <div className="module-toast">{requestToast}</div>}
    </div>
  )
}

export default App
