'use strict';
/* PISTONIA · TPS Taller Mecánico · RF-01..RF-10, RNF-01..05 · datos en localStorage */
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],K='pistonia.v3';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bs=n=>'Bs '+(+n||0).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
const p2=n=>String(n).padStart(2,'0'),ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,hm=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const now=()=>ymd(new Date())+' '+hm(),uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const S={by:'Sistema',at:'2026-01-01 08:00'};
const seed=()=>({
 users:[{u:'admin',p:'admin123',rol:'Administrador',n:'Administrador del taller'},{u:'carlos',p:'mec123',rol:'Mecánico',n:'Carlos Mamani',esp:'Motor'},{u:'luis',p:'mec123',rol:'Mecánico',n:'Luis Quispe',esp:'Frenos y suspensión'},{u:'maria',p:'cli123',rol:'Cliente',n:'María Fernández Rojas',cid:'c1'}],
 clientes:[{id:'c1',ci:'4528731-LP',nombre:'María Fernández Rojas',tel:'71234567',email:'maria@mail.com',...S}],
 vehiculos:[{id:'v1',cid:'c1',placa:'2845-KLM',marca:'Toyota',modelo:'Corolla',anio:2015,km:84300,...S}],
 provs:[{id:'p1',nom:'Autopartes Andina',tel:'22411122',ciudad:'La Paz',...S},{id:'p2',nom:'Repuestos El Alto',tel:'28233344',ciudad:'El Alto',...S}],
 repuestos:[{id:'r1',cod:'FR-001',nom:'Pastillas de freno',precio:180,pid:'p1',...S},{id:'r2',cod:'AC-010',nom:'Aceite 10W-40 (litro)',precio:55,pid:'p2',...S},{id:'r3',cod:'FL-020',nom:'Filtro de aceite',precio:45,pid:'p1',...S}],
 reservas:[],diags:[],pres:[],mants:[],
 hist:[{id:'h1',vid:'v1',fecha:'2026-03-10',km:61000,costo:420,desc:'Cambio de pastillas de freno',by:'Carlos Mamani',at:'2026-03-10 11:00'}]});
let db=JSON.parse(localStorage.getItem(K)||'null')||seed(),me=JSON.parse(sessionStorage.getItem('me')||'null'),cur='dash';
const bk='pistonia.bk.'+ymd(new Date());if(!localStorage.getItem(bk))localStorage.setItem(bk,JSON.stringify(db)); // RNF-03 respaldo diario automático
const save=()=>localStorage.setItem(K,JSON.stringify(db)),by=(c,id)=>db[c].find(x=>x.id==id)||{},stamp=()=>({by:me.n,at:now()});
const mecs=all=>db.users.filter(u=>u.rol=='Mecánico'&&(all||u.activo!==false)),mn=u=>db.users.find(x=>x.u==u)?.n||'—',tr=x=>x.by?`<small>${esc(x.by)} · ${x.at}</small>`:'—'; // RNF-05
/* Datos nuevos: kilometrajes, pedidos a proveedor y stock (no borra lo que ya había) */
db.kms=db.kms||[];db.peds=db.peds||[];
db.repuestos.forEach(r=>{if(r.stock==null)r.stock=({r1:4,r2:10,r3:2})[r.id]||0});save();
/* Correcciones 6-12: avisos al usuario y registro de servicios para reportes */
db.avisos=db.avisos||[];
if(!db.regs){db.regs=[];
 db.reservas.forEach(r=>{const q=db.pres.find(x=>x.rid==r.id);if(!q||r.estado=='Presupuestada')return;const rej=r.estado=='Rechazada',d=db.diags.find(x=>x.rid==r.id);
  db.regs.push({id:'g'+r.id,rid:r.id,vid:r.vid,mec:r.mec,tipo:rej?'No aprobado':'Aprobado',total:rej?50:q.total,desc:d.falla,fecha:r.at.slice(0,10),by:r.by,at:r.at})});
 db.hist.filter(h=>!h.rid).forEach(h=>db.regs.push({id:'g'+h.id,vid:h.vid,tipo:'Anterior',total:h.costo,desc:h.desc,fecha:h.fecha,by:h.by,at:h.at}));
 db.reservas.forEach(r=>{if(r.estado=='Finalizada')r.entrega={by:r.by,at:r.at}});save()}
const aviso=(para,msg)=>db.avisos.push({id:uid('n'),para,msg,at:now(),leido:false});
const put=(col,id,d,p)=>{const o=id?by(col,id):null;o?Object.assign(o,d,stamp()):db[col].push({id:uid(p),...d,...stamp()});save()};
const toast=(m,ok)=>{const t=$('#toast');t.textContent=m;t.className='on '+(ok?'ok':'ko');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',3600)};
const LOGO='<svg viewBox="0 0 40 40" width="34" height="34"><circle cx="20" cy="20" r="18" fill="#e9f23d" stroke="#1b1a17" stroke-width="2.5"/><path d="M12 28V12h8a5 5 0 010 10h-8" fill="none" stroke="#1b1a17" stroke-width="3.5" stroke-linecap="round"/></svg>';

/* ---------- Validaciones ---------- */
const L_=`A-Za-zÁÉÍÓÚÜÑáéíóúüñ`,SL=[8,14].flatMap(b=>[...Array(7).keys()].map(i=>`${p2(b+(i>>1))}:${i%2?'30':'00'}`)),np=v=>v.toUpperCase().replace(/^(\d{4})-?([A-Z]{3})$/,'$1-$2');
const V={
 req:v=>v?'':'Campo obligatorio',
 nom:v=>!v?'Campo obligatorio':new RegExp(`^[${L_}'.]+( [${L_}'.]+)+$`).test(v)&&v.length<=60?'':'Nombre y apellido, solo letras (máx. 60)',
 ci:v=>!v?'Campo obligatorio':/^\d{6,8}(-[0-9A-Za-z]{1,2})?$/.test(v)?'':'CI inválido (ej. 4528731 o 4528731-LP)',
 tel:v=>!v?'Campo obligatorio':/^[67]\d{7}$/.test(v)?'':'Celular: 8 dígitos que empiecen con 6 o 7',
 mail:v=>!v||/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)?'':'Correo inválido',
 placa:v=>!v?'Campo obligatorio':/^\d{4}-?[A-Za-z]{3}$/.test(v)?'':'Formato de placa: 1234-ABC',
 txt:(n=5,m=200)=>v=>v.length<n?`Mínimo ${n} caracteres`:v.length>m?`Máximo ${m} caracteres`:'',
 num:(a,b)=>v=>v===''?'Campo obligatorio':!/^\d+$/.test(v)?'Solo números enteros':+v<a||+v>b?`Debe estar entre ${a} y ${b}`:'',
 money:max=>v=>!/^\d{1,6}(\.\d{1,2})?$/.test(v)?'Monto inválido (ej. 150 o 150.50)':+v>max?`Máximo ${max}`:'',
 fecha:v=>{if(!v)return'Seleccione una fecha';const d=new Date(v+'T00:00'),t=new Date(ymd(new Date())+'T00:00');return isNaN(d)?'Fecha inválida':d<t?'La fecha no puede ser pasada':(d-t)/864e5>90?'Máximo 90 días de anticipación':d.getDay()==0?'El taller no atiende los domingos':''}};
const mins=h=>+h.slice(0,2)*60+ +h.slice(3),fin=h=>p2(Math.floor((mins(h)+60)/60))+':'+p2((mins(h)+60)%60); // cada diagnóstico dura 1 hora
const busy=(a,ex)=>db.reservas.some(r=>r.id!=ex&&!['Cancelada','Rechazada'].includes(r.estado)&&r.fecha==a.fecha&&Math.abs(mins(r.hora)-mins(a.hora))<60&&((a.mec&&r.mec==a.mec)||(a.vid&&r.vid==a.vid))); // el mecánico (o vehículo) queda ocupado 1 h desde el inicio

/* ---------- UI helpers ---------- */
function modal(html,cls=''){const d=document.createElement('dialog');d.className=cls;d.innerHTML=html;document.body.append(d);d.addEventListener('close',()=>d.remove());d.onclick=e=>{if(e.target.dataset.x!=null)d.close()};d.showModal();return d}
function form(title,fields,vals,ok,after,host,lbl){
 const html=`${host?'':`<h3>${title}</h3>`}<form novalidate>${fields.map(f=>f.t=='reps'?'<div class="rp"></div>':`<label class="f ${f.w||''}"><span>${f.l}</span>${f.opts?`<select name="${f.n}">${f.opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`:f.t=='textarea'?`<textarea name="${f.n}" rows="3" ${f.a||''}></textarea>`:`<input name="${f.n}" type="${f.t||'text'}" ${f.a||''}>`}<em></em></label>`).join('')}<div class="act"><button type="button" class="b2" data-x>Cancelar</button><button class="b">${lbl||'Guardar'}</button></div></form>`,m=host||modal(html);if(host){host.innerHTML=html;host.onclick=e=>{if(e.target.dataset.x!=null)go(cur)};host.close=()=>{}}
 const fm=$('form',m),all=()=>Object.fromEntries(new FormData(fm));
 fields.forEach(f=>{const el=fm.elements[f.n];if(el)el.value=vals?.[f.n]??''});
 const chk=f=>{const el=fm.elements[f.n];if(!el)return'';const e=f.v?f.v(el.value.trim(),all()):'',l=el.closest('label');l.classList.toggle('err',!!e);$('em',l).textContent=e;return e};
 fm.addEventListener('input',e=>{const f=fields.find(x=>x.n==e.target.name);if(!f)return;chk(f);fields.filter(x=>x.dep&&x.n!=f.n&&fm.elements[x.n].value).forEach(chk)});
 fm.onsubmit=e=>{e.preventDefault();if(fields.map(chk).some(Boolean)){$('.err input,.err select,.err textarea',fm)?.focus();return toast('Corrija los campos marcados',0)}const d=all();for(const k in d)d[k]=d[k].trim();if(ok(d)!==false)m.close()};
 after?.(fm);return m}
