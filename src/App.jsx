import React, { useMemo, useState } from 'react';
import { 
  Wallet, Bell, Settings, 
  ArrowDownCircle, ArrowUpCircle, ArrowRightCircle,
  Users, Briefcase, HandCoins, ListChecks, PlusCircle,
  CalendarDays, Info
} from 'lucide-react';

// --- Utilidades ---
const currency = (n) => (Number(n)||0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
const addDays = (date, days) => { const d = new Date(date); d.setDate(d.getDate()+days); return d; };
const fmtDateTime = (d) => d.toLocaleDateString('es-AR', { day:'2-digit', month:'short' }).replace('.', '') + ' - ' + d.toLocaleTimeString('es-AR', {hour:'2-digit', minute:'2-digit'});
const minsAgo = (d) => Math.max(0, Math.floor((Date.now() - d.getTime())/60000));

export default function GrupoCapitalWalletApp() {
  const [tab, setTab] = useState('inicio'); // 'inicio' | 'clientes' | 'prestamos'

  // --- Estado de negocio ---
  const [clientes, setClientes] = useState([
    { nombre: 'Juan Pérez', contacto: '+54 9 266 400000' },
    { nombre: 'María Gómez', contacto: '+54 9 266 455555' },
    { nombre: 'Carlos López', contacto: '+54 9 266 433333' },
  ]);

  // préstamos creados por EGRESO
  const [prestamos, setPrestamos] = useState([
    { id: 1, cliente:'María Gómez', contacto:'+54 9 266 455555', monto:250000, interes:20, plazo:30, medio:'Transferencia', fechaAlta:new Date(2025,8,20), vencimiento:addDays(new Date(2025,8,20),30), estado:'activo' },
    { id: 2, cliente:'Juan Pérez',  contacto:'+54 9 266 400000', monto:70000,  interes:15, plazo:28, medio:'Efectivo',      fechaAlta:new Date(2025,9,1),  vencimiento:addDays(new Date(2025,9,1),28),  estado:'vencido' },
    { id: 3, cliente:'Carlos López', contacto:'+54 9 266 433333', monto:120000, interes:18, plazo:30, medio:'Transferencia', fechaAlta:new Date(2025,7,10), vencimiento:addDays(new Date(2025,7,10),30), estado:'pagado' },
  ]);

  // movimientos que impactan saldo
  // tipo: 'ingreso' | 'egreso' | 'retiro' | 'pago'
  const [movs, setMovs] = useState([
    { tipo:'ingreso', texto:'De Juan Pérez',  monto:36000, fecha:new Date(2025,9,12,9,45) },
    { tipo:'egreso',  texto:'A Juan Pérez',   monto:70000, fecha:new Date(2025,9,12,9,45) },
  ]);

  const [lastUpdated, setLastUpdated] = useState(new Date());

  // --- Derivados (Saldo & KPIs) ---
  const saldo = useMemo(() => {
    return movs.reduce((acc,m)=>{
      if(m.tipo==='ingreso' || m.tipo==='pago') return acc + m.monto;
      if(m.tipo==='egreso' || m.tipo==='retiro') return acc - m.monto;
      return acc;
    }, 0);
  }, [movs]);

  const kpisInicio = useMemo(() => {
    // estado real: si está activo pero vencido por fecha, mostrar como 'vencido' (derivado para KPIs/listado)
    const enriched = prestamos.map(p=> ({
      ...p,
      estadoDerivado: p.estado==='activo' && p.vencimiento < new Date() ? 'vencido' : p.estado
    }));
    const activos = enriched.filter(p=>p.estadoDerivado==='activo');
    const capitalActivo = activos.reduce((a,p)=>a+p.monto,0);
    const rendimientoProm = activos.length ? activos.reduce((a,p)=>a+p.interes,0)/activos.length : 0;
    const gananciaEstimada = activos.reduce((a,p)=>a+(p.monto*(p.interes/100)),0);

    // crecimiento mensual: préstamos creados en últimos 30d vs 30d previos
    const now = new Date();
    const d30  = addDays(new Date(now), -30);
    const d60  = addDays(new Date(now), -60);
    const curr = prestamos.filter(p=>p.fechaAlta >= d30).length;
    const prev = prestamos.filter(p=>p.fechaAlta < d30 && p.fechaAlta >= d60).length;
    const crecimiento = (curr - prev) / (prev || 1);

    return { capitalActivo, rendimientoProm, crecimientoPct: Math.round(crecimiento*100), gananciaEstimada };
  }, [prestamos]);

  // --- Header dinámico ---
  const renderHeader = () => {
    if (tab === 'inicio') {
      return (
        <header className="relative w-full bg-gradient-to-r from-[#1C3F60] to-[#00B686] text-white rounded-b-3xl shadow-md p-6 flex flex-col items-center">
          <div className="absolute top-3 right-4 flex gap-3">
            <Bell size={20} className="text-white opacity-90 active:scale-90 transition-transform" />
            <Settings size={20} className="text-white opacity-90 active:scale-90 transition-transform" />
          </div>
          <div className="flex flex-col items-center mt-4">
            <div className="flex items-center gap-2 mb-2">
              <Wallet size={30} className="text-white drop-shadow-md" />
              <h1 className="text-2xl font-bold tracking-tight drop-shadow-sm">Grupo Capital Wallet</h1>
            </div>
            <p className="text-sm text-white/80">Saldo actualizado hace {minsAgo(lastUpdated)} min</p>
            <h2 className="text-4xl font-extrabold mt-1 text-white drop-shadow-lg">{currency(saldo)}</h2>
            <p className="text-xs text-white/70 mt-1">Total disponible</p>
          </div>
        </header>
      );
    }
    return (
      <header className="w-full bg-gradient-to-r from-[#1C3F60] to-[#00B686] text-white py-4 rounded-b-3xl shadow-md text-center">
        <h1 className="text-xl font-semibold">{tab === 'clientes' ? 'Clientes' : 'Préstamos'}</h1>
      </header>
    );
  };

  // --- Acciones (mutaciones de estado) ---
  const registrarIngreso = ({ cliente, monto, medio }) => {
    if(!monto) return;
    setMovs(m=>[{ tipo:'ingreso', texto:`De ${cliente||'—'}`, monto:Number(monto), fecha:new Date() }, ...m]);
    setLastUpdated(new Date());
  };

  const registrarEgreso = ({ cliente, monto, medio, interes, plazo }) => {
    if(!monto || !interes || !plazo || !cliente) return;
    const contacto = (clientes.find(c=>c.nombre===cliente)||{}).contacto || '';
    const fechaAlta = new Date();
    const vencimiento = addDays(fechaAlta, Number(plazo));
    const nuevo = { id: Date.now(), cliente, contacto, monto:Number(monto), interes:Number(interes), plazo:Number(plazo), medio, fechaAlta, vencimiento, estado:'activo' };
    setPrestamos(p=>[nuevo, ...p]);
    setMovs(m=>[{ tipo:'egreso', texto:`A ${cliente}`, monto:Number(monto), fecha:new Date() }, ...m]);
    setLastUpdated(new Date());
  };

  const registrarRetiro = ({ monto, medio }) => {
    if(!monto) return;
    setMovs(m=>[{ tipo:'retiro', texto:`Retiro ${medio||''}`.trim(), monto:Number(monto), fecha:new Date() }, ...m]);
    setLastUpdated(new Date());
  };

  const marcarPagado = (prestamo) => {
    // ingreso por el total a devolver
    const retorno = prestamo.monto * (1 + prestamo.interes/100);
    setPrestamos(list => list.map(p => p.id===prestamo.id ? { ...p, estado:'pagado' } : p));
    setMovs(m=>[{ tipo:'pago', texto:`Pago de ${prestamo.cliente}`, monto:retorno, fecha:new Date() }, ...m]);
    setLastUpdated(new Date());
  };

  // --- UI principal ---
  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col items-center pb-20 max-w-sm mx-auto">
      {renderHeader()}

      {tab === 'inicio' && (
        <Inicio
          movs={movs}
          kpis={kpisInicio}
          onIngreso={registrarIngreso}
          onEgreso={registrarEgreso}
          onRetiro={registrarRetiro}
          clientes={clientes}
        />
      )}

      {tab === 'clientes' && (
        <Clientes clientes={clientes} onAgregar={(c)=>setClientes(cs=>[c,...cs])} />
      )}

      {tab === 'prestamos' && (
        <Prestamos prestamos={prestamos} onMarcarPagado={marcarPagado} />
      )}

      {/* NAVBAR */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white shadow-inner flex justify-around py-2 rounded-t-2xl max-w-sm mx-auto">
        <NavButton icon={<Briefcase size={22}/>} label="Inicio" active={tab==='inicio'} onClick={()=>setTab('inicio')} />
        <NavButton icon={<Users size={22}/>} label="Clientes" active={tab==='clientes'} onClick={()=>setTab('clientes')} />
        <NavButton icon={<HandCoins size={22}/>} label="Préstamos" active={tab==='prestamos'} onClick={()=>setTab('prestamos')} />
      </nav>
    </div>
  );
}

// ================== Sección INICIO ==================
function Inicio({ movs, kpis, onIngreso, onEgreso, onRetiro, clientes }){
  const [modal, setModal] = useState(null); // 'ingreso' | 'egreso' | 'retiro' | null

  return (
    <div className="w-full px-4 mt-6 mb-24">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 w-full mb-5">
        <CardKpi label="Capital Activo" value={currency(kpis.capitalActivo)} />
        <CardKpi label="Rend. Promedio" value={`${kpis.rendimientoProm.toFixed(1)}%`} />
        <CardKpi label="Crec. Mensual" value={`${kpis.crecimientoPct>=0?'+':''}${kpis.crecimientoPct}%`} />
        <CardKpi label="Ganancia Est." value={currency(kpis.gananciaEstimada)} />
      </div>

      {/* BOTONES */}
      <div className="flex justify-around w-full mb-6">
        <ActionButton label="Ingreso" color="#00B686" icon={<ArrowDownCircle size={26}/>} onClick={()=>setModal('ingreso')}/>
        <ActionButton label="Egreso" color="#1C3F60" icon={<ArrowUpCircle size={26}/>} onClick={()=>setModal('egreso')}/>
        <ActionButton label="Retiro" color="#D1D5DB" textColor="#0D1B2A" icon={<ArrowRightCircle size={26}/>} onClick={()=>setModal('retiro')}/>
      </div>

      {/* MOVIMIENTOS */}
      <h3 className="text-lg font-semibold mb-2 text-[#1C3F60]">Últimos movimientos</h3>
      <div className="bg-white rounded-2xl shadow divide-y">
        {movs.length===0 && <div className="p-3 text-sm text-gray-500 text-center">Sin movimientos</div>}
        {movs.map((m,idx)=> (
          <div key={idx} className="p-3 flex justify-between">
            <div>
              <p className="font-medium">{m.texto}</p>
              <p className="text-xs text-gray-500">{fmtDateTime(m.fecha)}</p>
            </div>
            <p className={(m.tipo==='ingreso'||m.tipo==='pago')?"text-[#00B686] font-semibold":"text-red-500 font-semibold"}>
              {(m.tipo==='ingreso'||m.tipo==='pago')?'+':'-'}{currency(m.monto).replace('$','')}
            </p>
          </div>
        ))}
      </div>

      {/* MODALES */}
      {modal==='ingreso' && <Modal onClose={()=>setModal(null)} title="Registrar Ingreso">
        <FormIngreso onSubmit={(data)=>{ onIngreso(data); setModal(null); }} />
      </Modal>}

      {modal==='egreso' && <Modal onClose={()=>setModal(null)} title="Registrar Egreso">
        <FormEgreso clientes={clientes} onSubmit={(data)=>{ onEgreso(data); setModal(null); }} />
      </Modal>}

      {modal==='retiro' && <Modal onClose={()=>setModal(null)} title="Registrar Retiro">
        <FormRetiro onSubmit={(data)=>{ onRetiro(data); setModal(null); }} />
      </Modal>}
    </div>
  );
}

// ================== Sección CLIENTES ==================
function Clientes({ clientes, onAgregar }){
  const [modal, setModal] = useState(false);
  return (
    <div className="w-full px-4 mt-6 mb-24">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1C3F60]">Listado de Clientes</h2>
          <p className="text-sm text-gray-500">Total: {clientes.length}</p>
        </div>
        <button onClick={()=>setModal(true)} className="flex items-center gap-1 bg-[#00B686] text-white px-3 py-2 rounded-xl text-sm shadow">
          <PlusCircle size={16}/> Agregar
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow divide-y">
        {clientes.length===0 && <div className="p-3 text-center text-sm text-gray-500">Sin clientes</div>}
        {clientes.map((c,i)=>(
          <div key={i} className="p-3 flex justify-between">
            <div>
              <p className="font-medium">{c.nombre}</p>
              <p className="text-xs text-gray-500">{c.contacto || '—'}</p>
            </div>
            <button className="text-xs border px-2 py-1 rounded-lg text-[#1C3F60]">Ver</button>
          </div>
        ))}
      </div>

      {modal && (
        <Modal onClose={()=>setModal(false)} title="Nuevo Cliente">
          <FormCliente onSubmit={(c)=>{ onAgregar(c); setModal(false); }} />
        </Modal>
      )}
    </div>
  );
}

