import { useEffect, useMemo, useState } from "react"
import { can, useAuth } from "./auth"
import {
  calcularStatus,
  formatarQuantidade,
  itemAbaixoDoMinimo,
  nivel,
  useEstoque,
  type CategoriaEstoque,
  type ItemEstoque,
} from "./estoque"
import { NOMES_CADASTRO, useCadastro, type NomeCadastro } from "./cadastros"
import { HistoricoPanel } from "./historico"
import { usePermissoes } from "./permissoes"
import Residuos from "./Residuos"
import { useConfiguracaoGlobal } from "./configuracao-global"
import PedidosPage from "./features/comercial/PedidosPage"
import ApontamentoPage from "./features/producao/ApontamentoPage"
type Navigate = (screen: string) => void

const brl = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value)

const products = [
  [
    "Camiseta Básica Meia Malha",
    "PROD-001",
    "Essenciais",
    "Aprovada",
    "R$ 58,42",
  ],
  ["Polo Piquet", "PROD-002", "Clássicos", "Em teste", "R$ 76,90"],
  ["Moletom Canguru", "PROD-003", "Inverno 26", "Aprovada", "R$ 112,30"],
  ["Cardigan Canelado", "PROD-004", "Inverno 26", "Sem ficha", "—"],
]

type Config = {
  eyebrow: string
  description: string
  action: string
  columns: string[]
  rows: string[][]
}