const main=(h,fn)=>{const m=$('#main');m.innerHTML=h;m.onclick=fn||null;scrollTo(0,0)};
const tbl=(h,r)=>r.length?`<div class="tw"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="empty">Sin registros todavía.</p>';
const chip=e=>`<span class="chip s-${e.replace(/ /g,'')}">${e}</span>`;

/* ---------- RF-01 Clientes y vehículos ---------- */
const fCli=(id,ciIni)=>{const c=id?by('clientes',id):{ci:ciIni||''};form(id?'Editar cliente':'Nuevo cliente',[
 {n:'ci',l:'CI',a:'maxlength=11',v:v=>V.ci(v)||(db.clientes.some(x=>x.id!=id&&x.ci.toUpperCase()==v.toUpperCase())?'Ya existe un cliente con ese CI':'')},
 {n:'nombre',l:'Nombre completo',a:'maxlength=60',v:V.nom},
 {n:'tel',l:'Celular',a:'maxlength=8 inputmode=numeric',v:V.tel},
 {n:'email',l:'Correo (opcional)',t:'email',a:'maxlength=60',v:V.mail}],c,d=>{d.ci=d.ci.toUpperCase();put('clientes',id,d,'c');ciQ=d.ci;toast('Cliente guardado',1);go('cli')})};
const fVeh=(cid,id)=>{const x=id?by('vehiculos',id):{};cid=cid||x.cid;form(`${id?'Editar':'Nuevo'} vehículo · ${esc(by('clientes',cid).nombre)}`,[
 {n:'placa',l:'Placa',a:'maxlength=8',v:v=>V.placa(v)||(db.vehiculos.some(y=>y.id!=id&&y.placa==np(v))?'Esa placa ya está registrada':'')},
 {n:'anio',l:'Año',a:'maxlength=4 inputmode=numeric',v:V.num(1980,new Date().getFullYear()+1)},
 {n:'marca',l:'Marca',a:'maxlength=30',v:V.txt(2,30)},{n:'modelo',l:'Modelo',a:'maxlength=30',v:V.txt(1,30)},
 {n:'km',l:'Kilometraje',w:'w2',a:'maxlength=6 inputmode=numeric',v:V.num(0,999999)}],x,d=>{d.placa=np(d.placa);d.anio=+d.anio;d.km=+d.km;put('vehiculos',id,{...d,cid},'v');toast('Vehículo guardado',1);go(cur)})};

/* ---------- P1 Gestión de reservas (RF-02/03) ---------- */
const ROL=()=>`<span class="rol">Rol: ${me.rol}</span>`,lastH=id=>db.hist.filter(x=>x.vid==id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
const TL=v=>{const l=v.split('\n').map(s=>s.trim()).filter(Boolean);return!l.length?'Ingrese al menos un trabajo':l.length>10?'Máximo 10 trabajos':l.some(s=>s.length<3||s.length>80)?'Cada trabajo debe tener entre 3 y 80 caracteres':''};
const od=r=>'OD-'+String(db.reservas.indexOf(r)+1).padStart(4,'0'); // orden de diagnóstico
const libres=(f,h,ex)=>mecs().filter(u=>!busy({fecha:f,hora:h,mec:u.u},ex));
const fRes=()=>{const t=ymd(new Date());form('',[
 {n:'cid',l:'Cliente',opts:[['','Seleccionar cliente'],...db.clientes.map(c=>[c.id,c.nombre])],v:V.req},
 {n:'ci',l:'CI',a:'readonly placeholder="Se completa solo"'},
 {n:'vid',l:'Vehículo',opts:[['','Seleccionar vehículo']],v:V.req},
 {n:'placa',l:'Placa',a:'readonly placeholder="Se completa solo"'},
 {n:'fecha',l:'Fecha',t:'date',a:`min=${t}`,v:V.fecha},
 {n:'hora',l:'Hora',opts:[['','Seleccionar hora'],...SL.map(s=>[s,s])],dep:1,v:(v,a)=>!v?'Seleccione una hora':a.fecha==t&&v<=hm()?'Esa hora ya pasó':busy({fecha:a.fecha,hora:v,vid:a.vid})?'Ese vehículo ya tiene una cita en ese horario':''},
 {n:'motivo',l:'Motivo de consulta',w:'w2',t:'textarea',a:'maxlength=200',v:V.txt(5,200)}],{},d=>{const{cid,ci,placa,...x}=d;put('reservas',null,{...x,mec:'',estado:'Solicitada'},'r');toast('Orden de diagnóstico creada. Falta asignar mecánico',1);go('res')},fm=>{
 const E=n=>fm.elements[n],av=$('#av'),
 sync=()=>{const c=by('clientes',E('cid').value),vs=db.vehiculos.filter(v=>v.cid==c.id);E('ci').value=c.ci||'';E('placa').value='';E('vid').innerHTML=`<option value="">${vs.length||!c.id?'Seleccionar vehículo':'Cliente sin vehículos'}</option>`+vs.map(v=>`<option value="${v.id}">${esc(v.marca+' '+v.modelo)}</option>`).join('')},
 pa=()=>{const f=E('fecha').value;if(V.fecha(f))return av.innerHTML='<h3>Disponibilidad</h3><p>Seleccione una fecha válida para ver los horarios.</p>';
  const F=SL.filter(h=>!(f==t&&h<=hm())&&!busy({fecha:f,hora:h,vid:E('vid').value}));
  av.innerHTML=F.length?`<h3>Horarios (cada diagnóstico dura 1 hora)</h3><p>El número indica los mecánicos libres. Con 0, la orden quedará en espera.</p><div class="slots">${F.map(h=>`<button type="button" class="chip" data-h="${h}" title="${h} a ${fin(h)}">${h} · ${libres(f,h).length}</button>`).join('')}</div>`:'<div class="okb no"><b>✖ Sin horarios para este vehículo</b><br>Pruebe otra fecha.</div>'};
 E('cid').addEventListener('change',()=>{sync();pa()});E('vid').addEventListener('change',()=>{E('placa').value=by('vehiculos',E('vid').value).placa||'';pa()});fm.addEventListener('input',pa);
 av.onclick=e=>{const h=e.target.dataset.h;if(h){E('hora').value=h;E('hora').dispatchEvent(new Event('input',{bubbles:true}))}};sync();pa()},$('#rf'),'Guardar reserva')};

/* Asignación de mecánico (administrador) */
let selOD='';
const asignar=(rid,u)=>{const r=by('reservas',rid),m=db.users.find(x=>x.u==u);if(!['Solicitada','En espera'].includes(r.estado))return;
 if(busy({fecha:r.fecha,hora:r.hora,mec:u},r.id)){r.estado='En espera';r.mec='';r.mecPref=u;Object.assign(r,stamp());save();toast(`${m.n} no está disponible: la orden queda en espera`,0)}
 else{r.mec=u;delete r.mecPref;r.estado='Confirmada';Object.assign(r,stamp());aviso(u,`Se le asignó la orden ${od(r)} (${by('vehiculos',r.vid).placa}) para el ${r.fecha} a las ${r.hora}`);selOD='';save();toast('Mecánico asignado y notificado: '+m.n,1)}
 go('asg')};
const vAsg=()=>{const P=db.reservas.filter(r=>['Solicitada','En espera'].includes(r.estado));if(!P.some(r=>r.id==selOD))selOD='';
 const r=selOD&&by('reservas',selOD),v=r&&by('vehiculos',r.vid);
 main(`<h1 class="ph">Asignar mecánico ${ROL()}</h1><section class="card"><label class="f"><span>Orden de diagnóstico</span><select id="so"><option value="">Seleccione una orden</option>${P.map(x=>`<option value="${x.id}" ${x.id==selOD?'selected':''}>${od(x)} · ${by('vehiculos',x.vid).placa} · ${x.fecha} ${x.hora} · ${x.estado}</option>`).join('')}</select></label>${P.length?'':'<p class="empty">No hay órdenes pendientes de asignar.</p>'}</section>`+
 (r?`<div class="bar"><b>${od(r)}</b> | ${esc(v.marca+' '+v.modelo)} – ${esc(v.placa)} | Cita: ${r.fecha} ${r.hora}–${fin(r.hora)}<br>Motivo: ${esc(r.motivo)}${r.mecPref?`<br>En espera de: <b>${esc(mn(r.mecPref))}</b>`:''}</div>`+tbl(['Mecánico','Especialidad','Disponibilidad a esa hora','Otras citas ese día',''],mecs().map(u=>{const oc=busy({fecha:r.fecha,hora:r.hora,mec:u.u},r.id),B=db.reservas.filter(x=>x.id!=r.id&&x.mec==u.u&&x.fecha==r.fecha&&!['Cancelada','Rechazada'].includes(x.estado)).map(x=>x.hora+'–'+fin(x.hora)).sort().join(', ');
  return[`<b>${esc(u.n)}</b>`,esc(u.esp),`<span class="chip ${oc?'s-Cancelada':'s-Aprobada'}">${oc?'Ocupado':'Disponible'}</span>`,B||'—',`<button class="${oc?'b2':'b'}" data-as="${u.u}">${oc?'Dejar en espera':'Asignar'}</button>`]})):''),
 e=>{const u=e.target.dataset.as;if(u)asignar(selOD,u)});
 $('#so').onchange=e=>{selOD=e.target.value;vAsg()}};

/* Notificaciones */
const miId=()=>me.rol=='Administrador'?'admin':me.rol=='Cliente'?'c:'+me.cid:me.u;
const notis=()=>{const L=db.avisos.filter(a=>a.para==miId()&&!a.leido);if(!L.length)return;
 $('#main').insertAdjacentHTML('afterbegin',`<section class="card" id="nt"><h2>🔔 Notificaciones (${L.length})</h2><ul class="tl">${[...L].reverse().map(a=>`<li>${esc(a.msg)}<br><small>${a.at}</small></li>`).join('')}</ul><br><button class="b2" id="lei">Marcar como leídas</button></section>`);
 $('#lei').onclick=e=>{e.stopPropagation();L.forEach(a=>a.leido=true);save();$('#nt').remove()}};

const BASE=50; // costo base del diagnóstico (Bs)
const obsTxt=r=>(r.obs||[]).length?`<br><small class="err-t">Cliente no conforme: ${esc(r.obs[r.obs.length-1].t)}</small>`:'';
const penTxt=r=>(r.pendientes||[]).length?`<br><small class="err-t">Pendiente: ${r.pendientes.map(esc).join(', ')}</small>`:'';
const resTbl=list=>tbl(['Orden / Fecha','Vehículo / Cliente','Motivo','Mecánico','Estado','Último movimiento','Acciones'],[...list].sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora)).map(r=>{const v=by('vehiculos',r.vid),E=r.estado,adm=me.rol=='Administrador',cl=me.rol=='Cliente',mc=me.rol=='Mecánico',A=(a,t,c='b2')=>`<button class="${c}" data-a="${a}" data-id="${r.id}">${t}</button>`;
 const act=[adm&&['Solicitada','En espera'].includes(E)&&A('asig','Asignar mecánico','b'),adm&&['Solicitada','En espera','Confirmada'].includes(E)&&A('can','Cancelar'),mc&&E=='Confirmada'&&A('dx','Diagnosticar','b'),adm&&E=='Diagnosticada'&&A('pre','Elaborar presupuesto','b'),cl&&E=='Presupuestada'&&A('apr','Aprobar presupuesto','b')+' '+A('rej','Rechazar'),adm&&E=='Aprobada'&&A('ent','Autorizar y habilitar orden','b'),mc&&['En ejecución','Observada'].includes(E)&&A('mt','Informe final','b'),adm&&E=='Trabajo terminado'&&A('conf','Pedir conformidad','b'),cl&&E=='Por conformidad'&&A('ok','Estoy conforme','b')+' '+A('nok','No estoy conforme'),adm&&E=='Finalizada'&&!r.entrega&&A('dev','Entregar auto e informe','b'),
  (adm&&['Presupuestada','Aprobada','En ejecución','Observada','Trabajo terminado','Por conformidad','Rechazada','Finalizada'].includes(E)||cl&&(['Presupuestada','Aprobada','En ejecución','Observada','Por conformidad','Rechazada'].includes(E)||E=='Finalizada'&&r.entrega))&&A('doc',E=='Finalizada'?'Ver informe':cl?'Ver detalle':'Documento')].filter(Boolean).join(' ');
 return[`<b>${od(r)}</b><br>${r.fecha}<br>${r.hora}–${fin(r.hora)}`,`<b>${esc(v.placa)}</b><br><small>${esc(by('clientes',v.cid).nombre)}</small>`,esc(r.motivo)+penTxt(r)+(cl?'':obsTxt(r)),r.mec?esc(mn(r.mec)):'Sin asignar',chip(E)+(r.entrega?'<br><small>Auto entregado</small>':''),tr(r),act||'—']}));
const resAct=e=>{const b=e.target.closest('[data-a]');if(!b)return;const r=by('reservas',b.dataset.id),a=b.dataset.a,rol=me.rol,
 P={Administrador:['asig','can','pre','ent','conf','dev','doc'],Mecánico:['dx','mt'],Cliente:['apr','rej','ok','nok','doc']};
 if(!P[rol].includes(a))return toast('Acción no permitida para su rol',0);
 if(rol=='Mecánico'&&r.mec!=me.u)return toast('Esta reserva está asignada a otro mecánico',0);
 if(rol=='Cliente'&&by('vehiculos',r.vid).cid!=me.cid)return toast('Esta reserva no le pertenece',0);
 const v=by('vehiculos',r.vid),q=db.pres.find(x=>x.rid==r.id),cli='c:'+v.cid,
 listo=()=>{Object.assign(r,stamp());save();toast('Estado actualizado: '+r.estado,1);go(cur)},
 registrar=(tipo,total)=>db.regs.push({id:uid('g'),rid:r.id,vid:r.vid,mec:r.mec,tipo,total,desc:db.diags.find(x=>x.rid==r.id).falla,fecha:ymd(new Date()),...stamp()});
 if(a=='asig'){selOD=r.id;go('asg')}
 else if(a=='can'){if(!confirm('¿Cancelar esta reserva?'))return;if(r.mec)aviso(r.mec,`La orden ${od(r)} fue cancelada: queda libre ese horario`);r.estado='Cancelada';listo()}
 else if(a=='apr'){if(r.estado!='Presupuestada'||!confirm(`¿Aprueba el presupuesto por ${bs(q.total)}? Incluye el diagnóstico (${bs(BASE)}).`))return;
  r.estado='Aprobada';registrar('Aprobado',q.total);aviso('admin',`${od(r)} (${v.placa}): presupuesto APROBADO. Autorice los repuestos y habilite la orden`);listo()}
 else if(a=='rej'){if(r.estado!='Presupuestada'||!confirm(`Si rechaza el presupuesto deberá pagar igualmente el diagnóstico (${bs(BASE)}). ¿Desea rechazarlo?`))return;const d=db.diags.find(x=>x.rid==r.id);
  db.hist.push({id:uid('h'),vid:r.vid,rid:r.id,fecha:ymd(new Date()),km:d.km,costo:BASE,desc:'Diagnóstico pagado (presupuesto rechazado por el cliente)',by:mn(r.mec),at:now()});
  devolverStock(q);r.estado='Rechazada';registrar('No aprobado',BASE);
  aviso('admin',`${od(r)} (${v.placa}): el cliente NO aprobó. Servicio cancelado, cobrar solo el diagnóstico (${bs(BASE)}). ${mn(r.mec)} queda libre`);aviso(r.mec,`Orden ${od(r)} cancelada por el cliente: queda liberado`);listo()}
 else if(a=='ent'){if(r.estado=='Aprobada')autorizar(r)}
 else if(a=='conf'){if(r.estado!='Trabajo terminado'||!confirm(`Costo final del servicio: ${bs(db.mants.find(x=>x.rid==r.id).costo)}\n¿Solicitar la conformidad del cliente?`))return;r.estado='Por conformidad';aviso(cli,`El trabajo de su vehículo ${v.placa} terminó. Revise el detalle y dé su conformidad`);listo()}
 else if(a=='ok'){if(r.estado!='Por conformidad'||!confirm('¿Confirma que está conforme con el trabajo?'))return;const m=db.mants.find(x=>x.rid==r.id);
  db.hist.push({id:uid('h'),vid:r.vid,rid:r.id,fecha:ymd(new Date()),km:m.km,costo:m.costo,desc:m.hecho,by:mn(r.mec),at:now()});
  r.estado='Finalizada';m.conforme=stamp();const g=db.regs.find(x=>x.rid==r.id);if(g)g.total=m.costo;
  aviso('admin',`${od(r)} (${v.placa}): cliente CONFORME. Orden cerrada; entregue el auto y el informe`);listo()}
 else if(a=='nok'){if(r.estado=='Por conformidad')form('Registrar observaciones',[{n:'t',l:'¿Con qué no está conforme?',w:'w2',t:'textarea',a:'maxlength=300',v:V.txt(5,300)}],{},d=>{r.obs=[...(r.obs||[]),{t:d.t,...stamp()}];r.estado='Observada';
  aviso('admin',`${od(r)} (${v.placa}): cliente NO conforme: ${d.t}`);aviso(r.mec,`${od(r)} (${v.placa}): observación del cliente: ${d.t}`);listo()},null,null,'Enviar observaciones')}
 else if(a=='dev'){if(r.entrega||!confirm(`¿Confirma la entrega del vehículo ${v.placa} y del informe al cliente?`))return;r.entrega=stamp();aviso(cli,`Vehículo ${v.placa} entregado. Su informe está disponible en «Mis servicios»`);listo();docRes(r)}
 else return a=='doc'?docRes(r):a=='pre'?pPre(r):a=='dx'?pDx(r):pMt(r)};

/* ---------- Repuestos que pide el mecánico ---------- */
function reqUI(box,L){const draw=()=>{box.innerHTML=`<h2>Repuestos que necesita</h2><div class="rr"><input maxlength="60" placeholder="Nombre del repuesto" aria-label="Repuesto"><input type="number" min="1" max="99" value="1" aria-label="Cantidad"><button type="button" class="b2">Agregar</button></div><em></em><ul>${L.map((x,i)=>`<li>${x.c} × ${esc(x.n)} <button type="button" class="lnk" data-i="${i}">quitar</button></li>`).join('')||'<li>Ninguno</li>'}</ul>`};
 box.onclick=e=>{const t=e.target;if(t.dataset.i){L.splice(+t.dataset.i,1);draw()}else if(t.tagName=='BUTTON'){const[n,q]=$$('input',box),nm=n.value.trim(),c=+q.value,er=!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ()\/.\-]{3,60}$/.test(nm)?'Nombre del repuesto: 3 a 60 caracteres':!Number.isInteger(c)||c<1||c>99?'Cantidad de 1 a 99':L.length>=15?'Máximo 15 repuestos':'';if(er)return $('em',box).textContent=er;L.push({n:nm,c});draw()}};draw()}

/* ---------- P2 Diagnóstico (mecánico) ---------- */
const pDx=r=>{const v=by('vehiculos',r.vid),c=by('clientes',v.cid),h=lastH(v.id),L=[];r.borrador=r.borrador||[];const B=r.borrador;
 main(`<h1 class="ph">P2. Diagnóstico del vehículo ${ROL()}</h1><div class="bar">🚗 <b>${od(r)} · ${esc(v.marca+' '+v.modelo)}</b> | <b>Placa: ${esc(v.placa)}</b> | Cliente: ${esc(c.nombre)}<br>Costo base del diagnóstico: <b>${bs(BASE)}</b> · <small>Último servicio: ${h?esc(h.fecha+' — '+h.desc):'sin registros'}</small></div><div id="df" class="card one"></div><section class="card"><h2>Diagnósticos agregados</h2><div id="dl"></div><div class="act"><button class="b" id="env">Enviar al administrador</button></div></section>`);
 const lista=()=>{$('#dl').innerHTML=tbl(['Fecha / Mecánico','Falla y causa','Trabajos y repuestos','Costo estimado',''],B.map((x,i)=>[`${x.fecha}<br><small>${esc(x.mecanico)}</small>`,`<b>${esc(x.falla)}</b><br>${esc(x.causa)}<br><small>${esc(x.hecho)}</small>`,x.trabajos.map(esc).join('<br>')+(x.pedidos.length?`<br><small>${x.pedidos.map(p=>`${p.c} × ${esc(p.n)}`).join(', ')}</small>`:''),bs(x.est),`<button class="lnk" data-q="${i}">quitar</button>`]))+`<p class="sum">Costo estimado de reparación: <b>${bs(B.reduce((a,x)=>a+x.est,0))}</b></p>`};
 const nuevo=()=>{L.length=0;form('',[
  {n:'km',l:'Kilometraje (km)',a:'maxlength=6 inputmode=numeric',v:x=>V.num(v.km,999999)(x)},
  {n:'falla',l:'Falla detectada',t:'textarea',a:'maxlength=300',v:V.txt(0,300)},
  {n:'causa',l:'Causa probable',t:'textarea',a:'maxlength=300',v:V.txt(0,300)},
  {n:'hecho',l:'Qué se hizo en el diagnóstico',t:'textarea',a:'maxlength=400',v:V.txt(5,400)},
  {n:'trabajos',l:'Trabajos necesarios para reparar (uno por línea)',t:'textarea',a:'maxlength=600 placeholder="Un trabajo por línea"',v:TL},
  {n:'est',l:'Costo estimado de reparación (Bs)',a:'inputmode=decimal maxlength=8',v:x=>V.money(99999)(x)||(+x>0?'':'Debe ser mayor a 0')},
  {n:'rp',t:'reps'}],{km:Math.max(v.km,...B.map(x=>x.km))},d=>{
   B.push({km:+d.km,falla:d.falla,causa:d.causa,hecho:d.hecho,trabajos:d.trabajos.split('\n').map(s=>s.trim()).filter(Boolean),est:+d.est,pedidos:L.map(x=>({...x})),fecha:ymd(new Date()),mecanico:me.n});
   save();toast('Agregado al diagnóstico',1);lista();nuevo();return false},
  fm=>reqUI($('.rp',fm),L),$('#df'),'Agregar al diagnóstico')};
 $('#dl').onclick=e=>{if(e.target.dataset.q!=null){B.splice(+e.target.dataset.q,1);save();lista()}};
 $('#env').onclick=()=>{if(!B.length)return toast('Primero use «Agregar al diagnóstico»',0);if(!confirm('¿Enviar el diagnóstico al administrador?'))return;
  const reps=[];B.flatMap(x=>x.pedidos).forEach(p=>{const y=reps.find(z=>z.n.toLowerCase()==p.n.toLowerCase());y?y.c=Math.min(99,y.c+p.c):reps.push({...p})});
  const km=Math.max(...B.map(x=>x.km)),j=k=>B.map(x=>x[k]).join(' | ');
  db.diags.push({id:uid('d'),rid:r.id,km,falla:j('falla'),causa:j('causa'),hecho:j('hecho'),trabajos:[...new Set(B.flatMap(x=>x.trabajos))],pedidos:reps,est:B.reduce((a,x)=>a+x.est,0),items:[...B],base:BASE,fecha:ymd(new Date()),mecanico:me.n,...stamp()});
  delete r.borrador;regKm(v,km,'Diagnóstico');r.estado='Diagnosticada';Object.assign(r,stamp());aviso('admin',`${od(r)} (${v.placa}): diagnóstico recibido de ${me.n}`);save();toast('Diagnóstico enviado al administrador',1);go('dx')};
 lista();nuevo()};

/* ---------- Presupuesto (administrador) ---------- */
const rowErr=x=>!/^.{3,60}$/.test(String(x.n).trim())?'n':!x.pid?'pid':(V.money(99999)(String(x.p).trim())||!(+x.p>0))?'p':V.num(1,99)(String(x.c).trim())?'c':'';
/* Inventario */
const findRep=n=>db.repuestos.find(x=>x.nom.trim().toLowerCase()==String(n).trim().toLowerCase());
const devolverStock=q=>{if(!q||!q.apartado)return;q.items.forEach(x=>{const k=db.repuestos.find(y=>y.id==x.rp);if(k)k.stock+=x.c});q.apartado=false};
const fNuevoRep=(row,done)=>form('Registrar repuesto nuevo',[
 {n:'cod',l:'Código (AA-123)',a:'maxlength=6',v:v=>!/^[A-Za-z]{2}-\d{3}$/.test(v)?'Formato: dos letras, guion y 3 números':db.repuestos.some(x=>x.cod==v.toUpperCase())?'Código ya registrado':''},
 {n:'nom',l:'Nombre del repuesto',a:'maxlength=60',v:v=>V.txt(3,60)(v)||(findRep(v)?'Ese repuesto ya está registrado':'')},
 {n:'pid',l:'Proveedor',w:'w2',opts:[['','Seleccione…'],...db.provs.map(p=>[p.id,p.nom])],v:V.req},
 {n:'precio',l:'Precio unitario (Bs)',a:'inputmode=decimal',v:v=>V.money(99999)(v)||(+v>0?'':'Debe ser mayor a 0')},
 {n:'stock',l:'Cantidad en almacén',a:'inputmode=numeric maxlength=4',v:V.num(0,9999)}],
 {nom:row.n,pid:row.pid,precio:row.p,stock:'0'},d=>{d.cod=d.cod.toUpperCase();d.precio=+d.precio;d.stock=+d.stock;put('repuestos',null,d,'r');toast('Repuesto registrado',1);done(d)});
const consultarProv=(k,falta)=>{const pv=by('provs',k.pid),plazo=1+Math.floor(Math.random()*3); // cotización simulada: todavía no se compra
 modal(`<h3>Consulta al proveedor</h3><p><b>${esc(pv.nom||'—')}</b> · Tel. ${esc(pv.tel||'—')}<br>Solicitud: <b>${falta} × ${esc(k.nom)}</b></p><div class="okb" style="margin-top:12px"><b>Respuesta del proveedor</b><br>Precio unitario: <b>${bs(k.precio)}</b><br>Plazo de entrega: <b>${plazo} día(s)</b></div><p><small>La compra se autoriza cuando el cliente apruebe el presupuesto.</small></p><div class="act"><button class="b" data-x>Entendido</button></div>`)};
/* Se ejecuta solo con el presupuesto aprobado: compra lo que falta, descuenta y habilita la orden */
const autorizar=r=>{const q=db.pres.find(x=>x.rid==r.id),T={};
 q.items.forEach(x=>{const k=db.repuestos.find(y=>y.id==x.rp)||findRep(x.n);if(!k)return;x.rp=k.id;T[k.id]=(T[k.id]||0)+x.c});
 const F=Object.entries(T).map(([id,c])=>{const k=by('repuestos',id);return{k,c,falta:q.apartado?0:Math.max(0,c-k.stock)}});
 const m=modal(`<h3>Autorizar y habilitar orden ${od(r)}</h3>`+(F.length?tbl(['Repuesto','Necesario','En inventario','A comprar'],F.map(f=>[esc(f.k.nom),f.c,q.apartado?'Ya apartado':f.k.stock,f.falta?`<b>${f.falta}</b> a ${esc(by('provs',f.k.pid).nom)}`:'—'])):'<p>Sin repuestos: solo mano de obra.</p>')+`<div class="act"><button class="b2" data-x>Cancelar</button><button class="b" id="ok">${F.some(f=>f.falta)?'Autorizar compra y habilitar':'Habilitar orden'}</button></div>`);
 $('#ok',m).onclick=()=>{if(r.estado!='Aprobada')return m.close();
  if(!q.apartado)F.forEach(f=>{if(f.falta){f.k.stock+=f.falta;db.peds.push({id:uid('o'),rep:f.k.id,pid:f.k.pid,c:f.falta,p:f.k.precio,plazo:1+Math.floor(Math.random()*3),...stamp()})}f.k.stock-=f.c});
  q.apartado=true;q.entregado=stamp();r.estado='En ejecución';Object.assign(r,stamp());aviso(r.mec,`Orden ${od(r)} habilitada: repuestos entregados, puede iniciar el trabajo`);save();m.close();toast('Orden habilitada y repuestos entregados al mecánico',1);go(cur)}};

const pPre=r=>{const v=by('vehiculos',r.vid),c=by('clientes',v.cid),d=db.diags.find(x=>x.rid==r.id),R=d.pedidos.map(x=>{const k=findRep(x.n);return{n:k?k.nom:x.n,c:x.c,pid:k?k.pid:'',p:k?k.precio:''}});
 main(`<h1 class="ph">Elaborar presupuesto ${ROL()}</h1><div class="bar">🚗 <b>${esc(v.marca+' '+v.modelo)}</b> | Placa: <b>${esc(v.placa)}</b> | Cliente: ${esc(c.nombre)} | Mecánico: ${esc(mn(r.mec))}</div><section class="card"><h2>Diagnóstico del mecánico</h2><p><b>Kilometraje:</b> ${d.km} km<br><b>Falla:</b> ${esc(d.falla)}<br><b>Causa probable:</b> ${esc(d.causa)}<br><b>Qué se hizo:</b> ${esc(d.hecho)}<br><b>Trabajos necesarios:</b> ${esc(d.trabajos.join(', '))}${d.est?`<br><b>Costo estimado por el mecánico:</b> ${bs(d.est)}`:''}<br><small>${esc(d.mecanico||d.by)} · ${d.fecha||d.at}</small></p></section><section class="card"><h2>Repuestos y proveedor</h2><div id="pr"></div><p><button class="b2" id="ar">+ Agregar repuesto</button></p></section><section class="card"><label class="f"><span>Mano de obra (Bs)</span><input id="mo" inputmode="decimal" maxlength="8" value="0"><em></em></label><p class="tot" id="tt" style="margin:12px 0"></p><em id="pe"></em><div class="act"><button class="b2" id="ca">Cancelar</button><button class="b" id="gp">Guardar presupuesto</button></div></section>`);
 const need=k=>R.reduce((s,x)=>s+(findRep(x.n)==k?+x.c||0:0),0),
 estado=(x,i)=>{if(!x.n.trim())return'—';const k=findRep(x.n);if(!k)return`<span class="chip s-Cancelada">No registrado</span><br><button type="button" class="b2" data-reg="${i}">Registrar</button>`;
  const n=need(k);return k.stock>=n?`<span class="chip s-Aprobada">✔ Hay ${k.stock}: suficiente</span>`:`<span class="chip s-Solicitada">Hay ${k.stock}, faltan ${n-k.stock}</span><br><button type="button" class="b2" data-prov="${i}">Consultar con proveedor</button>`},
 inv=()=>R.forEach((x,i)=>{const td=$(`#pr [data-st="${i}"]`);if(td)td.innerHTML=estado(x,i)});
 const sum=()=>R.reduce((s,x)=>s+(+x.p||0)*(+x.c||0),0),mo=()=>parseFloat($('#mo').value)||0,
 tt=()=>$('#tt').innerHTML=`Diagnóstico ${bs(BASE)} + Repuestos ${bs(sum())} + Mano de obra ${bs(mo())} = <b>${bs(BASE+sum()+mo())}</b>`,
 draw=()=>{$('#pr').innerHTML=`<div class="tw"><table><thead><tr><th>Repuesto</th><th>Proveedor</th><th>Precio unit. (Bs)</th><th>Cant.</th><th>Inventario</th><th></th></tr></thead><tbody>${R.map((x,i)=>`<tr><td><input data-i="${i}" data-k="n" value="${esc(x.n)}" maxlength="60" list="cat" aria-label="Repuesto"></td><td><select data-i="${i}" data-k="pid" aria-label="Proveedor"><option value="">Seleccione</option>${db.provs.map(p=>`<option value="${p.id}" ${p.id==x.pid?'selected':''}>${esc(p.nom)}</option>`).join('')}</select></td><td><input data-i="${i}" data-k="p" value="${esc(x.p)}" inputmode="decimal" maxlength="8" aria-label="Precio"></td><td><input data-i="${i}" data-k="c" value="${esc(x.c)}" inputmode="numeric" maxlength="2" aria-label="Cantidad"></td><td data-st="${i}"></td><td><button class="lnk" data-del="${i}">quitar</button></td></tr>`).join('')||'<tr><td colspan="6">Sin repuestos (solo mano de obra)</td></tr>'}</tbody></table></div><datalist id="cat">${db.repuestos.map(x=>`<option value="${esc(x.nom)}">`).join('')}</datalist>`;tt();inv()};
 $('#pr').oninput=e=>{const t=e.target,i=t.dataset.i;if(i==null)return;R[i][t.dataset.k]=t.value;tt();inv()};
 $('#pr').onchange=e=>{const t=e.target,i=t.dataset.i;if(i==null||t.dataset.k!='n')return;const k=findRep(t.value);if(k){R[i].pid=k.pid;R[i].p=k.precio;draw()}}; // autocompleta desde el catálogo
 $('#pr').onclick=e=>{const D=e.target.dataset;
  if(D.del!=null){R.splice(+D.del,1);draw()}
  else if(D.reg!=null){const x=R[D.reg];fNuevoRep(x,n=>{x.n=n.nom;x.pid=n.pid;x.p=n.precio;draw()})}
  else if(D.prov!=null){const x=R[D.prov],k=findRep(x.n);consultarProv(k,need(k)-k.stock)}};
 $('#ar').onclick=()=>{if(R.length>=15)return toast('Máximo 15 repuestos',0);R.push({n:'',c:1,pid:'',p:''});draw()};
 $('#mo').oninput=tt;$('#ca').onclick=()=>go(cur);
 $('#gp').onclick=()=>{const bad=R.map(rowErr),m=V.money(50000)($('#mo').value.trim()),l=$('#mo').closest('label');l.classList.toggle('err',!!m);$('em',l).textContent=m;
  $$('#pr [data-i]').forEach(el=>el.classList.toggle('bad',bad[el.dataset.i]==el.dataset.k));
  if(bad.some(Boolean)||m){$('#pe').textContent='Complete correctamente los campos marcados en rojo';return toast('Corrija los campos marcados',0)}
  if(R.some(x=>!findRep(x.n))){$('#pe').textContent='Registre primero los repuestos que no están en el inventario';return toast('Hay repuestos no registrados',0)}
  $('#pe').textContent='';const items=R.map(x=>{const k=findRep(x.n);return{n:k.nom,c:+x.c,p:+x.p,pid:x.pid,rp:k.id}}),mano=+$('#mo').value,total=BASE+sum()+mano;
  db.pres.push({id:uid('q'),rid:r.id,items,mano,base:BASE,total,apartado:false,...stamp()});aviso('c:'+c.id,`Tiene un presupuesto de ${bs(total)} para ${v.placa}`);r.estado='Presupuestada';Object.assign(r,stamp());save();toast('Presupuesto enviado al cliente: '+bs(total),1);go('pre')};
 draw()};