// ================== Sección PRÉSTAMOS ==================
function Prestamos({ prestamos, onMarcarPagado }){
  // status derivado para mostrar vencidos por fecha
  const now = new Date();
  const withDerived = prestamos.map(p=> ({...p, estadoDerivado: p.estado==='activo' && p.vencimiento < now ? 'vencido' : p.estado }));
  const activos = withDerived.filter(p=>p.estadoDerivado==='activo');
  const vencidos = withDerived.filter(p=>p.estadoDerivado==='vencido');
  const pagados  = withDerived.filter(p=>p.estadoDerivado==='pagado');

  const totalEntregado = prestamos.reduce((a,p)=>a+p.monto,0);
  const retornoEsperado = activos.reduce((a,p)=>a+p.monto*(1+p.interes/100),0);

  return (
    <div className="w-full px-4 mt-6 mb-24">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-xl font-semibold text-[#1C3F60]">Listado de Préstamos</h2>
          <p className="text-sm text-gray-500">Activos: {activos.length}</p>
        </div>
        <span className="text-xs text-gray-600">{currency(totalEntregado)} entregado</span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <CardMini icon={<HandCoins size={16}/>} label="Activos" value={String(activos.length)} />
        <CardMini icon={<ListChecks size={16}/>} label="Entregado" value={currency(totalEntregado)} />
        <CardMini icon={<Info size={16}/>} label="Retorno" value={currency(retornoEsperado)} />
      </div>

      <SeccionPrestamos titulo="Activos">
        {activos.map(p => <ItemPrestamo key={p.id} p={p} onMarcarPagado={onMarcarPagado} />)}
        {activos.length===0 && <Empty/>}
      </SeccionPrestamos>

      <SeccionPrestamos titulo="Vencidos">
        {vencidos.map(p => <ItemPrestamo key={p.id} p={p} onMarcarPagado={onMarcarPagado} />)}
        {vencidos.length===0 && <Empty/>}
      </SeccionPrestamos>

      <SeccionPrestamos titulo="Historial (Pagados)">
        {pagados.map(p => <ItemPrestamo key={p.id} p={p} onMarcarPagado={onMarcarPagado} />)}
        {pagados.length===0 && <Empty/>}
      </SeccionPrestamos>
    </div>
  );
}

// ================== UI Components ==================
function CardKpi({label, value}){
  return (
    <div className="bg-white rounded-2xl shadow p-3 text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-semibold text-[#1C3F60]">{value}</p>
    </div>
  );
}
function CardMini({icon, label, value}){
  return (
    <div className="bg-white rounded-2xl shadow p-3 text-center">
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-[11px] text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-[#1C3F60]">{value}</p>
    </div>
  );
}

function SeccionPrestamos({title, children, titulo}){
  return (
    <div className="mb-4">
      <h3 className="text-base font-semibold mb-2 text-[#1C3F60]">{title || titulo}</h3>
      <div className="bg-white rounded-2l shadow divide-y rounded-2xl">
        {children}
      </div>
    </div>
  );
}
function Empty(){
  return <div className="p-4 text-center text-sm text-gray-500">Sin registros</div>;
}

function NavButton({icon, label, active, onClick}){
  return (
    <button onClick={onClick} className={`flex flex-col items-center ${active? 'text-[#00B686]':'text-gray-500'}`}>
      {icon}
      <span className="text-xs">{label}</span>
    </button>
  );
}

function ActionButton({label, color, textColor = '#FFFFFF', icon, onClick}){
  return (
    <button onClick={onClick} className="flex flex-col items-center">
      <div className="rounded-full p-4 shadow" style={{ backgroundColor: color, color: textColor }}>
        {icon}
      </div>
      <span className="text-xs mt-1">{label}</span>
    </button>
  );
}

function Modal({title, children, onClose}){
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-5 w-11/12 max-w-sm shadow-lg" onClick={(e)=>e.stopPropagation()}>
        {title && <h3 className="text-lg font-semibold mb-3 text-[#1C3F60]">{title}</h3>}
        {children}
      </div>
    </div>
  );
}

// ---- Formularios ----
function FormIngreso({ onSubmit }){
  const [cliente, setCliente] = useState('');
  const [monto, setMonto] = useState('');
  const [medio, setMedio] = useState('Transferencia');
  return (
    <form className="flex flex-col gap-2" onSubmit={(e)=>{e.preventDefault(); onSubmit({cliente, monto:Number(monto), medio});}}>
      <input value={cliente} onChange={(e)=>setCliente(e.target.value)} placeholder="Cliente" className="border rounded-lg p-2" required />
      <input value={monto} onChange={(e)=>setMonto(e.target.value)} type="number" placeholder="Monto" className="border rounded-lg p-2" required />
      <input value={medio} onChange={(e)=>setMedio(e.target.value)} placeholder="Medio" className="border rounded-lg p-2" />
      <button className="bg-[#00B686] text-white p-2 rounded-lg mt-2">Guardar</button>
    </form>
  );
}

function FormEgreso({ onSubmit, clientes }){
  const [cliente, setCliente] = useState('');
  const [monto, setMonto] = useState('');
  const [medio, setMedio] = useState('Transferencia');
  const [interes, setInteres] = useState('');
  const [plazo, setPlazo] = useState('');

  const montoNum = Number(monto)||0;
  const interesNum = Number(interes)||0;
  const plazoNum = Number(plazo)||0;
  const fechaVto = addDays(new Date(), plazoNum);
  const montoDevolver = montoNum * (1 + (interesNum/100));

  return (
    <form className="flex flex-col gap-2" onSubmit={(e)=>{e.preventDefault(); onSubmit({cliente, monto:montoNum, medio, interes:interesNum, plazo:plazoNum});}}>
      <select value={cliente} onChange={(e)=>setCliente(e.target.value)} className="border rounded-lg p-2" required>
        <option value="">Cliente…</option>
        {clientes.map((c,i)=> <option key={i} value={c.nombre}>{c.nombre}</option>)}
      </select>
      <input value={monto} onChange={(e)=>setMonto(e.target.value)} type="number" placeholder="Monto" className="border rounded-lg p-2" required />
      <input value={medio} onChange={(e)=>setMedio(e.target.value)} placeholder="Medio" className="border rounded-lg p-2" />
      <input value={interes} onChange={(e)=>setInteres(e.target.value)} type="number" placeholder="Interés (%)" className="border rounded-lg p-2" required />
      <input value={plazo} onChange={(e)=>setPlazo(e.target.value)} type="number" placeholder="Plazo (días)" className="border rounded-lg p-2" required />
      <div className="text-sm text-gray-600 mt-1">
        <p>Monto a devolver: <b>{currency(montoDevolver||0)}</b></p>
        <p>Fecha de vencimiento: <b>{fechaVto.toLocaleDateString('es-AR')}</b></p>
      </div>
      <button className="bg-[#1C3F60] text-white p-2 rounded-lg mt-2">Guardar</button>
    </form>
  );
}

function FormRetiro({ onSubmit }){
  const [monto, setMonto] = useState('');
  const [medio, setMedio] = useState('Efectivo');
  return (
    <form className="flex flex-col gap-2" onSubmit={(e)=>{e.preventDefault(); onSubmit({monto:Number(monto), medio});}}>
      <input value={monto} onChange={(e)=>setMonto(e.target.value)} type="number" placeholder="Monto" className="border rounded-lg p-2" required />
      <input value={medio} onChange={(e)=>setMedio(e.target.value)} placeholder="Medio" className="border rounded-lg p-2" />
      <button className="bg-gray-800 text-white p-2 rounded-lg mt-2">Guardar</button>
    </form>
  );
}

function FormCliente({ onSubmit }){
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  return (
    <form className="flex flex-col gap-2" onSubmit={(e)=>{e.preventDefault(); onSubmit({nombre, contacto});}}>
      <input value={nombre} onChange={(e)=>setNombre(e.target.value)} placeholder="Nombre completo" className="border rounded-lg p-2" required />
      <input value={contacto} onChange={(e)=>setContacto(e.target.value)} placeholder="Contacto" className="border rounded-lg p-2" />
      <button className="bg-[#00B686] text-white p-2 rounded-lg mt-2">Agregar</button>
    </form>
  );
}

// ---- Item préstamo con Ver Detalle ----
function ItemPrestamo({ p, onMarcarPagado }){
  const [ver, setVer] = useState(false);
  const estadoColor = p.estado==='pagado' ? 'text-gray-500' : (p.estado==='vencido' ? 'text-red-500' : 'text-[#00B686]');
  return (
    <div className="p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium">{p.cliente} <span className="ml-2 text-xs text-gray-500">{p.contacto||''}</span></p>
          <p className="text-xs text-gray-500 flex items-center gap-1"><CalendarDays size={12}/> Vence: {p.vencimiento.toLocaleDateString('es-AR')}</p>
        </div>
        <button onClick={()=>setVer(v=>!v)} className="text-[#1C3F60] text-xs border px-2 py-1 rounded-lg">{ver?'Ocultar':'Ver detalle'}</button>
      </div>

      {ver && (
        <div className="mt-2 text-sm bg-gray-50 rounded-xl p-3">
          <p><b>Monto:</b> {currency(p.monto)}</p>
          <p><b>Interés:</b> {p.interes}%</p>
          <p><b>Plazo:</b> {p.plazo} días</p>
          <p><b>Medio:</b> {p.medio}</p>
          <p><b>Alta:</b> {p.fechaAlta.toLocaleDateString('es-AR')}</p>
          <p><b>Retorno estimado:</b> {currency(p.monto*(1+p.interes/100))}</p>
          <p className={`mt-1 text-xs font-semibold ${estadoColor}`}><b>Estado:</b> {p.estado.toUpperCase()}</p>
          {p.estado!=='pagado' && (
            <button onClick={()=>onMarcarPagado(p)} className="mt-2 bg-[#00B686] text-white text-xs px-3 py-2 rounded-lg">Registrar pago</button>
          )}
        </div>
      )}
    </div>
  );
}