const configs: Record<string, Config> = {
  Pedidos: {
    eyebrow: "COMERCIAL",
    description: "Acompanhe pedidos, prazos e a situação da produção.",
    action: "Novo pedido",
    columns: [
      "Pedido",
      "Cliente",
      "Data",
      "Entrega",
      "Itens",
      "Valor",
      "Status",
    ],
    rows: [
      [
        "#1048",
        "Vértice Uniformes",
        "18/06/2026",
        "28/06/2026",
        "420 peças",
        "R$ 31.668,00",
        "Em produção",
      ],
      [
        "#1047",
        "Grupo Horizonte",
        "17/06/2026",
        "25/06/2026",
        "180 peças",
        "R$ 10.515,60",
        "Em análise",
      ],
      [
        "#1046",
        "Clube Aurora",
        "15/06/2026",
        "22/06/2026",
        "260 peças",
        "R$ 20.280,00",
        "Pronto",
      ],
      [
        "#1045",
        "Ateliê Norte",
        "12/06/2026",
        "20/06/2026",
        "90 peças",
        "R$ 5.257,80",
        "Entregue",
      ],
    ],
  },
  Clientes: {
    eyebrow: "CADASTROS",
    description: "Cadastre clientes e consulte o histórico de pedidos.",
    action: "Novo cliente",
    columns: [
      "Cliente",
      "CNPJ / CPF",
      "Contato",
      "Cidade",
      "Pedidos",
      "Status",
    ],
    rows: [
      [
        "Vértice Uniformes",
        "24.150.841/0001-72",
        "compras@vertice.com",
        "São Paulo/SP",
        "14",
        "Ativo",
      ],
      [
        "Grupo Horizonte",
        "08.319.550/0001-40",
        "ana@horizonte.com",
        "Campinas/SP",
        "8",
        "Ativo",
      ],
      [
        "Clube Aurora",
        "12.801.235/0001-19",
        "suprimentos@aurora.com",
        "Santos/SP",
        "5",
        "Ativo",
      ],
    ],
  },
  Tecidos: {
    eyebrow: "CADASTRO",
    description: "Materiais, preços vigentes e posição de saldo.",
    action: "Novo tecido",
    columns: [
      "Código",
      "Tecido",
      "Composição",
      "Gramatura",
      "Largura",
      "Fornecedor",
      "Preço / m",
      "Saldo atual",
      "Status",
    ],
    rows: [
      [
        "TEC-001",
        "Meia malha algodão",
        "100% algodão",
        "180 g/m²",
        "1,80 m",
        "Têxtil Aurora",
        "R$ 32,00",
        "842 m",
        "OK",
      ],
      [
        "TEC-002",
        "Ribana 2x1",
        "96% algodão, 4% elastano",
        "220 g/m²",
        "1,20 m",
        "Têxtil Aurora",
        "R$ 28,00",
        "126 m",
        "Baixo",
      ],
      [
        "TEC-003",
        "Moletom flanelado",
        "50% algodão, 50% poliéster",
        "310 g/m²",
        "1,75 m",
        "Têxtil Aurora",
        "R$ 45,00",
        "64 m",
        "Crítico",
      ],
      [
        "TEC-004",
        "Piquet",
        "100% algodão",
        "200 g/m²",
        "1,80 m",
        "Têxtil Aurora",
        "R$ 36,00",
        "318 m",
        "OK",
      ],
    ],
  },
  Aviamentos: {
    eyebrow: "CADASTRO",
    description: "Controle de aviamentos, fornecedores e saldo mínimo.",
    action: "Novo aviamento",
    columns: [
      "Código",
      "Aviamento",
      "Unidade",
      "Fornecedor",
      "Preço",
      "Saldo atual",
      "Status",
    ],
    rows: [
      [
        "AVI-001",
        "Botão 4 furos",
        "un",
        "Aviamentos Bom Retiro",
        "R$ 0,35",
        "4.820",
        "OK",
      ],
      [
        "AVI-002",
        "Zíper 20 cm",
        "un",
        "Aviamentos Bom Retiro",
        "R$ 2,10",
        "148",
        "Baixo",
      ],
      [
        "AVI-003",
        "Etiqueta tecida",
        "un",
        "Aviamentos Bom Retiro",
        "R$ 0,60",
        "2.360",
        "OK",
      ],
      [
        "AVI-004",
        "Elástico",
        "m",
        "Aviamentos Bom Retiro",
        "R$ 1,20",
        "82 m",
        "Crítico",
      ],
    ],
  },
  Modelagem: {
    eyebrow: "CADASTRO",
    description: "Modelos, consumo previsto e tabelas de medidas.",
    action: "Nova modelagem",
    columns: [
      "Código",
      "Modelo",
      "Consumo",
      "Tamanhos",
      "Molde",
      "Atualização",
      "Status",
    ],
    rows: [
      [
        "MOD-041",
        "Camiseta básica",
        "1,35 m",
        "P / M / G / GG",
        "molde_camisa.pdf",
        "18/06/2026",
        "Aprovada",
      ],
      [
        "MOD-036",
        "Polo clássica",
        "1,55 m",
        "P / M / G / GG",
        "polo_v4.dxf",
        "15/06/2026",
        "Em teste",
      ],
      [
        "MOD-029",
        "Moletom canguru",
        "2,10 m",
        "P / M / G / GG",
        "moletom.dxf",
        "10/06/2026",
        "Ajustando",
      ],
    ],
  },
  Beneficiamentos: {
    eyebrow: "CADASTRO",
    description: "Serviços internos e terceirizados aplicados aos produtos.",
    action: "Novo beneficiamento",
    columns: [
      "Código",
      "Serviço",
      "Operação",
      "Fornecedor",
      "Preço / peça",
      "Prazo",
      "Status",
    ],
    rows: [
      [
        "BEN-001",
        "Estampa silk",
        "Terceirizado",
        "Estamparia Cor & Fio",
        "R$ 4,50",
        "3 dias",
        "Ativo",
      ],
      [
        "BEN-002",
        "Bordado",
        "Terceirizado",
        "Estamparia Cor & Fio",
        "R$ 6,00",
        "4 dias",
        "Ativo",
      ],
      [
        "BEN-003",
        "Tingimento",
        "Interno",
        "Fabrika Malharias",
        "R$ 3,20",
        "2 dias",
        "Ativo",
      ],
    ],
  },
  Fornecedores: {
    eyebrow: "CADASTRO",
    description: "Parceiros, condições comerciais e materiais fornecidos.",
    action: "Novo fornecedor",
    columns: [
      "Fornecedor",
      "CNPJ",
      "Contato",
      "Materiais",
      "Prazo médio",
      "Última compra",
      "Status",
    ],
    rows: [
      [
        "Têxtil Aurora",
        "42.119.750/0001-30",
        "Marcos · (11) 3222-1300",
        "4 tecidos",
        "7 dias",
        "14/06/2026",
        "Ativo",
      ],
      [
        "Aviamentos Bom Retiro",
        "09.380.224/0001-08",
        "Lívia · (11) 3392-8800",
        "12 aviamentos",
        "3 dias",
        "17/06/2026",
        "Ativo",
      ],
      [
        "Estamparia Cor & Fio",
        "17.981.443/0001-20",
        "Célia · (11) 2941-5500",
        "3 serviços",
        "4 dias",
        "13/06/2026",
        "Ativo",
      ],
    ],
  },
  Produtos: {
    eyebrow: "ENGENHARIA",
    description: "Portfólio de produtos e situação das fichas técnicas.",
    action: "Novo produto",
    columns: ["Produto", "Código", "Coleção", "Status da ficha", "Custo atual"],
    rows: products,
  },
  "Ficha técnica": {
    eyebrow: "ENGENHARIA",
    description: "Versões e custos de produção aprovados.",
    action: "Nova ficha",
    columns: [
      "Produto",
      "Versão",
      "Status",
      "Custo produção",
      "Atualização",
      "Responsável",
    ],
    rows: products
      .slice(0, 3)
      .map((p, i) => [
        p[0],
        `v${3 - i}.0`,
        p[3],
        p[4],
        `${18 - i}/06/2026`,
        i === 1 ? "Carlos Lima" : "Ana Martins",
      ]),
  },
  "Ordens de produção": {
    eyebrow: "PCP",
    description: "Planeje, libere e acompanhe a execução das ordens.",
    action: "Nova ordem",
    columns: [
      "OP",
      "Produto",
      "Quantidade",
      "Pedido",
      "Início",
      "Fim previsto",
      "Progresso",
      "Status",
    ],
    rows: [
      [
        "OP-24018",
        "Camiseta Básica Meia Malha",
        "420",
        "#1048",
        "18/06/2026",
        "21/06/2026",
        "68%",
        "Em produção",
      ],
      [
        "OP-24017",
        "Polo Piquet",
        "260",
        "#1046",
        "17/06/2026",
        "19/06/2026",
        "92%",
        "Atrasada",
      ],
      [
        "OP-24016",
        "Moletom Canguru",
        "180",
        "#1047",
        "20/06/2026",
        "25/06/2026",
        "0%",
        "Planejada",
      ],
    ],
  },
  Programação: {
    eyebrow: "PCP",
    description: "Agenda semanal de máquinas e setores produtivos.",
    action: "Programar OP",
    columns: [
      "Recurso",
      "Seg 16",
      "Ter 17",
      "Qua 18",
      "Qui 19",
      "Sex 20",
      "Capacidade",
    ],
    rows: [
      [
        "Corte 01",
        "OP-24018",
        "OP-24018",
        "OP-24017",
        "OP-24016",
        "OP-24016",
        "92%",
      ],
      [
        "Costura 04",
        "OP-24015",
        "OP-24018",
        "OP-24018",
        "OP-24018",
        "OP-24017",
        "86%",
      ],
      [
        "Acabamento",
        "OP-24014",
        "OP-24015",
        "OP-24017",
        "OP-24018",
        "OP-24018",
        "74%",
      ],
    ],
  },
  "Necessidade de materiais": {
    eyebrow: "PCP · MRP",
    description: "Necessidades calculadas pelas fichas técnicas das OPs.",
    action: "Gerar compras",
    columns: [
      "Material",
      "Código",
      "Necessário",
      "Em estoque",
      "Falta",
      "OPs",
      "Status",
    ],
    rows: [
      [
        "Meia malha algodão",
        "TEC-001",
        "567 m",
        "842 m",
        "—",
        "OP-24018",
        "Atendido",
      ],
      ["Piquet", "TEC-004", "403 m", "318 m", "85 m", "OP-24017", "Comprar"],
      [
        "Moletom flanelado",
        "TEC-003",
        "378 m",
        "64 m",
        "314 m",
        "OP-24016",
        "Crítico",
      ],
    ],
  },
  Estoque: {
    eyebrow: "SUPRIMENTOS",
    description: "Saldos de tecidos e aviamentos disponíveis para produção.",
    action: "Registrar entrada",
    columns: [
      "Material",
      "Tipo",
      "Saldo",
      "Mínimo",
      "Reservado",
      "Disponível",
      "Status",
    ],
    rows: [
      [
        "Meia malha algodão",
        "Tecido",
        "842 m",
        "250 m",
        "567 m",
        "275 m",
        "OK",
      ],
      [
        "Moletom flanelado",
        "Tecido",
        "64 m",
        "180 m",
        "378 m",
        "0 m",
        "Crítico",
      ],
      [
        "Zíper 20 cm",
        "Aviamento",
        "148 un",
        "200 un",
        "180 un",
        "0 un",
        "Baixo",
      ],
      [
        "Etiqueta tecida",
        "Aviamento",
        "2.360 un",
        "500 un",
        "860 un",
        "1.500 un",
        "OK",
      ],
    ],
  },
  Compras: {
    eyebrow: "SUPRIMENTOS",
    description: "Pedidos de compra e recebimentos de fornecedores.",
    action: "Nova compra",
    columns: [
      "Compra",
      "Fornecedor",
      "Itens",
      "Valor",
      "Previsão",
      "Origem",
      "Status",
    ],
    rows: [
      [
        "PC-0831",
        "Têxtil Aurora",
        "2 tecidos",
        "R$ 18.720,00",
        "22/06/2026",
        "MRP",
        "Enviado",
      ],
      [
        "PC-0830",
        "Aviamentos Bom Retiro",
        "4 itens",
        "R$ 2.184,50",
        "20/06/2026",
        "Estoque",
        "Aprovado",
      ],
      [
        "PC-0829",
        "Estamparia Cor & Fio",
        "1 serviço",
        "R$ 1.890,00",
        "19/06/2026",
        "OP-24018",
        "Recebido",
      ],
    ],
  },
  "Sobras e lixo têxtil": {
    eyebrow: "SUPRIMENTOS · SUSTENTABILIDADE",
    description:
      "Compare perdas previstas e reais e registre reaproveitamento.",
    action: "Registrar sobra",
    columns: [
      "OP",
      "Material",
      "Quantidade",
      "Motivo",
      "Reaproveitável",
      "Perda prevista",
      "Perda real",
    ],
    rows: [
      [
        "OP-24018",
        "Meia malha algodão",
        "12,4 kg",
        "Corte",
        "Sim",
        "8,0%",
        "7,2%",
      ],
      ["OP-24017", "Piquet", "8,7 kg", "Sobra de rolo", "Sim", "6,0%", "8,1%"],
      ["OP-24015", "Ribana 2x1", "3,1 kg", "Defeito", "Não", "5,0%", "5,8%"],
    ],
  },
  Apontamento: {
    eyebrow: "PRODUÇÃO",
    description:
      "Registre a execução das etapas diretamente no chão de fábrica.",
    action: "Novo apontamento",
    columns: [
      "OP",
      "Etapa",
      "Operador",
      "Produzido",
      "Defeitos",
      "Sobra",
      "Tempo",
      "Status",
    ],
    rows: [
      [
        "OP-24018",
        "Costura",
        "José Alves",
        "286 peças",
        "4",
        "2,8 kg",
        "03:42:18",
        "Em andamento",
      ],
      [
        "OP-24017",
        "Acabamento",
        "Bianca Melo",
        "238 peças",
        "2",
        "1,4 kg",
        "05:16:40",
        "Pausado",
      ],
      [
        "OP-24015",
        "Expedição",
        "Paulo Reis",
        "120 peças",
        "0",
        "—",
        "01:28:06",
        "Finalizado",
      ],
    ],
  },
  Máquinas: {
    eyebrow: "PRODUÇÃO · SENSORES",
    description: "Eficiência, operação atual e manutenção dos equipamentos.",
    action: "Agendar manutenção",
    columns: [
      "Máquina",
      "Tipo",
      "OP atual",
      "Eficiência",
      "Temperatura",
      "Manutenção",
      "Status",
    ],
    rows: [
      [
        "MQ-01",
        "Tear circular",
        "OP-24018",
        "94%",
        "42 °C",
        "28/06/2026",
        "Operando",
      ],
      [
        "MQ-07",
        "Overloque",
        "OP-24017",
        "81%",
        "38 °C",
        "21/06/2026",
        "Parada",
      ],
      ["MQ-12", "Galoneira", "—", "0%", "31 °C", "19/06/2026", "Falha"],
      [
        "MQ-18",
        "Reta industrial",
        "OP-24018",
        "89%",
        "36 °C",
        "04/07/2026",
        "Operando",
      ],
    ],
  },
  Custos: {
    eyebrow: "FINANÇAS",
    description: "Custos consolidados a partir das fichas técnicas.",
    action: "Exportar custos",
    columns: [
      "Produto",
      "Tecidos",
      "Aviamentos",
      "Beneficiamentos",
      "Perda",
      "Custo final",
      "Versão",
    ],
    rows: [
      [
        "Camiseta Básica Meia Malha",
        "R$ 43,20",
        "R$ 2,70",
        "R$ 4,50",
        "R$ 3,68",
        "R$ 54,08",
        "v3.0",
      ],
      [
        "Polo Piquet",
        "R$ 55,80",
        "R$ 4,10",
        "R$ 6,00",
        "R$ 3,95",
        "R$ 69,85",
        "v2.0",
      ],
      [
        "Moletom Canguru",
        "R$ 94,50",
        "R$ 5,70",
        "R$ 6,00",
        "R$ 8,02",
        "R$ 114,22",
        "v1.0",
      ],
    ],
  },
  "Notas fiscais": {
    eyebrow: "FINANÇAS · SEFAZ",
    description: "Emissão e acompanhamento das notas fiscais de venda.",
    action: "Emitir NF",
    columns: [
      "Nota",
      "Pedido",
      "Cliente",
      "Emissão",
      "Valor",
      "Chave",
      "Status",
    ],
    rows: [
      [
        "NF-00842",
        "#1045",
        "Ateliê Norte",
        "18/06/2026",
        "R$ 5.257,80",
        "3526...9081",
        "Emitida",
      ],
      [
        "NF-00841",
        "#1046",
        "Clube Aurora",
        "18/06/2026",
        "R$ 20.280,00",
        "Aguardando",
        "Pendente",
      ],
      [
        "NF-00840",
        "#1044",
        "Instituto Delta",
        "16/06/2026",
        "R$ 8.420,00",
        "Erro cadastral",
        "Rejeitada",
      ],
    ],
  },
  Contas: {
    eyebrow: "FINANÇAS",
    description: "Fluxo de contas a receber e a pagar.",
    action: "Novo lançamento",
    columns: [
      "Documento",
      "Descrição",
      "Vencimento",
      "Centro de custo",
      "Valor",
      "Tipo",
      "Status",
    ],
    rows: [
      [
        "CR-1842",
        "Pedido #1046 · Clube Aurora",
        "25/06/2026",
        "Vendas",
        "R$ 20.280,00",
        "A receber",
        "Aberto",
      ],
      [
        "CP-0921",
        "PC-0831 · Têxtil Aurora",
        "28/06/2026",
        "Matéria-prima",
        "R$ 18.720,00",
        "A pagar",
        "Agendado",
      ],
      [
        "CR-1841",
        "Pedido #1045 · Ateliê Norte",
        "20/06/2026",
        "Vendas",
        "R$ 5.257,80",
        "A receber",
        "Recebido",
      ],
    ],
  },
}