/* ---------- P3 Informe del trabajo final (mecánico) ---------- */
const pMt=r=>{const v=by('vehiculos',r.vid),q=db.pres.find(x=>x.rid==r.id),d=db.diags.find(x=>x.rid==r.id),prev=db.mants.find(x=>x.rid==r.id),obs=r.estado=='Observada'?r.obs[r.obs.length-1]:null,
 A=r.avance||{srv:[],reps:[],extra:[],hecho:prev?prev.hecho:''},
 ck=(name,val,txt,on)=>`<label class="ck"><input type="checkbox" name="${name}" value="${val}" ${on?'checked':''}> ${txt}</label>`;
 main(`<h1 class="ph">P3. Informe del trabajo final ${ROL()}</h1><div class="bar">📄 <b>${od(r)}</b> | ${esc(v.marca+' '+v.modelo)} – Placa: ${esc(v.placa)}<br><small>Marque solo lo que ya está hecho. Lo que quede sin marcar se registra como pendiente y la orden sigue abierta.</small></div>${obs?`<div class="okb no"><b>Observación del cliente:</b> ${esc(obs.t)}<br><small>${obs.at}</small></div>`:''}<form id="mf" class="card" novalidate style="display:grid;grid-template-columns:1fr;gap:12px">
 <h2>Servicios</h2><div>${d.trabajos.map((t,i)=>ck('srv',i,esc(t),A.srv.includes(i))).join('')}</div>
 <h2>Repuestos instalados</h2><div>${q.items.map((x,i)=>ck('rp',i,`${x.c} × ${esc(x.n)}`,A.reps.includes(i))).join('')||'<p>Sin repuestos</p>'}</div>
 <h2>Prueba del auto</h2><div>${ck('prueba',1,'Prueba del vehículo realizada y correcta',false)}</div>
 ${A.extra.length?`<h2>Pendientes adicionales</h2><div>${A.extra.map((t,i)=>ck('ex',i,'Resuelto: '+esc(t),false)).join('')}</div>`:''}
 <label class="f"><span>Registrar otro trabajo pendiente (opcional, uno por línea)</span><textarea name="nuevo" rows="2" maxlength="300" placeholder="Ej. Falta un repuesto, servicio o prueba"></textarea></label>
 <label class="f"><span>Trabajo realizado${obs?' (incluya cómo atendió la observación)':''}</span><textarea name="hecho" rows="3" maxlength="400"></textarea></label>
 <label class="f"><span>Kilometraje actual</span><input name="km" maxlength="6" inputmode="numeric" value="${v.km}"></label>
 <label class="f"><span>Observaciones (opcional)</span><textarea name="obs" rows="2" maxlength="200"></textarea></label>
 <em id="me2"></em><div class="act"><button type="button" class="b2" id="cn">Cancelar</button><button class="b">Enviar informe</button></div></form>`);
 const f=$('#mf');f.elements.hecho.value=A.hecho||'';
 $('#cn').onclick=()=>go(cur);
 f.onsubmit=e=>{e.preventDefault();const F=new FormData(f),sel=n=>F.getAll(n).map(Number),hecho=F.get('hecho').trim(),km=F.get('km').trim(),
  er=V.txt(5,400)(hecho)?'Trabajo realizado: mínimo 5 caracteres':V.num(v.km,999999)(km)?'Kilometraje: '+V.num(v.km,999999)(km):'';
  $('#me2').textContent=er;if(er)return toast('Corrija el informe',0);
  const srv=sel('srv'),reps=sel('rp'),res=sel('ex'),extra=[...A.extra.filter((t,i)=>!res.includes(i)),...F.get('nuevo').split('\n').map(s=>s.trim()).filter(Boolean)],
  pend=[...d.trabajos.filter((t,i)=>!srv.includes(i)).map(t=>'Servicio: '+t),...q.items.filter((x,i)=>!reps.includes(i)).map(x=>`Repuesto: ${x.c} × ${x.n}`),...(F.get('prueba')?[]:['Prueba del auto']),...extra];
  regKm(v,+km,'Informe final');
  if(pend.length){r.avance={srv,reps,extra,hecho};r.pendientes=pend;r.estado='En ejecución';Object.assign(r,stamp());aviso('admin',`${od(r)} (${v.placa}): la orden sigue abierta. Pendiente: ${pend.join(', ')}`);save();toast('Pendientes registrados: la orden sigue abierta',1);return go('mt')}
  const items=q.items.map(x=>({n:x.n,p:x.p,c:x.c})),costo=q.base+q.mano+items.reduce((a,x)=>a+x.p*x.c,0),
  m={rid:r.id,hecho,servicios:d.trabajos,extras:A.extra,reps:items,base:q.base,mano:q.mano,costo,est:q.total,km:+km,obs:F.get('obs').trim(),fecha:ymd(new Date()),...stamp()};
  prev?Object.assign(prev,m):db.mants.push({id:uid('m'),...m});
  delete r.pendientes;r.avance={srv,reps,extra:[],hecho};r.estado='Trabajo terminado';Object.assign(r,stamp());aviso('admin',`${od(r)} (${v.placa}): TRABAJO TERMINADO. Informe final recibido`);save();toast('Informe final enviado al administrador',1);go('mt')}};

