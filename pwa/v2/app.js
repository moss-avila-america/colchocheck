import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { URL, PUBLISHABLE_KEY } from './config.js';
import { ICON } from './brand-icon.js';
function clientApp(createClient,URL,PUBLISHABLE_KEY,ICON){
"use strict";
const api=createClient(URL,PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const root=document.getElementById("app"), flash=document.getElementById("flash");
const state={user:null,profile:null,branches:[],visits:[],sales:[],agenda:[],warranties:[],teamProfiles:[],teamVisits:[],warnings:[],tab:"inicio",authMode:"login",selected:"",geo:null,photo:null,detail:null,busy:false};
const cache=new Map();
let lastLookup=0;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=x=>x?new Date(x).toLocaleString("es-MX",{timeZone:"America/Mexico_City",dateStyle:"medium",timeStyle:"short"}):"";
const roleName=x=>({admin:"Administrador",ejecutivo:"Ejecutivo",supervisor:"Supervisor",promotor:"Promotor",direccion:"Dirección",gerencia:"Gerencia"}[x]||"Usuario");
function note(msg,bad=false){flash.className="notice "+(bad?"error":"success");flash.textContent=msg;window.scrollTo({top:0,behavior:"smooth"});}
function clearNote(){flash.className="";flash.textContent="";}
function errorOf(e){return e?.message||String(e)||"No fue posible completar la acción";}
async function task(fn){if(state.busy)return;state.busy=true;root.querySelectorAll("button").forEach(b=>b.disabled=true);try{await fn();}catch(e){note(errorOf(e),true)}finally{state.busy=false;root.querySelectorAll("button").forEach(b=>b.disabled=false)}}
const geoMap=g=>{
 if(!g||!Number.isFinite(Number(g.lat))||!Number.isFinite(Number(g.lng)))return "";
 const lat=Number(g.lat),lng=Number(g.lng),d=.003;
 const bbox=[lng-d,lat-.002,lng+d,lat+.002].map(n=>n.toFixed(6)).join(",");
 const src="https://www.openstreetmap.org/export/embed.html?bbox="+encodeURIComponent(bbox)+"&layer=mapnik&marker="+encodeURIComponent(lat.toFixed(6)+","+lng.toFixed(6));
 const full="https://www.openstreetmap.org/?mlat="+lat.toFixed(6)+"&mlon="+lng.toFixed(6)+"#map=17/"+lat.toFixed(6)+"/"+lng.toFixed(6);
 return '<iframe class="map" title="Mapa de ubicación GPS" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" src="'+src+'"></iframe><div class="hint">Mapa: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · <a target="_blank" rel="noopener noreferrer" href="'+full+'">Abrir mapa completo</a></div>';
};
const geoCard=g=>!g?"":'<div class="location"><span class="badge good">Ubicación capturada</span><p class="eyebrow">Domicilio aproximado</p><div class="address">'+esc(g.address)+'</div><div class="mono">GPS '+Number(g.lat).toFixed(6)+', '+Number(g.lng).toFixed(6)+' · Precisión ±'+Math.round(g.accuracy)+' m</div><p class="hint">La dirección es una estimación del mapa; el GPS y la fotografía son la evidencia principal.</p>'+geoMap(g)+'</div>';
const bName=id=>state.branches.find(x=>x.id===id)?.name||"Sucursal";
function storeDistanceCard(storeId){
 const b=state.branches.find(x=>x.id===(storeId||state.selected)),g=state.geo;
 if(!g||b?.latitude==null||b?.longitude==null)return "";
 const rad=Math.PI/180,dy=(g.lat-Number(b.latitude))*rad,dx=(g.lng-Number(b.longitude))*rad,phi1=g.lat*rad,phi2=Number(b.latitude)*rad;
 const d=6371000*2*Math.asin(Math.min(1,Math.sqrt(Math.sin(dy/2)**2+Math.cos(phi1)*Math.cos(phi2)*Math.sin(dx/2)**2)));
 const color=b.geofence_enabled?(d<=100?'good':'goldish'):'';
 return '<div class="location"><div class="hstack"><b>Referencia de sucursal</b><span class="badge '+color+'">'+Math.round(d)+' m</span></div><p class="sub muted">Distancia entre tu GPS y las coordenadas de '+esc(b.name)+'.</p><div class="hint">'+(b.geofence_enabled?'Geocerca registrada de 100 m.':'Coordenadas heredadas de ColchoCheck 2, pendientes de verificación. Solo informativo; no bloquea tu entrada.')+'</div></div>';
}
const current=()=>state.visits.find(v=>!v.checkout_at&&v.promoter_id===state.user?.id);
function renderAuth(){
 document.body.classList.add('auth-view');
 document.querySelector('main')?.classList.add('auth-shell');
 const signup=state.authMode==='signup';
 root.innerHTML=`<div class="loginShell"><div class="loginSide">
 <div class="flex center gap12"><img src="${ICON}" width="58" height="58" class="appLogo" alt="Icono ColchoCheck"><div><div class="bold" style="font-size:22px">ColchoCheck V2</div><div class="caps" style="color:#aec6dc">Super Colchones (GNC) · Colchones América</div></div></div>
 <div><div class="chip black">OPERACIÓN DE CAMPO & COBERTURA</div><h2>La jornada bajo control.</h2><p>Control de visitas con fotografía, GPS, domicilio aproximado y mapa. Todas las visitas de este piloto se registran en Supabase V2.</p></div>
 <div class="small" style="color:#aec6dc">Nueva plataforma · Acceso protegido · Sin contraseñas anteriores</div></div>
 <div class="loginStage"><div class="loginCard"><div style="text-align:center"><img src="${ICON}" width="76" height="76" class="appLogo" alt="Icono ColchoCheck"><h1>ColchoCheck</h1><div class="tag">• COLCHONES AMÉRICA •</div><p class="subtitle">Control de asistencia, supervisión y garantías</p></div>
 <form id="authForm">
 ${signup?'<label class="field-label">Nombre completo<input class="field" name="name" required maxlength="120" autocomplete="name"></label>':''}
 <label class="field-label">Correo electrónico<input class="field" type="email" name="email" required autocomplete="email" placeholder="tu@correo.com"></label>
 <label class="field-label">Contraseña<input class="field" type="password" name="password" required minlength="8" autocomplete="${signup?'new-password':'current-password'}" placeholder="••••••••"></label>
 <button class="btn primary wide" type="submit">${signup?'Crear cuenta de prueba':'Iniciar jornada'}</button></form>
 <button class="btn ghost wide sp16" type="button" data-action="toggle-auth">${signup?'Ya tengo cuenta':'Registrarme para el piloto'}</button>
 <p class="micro muted" style="text-align:center;margin:13px 0 0">Al registrarte, solo se habilita una sucursal ficticia. No se copian cuentas ni contraseñas de otras versiones.</p>
 </div></div></div>`;
}
function pageTitle(){
 return {inicio:["Dashboard general","Asistencia y cobertura con datos del proyecto V2."],visitas:["Registro de visita","Fotografía, GPS, domicilio y mapa."],historial:["Mis visitas","Evidencias almacenadas en Supabase."],agenda:["Rol de visitas","Agenda por colaborador y sucursal."],ventas:["Sell Out y objetivos","Metas y avances registrados por tienda."],garantias:["Garantías","Registro de folios y seguimiento."],equipo:["Supervisión","Cobertura de visitas del equipo autorizado."],perfil:["Mi perfil","Identidad y permisos de esta cuenta."]}[state.tab]||["ColchoCheck",""];
}
function navigation(){
 const labels=[["inicio","Inicio"],["visitas","Visitas"],["historial","Historial"],["agenda","Mi rol"],["ventas","Objetivos"],["garantias","Garantías"]];
 if(["admin","supervisor","ejecutivo","gerencia","direccion"].includes(state.profile?.role))labels.push(["equipo","Supervisión"]);
 labels.push(["perfil","Perfil"]);
 return '<nav class="tabs cc2-tabs" aria-label="Secciones">'+labels.map(([key,title])=>'<button class="tab '+(state.tab===key?'active':'')+'" type="button" data-tab="'+key+'">'+title+'</button>').join("")+'</nav>';
}
function home(){
 const open=current(),done=state.visits.filter(v=>v.checkout_at),last=state.visits[0];
 const target=state.sales.reduce((sum,x)=>sum+Number(x.target_pieces||0),0);
 const sold=state.sales.reduce((sum,x)=>sum+Number(x.sold_pieces||0),0);
 const hasSales=state.sales.length>0,progress=target?Math.round(sold/target*100):0;
 const role=state.profile?.role||"promotor",canViewAmounts=["admin","ejecutivo","gerencia","direccion","supervisor"].includes(role);
 const planned=state.agenda.filter(x=>x.visit_day===formDay()&&x.status==="programada");
 const stats=[
 ['Mis visitas',state.visits.length,'Registros en Supabase V2'],
 ['Visitas cerradas',done.length,'Entrada y salida completas'],
 ['Sucursales asignadas',state.branches.length,'Acceso según tu perfil'],
 ['Ruta de hoy',planned.length,'Visitas programadas']
 ];
 let html='<div class="cc2-dashboard">'+stats.map((s,i)=>'<div class="card cc2-stat" '+(i===0?'style="background:#102238;color:white"':'')+'><div class="sub" style="'+(i===0?'color:#a9d4f4':'color:#64748b')+'">'+s[0]+'</div><div class="stat-value">'+s[1]+'</div><div class="micro" style="'+(i===0?'color:#bfd8ec':'color:#8593a4')+'">'+s[2]+'</div></div>').join('')+'</div>';
 html+='<div class="two" style="margin-top:16px"><div class="card pad stack"><div class="hstack"><h2 style="margin:0">'+(open?'Visita activa':'Mi jornada')+'</h2><span class="chip '+(open?'amber':'green')+'">'+(open?'En curso':'Disponible')+'</span></div><p class="muted sub">'+(open?'Sucursal '+esc(bName(open.branch_id))+' · desde '+date(open.checkin_at):'Puedes registrar una entrada con selfie, GPS y domicilio estimado.')+'</p><button class="btn primary wide" type="button" data-tab="visitas">'+(open?'Finalizar visita':'Registrar entrada')+'</button></div><div class="card pad stack"><div class="hstack"><h2 style="margin:0">Objetivos comerciales</h2><span class="chip blue">Histórico</span></div>'+(hasSales?'<div class="stat-value" style="font-size:25px;font-weight:850">'+nfmt(sold)+' / '+nfmt(target)+' pzas</div><p class="sub muted">'+progress+'% del objetivo · Revisa el periodo y corte antes de tomar decisiones.</p>': '<p class="muted sub">Sin datos de ventas para las sucursales de tu perfil.</p>')+(hasSales&&canViewAmounts?'<div class="muted sub">Meta importe visible: '+money(state.sales.reduce((sum,x)=>sum+Number(x.target_amount||0),0))+'</div>':'')+'<button class="btn ghost wide" type="button" data-tab="ventas">Ver metas por sucursal</button></div></div>';
 if(last)html+='<div class="card pad" style="margin-top:16px"><div class="hstack"><b>Último registro</b><span class="chip '+(last.checkout_at?'green':'amber')+'">'+(last.checkout_at?'Visita cerrada':'Visita activa')+'</span></div><div class="muted sub" style="margin-top:8px">'+esc(bName(last.branch_id))+' · '+date(last.checkin_at)+'</div><div class="sub">'+esc(last.checkin_address)+'</div></div>';
 return html;
}
function locationAction(){
 return '<button class="light full" type="button" data-action="gps">📍 Obtener domicilio y mostrar mapa</button><p class="privacy">Al pulsar, autorizas consultar el GPS del teléfono y compartir esa ubicación con OpenStreetMap para obtener una dirección aproximada y visualizar el mapa. Puedes cancelar los permisos del navegador.</p>'+geoCard(state.geo);
}
function photoAction(){
 return '<label>Selfie de evidencia<input id="photo" type="file" accept="image/*" capture="user"></label><div class="photo-file sub">'+(state.photo?'✓ Fotografía seleccionada: '+esc(state.photo.name):'Toca el campo anterior para usar la cámara frontal. La foto se guardará con sello de fecha, domicilio y GPS.')+'</div>';
}
function visitForm(){
 const open=current();if(!state.branches.length)return '<div class="card"><h2>No hay sucursales asignadas</h2><p>Solicita a un administrador que te asigne una sucursal para registrar asistencia.</p></div>';
 if(!open){
  return '<div class="card stack"><div class="hstack"><div><div class="eyebrow">Paso 1</div><h2>Registrar entrada</h2></div><span class="badge">Check-in</span></div><label>Sucursal<select id="branch">'+state.branches.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===state.selected?"selected":"")+'>'+esc(b.store_code)+' · '+esc(b.name)+(b.is_demo?" (PRUEBAS)":"")+'</option>').join("")+'</select></label>'+locationAction()+storeDistanceCard() + photoAction()+'<button class="primary full" type="button" data-action="checkin" '+(!state.geo||!state.photo?"disabled":"")+'>Registrar entrada y subir evidencia</button><div class="hint">Se requiere GPS con precisión de hasta 300 metros y una fotografía. La hora oficial la registra el servidor.</div></div>';
 }
 return '<div class="card stack"><div class="hstack"><div><div class="eyebrow">Visita activa</div><h2>'+esc(bName(open.branch_id))+'</h2></div><span class="badge goldish">En curso</span></div><p class="muted sub">Entrada registrada: '+date(open.checkin_at)+'</p>'+geoCard({lat:open.checkin_lat,lng:open.checkin_lng,accuracy:open.checkin_accuracy,address:open.checkin_address})+'<div class="line"></div><h3>Paso 2 · Cerrar visita</h3><form id="checkoutForm" class="stack"><div class="fields"><label>Afluencia<select name="affluence" required><option value="nula">Nula</option><option value="baja">Baja</option><option value="media" selected>Media</option><option value="alta">Alta</option></select></label><label>Ingresos de clientes<input name="customers" type="number" min="0" max="9999" value="0" required></label><label>Venta Colchones América<textarea name="america_sales_note" maxlength="140" rows="2" placeholder="Hasta 140 caracteres"></textarea></label><label>Ventas competencia<textarea name="competition_sales_note" maxlength="140" rows="2"></textarea></label><label>Presupuesto Colchones América<textarea name="america_budget_note" maxlength="140" rows="2"></textarea></label><label>Observaciones<textarea name="observations" maxlength="140" rows="2"></textarea></label></div><div class="line"></div><h3>Ubicación de salida</h3>'+locationAction()+storeDistanceCard() + photoAction()+'<button class="primary full" type="submit" '+(!state.geo||!state.photo?"disabled":"")+'>Registrar salida y cerrar visita</button></form></div>';
}
function history(){
 if(!state.visits.length)return '<div class="card"><h2>Sin visitas registradas</h2><p class="muted">Aquí aparecerán tus movimientos reales de la versión V2.</p></div>';
 return '<div class="card"><h2>Historial de esta cuenta</h2>'+state.visits.map(v=>{
 const selected=state.detail===v.id;
 return '<div class="visit-row"><div class="hstack"><div><b>'+esc(bName(v.branch_id))+'</b><div class="muted sub">'+date(v.checkin_at)+'</div></div><span class="badge '+(v.checkout_at?"good":"goldish")+'">'+(v.checkout_at?"Cerrada":"En curso")+'</span></div><p class="sub">📍 '+esc(v.checkin_address)+'</p><button class="light mini" type="button" data-detail="'+esc(v.id)+'">'+(selected?"Ocultar ubicación":"Ver domicilio y mapa")+'</button>'+(selected?'<div class="stack" style="margin-top:13px"><b>Entrada</b>'+geoCard({lat:v.checkin_lat,lng:v.checkin_lng,accuracy:v.checkin_accuracy,address:v.checkin_address})+'<button class="light mini" type="button" data-photo="'+esc(v.checkin_photo_path)+'">Ver selfie de entrada</button>'+(v.checkout_at?'<b>Salida · '+date(v.checkout_at)+'</b>'+geoCard({lat:v.checkout_lat,lng:v.checkout_lng,accuracy:v.checkout_accuracy,address:v.checkout_address})+'<button class="light mini" type="button" data-photo="'+esc(v.checkout_photo_path)+'">Ver selfie de salida</button><span class="muted sub">Afluencia: '+esc(v.affluence)+' · Clientes: '+esc(v.customers)+'</span>':"")+'</div>':"")+'</div>';
 }).join("")+'</div>';
}