function Status({ children }: { children: string }) {
  const warning = /Baixo|Pendente|Parada|teste|análise|Pausado|Ajustando/.test(
    children,
  )
  const danger = /Crítico|Atrasada|Rejeitada|Falha|Comprar/.test(children)
  return (
    <span className={`status ${danger ? "red" : warning ? "yellow" : "neutral"}`}>
      {children}
    </span>
  )
}

function GenericScreen({
  name,
  onNavigate,
}: {
  name: string
  onNavigate: Navigate
}) {
  const config = configs[name] || configs.Produtos
  const isCadastro = NOMES_CADASTRO.includes(name as NomeCadastro)
  const cadastro = useCadastro((isCadastro ? name : "Tecidos") as NomeCadastro, [])
  const rows: string[][] = isCadastro ? cadastro.rows : []
  const { usuario } = useAuth()
  const { exigir, consumir, autorizacaoValida, intencao } = usePermissoes()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("Todos")
  const [selected, setSelected] = useState<string[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState("")
  const [historyOpen, setHistoryOpen] = useState(false)
  const [deleteRow, setDeleteRow] = useState<string[] | null>(null)
  const [field0, setField0] = useState("")
  const [field1, setField1] = useState("")
  const [createStatus, setCreateStatus] = useState("")
  const [modelStatus, setModelStatus] = useState("")
  const filtered = rows.filter((row) => {
    const matchesSearch = row
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
    const matchesStatus = status === "Todos" || row.join(" ").includes(status)
    return matchesSearch && matchesStatus
  })
  const statuses = Array.from(
    new Set(rows.map((row) => row[row.length - 1])),
  )

  const completeAction = () => {
    if (isCadastro) {
      if (!field0.trim() || !field1.trim()) return setNotice("Preencha os campos obrigatórios.")
      const row = config.columns.map(() => "—")
      row[0] = field0; row[1] = field1; row[row.length - 1] = createStatus || statuses[0] || "Ativo"
      const dateIndex = config.columns.findIndex((column) => /Atualização/.test(column))
      if (dateIndex >= 0) row[dateIndex] = new Date().toLocaleDateString("pt-BR")
      cadastro.criar(row)
    }
    setCreating(false)
    setNotice(
      `${config.action.replace("Novo", "").replace("Nova", "").trim()} salvo com sucesso.`,
    )
    window.setTimeout(() => setNotice(""), 2600)
  }
  useEffect(() => {
    if (!intencao || intencao.acao !== "cadastro.excluir" || !isCadastro) return
    const [targetName, code] = intencao.alvoId.split(":")
    if (targetName === name) {
      const row = rows.find((item) => item[0] === code)
      if (row) setDeleteRow(row)
    }
  }, [intencao?.nonce, name, rows.length])

  return (
    <div className="module-page">
      <div className="module-title">
        <div>
          <span>{config.eyebrow}</span>
          <h1>{name}</h1>
          <p>{config.description}</p>
        </div>
        <div className="module-title-actions">{isCadastro && <button className="secondary-action" onClick={() => setHistoryOpen(true)}>Histórico</button>}{isCadastro && <button className="primary-action" onClick={() => { setField0(""); setField1(""); setCreateStatus("Ativo"); setCreating(true) }}>+ {config.action}</button>}</div>
      </div>

      {false && name === "Sobras e lixo têxtil" && (
        <div className="mini-kpis">
          <article>
            <span>PERDA REAL</span>
            <b>7,2%</b>
            <small>−0,8 p.p. do previsto</small>
          </article>
          <article>
            <span>PERDA PREVISTA</span>
            <b>8,0%</b>
            <small>média das fichas ativas</small>
          </article>
          <article>
            <span>LIXO NO MÊS</span>
            <b>284 kg</b>
            <small>68% reaproveitável</small>
          </article>
        </div>
      )}

      {["Tecidos", "Aviamentos", "Modelagem", "Beneficiamentos", "Fornecedores", "Clientes"].includes(name) && (
        <div className="module-tabs">
          {["Tecidos", "Aviamentos", "Modelagem", "Beneficiamentos", "Fornecedores", "Clientes"].map((tab) => (
            <button className={name === tab ? "active" : ""} onClick={() => onNavigate(tab)} key={tab}>{tab}</button>
          ))}
        </div>
      )}
      {["Apontamento", "Máquinas"].includes(name) && (
        <div className="module-tabs">
          {[
            ["Ordens", "Produção · Pedidos"],
            ["Apontamento", "Apontamento"],
            ["Máquinas", "Máquinas"],
          ].map(([tab, destination]) => (
            <button className={name === tab ? "active" : ""} onClick={() => onNavigate(destination)} key={tab}>{tab}</button>
          ))}
        </div>
      )}

      <div className="data-card">
        <div className="table-tools">
          <label className="search-box">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar em ${name.toLowerCase()}...`}
            />
          </label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>Todos</option>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <button onClick={() => setNotice("Os dados apresentados são locais neste navegador.")}>
            Atualizar
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {config.columns.map((column) => (
                  <th key={column}>{column} ↕</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr
                  key={row[0]}
                  onClick={() => setSelected(row)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") setSelected(row)
                  }}
                  tabIndex={0}
                >
                  {row.map((cell, index) => (
                    <td key={index}>
                      {index === row.length - 1 ? (
                        <Status>{cell}</Status>
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <span>
            Mostrando {filtered.length} de {rows.length} registros
          </span>
          <div>
            <button aria-label="Página anterior">‹</button>
            <button className="current" aria-label="Página 1" aria-current="page">1</button>
            <button aria-label="Página 2">2</button>
            <button aria-label="Próxima página">›</button>
          </div>
        </div>
      </div>

      {selected && (
        <div className="modal-layer">
          <button
            className="modal-backdrop"
            onClick={() => setSelected(null)}
            aria-label="Fechar"
          />
          <aside className="detail-drawer">
            <div className="drawer-head">
              <div>
                <span>DETALHAMENTO</span>
                <h2>{selected[0]}</h2>
              </div>
              <button onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="detail-status">
              <Status>{selected[selected.length - 1]}</Status>
              <span>Registro local</span>
            </div>
            <div className="detail-grid">
              {config.columns.slice(1).map((column, index) => (
                <div key={column}>
                  <span>{column}</span>
                  <b>{selected[index + 1]}</b>
                </div>
              ))}
            </div>
            {name === "Modelagem" && <div className="model-status-editor"><span>Status da modelagem</span><select value={modelStatus || selected[selected.length - 1]} onChange={(event) => setModelStatus(event.target.value)}>{["Em teste", "Ajustando", "Aprovada"].map((item) => <option key={item}>{item}</option>)}</select><button onClick={() => { const value = modelStatus || selected[selected.length - 1]; const dateIndex = config.columns.indexOf("Atualização"); cadastro.atualizarStatus(selected[0], value, dateIndex); const next = [...selected]; next[next.length - 1] = value; if (dateIndex >= 0) next[dateIndex] = new Date().toLocaleDateString("pt-BR"); setSelected(next); setNotice(`Status de ${selected[0]} alterado para ${value}.`); window.setTimeout(()=>setNotice(""),2400) }}>Salvar status</button></div>}
            {name === "Ordens de produção" && (
              <div className="progress-block">
                <span>Etapas de produção</span>
                {[
                  "Corte",
                  "Malharia",
                  "Costura",
                  "Beneficiamento",
                  "Acabamento",
                  "Expedição",
                ].map((step, i) => (
                  <div key={step}>
                    <i className={i < 3 ? "complete" : ""} />
                    {step}
                  </div>
                ))}
              </div>
            )}
            <div className="drawer-actions">
              <button onClick={() => setSelected(null)}>Fechar</button>
              <span>Detalhes e edição completos ainda serão implementados.</span>
              {isCadastro && <button className="danger-text" onClick={() => exigir({ acao: "cadastro.excluir", alvoId: `${name}:${selected[0]}`, alvoRotulo: `${selected[0]} · ${selected[1]}`, descricao: `Excluir ${selected[0]} · ${selected[1]}` }, () => setDeleteRow(selected))}>Excluir {usuario?.perfil === "funcionario" && <span className="lock-icon" aria-label="Requer autorização do gestor(a)" />}</button>}
            </div>
          </aside>
        </div>
      )}

      {creating && (
        <div className="modal-layer">
          <button
            className="modal-backdrop"
            onClick={() => setCreating(false)}
            aria-label="Fechar"
          />
          <div className="form-modal">
            <div className="drawer-head">
              <div>
                <span>NOVO REGISTRO</span>
                <h2>{config.action}</h2>
              </div>
              <button onClick={() => setCreating(false)}>×</button>
            </div>
            {name === "Pedidos" && (
              <div className="stepper">
                <b className="active">1 Cliente</b>
                <b>2 Itens</b>
                <b>3 Prazo</b>
                <b>4 Resumo</b>
              </div>
            )}
            <div className="modal-fields">
              <p>Cadastro simplificado para demonstração. Apenas os dois campos abaixo e o status são salvos localmente.</p>
              <label>
                <span>{config.columns[0]} *</span>
                <input
                  value={isCadastro ? field0 : undefined}
                  onChange={isCadastro ? (event) => setField0(event.target.value) : undefined}
                  placeholder={`Informe ${config.columns[0].toLowerCase()}`}
                />
              </label>
              <label>
                <span>{config.columns[1]} *</span>
                <input
                  value={isCadastro ? field1 : undefined}
                  onChange={isCadastro ? (event) => setField1(event.target.value) : undefined}
                  placeholder={`Informe ${config.columns[1].toLowerCase()}`}
                />
              </label>
              <label>
                <span>Status</span>
                <select value={isCadastro ? createStatus : undefined} onChange={isCadastro ? (event) => setCreateStatus(event.target.value) : undefined}>
                  <option>Ativo</option>
                  {statuses.slice(1).map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="drawer-actions">
              <button onClick={() => setCreating(false)}>Cancelar</button>
              <button onClick={completeAction}>Salvar registro</button>
            </div>
          </div>
        </div>
      )}
      {deleteRow && <div className="modal-layer"><button className="modal-backdrop" onClick={() => setDeleteRow(null)} aria-label="Fechar"/><div className="form-modal confirm-delete"><div className="drawer-head"><div><span>CADASTRO</span><h2>Excluir {deleteRow[0]} · {deleteRow[1]}?</h2></div><button onClick={() => setDeleteRow(null)}>×</button></div><p>O registro sai da lista, mas fica guardado no Histórico de atividades e pode ser restaurado pelo gestor(a).</p><div className="drawer-actions"><button onClick={() => setDeleteRow(null)}>Cancelar</button><button className="danger-text" onClick={() => { if (usuario?.perfil === "funcionario" && !autorizacaoValida("cadastro.excluir", `${name}:${deleteRow[0]}`)) { setNotice("A autorização expirou. Solicite novamente."); return } cadastro.excluir(deleteRow[0]); consumir("cadastro.excluir", `${name}:${deleteRow[0]}`); setDeleteRow(null); setSelected(null); setNotice(`${deleteRow[0]} excluído. Desfazer no Histórico.`); window.setTimeout(()=>setNotice(""),2600) }}>Excluir</button></div></div></div>}
      <HistoricoPanel aberto={historyOpen} onClose={() => setHistoryOpen(false)} moduloInicial={isCadastro ? name as NomeCadastro : undefined} />
      {notice && <div className="module-toast">{notice}</div>}
    </div>
  )
}

function Dashboard({ onNavigate }: { onNavigate: Navigate }) {
  const [period, setPeriod] = useState("Hoje")
  const [machine, setMachine] = useState<string | null>(null)
  const factor = period === "Hoje" ? 1 : period === "7 dias" ? 5.7 : 23.4
  const bars =
    period === "Hoje"
      ? [38, 54, 68, 61, 82, 76, 94]
      : period === "7 dias"
        ? [64, 78, 55, 88, 72, 92, 81]
        : [74, 62, 85, 79, 93, 88, 96]
  return (
    <div className="module-page dashboard">
      <div className="module-title">
        <div>
          <span>VISÃO GERENCIAL</span>
          <h1>Bom dia, Ana.</h1>
          <p>A fábrica está operando dentro da meta planejada.</p>
        </div>
        <div className="period">
          {["Hoje", "7 dias", "30 dias"].map((item) => (
            <button
              className={period === item ? "active" : ""}
              onClick={() => setPeriod(item)}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="kpi-grid">
        {[
          [
            "Produção",
            `${Math.round(1964 * factor).toLocaleString("pt-BR")} peças`,
            "+8,4%",
            "Apontamento",
          ],
          [
            "Eficiência",
            period === "Hoje" ? "81%" : "84%",
            "+2,1 p.p.",
            "Máquinas",
          ],
          ["Máquinas ativas", "18 / 24", "3 em atenção", "Máquinas"],
          ["OPs atrasadas", "2", "−1 esta semana", "Produção · Pedidos"],
          ["Resíduo têxtil", "7,2%", "meta 8,0%", "Sustentabilidade"],
        ].map((kpi) => (
          <button onClick={() => onNavigate(kpi[3])} key={kpi[0]}>
            <span>{kpi[0]}</span>
            <b>{kpi[1]}</b>
            <small>{kpi[2]}</small>
          </button>
        ))}
      </div>
      <div className="dash-grid">
        <section className="chart-card">
          <div className="card-heading">
            <div>
              <h2>Produção por semana</h2>
              <p>Peças finalizadas por dia</p>
            </div>
            <span>Meta 2.000</span>
          </div>
          <div className="bar-chart">
            {bars.map((height, i) => (
              <div key={i}>
                <i style={{ height: `${height}%` }} />
                <b>{Math.round(height * 20)} peças</b>
                <span>
                  {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i]}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="chart-card">
          <div className="card-heading">
            <div>
              <h2>Eficiência por turno</h2>
              <p>Últimas 12 horas</p>
            </div>
            <span>84% média</span>
          </div>
          <div className="line-chart">
            <svg viewBox="0 0 500 170" preserveAspectRatio="none">
              <path
                className="area"
                d="M0 140 C60 120 80 80 140 92 S220 135 270 65 S350 95 410 55 S460 45 500 22 L500 170 L0 170Z"
              />
              <path d="M0 140 C60 120 80 80 140 92 S220 135 270 65 S350 95 410 55 S460 45 500 22" />
            </svg>
            <div>
              <span>06h</span>
              <span>09h</span>
              <span>12h</span>
              <span>15h</span>
              <span>18h</span>
            </div>
          </div>
        </section>
      </div>
      <div className="dash-bottom">
        <section className="machine-card">
          <div className="card-heading">
            <div>
              <h2>Máquinas</h2>
              <p>Dados via sensores</p>
            </div>
            <button onClick={() => onNavigate("Máquinas")}>Ver todas</button>
          </div>
          <div className="machine-grid">
            {[
              ["MQ-01", "Tear circular", "Operando"],
              ["MQ-07", "Overloque", "Parada"],
              ["MQ-12", "Galoneira", "Falha"],
              ["MQ-18", "Reta industrial", "Operando"],
            ].map((item) => (
              <button onClick={() => setMachine(item[0])} key={item[0]}>
                <i className={item[2].toLowerCase()} />
                <span>
                  <b>{item[0]}</b>
                  <small>{item[1]}</small>
                </span>
                <Status>{item[2]}</Status>
              </button>
            ))}
          </div>
        </section>
        <section className="alerts-card">
          <div className="card-heading">
            <div>
              <h2>Alertas</h2>
              <p>3 itens exigem atenção</p>
            </div>
          </div>
          {[
            ["3 itens com estoque baixo", "Estoque · Tecidos"],
            ["OP-24017 está atrasada", "Produção · Pedidos"],
            ["Ficha Polo Piquet aguarda aprovação", "Ficha técnica"],
          ].map((alert) => (
            <button onClick={() => onNavigate(alert[1])} key={alert[0]}>
              <i />
              <span>
                {alert[0]}
                <small>há 18 minutos</small>
              </span>
              <b>›</b>
            </button>
          ))}
        </section>
      </div>
      {machine && (
        <div className="modal-layer">
          <button
            className="modal-backdrop"
            onClick={() => setMachine(null)}
            aria-label="Fechar"
          />
          <aside className="detail-drawer">
            <div className="drawer-head">
              <div>
                <span>SENSORES CONECTADOS</span>
                <h2>{machine}</h2>
              </div>
              <button onClick={() => setMachine(null)}>×</button>
            </div>
            <div className="sensor-grid">
              <div>
                <span>Temperatura</span>
                <b>42 °C</b>
              </div>
              <div>
                <span>Rotação</span>
                <b>1.840 rpm</b>
              </div>
              <div>
                <span>Eficiência</span>
                <b>94%</b>
              </div>
              <div>
                <span>Vibração</span>
                <b>0,8 mm/s</b>
              </div>
            </div>
            <div className="integration-chip">Integração: Conectado</div>
            <div className="drawer-actions">
              <button onClick={() => setMachine(null)}>Fechar</button>
              <button onClick={() => onNavigate("Máquinas")}>
                Abrir máquina
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

function Pricing() {
  const { produto, parametros, atualizarParametros } = useConfiguracaoGlobal()
  const { impostosPercentual: tax, comissaoPercentual: commission, taxaCartaoPercentual: card, fretePorPeca: freight, margemPercentual: margin, custoReferencia: cost } = parametros
  const setTax = (value: number) => atualizarParametros({ impostosPercentual: Math.max(0, value) })
  const setCommission = (value: number) => atualizarParametros({ comissaoPercentual: Math.max(0, value) })
  const setCard = (value: number) => atualizarParametros({ taxaCartaoPercentual: Math.max(0, value) })
  const setFreight = (value: number) => atualizarParametros({ fretePorPeca: Math.max(0, value) })
  const setMargin = (value: number) => atualizarParametros({ margemPercentual: Math.max(0, value) })
  const [scenario, setScenario] = useState(false)
  const indirect = cost * ((tax + commission + card) / 100) + freight
  const price = (cost + indirect) / (1 - margin / 100)
  const fields = [
    ["Impostos", tax, setTax],
    ["Comissão", commission, setCommission],
    ["Taxa cartão", card, setCard],
    ["Margem desejada", margin, setMargin],
  ] as const
  return (
    <div className="module-page pricing-page">
      <div className="module-title">
        <div>
          <span>FINANÇAS</span>
          <h1>Precificação</h1>
          <p>Transforme o custo da ficha técnica em preço de venda.</p>
        </div>
        <button
          className="primary-action"
          onClick={() => setScenario(!scenario)}
        >
          Simular cenário
        </button>
      </div>
      <div className="pricing-grid">
        <section className="pricing-form">
          <div className="price-product">
            <div>CB</div>
            <span>
              <b>{produto.nome}</b>
              <small>{produto.codigo} · ficha v{produto.versao} aprovada</small>
            </span>
            <strong>
              {brl(cost)}
              <small>custo de produção</small>
            </strong>
          </div>
          <h2>Custos indiretos e margem</h2>
          <div className="pricing-fields">
            {fields.map(([label, value, setter]) => (
              <label key={label}>
                <span>{label}</span>
                <div>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setter(Number(e.target.value))}
                  />
                  <b>%</b>
                </div>
              </label>
            ))}
            <label>
              <span>Frete por peça</span>
              <div>
                <b>R$</b>
                <input
                  type="number"
                  value={freight}
                  onChange={(e) => setFreight(Number(e.target.value))}
                />
              </div>
            </label>
          </div>
          {scenario && (
            <div className="scenario">
              <div>
                <span>Venda à vista</span>
                <b>{brl(price - (cost * card) / 100)}</b>
                <small>sem taxa de cartão</small>
              </div>
              <div>
                <span>Venda no cartão</span>
                <b>{brl(price)}</b>
                <small>taxa de {card}% incluída</small>
              </div>
            </div>
          )}
        </section>
        <aside className="price-result">
          <span>PREÇO DE VENDA SUGERIDO</span>
          <strong>{brl(price)}</strong>
          <p>por peça · margem de {margin}%</p>
          <div className="stacked">
            <i style={{ width: `${(cost / price) * 100}%` }} />
            <i style={{ width: `${(indirect / price) * 100}%` }} />
            <i />
          </div>
          <ul>
            <li>
              <i />
              Custo de produção <b>{brl(cost)}</b>
            </li>
            <li>
              <i />
              Custos indiretos <b>{brl(indirect)}</b>
            </li>
            <li>
              <i />
              Margem <b>{brl(price - cost - indirect)}</b>
            </li>
          </ul>
          <button
            onClick={() =>
              window.alert("Precificação salva e vinculada ao produto.")
            }
          >
            Salvar precificação
          </button>
        </aside>
      </div>
    </div>
  )
}

function ReportsIntegrations({ name }: { name: string }) {
  const [loading, setLoading] = useState("")
  const [notice, setNotice] = useState("")
  const cards =
    name === "Relatórios"
      ? [
          ["Custo por produto", "Composição e evolução dos custos"],
          ["Resíduo têxtil por produto", "Previsto versus realizado"],
          ["Produção x Meta", "Eficiência por período e setor"],
          ["Materiais por fornecedor", "Volume, prazo e variação de preço"],
        ]
      : [
          ["E-commerce", "Sincronização de pedidos"],
          ["Fornecedores", "Atualização de materiais e preços"],
          ["Sensores das máquinas", "Telemetria do chão de fábrica"],
          ["Produtos", "Catálogo e preços sugeridos"],
        ]
  const action = (title: string) => {
    setLoading(title)
    window.setTimeout(() => {
      setLoading("")
      setNotice(
        name === "Relatórios"
          ? "Relatório exportado com sucesso."
          : `Conexão ${title} validada com sucesso.`,
      )
      window.setTimeout(() => setNotice(""), 2200)
    }, 900)
  }
  return (
    <div className="module-page">
      <div className="module-title">
        <div>
          <span>ANÁLISE E CONECTIVIDADE</span>
          <h1>{name}</h1>
          <p>
            {name === "Relatórios"
              ? "Indicadores consolidados para decisões mais rápidas."
              : "Monitore os serviços conectados ao ecossistema Fabrika."}
          </p>
        </div>
      </div>
      <div className="report-grid">
        {cards.map((card, i) => (
          <article key={card[0]}>
            <div className={`report-visual visual-${i + 1}`}>
              <i />
              <i />
              <i />
              <i />
            </div>
            <span>
              {name === "Relatórios" ? "RELATÓRIO" : "INTEGRAÇÃO: CONECTADO"}
            </span>
            <h2>{card[0]}</h2>
            <p>{card[1]}</p>
            <button onClick={() => action(card[0])}>
              {loading === card[0]
                ? "Processando..."
                : name === "Relatórios"
                  ? "Abrir e exportar"
                  : "Testar conexão"}
            </button>
          </article>
        ))}
      </div>
      {notice && <div className="module-toast">{notice}</div>}
    </div>
  )
}

function Inventory({
  initialTab,
  onNavigate,
}: {
  initialTab: string
  onNavigate: Navigate
}) {
  const { usuario } = useAuth()
  const { exigir, consumir, autorizacaoValida, intencao } = usePermissoes()
  const {
    itens, movimentacoes, abaixoDoMinimo, registrarEntrada, registrarSaida,
    ajustarLimites, config, setConfig, foco, pedirFoco,
  } = useEstoque()
  const categories: CategoriaEstoque[] = ["Tecidos", "Aviamentos"]
  const activeTab: CategoriaEstoque = categories.includes(initialTab as CategoriaEstoque)
    ? initialTab as CategoriaEstoque
    : "Tecidos"
  const [onlyLow, setOnlyLow] = useState(true)
  const [search, setSearch] = useState("")
  const [modal, setModal] = useState<"entry" | "exit" | "adjust" | "alerts" | null>(null)
  const [selectedId, setSelectedId] = useState("")
  const [historyId, setHistoryId] = useState("")
  const [attentionOpen, setAttentionOpen] = useState(false)
  const [quantity, setQuantity] = useState(0)
  const [supplier, setSupplier] = useState("Têxtil Aurora")
  const [reason, setReason] = useState("Consumo em produção")
  const [observation, setObservation] = useState("")
  const [minimum, setMinimum] = useState(0)
  const [critical, setCritical] = useState(50)
  const [error, setError] = useState("")
  const [toast, setToast] = useState("")
  const [announcement, setAnnouncement] = useState("")
  const [clock, setClock] = useState(Date.now())
  const filtered = itens.filter(
    (item) =>
      !item.excluido &&
      item.categoria === activeTab &&
      item.nome.toLowerCase().includes(search.toLowerCase()) &&
      (!onlyLow || itemAbaixoDoMinimo(item)),
  )

  const selected = itens.find((item) => item.id === selectedId)
  const historyItem = itens.find((item) => item.id === historyId)
  const projected = selected
    ? modal === "entry"
      ? { ...selected, saldo: selected.saldo + quantity }
      : modal === "exit"
        ? { ...selected, saldo: selected.saldo - quantity }
        : modal === "adjust"
          ? { ...selected, minimo: minimum, criticoPercent: critical }
          : selected
    : null

  const navigateToItem = (item: ItemEstoque) => {
    pedirFoco(item.id)
    setAttentionOpen(false)
    onNavigate(`Estoque · ${item.categoria}`)
  }

  useEffect(() => {
    if (!foco) return
    const item = itens.find((current) => current.id === foco.itemId)
    if (!item) return
    setSearch("")
    setOnlyLow(itemAbaixoDoMinimo(item))
    window.setTimeout(() => {
      const row = document.querySelector<HTMLElement>(`[data-item-id="${item.id}"]`)
      row?.scrollIntoView({ block: "center", behavior: "smooth" })
      row?.classList.add("row-highlight")
      row?.focus()
      setAnnouncement(`Item ${item.nome} em destaque`)
      window.setTimeout(() => row?.classList.remove("row-highlight"), 2000)
    }, 80)
  }, [foco?.nonce, itens])
  useEffect(() => {
    if (!intencao || intencao.acao !== "estoque.ajuste") return
    const item = itens.find((current) => current.id === intencao.alvoId)
    if (item) openModal("adjust", item)
  }, [intencao?.nonce])

  useEffect(() => {
    if (!modal && !historyId) return
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModal(null)
        setHistoryId("")
      }
    }
    window.addEventListener("keydown", close)
    return () => window.removeEventListener("keydown", close)
  }, [modal, historyId])
  useEffect(() => {
    if (modal !== "adjust") return
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [modal])

  const openModal = (type: "entry" | "exit" | "adjust", item: ItemEstoque) => {
    setSelectedId(item.id)
    setQuantity(0)
    setReason("Consumo em produção")
    setObservation("")
    setMinimum(item.minimo)
    setCritical(item.criticoPercent)
    setError("")
    setModal(type)
  }

  const saveMovement = () => {
    if (!selected) return
    if ((modal === "entry" || modal === "exit") && quantity <= 0) {
      setError("Informe uma quantidade maior que zero.")
      return
    }
    if (modal === "exit" && quantity > selected.saldo) {
      setError(`Saída maior que o saldo disponível (${formatarQuantidade(selected.saldo, selected.unidade)}).`)
      return
    }
    if (modal === "exit" && reason === "Outro" && !observation.trim()) {
      setError("Informe uma observação para o motivo Outro.")
      return
    }
    if (modal === "adjust" && (minimum < 0 || critical < 1 || critical > 100)) {
      setError("Informe mínimo igual ou maior que zero e ponto crítico entre 1% e 100%.")
      return
    }
    const before = calcularStatus(selected)
    let updated = selected
    let message = ""
    if (modal === "entry") {
      updated = registrarEntrada(selected.id, quantity, supplier, observation)
      message = `Entrada de ${formatarQuantidade(quantity, selected.unidade)} registrada em ${selected.nome}.`
    }
    if (modal === "exit") {
      updated = registrarSaida(selected.id, quantity, reason, observation)
      message = `Saída de ${formatarQuantidade(quantity, selected.unidade)} registrada em ${selected.nome}.`
    }
    if (modal === "adjust") {
      if (usuario?.perfil === "funcionario" && !autorizacaoValida("estoque.ajuste", selected.id)) {
        setError("A autorização expirou. Solicite novamente.")
        return
      }
      updated = ajustarLimites(selected.id, minimum, critical)
      consumir("estoque.ajuste", selected.id)
      message = `Limites de ${selected.nome} atualizados.`
    }
    const after = calcularStatus(updated)
    if (before !== after && after !== "OK") message += ` Atenção: status ${after}.`
    setModal(null)
    setToast(message)
    window.setTimeout(() => setToast(""), 3200)
  }

  return (
    <div className="module-page">
      <div className="module-title">
        <div>
          <span>ESTOQUE</span>
          <h1>Estoque</h1>
          <p>Consulte saldos e mínimos por categoria de item.</p>
        </div>
        {usuario && can(usuario.perfil, "estoque.alertas") && <button className="secondary-action" onClick={() => setModal("alerts")}>Configurar alertas</button>}
      </div>
      {abaixoDoMinimo.length ? (
        <div className="stock-alert-wrap">
          <button className="stock-alert" onClick={() => abaixoDoMinimo.length === 1 ? navigateToItem(abaixoDoMinimo[0]) : setAttentionOpen(!attentionOpen)}>
            <b>{abaixoDoMinimo.length} {abaixoDoMinimo.length === 1 ? "item abaixo" : "itens abaixo"} do mínimo</b>
            <span>Ver itens que exigem atenção →</span>
          </button>
          {attentionOpen && <div className="notification-popover stock-attention"><span>ITENS QUE EXIGEM ATENÇÃO</span>{abaixoDoMinimo.map((item) => <button onClick={() => navigateToItem(item)} key={item.id}><span><b>{item.nome}</b><small>{item.categoria} · {formatarQuantidade(item.saldo, item.unidade)} / {formatarQuantidade(item.minimo, item.unidade)}</small></span><Status>{calcularStatus(item)}</Status><b>→</b></button>)}</div>}
        </div>
      ) : <div className="stock-ok">Nenhum item abaixo do mínimo.</div>}
      <div className="module-tabs">
        {categories.map((tab) => {
          const count = itens.filter((item) => !item.excluido && item.categoria === tab && itemAbaixoDoMinimo(item)).length
          return (
          <button
            className={activeTab === tab ? "active" : ""}
            onClick={() => onNavigate(`Estoque · ${tab}`)}
            key={tab}
          >
            {tab} {count > 0 && <span className="tab-count">● {count}</span>}
          </button>
        )})}
      </div>
      <div className="data-card">
        <div className="table-tools">
          <label className="search-box">
            <span>⌕</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar item..." />
          </label>
          <button className={onlyLow ? "filter-active" : ""} onClick={() => setOnlyLow(!onlyLow)}>
            {onlyLow ? "✓ " : ""}Somente abaixo do mínimo
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Item</th><th>Saldo</th><th>Mínimo</th><th>Status</th><th>Nível</th><th className="actions-column">Ações</th></tr></thead>
            <tbody>
              {filtered.map((item) => {
                const status = calcularStatus(item)
                return (
                <tr data-item-id={item.id} tabIndex={-1} key={item.id}>
                  <td><button className="item-history-link" onClick={() => setHistoryId(item.id)}>{item.nome}</button></td>
                  <td>{formatarQuantidade(item.saldo, item.unidade)}</td><td>{formatarQuantidade(item.minimo, item.unidade)}</td>
                  <td><Status>{status}</Status></td>
                  <td><div className="stock-progress"><i className={status.toLowerCase()} style={{ width: `${nivel(item)}%` }} /></div></td>
                  <td className="row-actions"><button onClick={() => openModal("entry", item)}>Entrada</button><button onClick={() => openModal("exit", item)}>Saída</button><button onClick={() => exigir({ acao: "estoque.ajuste", alvoId: item.id, alvoRotulo: item.nome, descricao: `Alterar o mínimo de ${item.nome}` }, () => openModal("adjust", item))}>Ajuste {usuario?.perfil === "funcionario" && <span className="lock-icon" title="Requer autorização do gestor(a)" aria-label="Requer autorização do gestor(a)" />}</button></td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </div>
      {modal && modal !== "alerts" && selected && (
        <div className="modal-layer">
          <button className="modal-backdrop" onClick={() => setModal(null)} aria-label="Fechar" />
          <div className="form-modal">
            <div className="drawer-head"><div><span>ESTOQUE</span><h2>{modal === "entry" ? "Registrar entrada" : modal === "exit" ? "Registrar saída" : "Ajustar mínimo"}</h2></div><button onClick={() => setModal(null)}>×</button></div>
            {modal === "adjust" && usuario?.perfil === "funcionario" && autorizacaoValida("estoque.ajuste", selected.id) && <div className="authorization-strip">Autorização do gestor(a) · válida por mais {String(Math.floor(Math.max(0,new Date(autorizacaoValida("estoque.ajuste",selected.id)!.expiraEm!).getTime()-clock)/60000)).padStart(2,"0")}:{String(Math.floor(Math.max(0,new Date(autorizacaoValida("estoque.ajuste",selected.id)!.expiraEm!).getTime()-clock)/1000)%60).padStart(2,"0")} · uso único</div>}
            <div className="modal-fields">
              <label><span>Item</span><select value={selectedId} onChange={(event) => { const next = itens.find((item) => item.id === event.target.value)!; setSelectedId(next.id); setMinimum(next.minimo); setCritical(next.criticoPercent) }}>{itens.filter((item) => !item.excluido && item.categoria === activeTab).map((item) => <option value={item.id} key={item.id}>{item.nome}</option>)}</select></label>
              {modal === "entry" ? (
                <>
                  <label><span>Fornecedor</span><select value={supplier} onChange={(event) => setSupplier(event.target.value)}><option>Têxtil Aurora</option><option>Aviamentos Bom Retiro</option></select></label>
                  <label><span>Quantidade</span><input type="number" min="0" value={quantity || ""} onChange={(event) => setQuantity(Number(event.target.value))} /></label>
                  <label><span>Anexo da NF de compra (opcional)</span><input type="file" /></label>
                </>
              ) : modal === "exit" ? (
                <>
                  <label><span>Quantidade</span><input type="number" min="0" value={quantity || ""} onChange={(event) => setQuantity(Number(event.target.value))} /></label>
                  <label><span>Motivo</span><select value={reason} onChange={(event) => setReason(event.target.value)}>{["Consumo em produção", "Perda ou avaria", "Devolução ao fornecedor", "Correção de inventário", "Outro"].map((option) => <option key={option}>{option}</option>)}</select></label>
                  <label className="full-field"><span>Observação {reason === "Outro" ? "*" : ""}</span><input value={observation} onChange={(event) => setObservation(event.target.value)} /></label>
                </>
              ) : (
                <>
                  <label><span>Novo mínimo</span><input type="number" min="0" value={minimum} onChange={(event) => setMinimum(Number(event.target.value))} /></label>
                  <label><span>Ponto crítico em % do mínimo</span><input type="number" min="1" max="100" value={critical} onChange={(event) => setCritical(Number(event.target.value))} /></label>
                  <p className="limit-help">Baixo abaixo de {formatarQuantidade(minimum, selected.unidade)}. Crítico a partir de {formatarQuantidade(minimum * critical / 100, selected.unidade)} ou menos.</p>
                </>
              )}
            </div>
            {projected && modal !== "adjust" && <div className="stock-preview"><span>Saldo atual</span><b>{formatarQuantidade(selected.saldo, selected.unidade)} → {formatarQuantidade(projected.saldo, selected.unidade)}</b><Status>{calcularStatus(projected)}</Status></div>}
            {projected && modal === "adjust" && <div className="stock-preview"><span>Status previsto</span><Status>{calcularStatus(projected)}</Status></div>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="drawer-actions"><button onClick={() => setModal(null)}>Cancelar</button><button onClick={saveMovement}>Salvar</button></div>
          </div>
        </div>
      )}
      {modal === "alerts" && (
        <div className="modal-layer">
          <button className="modal-backdrop" onClick={() => setModal(null)} aria-label="Fechar" />
          <div className="form-modal">
            <div className="drawer-head"><div><span>ESTOQUE</span><h2>Configurar alertas</h2></div><button onClick={() => setModal(null)}>×</button></div>
            <div className="alert-settings">
              <label><input type="checkbox" checked disabled /><span>No sistema</span></label>
              <label><input type="checkbox" checked={config.email} onChange={(event) => setConfig({ ...config, email: event.target.checked })} /><span>E-mail (simulado)</span></label>
              <label><input type="checkbox" checked={config.whatsapp} onChange={(event) => setConfig({ ...config, whatsapp: event.target.checked })} /><span>WhatsApp (simulado)</span></label>
              <label><span>Destinatários</span><select value={config.destinatarios} onChange={(event) => setConfig({ ...config, destinatarios: event.target.value as "admins" | "todos" })}><option value="admins">Somente administradores</option><option value="todos">Administradores e funcionários/cooperadores</option></select></label>
            </div>
            <div className="drawer-actions"><button onClick={() => setModal(null)}>Concluir</button></div>
          </div>
        </div>
      )}
      {historyItem && (
        <div className="modal-layer">
          <button className="modal-backdrop" onClick={() => setHistoryId("")} aria-label="Fechar histórico" />
          <aside className="history-panel">
            <div className="panel-head"><div><span>ESTOQUE</span><h2>Histórico do item</h2></div><button onClick={() => setHistoryId("")}>×</button></div>
            <h3>{historyItem.nome}</h3>
            <div className="history-summary"><Status>{calcularStatus(historyItem)}</Status><span>Saldo <b>{formatarQuantidade(historyItem.saldo, historyItem.unidade)}</b></span><span>Mínimo <b>{formatarQuantidade(historyItem.minimo, historyItem.unidade)}</b></span><span>Ponto crítico <b>{historyItem.criticoPercent}%</b></span></div>
            <div className="movement-list">
              {movimentacoes.filter((movement) => movement.itemId === historyItem.id).slice(0, 20).map((movement) => <article key={movement.id}><div><b>{movement.tipo === "entrada" ? "Entrada" : movement.tipo === "saida" ? "Saída" : "Limite"}</b><small>{new Date(movement.criadoEm).toLocaleString("pt-BR")} · {movement.usuario}</small></div><p>{movement.descricao || `${movement.quantidade?.toLocaleString("pt-BR")} ${historyItem.unidade}${movement.saldoPosterior !== undefined ? ` · saldo ${movement.saldoPosterior.toLocaleString("pt-BR")} ${historyItem.unidade}` : ""}`}</p>{movement.motivo && <small>{movement.motivo}{movement.observacao ? ` · ${movement.observacao}` : ""}</small>}</article>)}
              {!movimentacoes.some((movement) => movement.itemId === historyItem.id) && <p>Nenhuma movimentação registrada.</p>}
            </div>
          </aside>
        </div>
      )}
      <div className="sr-only" aria-live="polite">{announcement}</div>
      {toast && <div className="toast"><span><b>{toast}</b></span></div>}
    </div>
  )
}

function ProductsScreen({
  createdProducts,
  onNavigate,
}: {
  createdProducts: string[]
  onNavigate: Navigate
}) {
  const all = createdProducts.map((name, index) => [name, `Produto ${index + 1}`, "Aprovada", "—", "—"])
  return (
    <div className="module-page">
      <div className="module-title"><div><span>CATÁLOGO</span><h1>Produtos</h1><p>Os produtos aparecem aqui conforme as fichas técnicas são preenchidas.</p></div></div>
      <div className="product-list">
        {all.length === 0 && <p>Nenhum produto cadastrado. Preencha uma ficha técnica para começar.</p>}
        {all.map((item) => (
          <button onClick={() => onNavigate("Ficha técnica")} key={`${item[1]}-${item[0]}`}>
            <span className="product-thumb">{item[0].split(" ").map((word) => word[0]).slice(0, 2).join("")}</span>
            <span className="product-info"><b>{item[0]}</b><small>{item[1]}</small></span>
            <Status>{item[2]}</Status>
            <span><small>Custo de produção</small><b>{item[3]}</b></span>
            <span><small>Preço sugerido</small><b>{item[4]}</b></span>
            <b>›</b>
          </button>
        ))}
      </div>
    </div>
  )
}

function ProductionOrders({ onNavigate }: { onNavigate: Navigate }) {
  const [selected, setSelected] = useState<string[] | null>(null)
  const orders = [
    ["#1048", "Vértice Uniformes", "Camiseta Básica Meia Malha", "420", "28/06/2026", "Em produção", "68"],
    ["#1047", "Grupo Horizonte", "Moletom Canguru", "180", "25/06/2026", "Atrasada", "24"],
    ["#1046", "Clube Aurora", "Polo Piquet", "260", "22/06/2026", "Concluída", "100"],
  ]
  return (
    <div className="module-page">
      <div className="module-title"><div><span>PRODUÇÃO</span><h1>Ordens de produção</h1><p>Acompanhe todos os pedidos e suas etapas produtivas.</p></div></div>
      <div className="module-tabs">
        <button className="active">Ordens</button>
        <button onClick={() => onNavigate("Apontamento")}>Apontamento</button>
        <button onClick={() => onNavigate("Máquinas")}>Máquinas</button>
      </div>
      <div className="data-card table-scroll">
        <table><thead><tr><th>Pedido</th><th>Cliente</th><th>Produto</th><th>Quantidade</th><th>Prazo</th><th>Status</th><th>Progresso</th></tr></thead>
          <tbody>{orders.map((row) => <tr onClick={() => setSelected(row)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelected(row) }} tabIndex={0} key={row[0]}>{row.slice(0, 5).map((cell) => <td key={cell}>{cell}</td>)}<td><Status>{row[5]}</Status></td><td><div className="order-progress"><i style={{ width: `${row[6]}%` }} /></div><small>{row[6]}%</small></td></tr>)}</tbody>
        </table>
      </div>
      {selected && (
        <div className="modal-layer">
          <button className="modal-backdrop" onClick={() => setSelected(null)} aria-label="Fechar" />
          <aside className="detail-drawer production-drawer">
            <div className="drawer-head"><div><span>ORDEM DE PRODUÇÃO · {selected[0]}</span><h2>{selected[2]}</h2></div><button onClick={() => setSelected(null)}>×</button></div>
            <div className="order-summary"><span><small>Quantidade</small><b>{selected[3]} peças</b></span><span><small>Grade</small><b>P 80 · M 140 · G 130 · GG 70</b></span><span><small>Resíduo previsto</small><b>23,4 kg</b></span></div>
            <h3>Necessidade de materiais</h3>
            <div className="materials-needed">
              {[
                ["Meia malha algodão", "567 m", "842 m", "Suficiente"],
                ["Zíper 20 cm", "420 un", "148 un", "Insuficiente · faltam 272 un"],
                ["Etiqueta tecida", "420 un", "2.360 un", "Suficiente"],
              ].map((row) => <div key={row[0]}><span><b>{row[0]}</b><small>{row[1]} necessários · {row[2]} em estoque</small></span><Status>{row[3]}</Status></div>)}
            </div>
            <div className="material-warning"><b>Material insuficiente para iniciar a ordem</b><span>Revise o saldo do zíper antes de liberar a produção.</span><button onClick={() => onNavigate("Estoque · Aviamentos")}>Ver no Estoque</button></div>
            <div className="progress-block"><span>Etapas de produção</span>{["Corte", "Malharia", "Costura", "Beneficiamento", "Acabamento", "Expedição"].map((step, index) => <div key={step}><i className={index < 3 ? "complete" : ""} />{step}</div>)}</div>
          </aside>
        </div>
      )}
    </div>
  )
}

function Sustainability() {
  const [period, setPeriod] = useState("Mês")
  const datasets = [
    ["Quantidade de resíduos gerados", [120, 135, 110, 128]],
    ["Quantidade de resíduos utilizados", [45, 52, 40, 50]],
    ["Quantidade de resíduos fora do aterro sanitário", [90, 104, 86, 98]],
  ] as const
  return (
    <div className="module-page">
      <div className="module-title"><div><span>SUSTENTABILIDADE</span><h1>Gestão de resíduos</h1><p>Indicadores calculados a partir das fichas técnicas e apontamentos.</p></div><div className="period">{["Mês", "Trimestre", "Ano"].map((item) => <button className={period === item ? "active" : ""} onClick={() => setPeriod(item)} key={item}>{item}</button>)}</div></div>
      <div className="sustainability-grid">
        {datasets.map(([title, values], datasetIndex) => (
          <section className="chart-card" key={title}>
            <div className="card-heading"><div><h2>{title}</h2><p>Quantidade em kg · visão por {period.toLowerCase()}</p></div></div>
            <div className="waste-chart">{values.map((value, index) => <div key={index}><i className={`shade-${datasetIndex}`} style={{ height: `${(value / 150) * 100}%` }} title={`${["Jul", "Ago", "Set", "Out"][index]}: ${value} kg`} /><b>{value} kg</b><span>{["Jul", "Ago", "Set", "Out"][index]}</span></div>)}</div>
          </section>
        ))}
      </div>
    </div>
  )
}

export default function ModuleScreen({
  name,
  onNavigate,
  createdProducts = [],
}: {
  name: string
  onNavigate: Navigate
  createdProducts?: string[]
}) {
  if (name === "Dashboard") return <div className="module-page dashboard"><div className="module-title"><div><span>VISÃO GERENCIAL</span><h1>Dashboard</h1><p>Os indicadores serão exibidos quando houver dados disponíveis.</p></div></div><div className="kpi-grid">{["Produção", "Eficiência", "Máquinas ativas", "OPs atrasadas", "Resíduo têxtil"].map((titulo) => <article key={titulo}><span>{titulo}</span><b>—</b><small>Sem dados</small></article>)}</div><section className="chart-card"><div className="card-heading"><div><h2>Visão da produção</h2><p>Aguardando dados de produção.</p></div></div></section></div>
  if (name === "Estoque · Modelagem" || name === "Estoque · Beneficiamentos")
    return <Inventory initialTab="Tecidos" onNavigate={onNavigate} />
  if (name.startsWith("Estoque · ")) return <Inventory initialTab={name.replace("Estoque · ", "")} onNavigate={onNavigate} />
  if (name === "Produtos") return <ProductsScreen createdProducts={createdProducts} onNavigate={onNavigate} />
  if (name === "Produção · Pedidos" || name === "Sustentabilidade" || name === "Relatórios" || name === "Integrações" || name === "Apontamento" || name === "Máquinas" || name === "Sobras e lixo têxtil") return <div className="module-page"><div className="module-title"><div><span>FABRIKA</span><h1>{name === "Produção · Pedidos" ? "Ordens de produção" : name}</h1><p>Área reservada para a continuidade do desenvolvimento.</p></div></div><section className="data-card" style={{padding:24}}><h2>Nenhum dado disponível</h2><p>Este módulo ainda precisa ser conectado aos dados da operação.</p></section></div>
  if (name === "Relatórios" || name === "Integrações")
    return <ReportsIntegrations name={name} />
  if (name === "Produtos") {
  return <ProductsScreen createdProducts={createdProducts} onNavigate={onNavigate} />
}

if (name === "Pedidos") return <PedidosPage />

if (name === "Apontamento") {
  return <ApontamentoPage onNavigate={onNavigate} />
}
  return <GenericScreen name={name} onNavigate={onNavigate} />
}