/* ---------- Documento imprimible ---------- */
function docRes(r){const v=by('vehiculos',r.vid),c=by('clientes',v.cid),d=db.diags.find(x=>x.rid==r.id),q=db.pres.find(x=>x.rid==r.id),rej=r.estado=='Rechazada',m=rej?null:db.mants.find(x=>x.rid==r.id);if(!d||!q)return toast('Aún no hay presupuesto',0);
 const rows=L=>L.map(x=>[`${x.c} × ${esc(x.n)}`,bs(x.p),bs(x.p*x.c)]),
 S=rej?[['Diagnóstico (costo base)','—',bs(BASE)]]:[['Diagnóstico','—',bs((m||q).base)],...rows(m?m.reps:q.items),['Mano de obra','—',bs((m||q).mano)]],tot=rej?BASE:m?m.costo:q.total;
 modal(`<div><h3>${rej?'Comprobante de diagnóstico':m?'Informe del servicio':'Presupuesto de servicio'} · ${od(r)}</h3><p><b>Pistonia · Taller Mecánico «El Pistón»</b> — La Paz, Bolivia</p><p>Cliente: <b>${esc(c.nombre)}</b> (CI ${esc(c.ci)}) · Vehículo: <b>${esc(v.placa)}</b> ${esc(v.marca+' '+v.modelo)}<br>Cita: ${r.fecha} ${r.hora}–${fin(r.hora)} · Mecánico: ${esc(mn(r.mec))} · Estado: ${r.estado}</p><p><b>Falla:</b> ${esc(d.falla)}<br><b>Causa probable:</b> ${esc(d.causa)}<br>${rej?'<b>Presupuesto no aprobado por el cliente</b>':`<b>${m?'Servicios realizados':'Trabajos necesarios'}:</b> ${esc((m&&m.servicios||d.trabajos).concat(m&&m.extras||[]).join(', '))}`}${m?`<br><b>Detalle del trabajo:</b> ${esc(m.hecho)}<br><b>Kilometraje:</b> ${kmF(m.km)}${m.obs?`<br><b>Observaciones:</b> ${esc(m.obs)}`:''}`:''}${(r.obs||[]).map(o=>`<br><b>Observación del cliente (${o.at}):</b> ${esc(o.t)}`).join('')}${m&&m.conforme?`<br><b>Conformidad del cliente:</b> ${m.conforme.at}`:''}${r.entrega?`<br><b>Auto e informe entregados:</b> ${r.entrega.at}`:''}</p>`+tbl(['Detalle','Precio unit.','Monto'],[...S,[`<b>${rej||m?'Total a pagar':'Total presupuestado'}</b>`,'',`<b>${bs(tot)}</b>`]])+`<p><small>Emitido por ${esc(me.n)} · ${now()}</small></p><div class="act noprint"><button class="b2" data-x>Cerrar</button><button class="b" onclick="print()">Imprimir</button></div></div>`,'doc')}

