import React, { useEffect, useMemo, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { Search, Bell, ShieldCheck, Clock3, Phone, RefreshCw, CheckCircle2, Filter, CalendarRange, Building2, Activity, TrendingUp, Download } from 'lucide-react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, LineChart, Line, CartesianGrid, AreaChart, Area } from 'recharts'
import { SectionNav } from './components/SectionNav'
import { Modal } from './components/Modal'
import { ToastList } from './components/ToastList'
import './styles.css'

type Policy = any
type Dashboard = any
const API = '/api'
const colors: Record<string,string> = { upcoming:'#315efb', renewal_window:'#f59e0b', expired_lost:'#e11d48', renewed:'#16a34a' }
const statusLabels: Record<string,string> = { all:'Todos', upcoming:'Por vencer', renewal_window:'Ventana crítica', expired_lost:'Vencida', renewed:'Renovada' }
const actionTypeLabels: Record<string,string> = { contact:'Contacto', note:'Nota', managed:'Gestionada', task:'Tarea', renewed:'Renovada' }
const channelLabels: Record<string,string> = { whatsapp:'WhatsApp', phone:'Llamada', email:'Correo', crm:'CRM' }
const todayLabel = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
const todayIso = new Date().toISOString().slice(0, 10)
const oneYearLaterIso = new Date(new Date(todayIso).setFullYear(new Date(todayIso).getFullYear() + 1)).toISOString().slice(0, 10)

function useDashboard(){
  const [data,setData] = useState<Dashboard | null>(null)
  const [meta,setMeta] = useState<any>(null)
  const [error,setError] = useState<string | null>(null)
  const [isLoading,setIsLoading] = useState(true)

  const load = async () => {
    setError(null)
    setIsLoading(true)
    try {
      const [dashboardRes, metaRes] = await Promise.all([
        fetch(`${API}/dashboard`),
        fetch(`${API}/meta`),
      ])

      if (!dashboardRes.ok || !metaRes.ok) {
        throw new Error(`Error al cargar datos: ${dashboardRes.status} / ${metaRes.status}`)
      }

      const [d,m] = await Promise.all([dashboardRes.json(), metaRes.json()])
      setData(d)
      setMeta(m)
    } catch (err) {
      console.error(err)
      setError('No se pudo cargar la información del panel. Revisa la conexión y vuelve a intentar.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(()=>{ load() },[])
  return {data, meta, error, isLoading, reload: load}
}

function App(){
  const {data, meta, error, isLoading, reload} = useDashboard()
  const [query,setQuery] = useState('')
  const [status,setStatus] = useState('all')
  const [insurer,setInsurer] = useState('all')
  const [range,setRange] = useState('all')
  const [selected,setSelected] = useState<Policy | null>(null)
  const [actionType,setActionType] = useState('contact')
  const [channel,setChannel] = useState('whatsapp')
  const [note,setNote] = useState('')
  const [section,setSection] = useState('dashboard')
  const [alerts, setAlerts] = useState<any[]>([])
  const [expandedClients, setExpandedClients] = useState<string[]>([])
  const [clientContactFilter, setClientContactFilter] = useState('all')
  const [showAlertsModal, setShowAlertsModal] = useState(false)
  const [showConfirmRenewal, setShowConfirmRenewal] = useState(false)
  const [confirmPolicyId, setConfirmPolicyId] = useState<number | null>(null)
  const [showConfirmMark, setShowConfirmMark] = useState(false)
  const [confirmMarkId, setConfirmMarkId] = useState<number | null>(null)
  const [toasts, setToasts] = useState<Array<{id:number, type:string, text:string}>>([])
  const toastIdRef = React.useRef(1)

  const addToast = (text:string, type='success') => {
    const id = toastIdRef.current++
    setToasts(t => [...t, {id, type, text}])
    setTimeout(()=> setToasts(t => t.filter(x=>x.id!==id)), 4000)
  }

  const filtered = useMemo(()=>{
    if(!data) return []
    return data.policies.filter((p:Policy)=>{
      const matchQ = [p.clientName,p.policyNumber,p.vehicle].join(' ').toLowerCase().includes(query.toLowerCase())
      const matchS = status === 'all' || p.status === status
      const matchI = insurer === 'all' || p.insurer === insurer
      const matchR = range === 'all' || (range==='7' ? p.daysToDue <= 7 : range==='30' ? p.daysToDue <= 30 : p.daysToDue < 0)
      return matchQ && matchS && matchI && matchR
    })
  },[data,query,status,insurer,range])

  const analytics = useMemo(() => {
    if (!data) return {
      totalPolicies: 0,
      renewedCount: 0,
      toManageCount: 0,
      insurerBar: [],
      statusDonut: [],
      manageDonut: [],
    }

    const totalPolicies = data.policies.length
    const renewedCount = data.policies.filter((p:Policy) => p.status === 'renewed').length
    const toManageCount = data.policies.filter((p:Policy) => !p.isManaged).length
    const statusDonut = data.charts.statusDonut.map((item:any) => ({ ...item, label: statusLabels[item.name] ?? item.name }))
    const manageDonut = [
      { name: 'Renovadas / gestionadas', value: renewedCount, fill: '#16a34a' },
      { name: 'Por gestionar', value: toManageCount, fill: '#f59e0b' },
    ]

    return {
      totalPolicies,
      renewedCount,
      toManageCount,
      insurerBar: data.charts.insurerBar,
      statusDonut,
      manageDonut,
    }
  }, [data])

  useEffect(()=>{
    if(!selected && filtered.length) setSelected(filtered[0])
    else if(selected){
      const updated = filtered.find((p:Policy)=>p.id===selected.id) || (data?.policies.find((p:Policy)=>p.id===selected.id))
      if(updated) setSelected(updated)
    }
  },[filtered, data])

  useEffect(() => {
    if (data) {
      const criticalAlerts = data.policies.filter((p:Policy) => p.status === 'renewal_window').length
      const expiredAlerts = data.policies.filter((p:Policy) => p.status === 'expired_lost').length
      setAlerts([{ type: 'Crítica', count: criticalAlerts }, { type: 'Vencida', count: expiredAlerts }])
    }
  }, [data])

  if (isLoading) return <div className="min-h-screen grid place-items-center text-slate-500 text-sm">Cargando panel...</div>
  if (error || !data || !meta) return (
    <div className="min-h-screen grid place-items-center gap-4 bg-[#f6f8fc] p-4 text-slate-700">
      <div className="rounded-2xl bg-white p-6 shadow-sm text-center">
        <p className="text-sm font-semibold mb-2">Error de carga</p>
        <p className="text-sm text-slate-500">{error ?? 'No se recibieron datos del backend.'}</p>
        <button className="btn-primary mt-4" onClick={reload}>Reintentar</button>
      </div>
    </div>
  )

  const post = async (url:string, body:any) => {
    try {
      const res = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      if (!res.ok) { addToast(`Error ${res.status}`,'error'); return false }
      await reload()
      addToast('Operación completada','success')
      return true
    } catch (error) {
      console.error(error)
      addToast('Error en la operación','error')
      return false
    }
  }
  const patch = async (id:number, body:any) => {
    try {
      const res = await fetch(`${API}/policies/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      if (!res.ok) { addToast(`Error ${res.status}`,'error'); return false }
      await reload()
      addToast('Actualizado correctamente','success')
      return true
    } catch (error) {
      console.error(error)
      addToast('Error al actualizar','error')
      return false
    }
  }

  const contactClient = async (policy: Policy, channel = 'phone') => {
    const ok = await post(`${API}/policies/${policy.id}/actions`, {
      type: 'contact',
      channel,
      note: `Contacto rápido a ${policy.clientName}`,
      performedBy: 'María',
    })
    if (ok) addToast(`Contacto registrado (${channel})`, 'success')
  }

  const markPolicy = async (id:number, isManaged:boolean) => {
    return patch(id, { isManaged })
  }

  const selectedDetail = selected || filtered[0] || data.policies[0]
  const totalAlerts = alerts.reduce((sum, a) => sum + a.count, 0)

  const renderSection = () => {
    if (section === 'dashboard') {
      return (
        <>
          <header className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">{todayLabel}</p>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">Hola María, tu cartera</h1>
              <p className="mt-1 text-xs text-slate-500">Gestiona pólizas dentro de la ventana de continuidad de 30 días.</p>
            </div>
              <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={16}/>
                <input className="input pl-9 py-1.5 text-sm" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar cliente, póliza o vehículo" />
              </div>
              <button className="btn-secondary flex items-center gap-1 text-sm px-3 py-1.5" onClick={reload}><RefreshCw size={14}/>Actualizar</button>
              <button className="btn-secondary flex items-center gap-1 text-sm px-3 py-1.5" onClick={()=>setShowAlertsModal(true)}><Bell size={14}/>{totalAlerts} alertas</button>
            </div>
          </header>

          <section className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['Pólizas por vencer', data.kpis.upcoming, '#315efb', 'upcoming'],
              ['Ventana crítica 30d', data.kpis.renewalWindow, '#f59e0b', 'renewal_window'],
              ['Fuera de ventana', data.kpis.expiredLost, '#e11d48', 'expired_lost'],
              ['Gestionadas hoy', data.kpis.managedToday, '#16a34a', 'renewed'],
            ].map(([label,value,color,statusKey]:any, idx)=>(
              <div key={label} onClick={() => { setStatus(statusKey); setSection('dashboard'); }} className="card p-3 cursor-pointer">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
                  </div>
                  <div className="rounded-lg p-2" style={{background:`${color}18`, color}}><CalendarRange size={16}/></div>
                </div>
                <div className="mt-3 h-12"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.charts.managedSparkline}><Area dataKey="count" stroke={color} fill={`${color}20`} /></AreaChart></ResponsiveContainer></div>
              </div>
            ))}
          </section>

          <section className="mb-5 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
            <div className="card p-4">
              <div className="mb-3 flex items-center justify-between gap-2"><div><h2 className="text-sm font-bold text-slate-900">Renovaciones críticas</h2><p className="text-xs text-slate-500">Pólizas en ventana de continuidad</p></div><div className="flex items-center gap-1"><Filter size={14} className="text-slate-400"/><select className="select text-xs py-1 px-2" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Todos</option>{meta.states.map((s:string)=><option key={s} value={s}>{statusLabels[s] ?? s}</option>)}</select><select className="select text-xs py-1 px-2" value={insurer} onChange={e=>setInsurer(e.target.value)}><option value="all">Todas</option>{meta.insurers.map((s:string)=><option key={s} value={s}>{s}</option>)}</select><select className="select text-xs py-1 px-2" value={range} onChange={e=>setRange(e.target.value)}><option value="all">Todo</option><option value="7">7 días</option><option value="30">30 días</option><option value="expired">Vencidas</option></select></div></div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {filtered.slice(0,8).map((policy:Policy)=><div key={policy.id} role="button" tabIndex={0} onClick={()=>setSelected(policy)} className={`grid w-full grid-cols-[1.2fr_0.9fr_120px_130px] items-center gap-2 rounded-lg border text-left text-xs transition ${selectedDetail?.id===policy.id?'border-brand bg-blue-50':'border-slate-100 bg-white hover:border-slate-200'} px-3 py-2`}>
                  <div><div className="flex items-center gap-1"><p className="font-semibold text-slate-900">{policy.clientName}</p><span className="badge px-1.5 py-0.5 text-xs" style={{background:`${colors[policy.status]}15`, color:colors[policy.status]}}>{statusLabels[policy.status] ?? policy.status}</span></div><p className="mt-0.5 text-xs text-slate-500">{policy.policyNumber}</p></div>
                  <div><p className="text-xs font-semibold text-slate-800">{policy.insurer}</p><p className="text-xs text-slate-500">Vence {policy.endDate}</p></div>
                  <div><p className="text-xs font-bold text-slate-900">${policy.premium.toLocaleString('es-CO')}</p></div>
                  <div className="flex items-center justify-end gap-1">
                    <button className="btn-secondary !px-2 !py-1 text-xs" onClick={(e)=>{e.stopPropagation(); setConfirmMarkId(policy.id); setShowConfirmMark(true); }}>{policy.isManaged?'Desm.':'Gest.'}</button>
                    <button className="btn-primary !px-2 !py-1 text-xs" onClick={(e)=>{e.stopPropagation(); setConfirmPolicyId(policy.id); setShowConfirmRenewal(true);}}>Renovar</button>
                  </div>
                </div>)}
              </div>
            </div>

            <div className="grid gap-3">
              <div className="card p-4">
                <div className="mb-2"><h2 className="text-sm font-bold">Distribución por estado</h2><p className="text-xs text-slate-500">Estado actual de cartera</p></div>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.charts.statusDonut} innerRadius={35} outerRadius={60} dataKey="value" paddingAngle={2}>
                        {data.charts.statusDonut.map((entry:any)=>(<Cell key={entry.name} fill={colors[entry.name] || '#94a3b8'} />))}
                      </Pie>
                      <Tooltip formatter={(value:any, name:any) => [value, statusLabels[name] ?? name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="card p-4"><div className="mb-2"><h2 className="text-sm font-bold">Actividad reciente</h2><p className="text-xs text-slate-500">Últimas gestiones</p></div><div className="space-y-2 max-h-40 overflow-y-auto">{data.recentActivity.slice(0,4).map((item:any)=><div key={item.createdAt+item.note} className="flex items-start gap-2 rounded-lg bg-slate-50 p-2"><div className="rounded-md bg-blue-100 p-1 text-blue-700 flex-shrink-0"><Clock3 size={12}/></div><div><p className="text-xs font-semibold text-slate-800">{actionTypeLabels[item.type] ?? item.type} · {channelLabels[item.channel] ?? item.channel}</p><p className="text-xs text-slate-500">{item.note}</p></div></div>)}</div></div>
            </div>
          </section>

          <section className="grid gap-3 xl:grid-cols-2">
            <div className="card p-4">
              <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-bold">Por aseguradora</h2><p className="text-xs text-slate-500">Carga operativa</p></div><Building2 size={16} className="text-slate-300"/></div>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.insurerBar}>
                    <CartesianGrid vertical={false} stroke="#eef2ff" />
                    <XAxis dataKey="name" tick={{fontSize:11}} />
                    <YAxis allowDecimals={false} tick={{fontSize:11}} />
                    <Tooltip formatter={(value:any, name:any) => [value, 'Pólizas']} />
                    <Bar dataKey="value" radius={[6,6,0,0]} fill="#315efb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card p-4">
              <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-bold">Gestiones de la semana</h2><p className="text-xs text-slate-500">Tendencia real</p></div><Activity size={16} className="text-slate-300"/></div>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.activityLine}>
                    <CartesianGrid vertical={false} stroke="#eef2ff" />
                    <XAxis dataKey="date" tick={{fontSize:11}} />
                    <YAxis allowDecimals={false} tick={{fontSize:11}} />
                    <Tooltip formatter={(value:any, name:any) => [value, 'Gestiones']} labelFormatter={(label:any) => new Date(label).toLocaleDateString('es-CO')} />
                    <Line type="monotone" dataKey="count" stroke="#0f766e" strokeWidth={2} dot={{r:3}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </>
      )
    } else if (section === 'clients') {
      const clients = Array.from(new Map(data.policies.map((p:Policy) => [p.clientName, p])).values())

      const toggleExpand = (name:string) => {
        setExpandedClients(prev => prev.includes(name) ? prev.filter(n=>n!==name) : [...prev, name])
      }

      const clientPolicies = (name:string) => data.policies.filter((p:Policy) => p.clientName === name)

      const contactClient = async (client:Policy, channel='phone') => {
        const policies = clientPolicies(client.clientName)
        if (!policies.length) { addToast('Cliente sin pólizas','error'); return }
        const policyId = policies[0].id
        const ok = await post(`${API}/policies/${policyId}/actions`, { type: 'contact', channel, note: `Contacto rápido a ${client.clientName}`, performedBy: 'María' })
        if (ok) addToast(`Contacto registrado (${channel})`, 'success')
      }

      const filteredClients = clients.filter((c:Policy) => {
        if (!c.clientName.toLowerCase().includes(query.toLowerCase())) return false
        if (insurer !== 'all' && c.insurer !== insurer) return false
        if (clientContactFilter === 'with' && !(c.phone || c.email)) return false
        if (clientContactFilter === 'without' && (c.phone || c.email)) return false
        return true
      })

      return (
        <>
          <div className="mb-4 flex items-center justify-between gap-4"><div><h2 className="text-lg font-bold">Clientes</h2><p className="text-xs text-slate-500">Gestión de contactos</p></div>
            <div className="flex items-center gap-2">
              <input className="input text-sm" placeholder="Buscar cliente..." value={query} onChange={e => setQuery(e.target.value)} />
              <select className="select text-sm" value={insurer} onChange={e=>setInsurer(e.target.value)}>
                <option value="all">Todas las aseguradoras</option>
                {meta.insurers.map((s:string)=><option key={s} value={s}>{s}</option>)}
              </select>
              <select className="select text-sm" value={clientContactFilter} onChange={e=>setClientContactFilter(e.target.value)}>
                <option value="all">Todos</option>
                <option value="with">Con contacto</option>
                <option value="without">Sin contacto</option>
              </select>
            </div>
          </div>

          <div className="card p-4">
            <div className="divide-y">
              {filteredClients.map((client:Policy) => {
                const policies = clientPolicies(client.clientName)
                const lastPolicy = policies.sort((a:any,b:any)=> new Date(b.endDate).getTime() - new Date(a.endDate).getTime())[0]
                return (
                  <div key={client.clientName} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-slate-100 w-10 h-10 grid place-items-center text-slate-700 font-semibold">{client.clientName.split(' ').map(n=>n[0]).slice(0,2).join('')}</div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{client.clientName} <span className="text-xs text-slate-400">· {policies.length} pólizas</span></p>
                          <p className="text-xs text-slate-500">{client.phone ?? 'Sin teléfono'} · {client.email ?? 'Sin correo'}</p>
                          {lastPolicy && <p className="text-xs text-slate-400">Últ. póliza: {lastPolicy.insurer} · {lastPolicy.endDate}</p>}
                        </div>
                      </div>

                        <div className="flex items-center gap-2">
                        <div className="hidden sm:flex items-center gap-1">
                          <button className="btn-ghost text-xs" onClick={()=>contactClient(client,'phone')}>Llamar</button>
                          <button className="btn-ghost text-xs" onClick={()=>contactClient(client,'whatsapp')}>WhatsApp</button>
                          <button className="btn-ghost text-xs" onClick={()=>contactClient(client,'email')}>Correo</button>
                        </div>
                        <button className="btn-secondary text-xs px-2 py-1" onClick={()=>toggleExpand(client.clientName)}>{expandedClients.includes(client.clientName)?'Cerrar':'Ver'}</button>
                        <button className="btn-primary text-xs px-2 py-1" onClick={()=>{ setQuery(client.clientName); setSection('policies'); }}>Ver pólizas</button>
                      </div>
                    </div>

                    {expandedClients.includes(client.clientName) && (
                      <div className="mt-3 rounded-lg border border-slate-100 bg-white p-3">
                        <h4 className="text-sm font-semibold">Pólizas de {client.clientName}</h4>
                        <div className="mt-2 space-y-2">
                          {policies.map((p:Policy)=>(
                            <div key={p.id} className="flex items-center justify-between gap-2 rounded-md p-2 border border-slate-100">
                              <div>
                                <p className="text-sm font-medium">{p.policyNumber} · {p.insurer}</p>
                                <p className="text-xs text-slate-500">Vence {p.endDate} · ${p.premium.toLocaleString('es-CO')}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button className="btn-primary text-xs px-2 py-1" onClick={()=>{ setConfirmPolicyId(p.id); setShowConfirmRenewal(true); }}>Renovar</button>
                                <button className="btn-secondary text-xs px-2 py-1" onClick={()=>{ setConfirmMarkId(p.id); setShowConfirmMark(true); }}>Marcar</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )
    } else if (section === 'policies') {
      return (
        <>
          <div className="mb-4"><h2 className="text-lg font-bold">Todas las pólizas</h2><p className="text-xs text-slate-500">Cartera completa</p></div>
          <div className="card p-4">
            <div className="mb-3 flex gap-2"><input className="input text-sm flex-1" placeholder="Buscar póliza..." value={query} onChange={e => setQuery(e.target.value)} /></div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200"><th className="text-left p-2">Cliente</th><th className="text-left p-2">Póliza</th><th className="text-left p-2">Aseguradora</th><th className="text-left p-2">Vencimiento</th><th className="text-left p-2">Estado</th><th className="text-left p-2">Acciones</th></tr></thead>
                <tbody>{filtered.slice(0, 20).map((p:Policy) => (<tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50"><td className="p-2">{p.clientName}</td><td className="p-2 font-mono">{p.policyNumber}</td><td className="p-2">{p.insurer}</td><td className="p-2">{p.endDate}</td><td className="p-2"><span className="badge text-xs px-2 py-1" style={{background:`${colors[p.status]}15`, color:colors[p.status]}}>{statusLabels[p.status] ?? p.status}</span></td><td className="p-2"><button className="btn-primary text-xs px-2 py-1" onClick={() => setSelected(p)}>Ver</button></td></tr>))}</tbody>
              </table>
            </div>
          </div>
        </>
      )
    } else if (section === 'activity') {
      return (
        <>
          <div className="mb-4"><h2 className="text-lg font-bold">Historial de actividad</h2><p className="text-xs text-slate-500">Todas las gestiones registradas</p></div>
          <div className="card p-4">
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {data.recentActivity.slice(0, 50).map((item:any) => (
                <div key={item.createdAt+item.note} className="rounded-lg border border-slate-100 bg-white p-3 hover:bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{actionTypeLabels[item.type] ?? item.type} · {channelLabels[item.channel] ?? item.channel}</p>
                    <p className="text-xs text-slate-500">{item.note}</p>
                  </div>
                  <p className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleString('es-CO')}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )
    } else if (section === 'tasks') {
      return (
        <>
          <div className="mb-4"><h2 className="text-lg font-bold">Tareas</h2><p className="text-xs text-slate-500">Gestiones pendientes</p></div>
          <div className="card p-4">
            <div className="space-y-2">
              {data.policies.filter((p:Policy) => !p.isManaged && p.status === 'renewal_window').slice(0, 20).map((p:Policy) => (
                <div key={p.id} className="rounded-lg border border-slate-100 bg-white p-3 flex items-center justify-between hover:bg-slate-50">
                  <div><p className="text-sm font-semibold text-slate-900">{p.clientName}</p><p className="text-xs text-slate-500">Renovar póliza {p.policyNumber}</p></div>
                  <button className="btn-primary text-xs px-3 py-1.5" onClick={() => { setConfirmPolicyId(p.id); setShowConfirmRenewal(true); }}>Renovar</button>
                </div>
              ))}
            </div>
          </div>
        </>
      )
    } else if (section === 'analytics') {
      return (
        <>
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-bold">Analítica</h2>
              <p className="text-xs text-slate-500">Resumen de gestión conectado a datos reales</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Última actualización: {data.today}</span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Acciones registradas: {data.recentActivity.length}</span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="card p-4 text-center">
              <p className="text-xs text-slate-500">Pólizas totales</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{analytics.totalPolicies}</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs text-slate-500">Renovadas</p>
              <p className="mt-2 text-3xl font-bold text-green-600">{analytics.renewedCount}</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs text-slate-500">Por gestionar</p>
              <p className="mt-2 text-3xl font-bold text-orange-600">{analytics.toManageCount}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 xl:grid-cols-2">
            <div className="card p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pólizas por aseguradora</h3>
                  <p className="text-xs text-slate-500">Datos reales actualizados desde las pólizas del backend</p>
                </div>
                <TrendingUp size={18} className="text-slate-400" />
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.insurerBar} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value:any) => [value, 'Pólizas']} />
                    <Bar dataKey="value" radius={[6,6,0,0]} fill="#315efb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Distribución por estado</h3>
                  <p className="text-xs text-slate-500">Renovadas vs por gestionar y estado actual de la cartera</p>
                </div>
                <Download size={18} className="text-slate-400" />
              </div>
              <div className="grid gap-3 xl:grid-cols-[1fr_120px]">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={analytics.statusDonut} dataKey="value" nameKey="label" innerRadius={45} outerRadius={70} paddingAngle={3}>
                        {analytics.statusDonut.map((entry:any)=>(<Cell key={entry.name} fill={colors[entry.name] || '#94a3b8'} />))}
                      </Pie>
                      <Tooltip formatter={(value:any, name:any) => [value, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {analytics.statusDonut.map((item:any) => (
                    <div key={item.name} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <div>
                        <p className="text-xs text-slate-500">{item.label}</p>
                        <p className="text-sm font-semibold text-slate-900">{item.value}</p>
                      </div>
                      <span className="h-3 w-3 rounded-full" style={{ background: colors[item.name] || '#94a3b8' }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )
    }
  }

  return <div className="min-h-screen p-3 lg:p-4">
    <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-[1600px] grid-cols-1 overflow-hidden rounded-2xl bg-[#f8faff] shadow-lg lg:grid-cols-[220px_1fr_320px]">
      <aside className="bg-navy px-4 py-4 text-white hidden sm:flex sm:flex-col">
        <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-brand">
          <ShieldCheck size={20} />
        </div>
        <SectionNav section={section} setSection={setSection} />
      </aside>

      <main className="overflow-y-auto bg-[#f6f8fc] p-4 lg:p-5">
        <div className="sm:hidden mb-4">
          <SectionNav section={section} setSection={setSection} direction="horizontal" className="-mx-4 px-4" />
        </div>
        {renderSection()}
      </main>

      {showAlertsModal && (
        <Modal open={showAlertsModal} title="Alertas" onClose={()=>setShowAlertsModal(false)}>
          <div className="space-y-2">
            {alerts.length===0 && <p className="text-xs text-slate-500">No hay alertas.</p>}
            {alerts.map((a:any)=>(
              <div key={a.type} className="flex items-center justify-between rounded-md border p-2">
                <div>
                  <p className="text-sm font-semibold">{a.type}</p>
                  <p className="text-xs text-slate-500">{a.count} pólizas</p>
                </div>
                <button className="btn-secondary text-xs px-2 py-1" onClick={()=>{ setShowAlertsModal(false); if(a.type.toLowerCase().includes('crítica')) setStatus('renewal_window'); else if(a.type.toLowerCase().includes('venc')) setStatus('expired_lost'); setSection('dashboard'); }}>Ver</button>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {showConfirmRenewal && confirmPolicyId !== null && (
        <Modal open={showConfirmRenewal} title="Confirmar renovación" onClose={()=>{ setShowConfirmRenewal(false); setConfirmPolicyId(null); }}>
          <p className="mt-2 text-sm text-slate-600">¿Confirma que desea renovar la póliza seleccionada y aplicar nueva fecha de fin por 1 año?</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-secondary text-sm px-3 py-1" onClick={()=>{ setShowConfirmRenewal(false); setConfirmPolicyId(null); }}>Cancelar</button>
            <button className="btn-primary text-sm px-3 py-1" onClick={async ()=>{
              if(!confirmPolicyId) return;
              await post(`${API}/policies/${confirmPolicyId}/renew`, { renewalDate: todayIso, newEndDate: oneYearLaterIso, note: 'Renovación confirmada desde UI' });
              setShowConfirmRenewal(false); setConfirmPolicyId(null);
            }}>Confirmar</button>
          </div>
        </Modal>
      )}

      {showConfirmMark && confirmMarkId !== null && (
        <Modal open={showConfirmMark} title="Confirmar marcado" onClose={()=>{ setShowConfirmMark(false); setConfirmMarkId(null); }}>
          <p className="mt-2 text-sm text-slate-600">¿Confirmar que la póliza será marcada como gestionada?</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-secondary text-sm px-3 py-1" onClick={()=>{ setShowConfirmMark(false); setConfirmMarkId(null); }}>Cancelar</button>
            <button className="btn-primary text-sm px-3 py-1" onClick={async ()=>{
              if(!confirmMarkId) return;
              await markPolicy(confirmMarkId, true);
              setShowConfirmMark(false); setConfirmMarkId(null);
            }}>Confirmar</button>
          </div>
        </Modal>
      )}

      <aside className="lg:hidden border-t border-slate-200 bg-white/90 p-4">
        {selectedDetail && <>
          <div className="mb-4"><p className="text-xs text-slate-500">Detalle</p><h2 className="mt-1 text-lg font-bold text-slate-900">{selectedDetail.clientName}</h2><p className="mt-1 text-xs text-slate-500">{selectedDetail.policyNumber}</p></div>
          <div className="card mb-3 p-3"><div className="grid grid-cols-2 gap-2 text-xs"><div><p className="text-slate-500">Vehículo</p><p className="font-semibold text-slate-800">{selectedDetail.vehicle}</p></div><div><p className="text-slate-500">Vencimiento</p><p className="font-semibold text-slate-800">{selectedDetail.endDate}</p></div><div><p className="text-slate-500">Ventana</p><p className="font-semibold text-slate-800">{selectedDetail.windowDaysLeft}d</p></div><div><p className="text-slate-500">Teléfono</p><p className="font-semibold text-slate-800">{selectedDetail.phone}</p></div></div><div className="mt-3 flex flex-wrap gap-1"><button className="btn-secondary flex items-center gap-1 text-xs px-2 py-1" onClick={()=>contactClient(selectedDetail,'phone')}><Phone size={12}/>Contactar</button><button className="btn-secondary flex items-center gap-1 text-xs px-2 py-1" onClick={()=>{ setConfirmMarkId(selectedDetail.id); setShowConfirmMark(true); }}><CheckCircle2 size={12}/>Marcar</button></div></div>
          <div className="card mb-3 p-3"><h3 className="text-sm font-bold text-slate-900">Agregar gestión</h3><div className="mt-2 space-y-2"><select className="select w-full text-xs py-1 px-2" value={actionType} onChange={e=>setActionType(e.target.value)}><option value="contact">Contacto</option><option value="note">Nota</option><option value="managed">Gestionada</option><option value="task">Tarea</option></select><select className="select w-full text-xs py-1 px-2" value={channel} onChange={e=>setChannel(e.target.value)}><option value="whatsapp">WhatsApp</option><option value="phone">Llamada</option><option value="email">Correo</option><option value="crm">CRM</option></select><textarea className="input text-xs min-h-20 py-1 px-2" value={note} onChange={e=>setNote(e.target.value)} placeholder="Nota operativa"></textarea><button className="btn-primary w-full text-xs py-1.5" onClick={async ()=>{ if(!note.trim()){ addToast('Ingrese una nota','error'); return;} const ok = await post(`${API}/policies/${selectedDetail.id}/actions`,{type:actionType,channel,note,performedBy:'María'}); if(ok){ setNote(''); addToast('Gestión agregada','success'); } }}>Guardar</button></div></div>
          <div className="card p-3"><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-bold text-slate-900">Historial de gestiones</h3><span className="text-xs text-slate-500">{selectedDetail.actions.length}</span></div><div className="space-y-2 max-h-48 overflow-y-auto">{selectedDetail.actions.map((action:any)=><div key={action.id} className="rounded-lg border border-slate-100 p-2"><div className="flex items-center justify-between gap-1"><span className="badge bg-slate-100 text-slate-700 text-xs px-1.5 py-0.5">{actionTypeLabels[action.type] ?? action.type}</span><span className="text-xs text-slate-400">{new Date(action.createdAt).toLocaleDateString('es-CO')}</span></div><p className="mt-1 text-xs text-slate-700">{action.note}</p><p className="mt-1 text-xs text-slate-400">{channelLabels[action.channel] ?? action.channel}</p></div>)}</div></div>
        </>}
      </aside>

      <ToastList toasts={toasts} />
    </div>
  </div>
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