function shortDate(s){if(!s)return "";try{return new Date(s+"T12:00:00").toLocaleDateString("es-MX",{year:"numeric",month:"short",day:"numeric"})}catch(_){return s}}
const nfmt=n=>new Intl.NumberFormat("es-MX",{maximumFractionDigits:1}).format(Number(n)||0);
const money=n=>new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0}).format(Number(n)||0);
const formDay=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"America/Mexico_City"});
function agendaScreen(){
 const canCreate=["admin","ejecutivo","supervisor"].includes(state.profile?.role);
 const assigned=state.agenda.length?state.agenda.map(x=>'<div class="visit-row"><div class="hstack"><b>'+esc(bName(x.branch_id))+'</b><span class="badge">'+esc(x.status)+'</span></div><div class="muted sub">'+shortDate(x.visit_day)+(x.planned_time?' · '+esc(x.planned_time.slice(0,5)):'')+' · '+esc(x.type)+'</div><div class="hint">'+esc(x.notes||'')+'</div></div>').join(""):'<div class="muted sub">No hay ruta programada en Supabase para esta cuenta.</div>';
 let html='<div class="card stack"><h2>Agenda de visitas</h2><p class="muted sub">El rol del día se guarda en Supabase y solo se consulta según tu perfil.</p>'+assigned+'</div>';
 const people=state.teamProfiles.filter(p=>p.active!==false&&(!["supervisor"].includes(state.profile?.role)||p.supervisor_id===state.user?.id));
 if(canCreate&&people.length&&state.branches.length){
  html+='<div class="card stack" style="margin-top:14px"><h3>Programar visita</h3><form class="stack" id="agendaForm"><div class="fields"><label>Colaborador<select name="promoter_id" required>'+people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name||p.id)+'</option>').join("")+'</select></label><label>Sucursal<select name="branch_id" required>'+state.branches.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.store_code)+' · '+esc(b.name)+'</option>').join("")+'</select></label><label>Fecha<input name="visit_day" type="date" value="'+formDay()+'" required></label><label>Hora planeada<input name="planned_time" type="time"></label><label>Tipo<select name="type"><option value="promotor">Promotor</option><option value="supervisor">Supervisor</option><option value="garantia">Garantía</option><option value="capacitacion">Capacitación</option></select></label><label>Observación<input name="notes" maxlength="500"></label></div><button class="primary" type="submit">Guardar agenda</button></form></div>';
 }
 return html;
}
function salesScreen(){
 const rows=state.sales.slice().sort((a,b)=>String(a.period).localeCompare(String(b.period))*-1);
 let target=rows.reduce((a,s)=>a+Number(s.target_pieces||0),0),sold=rows.reduce((a,s)=>a+Number(s.sold_pieces||0),0);
 let html='<div class="grid"><div class="card"><div class="muted sub">Meta de piezas (registros visibles)</div><div class="stat">'+nfmt(target)+'</div></div><div class="card"><div class="muted sub">Avance de piezas</div><div class="stat">'+nfmt(sold)+'</div></div><div class="card"><div class="muted sub">Cumplimiento</div><div class="stat">'+(target?Math.round(sold/target*100):0)+'%</div></div></div><div class="card" style="margin-top:14px"><h2>Sell Out por sucursal</h2><p class="muted sub">Datos oficiales solo cuando están cargados en Supabase. Revisa el periodo y fecha de corte en cada registro.</p>';
 html+=rows.length?rows.map(s=>'<div class="visit-row"><div class="hstack"><b>'+esc(bName(s.branch_id))+'</b><span class="badge">'+shortDate(s.period)+'</span></div><div class="sub">'+nfmt(s.sold_pieces)+' / '+nfmt(s.target_pieces)+' pzas · '+(Number(s.target_pieces)>0?Math.round(Number(s.sold_pieces)/Number(s.target_pieces)*100)+'%':'Sin meta')+'</div><div class="hint">Corte: '+esc(s.cutoff_date||'sin fecha')+' · '+esc(s.source_label||'Origen no especificado')+(s.target_amount!=null?' · Objetivo '+money(s.target_amount):'')+'</div></div>').join(""):'<div class="muted sub">Todavía no se han cargado datos comerciales para las sucursales de tu perfil.</div>';
 html+='</div>';
 if(["admin","ejecutivo"].includes(state.profile?.role)&&state.branches.length){
 html+='<div class="card stack" style="margin-top:14px"><h3>Capturar objetivo y avance</h3><form id="salesForm" class="stack"><div class="fields"><label>Sucursal<select name="branch_id" required>'+state.branches.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.store_code)+' · '+esc(b.name)+'</option>').join("")+'</select></label><label>Periodo<input type="month" name="period_month" value="'+formDay().slice(0,7)+'" required></label><label>Meta piezas<input type="number" name="target_pieces" min="0" step="0.001" value="0" required></label><label>Avance piezas<input type="number" name="sold_pieces" min="0" step="0.001" value="0" required></label><label>Meta importe MXN<input type="number" name="target_amount" min="0" step="0.01"></label><label>Venta importe MXN<input type="number" name="sold_amount" min="0" step="0.01"></label><label>Fecha corte<input type="date" name="cutoff_date" value="'+formDay()+'"></label><label>Origen<input name="source_label" maxlength="100" value="Carga ejecutiva validada"></label></div><button type="submit" class="primary">Guardar avance</button></form></div>';
 }
 return html;
}
function warrantyScreen(){
 let html='<div class="card stack"><h2>Registro de garantías</h2><p class="muted sub">Captura folio y datos mínimos. Este módulo todavía no incluye las seis fotografías del expediente.</p><form id="warrantyForm" class="stack"><label>Folio de garantía<input name="folio" required minlength="2" maxlength="100" placeholder="Folio asignado"></label><label>Sucursal<select name="branch_id"><option value="">Sin sucursal comercial / visita a domicilio</option>'+state.branches.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.store_code)+' · '+esc(b.name)+'</option>').join("")+'</select></label><label>Colonia o referencia (sin datos sensibles)<input name="customer_area" maxlength="200" placeholder="Referencia general"></label><label>Observaciones<textarea name="observations" rows="3" maxlength="1200"></textarea></label><button class="primary" type="submit">Registrar folio</button></form></div>';
 html+='<div class="card" style="margin-top:14px"><h3>Folios accesibles</h3>'+(state.warranties.length?state.warranties.map(w=>'<div class="visit-row"><div class="hstack"><b>'+esc(w.folio)+'</b><span class="badge">'+esc(w.status)+'</span></div><div class="muted sub">'+date(w.created_at)+' · '+esc(bName(w.branch_id))+'</div><div class="hint">'+esc(w.customer_area||'')+'</div></div>').join(""):'<p class="muted sub">Sin garantías registradas.</p>')+'</div>';return html;
}
function teamScreen(){
 const role=state.profile?.role;if(!["admin","supervisor","ejecutivo","gerencia","direccion"].includes(role))return '<div class="card">Sin acceso.</div>';
 const total=state.teamVisits.length,closed=state.teamVisits.filter(v=>v.checkout_at).length;
 let html='<div class="grid"><div class="card"><div class="muted sub">Visitas visibles</div><div class="stat">'+total+'</div></div><div class="card"><div class="muted sub">Visitas cerradas</div><div class="stat">'+closed+'</div></div><div class="card"><div class="muted sub">Perfiles visibles</div><div class="stat">'+state.teamProfiles.length+'</div></div></div>';
 html+='<div class="card" style="margin-top:14px"><h2>Supervisión de cobertura</h2><p class="muted sub">Solo se presentan registros autorizados por las políticas de Supabase.</p>'+(state.teamVisits.length?state.teamVisits.map(v=>{let p=state.teamProfiles.find(p=>p.id===v.promoter_id);return '<div class="visit-row"><div class="hstack"><b>'+esc(p?.full_name||'Colaborador')+'</b><span class="badge '+(v.checkout_at?'good':'goldish')+'">'+(v.checkout_at?'Finalizada':'En curso')+'</span></div><div class="muted sub">'+esc(bName(v.branch_id))+' · '+date(v.checkin_at)+'</div><div class="hint">'+esc(v.checkin_address||'')+'</div></div>'}).join(""):'<p class="muted sub">Sin visitas del equipo.</p>')+'</div>';return html;
}
async function createAgenda(form){
 const payload={promoter_id:form.elements.promoter_id.value,branch_id:form.elements.branch_id.value,visit_day:form.elements.visit_day.value,planned_time:form.elements.planned_time.value||null,type:form.elements.type.value,notes:form.elements.notes.value.trim(),created_by:state.user.id};
 const {error}=await api.from("ccv2_schedule").insert(payload);if(error)throw error;await refresh();note("Visita programada en Supabase.");
}
async function saveSales(form){
 const fld=form.elements;const period=fld.period_month.value+"-01";
 const payload={branch_id:fld.branch_id.value,period,target_pieces:Number(fld.target_pieces.value),sold_pieces:Number(fld.sold_pieces.value),
  target_amount:fld.target_amount.value?Number(fld.target_amount.value):null,sold_amount:fld.sold_amount.value?Number(fld.sold_amount.value):null,cutoff_date:fld.cutoff_date.value||null,source_label:fld.source_label.value.trim()||"Carga ejecutiva",updated_by:state.user.id,updated_at:new Date().toISOString()};
 const {error}=await api.from("ccv2_sales").upsert(payload,{onConflict:"branch_id,period"});if(error)throw error;await refresh();note("Objetivo y avance guardados.");
}
async function createWarranty(form){
 const payload={folio:form.elements.folio.value.trim(),branch_id:form.elements.branch_id.value||null,reporter_id:state.user.id,customer_area:form.elements.customer_area.value.trim()||null,observations:form.elements.observations.value.trim()||null};
 const {error}=await api.from("ccv2_warranties").insert(payload);if(error)throw error;await refresh();note("Folio registrado en Supabase.");
}
function profile(){
 return '<div class="card stack"><h2>'+esc(state.profile?.full_name||"Usuario")+'</h2><span class="badge">'+esc(roleName(state.profile?.role))+'</span><div class="line"></div><div class="sub muted">Correo</div><b>'+esc(state.user?.email)+'</b><div class="sub muted">Proyecto</div><b>ColchoCheck V2 · Independiente</b><div class="sub muted">Alcance actual</div><p>Check-in, check-out, GPS, domicilio aproximado, mapa y fotografías privadas. La configuración avanzada de equipos y objetivos llegará en las siguientes etapas.</p><button class="light full" type="button" data-action="logout">Cerrar sesión</button></div>';
}
function render(){
 if(!state.user)return renderAuth();
 document.body.classList.remove('auth-view');document.querySelector('main')?.classList.remove('auth-shell');
 const hi=document.getElementById('cc2-header-icon');if(hi&&!hi.src.startsWith('data:image/'))hi.src=ICON;
 const [title,subtitle]=pageTitle();
 root.innerHTML='<div class="top"><div><div class="eyebrow">'+esc(roleName(state.profile?.role))+'</div><h1 class="heading">'+title+'</h1><p>'+subtitle+'</p></div><button class="light mini" type="button" data-action="reload">Actualizar</button></div>'+navigation()+(state.warnings.length?'<div class="notice error" style="margin-bottom:14px">Algunos módulos no respondieron: '+esc(state.warnings.join(" · "))+'</div>':"")+(state.tab==="inicio"?home():state.tab==="visitas"?visitForm():state.tab==="historial"?history():state.tab==="agenda"?agendaScreen():state.tab==="ventas"?salesScreen():state.tab==="garantias"?warrantyScreen():state.tab==="equipo"?teamScreen():profile());
}
async function refresh(){
 const u=state.user;if(!u)return;
 const [pr,br,vi]=await Promise.all([
  api.from("ccv2_profiles").select("id,full_name,role,active").eq("id",u.id).maybeSingle(),
  api.from("ccv2_branches").select("id,store_code,name,city,address,is_demo,latitude,longitude,geofence_enabled,geo_reference,supervisor_name,commercial_zone").order("name"),
  api.from("ccv2_visits").select("*").eq("promoter_id",u.id).order("checkin_at",{ascending:false}).limit(50)
 ]);
 for(const result of [pr,br,vi])if(result.error)throw result.error;
 state.profile=pr.data;state.branches=br.data||[];state.visits=vi.data||[];
 const [sa,ag,wa,te,allVisits]=await Promise.all([
 api.from("ccv2_sales").select("branch_id,period,target_pieces,sold_pieces,target_amount,sold_amount,cutoff_date,source_label").order("period",{ascending:false}).limit(400),
 api.from("ccv2_schedule").select("id,promoter_id,branch_id,visit_day,planned_time,type,status,notes").order("visit_day",{ascending:false}).limit(250),
 api.from("ccv2_warranties").select("id,folio,branch_id,reporter_id,customer_area,status,created_at").order("created_at",{ascending:false}).limit(150),
 api.from("ccv2_profiles").select("id,full_name,role,active,supervisor_id").limit(300),
 api.from("ccv2_visits").select("promoter_id,branch_id,checkin_at,checkout_at,checkin_address").order("checkin_at",{ascending:false}).limit(150)
 ]);
 const optional=[["metas",sa],["agenda",ag],["garantías",wa],["equipo",te],["visitas de equipo",allVisits]];
 state.warnings=optional.filter(x=>x[1].error).map(x=>x[0]+": "+x[1].error.message);
 state.sales=sa.data||[];state.agenda=ag.data||[];state.warranties=wa.data||[];
 state.teamProfiles=te.data||[];state.teamVisits=allVisits.data||[];

 if(!state.profile)throw Error("No se encontró tu perfil. Cierra sesión y contacta al administrador.");
 if(!state.profile.active)throw Error("Tu cuenta está desactivada. Contacta al administrador.");
 if(!state.branches.some(x=>x.id===state.selected)){state.selected=state.branches.find(x=>x.is_demo)?.id||state.branches[0]?.id||""}
 render();
}
async function login(form){
 const email=form.elements.email.value.trim(),password=form.elements.password.value;
 if(state.authMode==="signup"){
  const full_name=form.elements.name.value.trim();if(!full_name)throw Error("Ingresa tu nombre.");
  const {data,error}=await api.auth.signUp({email,password,options:{data:{full_name}}});
  if(error)throw error;
  if(data.session&&data.user){state.user=data.user;await refresh();note("Cuenta creada. Ya puedes probar la sucursal de demostración.");}
  else{state.authMode="login";render();note("Solicitud recibida. Revisa tu correo y confirma tu cuenta antes de iniciar sesión.")}
  return;
 }
 const {data,error}=await api.auth.signInWithPassword({email,password});
 if(error)throw error;state.user=data.user;state.geo=null;state.photo=null;await refresh();clearNote();
}
async function logout(){
 const {error}=await api.auth.signOut();if(error)throw error;state.user=null;state.profile=null;state.visits=[];state.branches=[];state.geo=null;state.photo=null;state.tab="inicio";clearNote();render();
}
async function addressFor(lat,lng){
 const key=lat.toFixed(4)+","+lng.toFixed(4);if(cache.has(key))return cache.get(key);
 const delta=Date.now()-lastLookup;if(delta<1500)await new Promise(r=>setTimeout(r,1500-delta));
 lastLookup=Date.now();
 const controller=new AbortController();const t=setTimeout(()=>controller.abort(),8500);
 try{
  const url="https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=es&lat="+encodeURIComponent(lat.toFixed(7))+"&lon="+encodeURIComponent(lng.toFixed(7));
  const resp=await fetch(url,{signal:controller.signal,headers:{"Accept":"application/json"}});
  if(!resp.ok)throw Error("Servicio de domicilio temporalmente indisponible");
  const data=await resp.json();
  const address=data.display_name?.trim()||"Domicilio aproximado no disponible";
  cache.set(key,address);return address;
 }catch(_){return "Domicilio aproximado no disponible. Revisa el mapa."}finally{clearTimeout(t)}
}
async function getLocation(){
 if(!navigator.geolocation)throw Error("Este navegador no permite usar GPS.");
 note("Solicitando permiso GPS y localizando tu domicilio...");
 const p=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:25000,maximumAge:0}));
 const accuracy=Number(p.coords.accuracy);
 if(!Number.isFinite(accuracy)||accuracy>300)throw Error("Precisión GPS insuficiente (±"+Math.round(accuracy)+" m). Activa ubicación precisa y vuelve a intentarlo.");
 const lat=p.coords.latitude,lng=p.coords.longitude;
 if(!Number.isFinite(lat)||!Number.isFinite(lng))throw Error("Coordenadas GPS inválidas.");
 state.geo={lat,lng,accuracy,address:"Consultando domicilio aproximado…"};
 render();state.geo.address=await addressFor(lat,lng);
 render();clearNote();
}
async function compressPhoto(file,geo){
 if(!file||!file.type.startsWith("image/"))throw Error("Selecciona una fotografía válida.");
 if(file.size>15*1024*1024)throw Error("La imagen es demasiado grande.");
 const src=window.URL.createObjectURL(file);const img=new Image();
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("No fue posible abrir la imagen"));img.src=src});
  const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const c=canvas.getContext("2d");c.drawImage(img,0,0,w,h);
  const height=Math.max(82,Math.round(h*.14)),font=Math.max(13,Math.round(w*.025));
  c.fillStyle="rgba(12,22,31,.87)";c.fillRect(0,h-height,w,height);c.fillStyle="white";c.font="600 "+font+"px system-ui";
  c.fillText("COLCHOCHECK V2  ·  "+new Date().toLocaleString("es-MX"),12,h-height+font+8,w-22);
  c.font=Math.round(font*.81)+"px system-ui";c.fillText("GPS "+geo.lat.toFixed(5)+", "+geo.lng.toFixed(5)+"  ±"+Math.round(geo.accuracy)+"m",12,h-height+font*2+10,w-22);
  c.fillText("DOMICILIO APROX: "+geo.address,12,h-9,w-22);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("No fue posible preparar la selfie")),"image/jpeg",.79));
  if(blob.size>5*1024*1024)throw Error("La fotografía supera el límite del almacenamiento.");
  return blob;
 }finally{window.URL.revokeObjectURL(src)}
}
async function upload(visitId,side){
 if(!state.geo||!state.photo)throw Error("Necesitas GPS y fotografía antes de continuar.");
 const path=state.user.id+"/"+visitId+"/"+side+".jpg";
 const blob=await compressPhoto(state.photo,state.geo);
 const {error}=await api.storage.from("ccv2-evidence").upload(path,blob,{contentType:"image/jpeg",upsert:false});
 if(error&&!(side==="salida"&&(/already exists|resource already exists|duplicate/i.test(error.message)||String(error.statusCode)==="409")))throw error;
 return path;
}
async function checkin(){
 if(!state.selected)throw Error("Selecciona una sucursal.");
 if(!state.geo||!state.photo)throw Error("Captura tu GPS y selfie.");
 note("Guardando selfie y entrada segura...");
 const id=crypto.randomUUID(),path=await upload(id,"entrada");
 const g=state.geo;
 const {error}=await api.from("ccv2_visits").insert({id,promoter_id:state.user.id,branch_id:state.selected,checkin_lat:g.lat,checkin_lng:g.lng,checkin_accuracy:g.accuracy,checkin_address:g.address,checkin_photo_path:path});
 if(error)throw error;state.geo=null;state.photo=null;state.tab="visitas";await refresh();note("Entrada registrada con fotografía, ubicación y domicilio.");
}
async function checkout(form){
 const v=current();if(!v)throw Error("No tienes una visita activa.");
 if(!state.geo||!state.photo)throw Error("Captura una nueva ubicación y una selfie de salida.");
 const customers=Number(form.elements.customers.value);
 if(!Number.isInteger(customers)||customers<0||customers>9999)throw Error("Número de clientes inválido.");
 note("Guardando selfie y cierre de visita...");
 const path=await upload(v.id,"salida"),g=state.geo;
 const fields=["america_sales_note","competition_sales_note","america_budget_note","observations"],values={};
 fields.forEach(k=>{values[k]=form.elements[k].value.trim().slice(0,140)});
 const {data,error}=await api.from("ccv2_visits").update({
  checkout_at:new Date().toISOString(),checkout_lat:g.lat,checkout_lng:g.lng,checkout_accuracy:g.accuracy,
  checkout_address:g.address,checkout_photo_path:path,affluence:form.elements.affluence.value,customers,...values
 }).eq("id",v.id).is("checkout_at",null).select("id").maybeSingle();
 if(error)throw error;if(!data)throw Error("La visita no se pudo cerrar; actualiza la pantalla para revisar su estado.");
 state.geo=null;state.photo=null;state.tab="historial";await refresh();note("Salida registrada. Visita cerrada correctamente.");
}
root.addEventListener("submit",e=>{
 if(!["authForm","checkoutForm","agendaForm","salesForm","warrantyForm"].includes(e.target.id))return;
 e.preventDefault();const form=e.target;
 task(()=>form.id==="authForm"?login(form):form.id==="checkoutForm"?checkout(form):form.id==="agendaForm"?createAgenda(form):form.id==="salesForm"?saveSales(form):createWarranty(form));
});
root.addEventListener("change",e=>{
 if(e.target.id==="branch"){state.selected=e.target.value;return}
 if(e.target.id==="photo"){const file=e.target.files?.[0]||null;if(file&&!file.type.startsWith("image/")){note("Selecciona una imagen.",true);return}state.photo=file;render()}
});
root.addEventListener("click",e=>{
 const tab=e.target.closest("[data-tab]");if(tab){state.tab=tab.dataset.tab;state.geo=null;state.photo=null;clearNote();render();return}
 const detail=e.target.closest("[data-detail]");if(detail){state.detail=state.detail===detail.dataset.detail?null:detail.dataset.detail;render();return}
 const photo=e.target.closest("[data-photo]");if(photo){const path=photo.dataset.photo;task(async()=>{
  const {data,error}=await api.storage.from("ccv2-evidence").createSignedUrl(path,90);if(error)throw error;
  flash.className="notice success";flash.innerHTML='Fotografía privada lista: <a target="_blank" rel="noopener noreferrer" href="'+esc(data.signedUrl)+'">abrir evidencia (válida 90 segundos)</a>.';
 });return}
 const action=e.target.closest("[data-action]")?.dataset.action;
 if(action==="toggle-auth"){state.authMode=state.authMode==="login"?"signup":"login";clearNote();render();return}
 if(action==="gps")return task(getLocation);
 if(action==="checkin")return task(checkin);
 if(action==="logout")return task(logout);
 if(action==="reload")return task(async()=>{await refresh();note("Datos actualizados.")});
});
(async()=>{
 try{const {data,error}=await api.auth.getUser();if(error&&!/session missing/i.test(error.message||""))throw error;
  if(data?.user){state.user=data.user;await refresh()}else render();
 }catch(e){state.user=null;renderAuth();note("No pudimos abrir la sesión: "+errorOf(e),true)}
})();
}
clientApp(createClient,URL,PUBLISHABLE_KEY,ICON);