/* ---------- Gestión de mecánicos (administrador) ---------- */
const fMec=id=>{const o=id?db.users.find(x=>x.u==id):{},pw=v=>/^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(v)?'':'De 6 a 20 caracteres, con letras y números';form(id?'Editar mecánico':'Nuevo mecánico',[
 {n:'n',l:'Nombre completo',w:'w2',a:'maxlength=60',v:V.nom},
 {n:'u',l:'Usuario de acceso',a:id?'readonly':'maxlength=15 autocomplete=off',v:id?null:v=>!/^[a-z][a-z0-9._]{2,14}$/.test(v)?'3 a 15 caracteres: minúsculas, números, punto o guion bajo; inicia con letra':db.users.some(x=>x.u==v)?'Ese usuario ya existe':''},
 {n:'tel',l:'Celular',a:'maxlength=8 inputmode=numeric',v:V.tel},
 {n:'esp',l:'Especialidad',w:'w2',a:'maxlength=40',v:v=>new RegExp(`^[${L_} ,/]{3,40}$`).test(v)?'':'Solo letras (3 a 40 caracteres). Ej. Motor, Frenos'},
 {n:'p',l:id?'Nueva contraseña (opcional)':'Contraseña',t:'password',a:'maxlength=20 autocomplete=new-password',dep:1,v:v=>id&&!v?'':!v?'Campo obligatorio':pw(v)},
 {n:'p2',l:'Confirmar contraseña',t:'password',a:'maxlength=20 autocomplete=new-password',dep:1,v:(v,a)=>v==a.p.trim()?'':'Las contraseñas no coinciden'}],o,d=>{
  if(id)Object.assign(o,{n:d.n,esp:d.esp,tel:d.tel,...(d.p?{p:d.p}:{})},stamp());else db.users.push({u:d.u,p:d.p,rol:'Mecánico',n:d.n,esp:d.esp,tel:d.tel,activo:true,...stamp()});
  save();toast(id?'Mecánico actualizado':'Mecánico agregado: ya puede recibir reservas',1);go('mec')})};
