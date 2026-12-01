import { createContext, useContext, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react"
import { useAuth } from "./auth"
import { useHistorico, type EntradaHistorico } from "./historico"
import { useEstadoPersistente } from "./armazenamento"

type EtapaOrigem = "Corte" | "Malharia" | "Costura" | "Acabamento"
type TipoResiduo = "Retalho" | "Aparas de fio" | "Refugo" | "Embalagem"
type DestinoResiduo = "Reaproveitado em produção" | "Reciclado / doado" | "Aterro"
export interface RegistroResiduo { id: string; data: string; etapa: EtapaOrigem; material: string; tipo: TipoResiduo; quantidadeKg: number; destino: DestinoResiduo; op?: string; observacao?: string; usuarioNome: string }
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out"]
const TOTALS = [[112,42,84],[118,44,88],[126,48,95],[109,39,82],[132,51,101],[116,43,87],[120,45,90],[135,52,104],[110,40,86]] as const
const OCT = [[30,11,23],[34,13,26],[32,12,24],[32,14,25]] as const
const makeTriplet = (prefix: string, date: string, generated: number, used: number, outside: number): RegistroResiduo[] => [
  { id: `${prefix}-R`, data: date, etapa: "Corte", material: "Meia malha algodão", tipo: "Retalho", quantidadeKg: used, destino: "Reaproveitado em produção", op: "OP-24018", usuarioNome: "Ana Martins" },
  { id: `${prefix}-D`, data: date, etapa: "Malharia", material: "Ribana 2x1", tipo: "Aparas de fio", quantidadeKg: outside-used, destino: "Reciclado / doado", usuarioNome: "Carlos Lima" },
  { id: `${prefix}-A`, data: date, etapa: "Acabamento", material: "Piquet", tipo: "Refugo", quantidadeKg: generated-outside, destino: "Aterro", observacao: "Resíduo sem possibilidade de reaproveitamento", usuarioNome: "Carlos Lima" },
]
const SEED = [
  ...TOTALS.flatMap((total, index) => makeTriplet(MONTHS[index], `2026-${String(index+1).padStart(2,"0")}-15`, total[0], total[1], total[2])),
  ...OCT.flatMap((total,index) => makeTriplet(`Out-S${index+1}`, `2026-10-${String(index*7+3).padStart(2,"0")}`, total[0], total[1], total[2])),
]
const CONSUMO: Record<string, number> = { Jan: 1600, Fev: 1680, Mar: 1710, Abr: 1540, Mai: 1760, Jun: 1650, Jul: 1690, Ago: 1800, Set: 1580, Out: 1778 }
type ContextValue = { registros: RegistroResiduo[]; registrar: (registro: RegistroResiduo) => void; remover: (id: string) => void }
const Context = createContext<ContextValue | null>(null)
export function ResiduosProvider({ children }: { children: ReactNode }) {
  const [registros, setRegistros] = useEstadoPersistente<RegistroResiduo[]>("residuos.registros", [])
  const { registrar: log, registrarReversor } = useHistorico()
  const registrar = (registro: RegistroResiduo) => {
    setRegistros((current) => [registro, ...current])
    log({ modulo: "Resíduos", acao: "registrou resíduo", alvoId: registro.id, alvoRotulo: registro.tipo, resumo: `Registrou ${registro.quantidadeKg} kg de ${registro.tipo}`, depois: registro, reversivel: true })
  }
  const remover = (id: string) => setRegistros((current) => current.filter((item) => item.id !== id))
  useEffect(() => registrarReversor("Resíduos", (entrada: EntradaHistorico) => { remover(entrada.alvoId); return null }), [])
  return <Context.Provider value={useMemo(() => ({ registros, registrar, remover }), [registros])}>{children}</Context.Provider>
}
export function useResiduos() { const context = useContext(Context); if (!context) throw new Error("useResiduos requer ResiduosProvider"); return context }
type Navigate = (screen: string) => void
export default function Residuos({ onNavigate: _onNavigate }: { onNavigate: Navigate }) {
  const { registros, registrar } = useResiduos()
  const { usuario } = useAuth()
  const [period, setPeriod] = useState("Mês")
  const [kpiFilter, setKpiFilter] = useState("")
  const [barFilter, setBarFilter] = useState("")
  const [search, setSearch] = useState("")
  const [destination, setDestination] = useState("Todos")
  const [selected, setSelected] = useState<RegistroResiduo | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState("")
  const [toast, setToast] = useState("")
  const [form, setForm] = useState<Omit<RegistroResiduo,"id"|"usuarioNome">>({ data: new Date().toISOString().slice(0,10), etapa: "Corte", material: "Meia malha algodão", tipo: "Retalho", quantidadeKg: 0, destino: "Reaproveitado em produção", op: "", observacao: "" })
  const axes = period === "Mês" ? ["S1","S2","S3","S4"] : period === "Trimestre" ? ["Ago","Set","Out"] : MONTHS
  const inAxis = (record: RegistroResiduo, axis: string) => {
    const date = new Date(`${record.data}T12:00:00`); const month = date.getMonth()
    if (axis.startsWith("S")) return month === 9 && Math.min(Math.floor((date.getDate()-1)/7)+1,4) === Number(axis.slice(1))
    return month === MONTHS.indexOf(axis)
  }
  const windowRecords = registros.filter((record) => axes.some((axis) => inAxis(record, axis)))
  const values = (mode: "generated"|"used"|"outside") => axes.map((axis) => windowRecords.filter((record) => inAxis(record,axis) && (mode === "used" ? record.destino === "Reaproveitado em produção" : mode === "outside" ? record.destino !== "Aterro" : true)).reduce((sum,record) => sum+record.quantidadeKg,0))
  const generated = values("generated"), used = values("used"), outside = values("outside")
  const sum = (items:number[]) => items.reduce((a,b)=>a+b,0)
  const consumed = period === "Mês" ? CONSUMO.Out : period === "Trimestre" ? CONSUMO.Ago+CONSUMO.Set+CONSUMO.Out : Object.values(CONSUMO).reduce((a,b)=>a+b,0)
  const loss = sum(generated)/consumed*100
  const previousGenerated = period === "Mês" ? 110 : period === "Trimestre" ? 132 + 116 + 120 : 0
  const generatedVariation = previousGenerated ? `${((sum(generated) - previousGenerated) / previousGenerated * 100).toFixed(1)}% vs. período anterior` : "Janela acumulada"
  const filtered = windowRecords.filter((record) => {
    const kpi = !kpiFilter || kpiFilter === "generated" || kpiFilter === "loss" || kpiFilter === "used" && record.destino === "Reaproveitado em produção" || kpiFilter === "outside" && record.destino !== "Aterro"
    return kpi && (!barFilter || inAxis(record,barFilter)) && (destination === "Todos" || record.destino === destination) && `${record.material} ${record.tipo} ${record.etapa} ${record.op}`.toLowerCase().includes(search.toLowerCase())
  })
  const charts = [["Quantidade de resíduos gerados",generated],["Quantidade de resíduos utilizados",used],["Quantidade de resíduos fora do aterro sanitário",outside]] as const
  const key = (event: KeyboardEvent, record: RegistroResiduo) => { if (event.key === "Enter" || event.key === " ") setSelected(record) }
  const save = () => {
    if (form.quantidadeKg <= 0) return setError("Informe uma quantidade maior que zero.")
    registrar({ ...form, id: `RES-${Date.now()}`, usuarioNome: usuario?.nome ?? "Usuário" }); setCreating(false); setToast(`Resíduo registrado: ${form.quantidadeKg} kg de ${form.tipo}.`); window.setTimeout(()=>setToast(""),2800)
  }
  return <div className="module-page"><div className="module-title"><div><span>SUSTENTABILIDADE</span><h1>Gestão de resíduos</h1><p>Indicadores calculados a partir das fichas técnicas e apontamentos.</p></div><div className="residue-title-actions"><div className="period">{["Mês","Trimestre","Ano"].map((item)=><button className={period===item?"active":""} onClick={()=>{setPeriod(item);setBarFilter("")}} key={item}>{item}</button>)}</div><button className="primary-action" onClick={()=>setCreating(true)}>+ Registrar resíduo</button></div></div><div className="kpi-grid residue-kpis">{[["generated","Resíduo gerado",`${sum(generated)} kg`,generatedVariation],["used","Reaproveitado em produção",`${sum(used)} kg`,`${(sum(used)/sum(generated)*100).toFixed(1)}% do gerado`],["outside","Fora do aterro",`${(sum(outside)/sum(generated)*100).toFixed(1)}%`,`${sum(outside)} kg`],["loss","Perda real",`${loss.toFixed(1)}%`,"meta 8,0 %"]].map((kpi)=><button className={kpiFilter===kpi[0]?"active":""} onClick={()=>setKpiFilter(kpiFilter===kpi[0]?"":kpi[0])} key={kpi[0]}><span>{kpi[1]}</span><b>{kpi[2]}</b><small>{kpi[3]}</small>{kpi[0]==="loss"&&<span className={`status ${loss<=8?"neutral":"yellow"}`}>{loss<=8?"Dentro da meta":"Acima da meta"}</span>}</button>)}</div><div className="sustainability-grid">{charts.map(([title,data],chartIndex)=><section className="chart-card" key={title}><div className="card-heading"><div><h2>{title}</h2><p>Quantidade em kg · visão por {period.toLowerCase()}</p></div></div><div className="waste-chart">{data.map((value,index)=>{const max=Math.max(...data,1);return <button className={barFilter===axes[index]?"active":""} onClick={()=>setBarFilter(barFilter===axes[index]?"":axes[index])} key={axes[index]}><i className={`shade-${chartIndex}`} style={{height:`${value/max*100}%`}} title={`${axes[index]}: ${value} kg`}/><b>{value} kg</b><span>{axes[index]}</span></button>})}</div></section>)}</div><section className="data-card residue-table"><div className="table-tools"><b>Registros de resíduo</b><label className="search-box"><span>⌕</span><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Buscar registro..."/></label><select value={destination} onChange={(e)=>setDestination(e.target.value)}><option>Todos</option><option>Reaproveitado em produção</option><option>Reciclado / doado</option><option>Aterro</option></select></div><div className="table-scroll"><table><thead><tr><th>Data</th><th>Etapa</th><th>Material</th><th>Tipo</th><th>Quantidade</th><th>Destino</th></tr></thead><tbody>{filtered.map((record)=><tr tabIndex={0} onClick={()=>setSelected(record)} onKeyDown={(e)=>key(e,record)} key={record.id}><td>{new Date(`${record.data}T12:00:00`).toLocaleDateString("pt-BR")}</td><td>{record.etapa}</td><td>{record.material}</td><td>{record.tipo}</td><td>{record.quantidadeKg} kg</td><td><span className={`status ${record.destino==="Aterro"?"yellow":"neutral"}`}>{record.destino}</span></td></tr>)}</tbody></table></div><div className="pagination"><span>Mostrando {filtered.length} de {windowRecords.length} registros</span></div></section>{creating&&<div className="modal-layer"><button className="modal-backdrop" onClick={()=>setCreating(false)} aria-label="Fechar"/><div className="form-modal"><div className="drawer-head"><div><span>RESÍDUOS</span><h2>Registrar resíduo</h2></div><button onClick={()=>setCreating(false)}>×</button></div><div className="modal-fields"><label><span>Data</span><input type="date" value={form.data} onChange={(e)=>setForm({...form,data:e.target.value})}/></label><label><span>Etapa de origem</span><select value={form.etapa} onChange={(e)=>setForm({...form,etapa:e.target.value as EtapaOrigem})}>{["Corte","Malharia","Costura","Acabamento"].map(x=><option key={x}>{x}</option>)}</select></label><label><span>Material</span><select value={form.material} onChange={(e)=>setForm({...form,material:e.target.value})}>{["Meia malha algodão","Ribana 2x1","Moletom flanelado","Piquet"].map(x=><option key={x}>{x}</option>)}</select></label><label><span>Tipo</span><select value={form.tipo} onChange={(e)=>setForm({...form,tipo:e.target.value as TipoResiduo})}>{["Retalho","Aparas de fio","Refugo","Embalagem"].map(x=><option key={x}>{x}</option>)}</select></label><label><span>Quantidade (kg)</span><input type="number" value={form.quantidadeKg||""} onChange={(e)=>setForm({...form,quantidadeKg:Number(e.target.value)})}/></label><label><span>Destino</span><select value={form.destino} onChange={(e)=>setForm({...form,destino:e.target.value as DestinoResiduo})}>{["Reaproveitado em produção","Reciclado / doado","Aterro"].map(x=><option key={x}>{x}</option>)}</select></label><label><span>OP (opcional)</span><input value={form.op} onChange={(e)=>setForm({...form,op:e.target.value})}/></label><label><span>Observação</span><input value={form.observacao} onChange={(e)=>setForm({...form,observacao:e.target.value})}/></label></div>{error&&<p className="form-error">{error}</p>}<div className="drawer-actions"><button onClick={()=>setCreating(false)}>Cancelar</button><button onClick={save}>Salvar</button></div></div></div>}{selected&&<div className="modal-layer"><button className="modal-backdrop" onClick={()=>setSelected(null)} aria-label="Fechar"/><aside className="detail-drawer"><div className="drawer-head"><div><span>REGISTRO DE RESÍDUO</span><h2>{selected.tipo}</h2></div><button onClick={()=>setSelected(null)}>×</button></div><div className="detail-grid">{[["Data",new Date(`${selected.data}T12:00:00`).toLocaleDateString("pt-BR")],["Etapa",selected.etapa],["Material",selected.material],["Quantidade",`${selected.quantidadeKg} kg`],["Destino",selected.destino],["OP",selected.op||"—"],["Observação",selected.observacao||"—"],["Registrado por",selected.usuarioNome]].map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b></div>)}</div><div className="drawer-actions"><button onClick={()=>setSelected(null)}>Fechar</button></div></aside></div>}{toast&&<div className="module-toast">{toast}</div>}</div>
}