const togMec=u=>{const o=db.users.find(x=>x.u==u),on=o.activo!==false;if(on){const n=db.reservas.filter(r=>r.mec==u&&!['Cancelada','Rechazada','Finalizada'].includes(r.estado)).length;if(n)return toast(`No se puede desactivar: tiene ${n} reserva(s) en curso`,0);if(mecs().length<2)return toast('Debe quedar al menos un mecánico activo',0)}
 o.activo=!on;Object.assign(o,stamp());save();toast(o.activo?'Mecánico activado':'Mecánico desactivado',1);go('mec')};

/* ---------- RF-09 Repuestos y proveedores ---------- */
const fRep=id=>{if(!db.provs.length)return toast('Registre primero un proveedor',0);form(id?'Editar repuesto':'Nuevo repuesto',[
 {n:'cod',l:'Código (AA-123)',a:'maxlength=6',v:v=>/^[A-Za-z]{2}-\d{3}$/.test(v)?(db.repuestos.some(x=>x.id!=id&&x.cod==v.toUpperCase())?'Código ya registrado':''):'Formato: dos letras, guion y 3 números'},
 {n:'precio',l:'Precio unitario (Bs)',a:'inputmode=decimal',v:v=>V.money(99999)(v)||(+v>0?'':'Debe ser mayor a 0')},
 {n:'nom',l:'Nombre del repuesto',w:'w2',a:'maxlength=60',v:V.txt(3,60)},
 {n:'pid',l:'Proveedor',opts:[['','Seleccione…'],...db.provs.map(p=>[p.id,p.nom])],v:V.req},
 {n:'stock',l:'Cantidad en inventario',a:'inputmode=numeric maxlength=4',v:V.num(0,9999)}],id?by('repuestos',id):{},d=>{d.cod=d.cod.toUpperCase();d.precio=+d.precio;d.stock=+d.stock;put('repuestos',id,d,'r');toast('Repuesto guardado',1);go('rep')})};
const fProv=id=>form(id?'Editar proveedor':'Nuevo proveedor',[
 {n:'nom',l:'Nombre',w:'w2',a:'maxlength=60',v:V.txt(3,60)},{n:'tel',l:'Teléfono',a:'maxlength=8 inputmode=numeric',v:v=>/^\d{7,8}$/.test(v)?'':'7 u 8 dígitos'},
 {n:'ciudad',l:'Ciudad',a:'maxlength=40',v:v=>new RegExp(`^[${L_} ]{3,40}$`).test(v)?'':'Solo letras (3 a 40)'}],id?by('provs',id):{},d=>{put('provs',id,d,'p');toast('Proveedor guardado',1);go('rep')});

/* ---------- Vistas ---------- */
const VIEWS={
 dash(){const t=ymd(new Date()),R=me.rol=='Mecánico'?db.reservas.filter(r=>r.mec==me.u):db.reservas,c=(...e)=>R.filter(r=>e.includes(r.estado)).length,k=(n,l)=>`<div class="kpi"><b>${n}</b>${l}</div>`;
  main(`<div><h1>Hola, ${esc(me.n.split(' ')[0])}</h1><p class="sub">${new Date().toLocaleDateString('es-BO',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div><div class="kpis">${k(R.filter(r=>r.fecha==t&&r.estado!='Cancelada').length,'Citas de hoy')}${k(c('Solicitada','En espera'),'Por asignar mecánico')}${k(c('Confirmada'),'Por diagnosticar')}${k(c('Diagnosticada'),'Por presupuestar')}${k(c('Aprobada'),'Por entregar repuestos')}${k(c('En ejecución','Observada'),'En mantenimiento')}${k(c('Trabajo terminado','Por conformidad'),'Trabajo terminado')}</div><section class="dark"><h2>Ruta del servicio</h2><div class="flow"><div><b>${c('Solicitada','En espera')}</b>P1 Gestión de reservas<br><small>Administrador</small></div><div><b>${c('Confirmada','Diagnosticada','Presupuestada')}</b>P2 Diagnóstico y presupuesto<br><small>Mecánico</small></div><div><b>${c('En ejecución','Observada','Trabajo terminado','Por conformidad')}</b>P3 Ejecución del mantenimiento<br><small>Mecánico</small></div><div><b>${c('Finalizada')}</b>P4 Registro del historial<br><small>Administrador</small></div></div></section>`)},
 mec(){main(`<div class="hd"><h1>Mecánicos</h1><button class="b" id="nm">+ Nuevo mecánico</button></div>`+tbl(['Nombre','Usuario','Especialidad','Celular','Estado','Registro',''],mecs(1).map(u=>[`<b>${esc(u.n)}</b>`,esc(u.u),esc(u.esp),esc(u.tel||'—'),`<span class="chip ${u.activo===false?'s-Cancelada':'s-Finalizada'}">${u.activo===false?'Inactivo':'Activo'}</span>`,tr(u),`<button class="b2" data-em="${u.u}">Editar</button> <button class="b2" data-tg="${u.u}">${u.activo===false?'Activar':'Desactivar'}</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nm')fMec();if(d.em)fMec(d.em);if(d.tg)togMec(d.tg)})},
 cli(){main(`<div class="hd"><h1>Clientes y vehículos</h1><button class="b" id="nc">+ Nuevo cliente</button></div>`+tbl(['CI','Cliente','Contacto','Vehículos','Registro',''],db.clientes.map(c=>[esc(c.ci),`<b>${esc(c.nombre)}</b>`,esc(c.tel)+(c.email?`<br><small>${esc(c.email)}</small>`:''),db.vehiculos.filter(v=>v.cid==c.id).map(v=>`<button class="chip" title="Editar ${esc(v.marca+' '+v.modelo)}" data-ev="${v.id}">${esc(v.placa)}</button>`).join(' ')||'—',tr(c),`<button class="b2" data-ec="${c.id}">Editar</button> <button class="b2" data-nv="${c.id}">+ Vehículo</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nc')fCli();if(d.ec)fCli(d.ec);if(d.nv)fVeh(d.nv);if(d.ev)fVeh(null,d.ev)})},
 res(){main(`<h1 class="ph">P1. Gestión de reservas ${ROL()}</h1><div class="p1"><div id="rf" class="card one"></div><div id="av" class="card"></div></div><h2>Reservas registradas</h2>`+resTbl(db.reservas),resAct);fRes()},
 dx(){main(`<h1 class="ph">P2. Diagnóstico ${ROL()}</h1>`+resTbl(db.reservas.filter(r=>r.mec==me.u&&['Confirmada','Diagnosticada'].includes(r.estado))),resAct)},
 mt(){main(`<h1 class="ph">P3. Informe del trabajo final ${ROL()}</h1>`+resTbl(db.reservas.filter(r=>r.mec==me.u&&['Aprobada','En ejecución','Observada','Trabajo terminado','Por conformidad','Finalizada'].includes(r.estado))),resAct)},
 pre(){main(`<h1 class="ph">Presupuestos ${ROL()}</h1><p>Diagnósticos, presupuestos, órdenes de mantenimiento, conformidad y entrega.</p>`+resTbl(db.reservas.filter(r=>['Diagnosticada','Presupuestada','Aprobada','En ejecución','Observada','Trabajo terminado','Por conformidad','Finalizada','Rechazada'].includes(r.estado))),resAct)},
 his(){const cl=me.rol=='Cliente',mias=cl?db.vehiculos.filter(v=>v.cid==me.cid):[];
  main(`<h1 class="ph">P4. Registro del historial ${ROL()}</h1><div class="sr noprint"><input id="q" maxlength="8" placeholder="Placa del vehículo (1234-ABC)" aria-label="Placa"><button class="b" id="bq">Buscar</button></div>${cl?`<div class="slots">${mias.map(v=>`<button class="chip" data-pl="${v.placa}">${esc(v.placa)}</button>`).join('')}</div>`:''}<em id="qe"></em><div id="hr" style="display:grid;gap:16px"></div>`,e=>{const D=e.target.dataset;if(D.pl){$('#q').value=D.pl;buscar()}if(D.h)detalle(D.h);if(e.target.id=='bq')buscar();if(e.target.id=='imp')print()});
  const buscar=()=>{const raw=$('#q').value.trim(),box=$('#hr'),er=V.placa(raw);box.innerHTML='';$('#qe').textContent=er;if(er)return;
   const v=db.vehiculos.find(x=>x.placa==np(raw)&&(!cl||x.cid==me.cid));if(!v)return $('#qe').textContent=cl?'Esa placa no está entre sus vehículos':'No existe un vehículo con esa placa';
   const c=by('clientes',v.cid),H=db.hist.filter(h=>h.vid==v.id).sort((a,b)=>b.fecha.localeCompare(a.fecha));
   box.innerHTML=`<section class="card"><div class="vh"><span class="plate">${esc(v.placa)}</span><div><b>${esc(v.marca)} ${esc(v.modelo)} ${v.anio}</b><br><small>${esc(c.nombre)} · CI ${esc(c.ci)}</small></div><div style="margin-left:auto;text-align:right"><small>Kilometraje actual</small><br><b>${kmF(v.km)}</b></div></div><h2>Historial de mantenimiento</h2>${tbl(['Fecha','Servicio realizado','Mecánico','Kilometraje','Costo',''],H.map(h=>[h.fecha,esc(h.desc),esc(h.by),kmF(h.km),bs(h.costo),`<button class="b2" data-h="${h.id}">Abrir</button>`]))}<h2 style="margin-top:18px">Historial de kilometraje</h2>${kmTbl(v.id)}</section><div><button class="b noprint" id="imp">Imprimir historial</button></div>`};
  const detalle=id=>{const h=by('hist',id),r=h.rid&&db.reservas.find(x=>x.id==h.rid);if(r&&db.diags.some(x=>x.rid==r.id)&&db.pres.some(x=>x.rid==r.id))return docRes(r);
   modal(`<div><h3>Detalle del servicio</h3><p><b>Fecha:</b> ${h.fecha}<br><b>Servicio:</b> ${esc(h.desc)}<br><b>Mecánico:</b> ${esc(h.by)}<br><b>Kilometraje:</b> ${kmF(h.km)}<br><b>Costo total:</b> ${bs(h.costo)}</p><p><small>Registro anterior sin desglose de repuestos.</small></p><div class="act noprint"><button class="b2" data-x>Cerrar</button></div></div>`,'doc')};
  $('#q').onkeydown=e=>{if(e.key=='Enter')buscar()}},
 rep(){main(`<div class="hd"><h1>Catálogo de repuestos</h1><button class="b" id="nr">+ Repuesto</button></div>`+tbl(['Código','Repuesto','Precio','Stock','Proveedor','Registro',''],db.repuestos.map(r=>[esc(r.cod),esc(r.nom),bs(r.precio),r.stock,esc(by('provs',r.pid).nom||'—'),tr(r),`<button class="b2" data-er="${r.id}">Editar</button>`]))+`<div class="hd"><h1>Proveedores</h1><button class="b" id="np">+ Proveedor</button></div>`+tbl(['Proveedor','Teléfono','Ciudad','Registro',''],db.provs.map(p=>[esc(p.nom),esc(p.tel),esc(p.ciudad),tr(p),`<button class="b2" data-ep="${p.id}">Editar</button>`]))+`<h2>Pedidos a proveedores</h2>`+tbl(['Repuesto','Proveedor','Cantidad','Precio unit.','Plazo','Registro'],db.peds.map(o=>[esc(by('repuestos',o.rep).nom),esc(by('provs',o.pid).nom),o.c,bs(o.p),o.plazo+' día(s)',tr(o)])),e=>{const d=e.target.dataset;if(e.target.id=='nr')fRep();if(e.target.id=='np')fProv();if(d.er)fRep(d.er);if(d.ep)fProv(d.ep)})},
 rpt(){const t=ymd(new Date());main(`<h1>Reportes operativos</h1><div class="kpis" id="k"></div><section class="card"><h2>Servicios registrados</h2><div class="rng"><label class="f"><span>Desde</span><input type="date" id="d2" value="${t.slice(0,8)}01"></label><label class="f"><span>Hasta</span><input type="date" id="d3" value="${t}"></label></div><div id="o2"></div></section><section class="card"><h2>Informes finales recibidos</h2><div id="o3"></div></section><section class="card"><h2>Reservas del día</h2><label class="f"><span>Fecha</span><input type="date" id="d1" value="${t}"></label><div id="o1"></div></section><div><button class="b noprint" id="imp">Imprimir reporte</button></div>`,e=>{if(e.target.id=='imp')print();if(e.target.dataset.rid)docRes(by('reservas',e.target.dataset.rid))});
  const a=()=>{const d=$('#d1').value;$('#o1').innerHTML=d?tbl(['Hora','Vehículo','Mecánico','Estado'],db.reservas.filter(r=>r.fecha==d&&r.estado!='Cancelada').sort((x,y)=>x.hora.localeCompare(y.hora)).map(r=>[r.hora,esc(by('vehiculos',r.vid).placa),r.mec?esc(mn(r.mec)):'Sin asignar',chip(r.estado)])):'<p class="empty err-t">Seleccione una fecha</p>'},
  b=()=>{const f=$('#d2').value,g=$('#d3').value,k=(n,l)=>`<div class="kpi"><b>${n}</b>${l}</div>`;if(!f||!g||f>g){$('#k').innerHTML='';return $('#o2').innerHTML='<p class="empty err-t">Rango inválido: «Desde» debe ser menor o igual a «Hasta»</p>'}
   const M=db.regs.filter(x=>x.fecha>=f&&x.fecha<=g),tot=M.reduce((s,x)=>s+x.total,0),n=t=>M.filter(x=>x.tipo==t).length;
   $('#k').innerHTML=k(M.length,'Servicios registrados')+k(bs(tot),'Total registrado')+k(n('Aprobado'),'Aprobados')+k(n('No aprobado'),'No aprobados');
   $('#o2').innerHTML=tbl(['Fecha','Vehículo','Servicio','Mecánico','Presupuesto','Total'],M.map(x=>[x.fecha,esc(by('vehiculos',x.vid).placa),esc(x.desc),x.mec?esc(mn(x.mec)):esc(x.by),x.tipo,bs(x.total)]))+`<p class="sum">${M.length} servicios · Total <b>${bs(tot)}</b></p>`};
  $('#o3').innerHTML=tbl(['Fecha','Orden','Vehículo','Mecánico','Estado','Costo final',''],[...db.mants].reverse().map(m=>{const r=by('reservas',m.rid);return[m.fecha,od(r),esc(by('vehiculos',r.vid).placa),esc(mn(r.mec)),chip(r.estado),bs(m.costo),`<button class="b2" data-rid="${r.id}">Ver informe</button>`]}));
  $('#d1').oninput=a;$('#d2').oninput=$('#d3').oninput=b;a();b()}};

/* ---------- Kilometraje (mecánico) ---------- */
function regKm(v,km,origen){if(km<=v.km)return;db.kms.push({id:uid('k'),vid:v.id,antes:v.km,km,origen,fecha:ymd(new Date()),mec:me.u,...stamp()});v.km=km;save()}
const kmF=n=>n.toLocaleString('es-BO')+' km';
const kmTbl=vid=>tbl(['Fecha','Km anterior','Km nuevo','Mecánico','Origen'],db.kms.filter(k=>k.vid==vid).reverse().map(k=>[k.fecha,kmF(k.antes),`<b>${kmF(k.km)}</b>`,esc(mn(k.mec)),k.origen]));
VIEWS.km=()=>{main(`<h1 class="ph">Registro de kilometraje ${ROL()}</h1><div class="sr"><input id="kp" maxlength="8" placeholder="Placa del vehículo (1234-ABC)" aria-label="Placa"><button class="b" id="kb">Buscar</button></div><em id="ke"></em><div id="kr" style="display:grid;gap:16px"></div>`);
 const ver=()=>{const raw=$('#kp').value.trim(),err=V.placa(raw),box=$('#kr');box.innerHTML='';$('#ke').textContent=err;if(err)return;
  const v=db.vehiculos.find(x=>x.placa==np(raw));if(!v)return $('#ke').textContent='No existe un vehículo con esa placa';
  if(!db.reservas.some(r=>r.vid==v.id&&r.mec==me.u&&!['Solicitada','Cancelada'].includes(r.estado)))return $('#ke').textContent='Ese vehículo no está asignado a usted (la reserva debe estar confirmada)';
  box.innerHTML=`<div class="bar">🚗 <b>${esc(v.marca+' '+v.modelo)}</b> | Placa: <b>${esc(v.placa)}</b> | Kilometraje actual: <b>${kmF(v.km)}</b></div><div id="kf" class="card one"></div><section class="card"><h2>Historial de kilometraje</h2>${kmTbl(v.id)}</section>`;
  form('',[{n:'km',l:'Kilometraje nuevo',a:'maxlength=6 inputmode=numeric',v:x=>V.num(v.km+1,999999)(x)}],{},d=>{regKm(v,+d.km,'Registro manual');toast('Kilometraje registrado',1);ver()},null,$('#kf'),'Registrar kilometraje')};
 $('#kb').onclick=ver;$('#kp').onkeydown=e=>{if(e.key=='Enter')ver()}};

/* ---------- Rol Cliente ---------- */
const dashCli=()=>{const ids=db.vehiculos.filter(v=>v.cid==me.cid).map(v=>v.id),R=db.reservas.filter(r=>ids.includes(r.vid)),n=(...e)=>R.filter(r=>e.includes(r.estado)).length,p=n('Presupuestada'),w=n('Por conformidad');
 main(`<div><h1>Hola, ${esc(me.n.split(' ')[0])}</h1><p class="sub">${new Date().toLocaleDateString('es-BO',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div>${p?`<div class="bar">💰 Tiene <b>${p}</b> presupuesto(s) esperando su respuesta. <button class="b" id="gm">Responder</button></div>`:''}${w?`<div class="bar">✅ Tiene <b>${w}</b> trabajo(s) esperando su conformidad. <button class="b" id="gm">Revisar</button></div>`:''}<section class="dark"><h2>Su servicio paso a paso</h2><div class="flow"><div><b>${ids.length}</b>Mis vehículos<br><small>Usted los registra</small></div><div><b>${n('Solicitada','En espera','Confirmada','Diagnosticada')}</b>Cita y diagnóstico<br><small>Costo fijo ${bs(BASE)}</small></div><div><b>${p}</b>Presupuesto<br><small>Usted aprueba o rechaza</small></div><div><b>${n('Aprobada','En ejecución','Observada','Trabajo terminado','Por conformidad','Finalizada')}</b>Trabajo e historial<br><small>Realiza el taller</small></div></div></section>`,e=>{if(e.target.id=='gm')go('mis')})};
const dash0=VIEWS.dash;VIEWS.dash=()=>me.rol=='Cliente'?dashCli():dash0();

VIEWS.veh=()=>{const L=db.vehiculos.filter(v=>v.cid==me.cid);
 main(`<div class="hd"><h1>Mis vehículos</h1><button class="b" id="nv">+ Registrar vehículo</button></div>`+tbl(['Placa','Vehículo','Año','Kilometraje','Registro',''],L.map(v=>[`<span class="chip">${esc(v.placa)}</span>`,`<b>${esc(v.marca)} ${esc(v.modelo)}</b>`,v.anio,v.km.toLocaleString('es-BO')+' km',tr(v),`<button class="b2" data-ev="${v.id}">Editar</button>`])),e=>{if(e.target.id=='nv')fVeh(me.cid);if(e.target.dataset.ev)fVeh(null,e.target.dataset.ev)})};

VIEWS.mis=()=>{const ids=db.vehiculos.filter(v=>v.cid==me.cid).map(v=>v.id),R=db.reservas.filter(r=>ids.includes(r.vid)),p=R.filter(r=>r.estado=='Presupuestada').length;
 main(`<h1 class="ph">Mis servicios ${ROL()}</h1><div class="bar">ℹ️ El diagnóstico tiene un costo obligatorio de <b>${bs(BASE)}</b>. Se cobra siempre, apruebe o rechace el presupuesto (si aprueba, queda incluido en el total).</div>${p?`<div class="okb">💰 Tiene <b>${p}</b> presupuesto(s) esperando su respuesta.</div>`:''}${ids.length?'':'<p class="empty">Primero registre un vehículo en «Mis vehículos».</p>'}`+resTbl(R),resAct)};

/* ---------- Clientes y fichas (administrador) ---------- */
let ciQ='';
const findCI=q=>db.clientes.find(c=>{const a=c.ci.toUpperCase(),b=q.toUpperCase();return a==b||(!b.includes('-')&&a.split('-')[0]==b)});
const crearFicha=id=>{const c=by('clientes',id);c.ficha={num:'F-'+String(db.clientes.filter(x=>x.ficha).length+1).padStart(4,'0'),...stamp()};save();toast('Ficha '+c.ficha.num+' creada. Ya puede registrar su auto',1);go('cli')};
const fAcceso=cid=>{const c=by('clientes',cid);form('Crear acceso · '+esc(c.nombre),[
 {n:'u',l:'Usuario de acceso',w:'w2',a:'maxlength=15 autocomplete=off',v:v=>!/^[a-z][a-z0-9._]{2,14}$/.test(v)?'3 a 15 caracteres: minúsculas, números, punto o guion bajo; inicia con letra':db.users.some(x=>x.u==v)?'Ese usuario ya existe':''},
 {n:'p',l:'Contraseña',w:'w2',t:'password',a:'maxlength=20 autocomplete=new-password',v:v=>PW(v)}],{},d=>{db.users.push({u:d.u,p:d.p,rol:'Cliente',n:c.nombre,cid,activo:true,...stamp()});save();toast('Acceso creado',1);go('cli')})};
const fichaHTML=()=>{if(!ciQ)return'';const err=V.ci(ciQ);if(err)return`<p class="empty err-t">${err}</p>`;
 const c=findCI(ciQ);if(!c)return`<div class="okb no">No existe un cliente con CI <b>${esc(ciQ)}</b>. <button class="b" data-new="1">Crear cliente</button></div>`;
 const vs=db.vehiculos.filter(v=>v.cid==c.id),datos=`<b>${esc(c.nombre)}</b> · CI ${esc(c.ci)} · Cel. ${esc(c.tel)}${c.email?' · '+esc(c.email):''}`;
 if(!c.ficha)return`<div class="okb">✔ Cliente válido: ${datos}<br><br><button class="b" data-fi="${c.id}">Crear ficha</button></div>`;
 return`<section class="card"><div class="hd"><h2>Ficha ${c.ficha.num}</h2><div><button class="b2" data-ec="${c.id}">Editar datos</button> <button class="b" data-nv="${c.id}">+ Registrar auto</button>${db.users.some(u=>u.cid==c.id)?'':` <button class="b2" data-ac="${c.id}">Crear acceso</button>`}</div></div><p>${datos}<br>Usuario de acceso: <b>${esc(db.users.find(u=>u.cid==c.id)?.u||'sin crear')}</b><br><small>Ficha creada por ${esc(c.ficha.by)} · ${c.ficha.at}</small></p><br>`+tbl(['Placa','Vehículo','Año','Kilometraje',''],vs.map(v=>[esc(v.placa),esc(v.marca+' '+v.modelo),v.anio,kmF(v.km),`<button class="b2" data-ev="${v.id}">Editar</button>`]))+`</section>`};
VIEWS.cli=()=>{main(`<div class="hd"><h1>Clientes y vehículos</h1><button class="b" id="nc">+ Nuevo cliente</button></div><div class="sr"><input id="qci" maxlength="11" value="${esc(ciQ)}" placeholder="Buscar cliente por CI (ej. 4528731-LP)" aria-label="CI"><button class="b" id="bci">Buscar</button></div><div id="fc"></div>`+tbl(['CI','Cliente','Contacto','Ficha','Vehículos','Registro',''],db.clientes.map(c=>[esc(c.ci),`<b>${esc(c.nombre)}</b>`,esc(c.tel)+(c.email?`<br><small>${esc(c.email)}</small>`:''),c.ficha?c.ficha.num:'Sin ficha',db.vehiculos.filter(v=>v.cid==c.id).map(v=>`<span class="chip" title="${esc(v.marca+' '+v.modelo)}">${esc(v.placa)}</span>`).join(' ')||'—',tr(c),`<button class="b2" data-ver="${esc(c.ci)}">Ver</button>`])),
 e=>{const d=e.target.dataset,id=e.target.id;
  if(id=='nc')fCli();if(id=='bci')buscar();if(d.new)fCli(null,ciQ);if(d.fi)crearFicha(d.fi);if(d.ec)fCli(d.ec);if(d.nv)fVeh(d.nv);if(d.ev)fVeh(null,d.ev);if(d.ac)fAcceso(d.ac);if(d.ver){ciQ=d.ver;go('cli')}});
 const buscar=()=>{ciQ=$('#qci').value.trim();$('#fc').innerHTML=ciQ?fichaHTML():'<p class="empty err-t">Escriba el CI del cliente</p>'};
 $('#qci').onkeydown=e=>{if(e.key=='Enter')buscar()};$('#fc').innerHTML=fichaHTML()};
const NAV={Administrador:[['dash','Panel','🏠'],['cli','Clientes y vehículos','🚗'],['mec','Mecánicos','👷'],['res','Reservas','📅'],['asg','Asignar mecánico','🧑‍🔧'],['pre','Presupuestos','💰'],['his','Historial','🕘'],['rep','Repuestos','🔧'],['rpt','Reportes','📊']],Mecánico:[['dash','Panel','🏠'],['dx','Diagnóstico','🩺'],['km','Kilometraje','📟'],['mt','Informe final','🔧'],['his','Historial','🕘']],Cliente:[['dash','Mi panel','🏠'],['veh','Mis vehículos','🚗'],['mis','Mis servicios','📋'],['his','Historial','🕘']]};
const go=v=>{if(!NAV[me.rol].some(n=>n[0]==v))v='dash';cur=v;fillDemo();$$('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v==v));VIEWS[v]();if(v=='dash')notis()};
VIEWS.asg=vAsg;

/* ---------- Modo demostración: cambiar de rol sin contraseña ---------- */
const entrar=x=>{me=x;sessionStorage.setItem('me',JSON.stringify(me));boot()};
const demoUser=val=>{const t=val.slice(0,1),id=val.slice(2);
 if(t=='c'){const c=by('clientes',id),u=db.users.find(y=>y.cid==id);return{u:u?u.u:'',n:c.nombre,rol:'Cliente',cid:id,demo:true}}
 const x=db.users.find(y=>y.u==id);return{u:x.u,n:x.n,rol:x.rol,demo:true}};
function fillDemo(){const s=$('#dm');if(!s)return;const op=(v,t)=>`<option value="${v}">${esc(t)}</option>`;
 s.innerHTML=`<optgroup label="Administrador">${db.users.filter(u=>u.rol=='Administrador').map(u=>op('u:'+u.u,u.n)).join('')}</optgroup><optgroup label="Mecánicos">${mecs().map(u=>op('u:'+u.u,u.n)).join('')}</optgroup><optgroup label="Clientes">${db.clientes.map(c=>op('c:'+c.id,c.nombre)).join('')}</optgroup>`;
 s.value=me.rol=='Cliente'?'c:'+me.cid:'u:'+me.u}

/* ---------- Acceso por rol (RNF-02) ---------- */
const PW=v=>/^(?=.*[A-Za-z])(?=.*\d).{6,20}$/.test(v)?'':'De 6 a 20 caracteres, con letras y números';
const fReg=()=>form('Crear cuenta de cliente',[
 {n:'nombre',l:'Nombre completo',w:'w2',a:'maxlength=60',v:V.nom},
 {n:'ci',l:'CI',a:'maxlength=11',v:v=>V.ci(v)||(db.clientes.some(x=>x.ci.toUpperCase()==v.toUpperCase())?'Ya existe un cliente con ese CI':'')},
 {n:'tel',l:'Celular',a:'maxlength=8 inputmode=numeric',v:V.tel},
 {n:'email',l:'Correo (opcional)',w:'w2',t:'email',a:'maxlength=60',v:V.mail},
 {n:'u',l:'Usuario de acceso',w:'w2',a:'maxlength=15 autocomplete=off',v:v=>!/^[a-z][a-z0-9._]{2,14}$/.test(v)?'3 a 15 caracteres: minúsculas, números, punto o guion bajo; inicia con letra':db.users.some(x=>x.u==v)?'Ese usuario ya existe':''},
 {n:'p',l:'Contraseña',t:'password',a:'maxlength=20 autocomplete=new-password',dep:1,v:v=>!v?'Campo obligatorio':PW(v)},
 {n:'p2',l:'Confirmar contraseña',t:'password',a:'maxlength=20 autocomplete=new-password',dep:1,v:(v,a)=>v==a.p.trim()?'':'Las contraseñas no coinciden'}],{},d=>{
  const cid=uid('c'),a={by:d.nombre,at:now()};
  db.clientes.push({id:cid,ci:d.ci.toUpperCase(),nombre:d.nombre,tel:d.tel,email:d.email,...a});
  db.users.push({u:d.u,p:d.p,rol:'Cliente',n:d.nombre,cid,activo:true,...a});save();
  me={u:d.u,n:d.nombre,rol:'Cliente',cid};sessionStorage.setItem('me',JSON.stringify(me));
  boot();go('veh');toast('Cuenta creada. Registre ahora su vehículo',1)},null,null,'Crear cuenta');
function login(){const A=$('#app');A.className='lg';A.innerHTML=`<section class="hero"><p class="tag">Taller mecánico · La Paz</p><h1>Pistonia</h1><p>Reservas sin cruces, diagnósticos claros, costos conocidos antes de trabajar y el historial de cada vehículo a un clic.</p></section><form id="lf" class="card lf" novalidate><h2>Ingresar</h2><label class="f"><span>Usuario</span><input id="lu" autocomplete="username" maxlength="20"></label><label class="f"><span>Contraseña</span><input id="lp" type="password" autocomplete="current-password" maxlength="30"></label><em id="le"></em><button class="b">Entrar</button><button type="button" class="b2" id="reg">Crear cuenta de cliente</button><button type="button" class="b2" id="demo">🎭 Ingresar en modo demostración</button><p class="hint">Demo · Administrador: admin / admin123<br>Mecánico: carlos / mec123 · luis / mec123<br>Cliente: maria / cli123</p></form>`;
 $('#reg').onclick=()=>fReg();
 $('#demo').onclick=()=>entrar(demoUser('u:admin'));
 $('#lf').onsubmit=e=>{e.preventDefault();const u=$('#lu').value.trim().toLowerCase(),p=$('#lp').value,m=$('#le'),x=db.users.find(y=>y.u==u&&y.p==p);if(!u||!p)return m.textContent='Complete usuario y contraseña';if(!x)return m.textContent='Usuario o contraseña incorrectos';if(x.activo===false)return m.textContent='Usuario desactivado. Contacte al administrador';me={u:x.u,n:x.n,rol:x.rol,cid:x.cid};sessionStorage.setItem('me',JSON.stringify(me));boot()}}
function boot(){if(!me)return login();const A=$('#app');A.className='';A.innerHTML=`<aside><div class="logo">${LOGO}<b>Pistonia</b></div><nav>${NAV[me.rol].map(([k,l,i])=>`<a data-v="${k}" tabindex="0">${i} ${l}</a>`).join('')}</nav><div class="me"><small>${esc(me.rol)}</small><b>${esc(me.n)}</b>${me.demo?'<label class="f"><span>🎭 Modo demo · cambiar rol</span><select id="dm"></select></label>':''}<button class="b2" id="bk">Descargar respaldo</button><button class="b2" id="out">Salir</button></div></aside><main id="main"></main>`;
 $('nav').onclick=e=>e.target.dataset.v&&go(e.target.dataset.v);
 $('#bk').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:'application/json'}));a.download=`respaldo-pistonia-${ymd(new Date())}.json`;a.click()};
 if(me.demo)$('#dm').onchange=e=>entrar(demoUser(e.target.value));
 $('#out').onclick=()=>{sessionStorage.removeItem('me');me=null;login()};go('dash')}
boot();
