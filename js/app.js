'use strict';
/* PISTONIA · TPS Taller Mecánico · RF-01..RF-10, RNF-01..05 · datos en localStorage */
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],K='pistonia.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bs=n=>'Bs '+(+n||0).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
const p2=n=>String(n).padStart(2,'0'),ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,hm=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const now=()=>ymd(new Date())+' '+hm(),uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const S={by:'Sistema',at:'2026-01-01 08:00'};
const seed=()=>({
 users:[{u:'admin',p:'admin123',rol:'Administrador',n:'Administrador del taller'},{u:'carlos',p:'mec123',rol:'Mecánico',n:'Carlos Mamani',esp:'Motor'},{u:'luis',p:'mec123',rol:'Mecánico',n:'Luis Quispe',esp:'Frenos y suspensión'}],
 clientes:[{id:'c1',ci:'4528731-LP',nombre:'María Fernández Rojas',tel:'71234567',email:'maria@mail.com',...S}],
 vehiculos:[{id:'v1',cid:'c1',placa:'2845-KLM',marca:'Toyota',modelo:'Corolla',anio:2015,km:84300,...S}],
 provs:[{id:'p1',nom:'Autopartes Andina',tel:'22411122',ciudad:'La Paz',...S},{id:'p2',nom:'Repuestos El Alto',tel:'28233344',ciudad:'El Alto',...S}],
 repuestos:[{id:'r1',cod:'FR-001',nom:'Pastillas de freno',precio:180,pid:'p1',...S},{id:'r2',cod:'AC-010',nom:'Aceite 10W-40 (litro)',precio:55,pid:'p2',...S},{id:'r3',cod:'FL-020',nom:'Filtro de aceite',precio:45,pid:'p1',...S}],
 reservas:[],diags:[],mants:[],
 hist:[{id:'h1',vid:'v1',fecha:'2026-03-10',km:61000,costo:420,desc:'Cambio de pastillas de freno',by:'Carlos Mamani',at:'2026-03-10 11:00'}]});
let db=JSON.parse(localStorage.getItem(K)||'null')||seed(),me=JSON.parse(sessionStorage.getItem('me')||'null'),cur='dash';
const bk='pistonia.bk.'+ymd(new Date());if(!localStorage.getItem(bk))localStorage.setItem(bk,JSON.stringify(db)); // RNF-03 respaldo diario automático
const save=()=>localStorage.setItem(K,JSON.stringify(db)),by=(c,id)=>db[c].find(x=>x.id==id)||{},stamp=()=>({by:me.n,at:now()});
const mecs=()=>db.users.filter(u=>u.rol=='Mecánico'),mn=u=>db.users.find(x=>x.u==u)?.n||'—',tr=x=>x.by?`<small>${esc(x.by)} · ${x.at}</small>`:'—'; // RNF-05
const put=(col,id,d,p)=>{const o=id?by(col,id):null;o?Object.assign(o,d,stamp()):db[col].push({id:uid(p),...d,...stamp()});save()};
const toast=(m,ok)=>{const t=$('#toast');t.textContent=m;t.className='on '+(ok?'ok':'ko');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',3600)};
const LOGO='<svg viewBox="0 0 40 40" width="34" height="34"><circle cx="20" cy="20" r="18" fill="#e9f23d" stroke="#1b1a17" stroke-width="2.5"/><path d="M12 28V12h8a5 5 0 010 10h-8" fill="none" stroke="#1b1a17" stroke-width="3.5" stroke-linecap="round"/></svg>';

/* ---------- Validaciones ---------- */
const L_=`A-Za-zÁÉÍÓÚÜÑáéíóúüñ`,SL=['08:00','09:00','10:00','11:00','14:00','15:00','16:00','17:00'],np=v=>v.toUpperCase().replace(/^(\d{4})-?([A-Z]{3})$/,'$1-$2');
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
const busy=(a,ex)=>db.reservas.some(r=>r.id!=ex&&!['Cancelada','Rechazada'].includes(r.estado)&&r.fecha==a.fecha&&r.hora==a.hora&&(r.mec==a.mec||r.vid==a.vid)); // aislamiento: sin cruces de horario

/* ---------- UI helpers ---------- */
function modal(html,cls=''){const d=document.createElement('dialog');d.className=cls;d.innerHTML=html;document.body.append(d);d.addEventListener('close',()=>d.remove());d.onclick=e=>{if(e.target.dataset.x!=null)d.close()};d.showModal();return d}
function form(title,fields,vals,ok,after){
 const m=modal(`<h3>${title}</h3><form novalidate>${fields.map(f=>f.t=='reps'?'<div class="rp"></div>':`<label class="f ${f.w||''}"><span>${f.l}</span>${f.opts?`<select name="${f.n}">${f.opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`:f.t=='textarea'?`<textarea name="${f.n}" rows="3" ${f.a||''}></textarea>`:`<input name="${f.n}" type="${f.t||'text'}" ${f.a||''}>`}<em></em></label>`).join('')}<div class="act"><button type="button" class="b2" data-x>Cancelar</button><button class="b">Guardar</button></div></form>`);
 const fm=$('form',m),all=()=>Object.fromEntries(new FormData(fm));
 fields.forEach(f=>{const el=fm.elements[f.n];if(el)el.value=vals?.[f.n]??''});
 const chk=f=>{const el=fm.elements[f.n];if(!el)return'';const e=f.v?f.v(el.value.trim(),all()):'',l=el.closest('label');l.classList.toggle('err',!!e);$('em',l).textContent=e;return e};
 fm.addEventListener('input',e=>{const f=fields.find(x=>x.n==e.target.name);if(!f)return;chk(f);fields.filter(x=>x.dep&&x.n!=f.n&&fm.elements[x.n].value).forEach(chk)});
 fm.onsubmit=e=>{e.preventDefault();if(fields.map(chk).some(Boolean)){$('.err input,.err select,.err textarea',fm)?.focus();return toast('Corrija los campos marcados',0)}const d=all();for(const k in d)d[k]=d[k].trim();if(ok(d)!==false)m.close()};
 after?.(fm);return m}
const main=(h,fn)=>{const m=$('#main');m.innerHTML=h;m.onclick=fn||null;scrollTo(0,0)};
const tbl=(h,r)=>r.length?`<div class="tw"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="empty">Sin registros todavía.</p>';
const chip=e=>`<span class="chip s-${e}">${e}</span>`;

/* ---------- RF-01 Clientes y vehículos ---------- */
const fCli=id=>{const c=id?by('clientes',id):{};form(id?'Editar cliente':'Nuevo cliente',[
 {n:'ci',l:'CI',a:'maxlength=11',v:v=>V.ci(v)||(db.clientes.some(x=>x.id!=id&&x.ci.toUpperCase()==v.toUpperCase())?'Ya existe un cliente con ese CI':'')},
 {n:'nombre',l:'Nombre completo',a:'maxlength=60',v:V.nom},
 {n:'tel',l:'Celular',a:'maxlength=8 inputmode=numeric',v:V.tel},
 {n:'email',l:'Correo (opcional)',t:'email',a:'maxlength=60',v:V.mail}],c,d=>{d.ci=d.ci.toUpperCase();put('clientes',id,d,'c');toast('Cliente guardado',1);go('cli')})};
const fVeh=(cid,id)=>{const x=id?by('vehiculos',id):{};cid=cid||x.cid;form(`${id?'Editar':'Nuevo'} vehículo · ${esc(by('clientes',cid).nombre)}`,[
 {n:'placa',l:'Placa',a:'maxlength=8',v:v=>V.placa(v)||(db.vehiculos.some(y=>y.id!=id&&y.placa==np(v))?'Esa placa ya está registrada':'')},
 {n:'anio',l:'Año',a:'maxlength=4 inputmode=numeric',v:V.num(1980,new Date().getFullYear()+1)},
 {n:'marca',l:'Marca',a:'maxlength=30',v:V.txt(2,30)},{n:'modelo',l:'Modelo',a:'maxlength=30',v:V.txt(1,30)},
 {n:'km',l:'Kilometraje',w:'w2',a:'maxlength=6 inputmode=numeric',v:V.num(0,999999)}],x,d=>{d.placa=np(d.placa);d.anio=+d.anio;d.km=+d.km;put('vehiculos',id,{...d,cid},'v');toast('Vehículo guardado',1);go('cli')})};

/* ---------- RF-02/03 Reservas ---------- */
const fRes=()=>{if(!db.vehiculos.length)return toast('Primero registre un vehículo',0);const t=ymd(new Date());form('Nueva reserva',[
 {n:'vid',l:'Vehículo',w:'w2',opts:[['','Seleccione…'],...db.vehiculos.map(v=>[v.id,`${v.placa} · ${by('clientes',v.cid).nombre}`])],v:V.req,dep:0},
 {n:'fecha',l:'Fecha',t:'date',a:`min=${t}`,v:V.fecha},
 {n:'hora',l:'Hora',opts:[['','Seleccione…'],...SL.map(s=>[s,s])],dep:1,v:(v,a)=>!v?'Seleccione una hora':a.fecha==t&&v<=hm()?'Esa hora ya pasó':busy({...a,hora:v})?'Horario ocupado: el mecánico o el vehículo ya tiene cita':''},
 {n:'mec',l:'Mecánico asignado',w:'w2',opts:[['','Seleccione…'],...mecs().map(u=>[u.u,`${u.n} · ${u.esp}`])],v:V.req},
 {n:'motivo',l:'Motivo del servicio',t:'textarea',w:'w2',a:'maxlength=200',v:V.txt(5,200)}],{},d=>{put('reservas',null,{...d,estado:'Solicitada'},'r');toast('Reserva solicitada',1);go('res')})};
const resTbl=list=>tbl(['Fecha','Vehículo / Cliente','Motivo','Mecánico','Estado','Último movimiento','Acciones'],[...list].sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora)).map(r=>{const v=by('vehiculos',r.vid),E=r.estado,adm=me.rol=='Administrador',A=(a,t,c='b2')=>`<button class="${c}" data-a="${a}" data-id="${r.id}">${t}</button>`;
 const act=[adm&&E=='Solicitada'&&A('conf','Confirmar','b'),adm&&['Solicitada','Confirmada'].includes(E)&&A('can','Cancelar'),!adm&&E=='Confirmada'&&A('dx','Diagnosticar','b'),adm&&E=='Presupuestada'&&A('apr','Aprobó','b')+' '+A('rej','Rechazó'),['Presupuestada','Aprobada','Finalizada'].includes(E)&&A('doc','Documento'),!adm&&E=='Aprobada'&&A('mt','Mantenimiento','b')].filter(Boolean).join(' ');
 return[`<b>${r.fecha}</b><br>${r.hora}`,`<b>${esc(v.placa)}</b><br><small>${esc(by('clientes',v.cid).nombre)}</small>`,esc(r.motivo),esc(mn(r.mec)),chip(E),tr(r),act||'—']}));
const resAct=e=>{const b=e.target.closest('[data-a]');if(!b)return;const r=by('reservas',b.dataset.id),a=b.dataset.a;
 if(a=='conf'){if(busy(r,r.id))return toast('Conflicto: ya existe otra cita en ese horario',0);r.estado='Confirmada'}
 else if(a=='can'){if(!confirm('¿Cancelar esta reserva?'))return;r.estado='Cancelada'}
 else if(a=='apr'||a=='rej'){if(!confirm(a=='apr'?'¿El cliente aprobó el presupuesto?':'¿El cliente rechazó el presupuesto?'))return;r.estado=a=='apr'?'Aprobada':'Rechazada'}
 else return a=='doc'?docRes(r):a=='dx'?fDx(r):fMt(r);
 Object.assign(r,stamp());save();toast('Estado actualizado: '+r.estado,1);go(cur)};

/* ---------- RF-04/05 Diagnóstico y presupuesto · RF-06/07 Mantenimiento ---------- */
function repsUI(box,L,fm){const mano=()=>parseFloat(fm.elements.mano.value)||0,sum=()=>L.reduce((s,x)=>s+x.p*x.c,0),
 tot=()=>$('.tot',box).innerHTML=`Repuestos ${bs(sum())} + Mano de obra ${bs(mano())} = <b>${bs(sum()+mano())}</b>`,
 draw=()=>{box.innerHTML=`<span class="lb">Repuestos utilizados</span><div class="rr"><select>${db.repuestos.map(r=>`<option value="${r.id}">${esc(r.nom)} — ${bs(r.precio)}</option>`).join('')}</select><input type="number" min="1" max="99" value="1" aria-label="Cantidad"><button type="button" class="b2">Agregar</button></div><ul>${L.map((x,i)=>`<li>${x.c} × ${esc(x.n)} <b>${bs(x.p*x.c)}</b> <button type="button" class="lnk" data-i="${i}">quitar</button></li>`).join('')}</ul><p class="tot"></p>`;tot()};
 box.onclick=e=>{const t=e.target;if(t.dataset.i){L.splice(+t.dataset.i,1);draw()}else if(t.tagName=='BUTTON'){const q=+$('input',box).value,r=by('repuestos',$('select',box).value);if(!r.id)return;if(!Number.isInteger(q)||q<1||q>99)return toast('Cantidad inválida (1 a 99)',0);const x=L.find(y=>y.id==r.id);x?x.c=Math.min(99,x.c+q):L.push({id:r.id,n:r.nom,p:r.precio,c:q});draw()}};
 fm.addEventListener('input',e=>e.target.name=='mano'&&tot());draw()}
const fDx=r=>{const v=by('vehiculos',r.vid),h=db.hist.filter(x=>x.vid==v.id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0],L=[];
 form(`Diagnóstico · ${esc(v.placa)}<span class="ctx">${esc(v.marca+' '+v.modelo)} · ${v.km} km · Último servicio: ${h?esc(h.fecha+' — '+h.desc):'sin registros'}</span>`,[
 {n:'falla',l:'Falla detectada',t:'textarea',w:'w2',a:'maxlength=300',v:V.txt(5,300)},
 {n:'causa',l:'Causa probable',t:'textarea',w:'w2',a:'maxlength=300',v:V.txt(5,300)},
 {n:'trabajos',l:'Trabajos necesarios',t:'textarea',w:'w2',a:'maxlength=300',v:V.txt(5,300)},
 {n:'mano',l:'Mano de obra estimada (Bs)',w:'w2',a:'inputmode=decimal',v:V.money(50000)},{n:'rp',t:'reps'}],{},d=>{
  const mano=+d.mano;db.diags.push({id:uid('d'),rid:r.id,falla:d.falla,causa:d.causa,trabajos:d.trabajos,mano,reps:L,total:mano+L.reduce((s,x)=>s+x.p*x.c,0),...stamp()});
  r.estado='Presupuestada';Object.assign(r,stamp());save();toast('Diagnóstico registrado y presupuesto generado',1);go('job')},fm=>repsUI($('.rp',fm),L,fm))};
const fMt=r=>{const v=by('vehiculos',r.vid),dg=db.diags.find(x=>x.rid==r.id),L=JSON.parse(JSON.stringify(dg.reps));
 form(`Mantenimiento · ${esc(v.placa)}<span class="ctx">Presupuesto aprobado: ${bs(dg.total)}</span>`,[
 {n:'trabajos',l:'Trabajos ejecutados',t:'textarea',w:'w2',a:'maxlength=300',v:V.txt(5,300)},
 {n:'mano',l:'Mano de obra final (Bs)',a:'inputmode=decimal',v:V.money(50000)},
 {n:'km',l:'Kilometraje actual',a:'maxlength=6 inputmode=numeric',v:x=>V.num(v.km,999999)(x)},
 {n:'obs',l:'Observaciones (opcional)',t:'textarea',w:'w2',a:'maxlength=200',v:V.txt(0,200)},{n:'rp',t:'reps'}],{trabajos:dg.trabajos,mano:dg.mano,km:v.km},d=>{
  const snap=JSON.stringify(db);try{ // atomicidad: servicio + costo + historial + km se guardan juntos o ninguno
   const costo=+d.mano+L.reduce((s,x)=>s+x.p*x.c,0),f=ymd(new Date());
   db.mants.push({id:uid('m'),rid:r.id,trabajos:d.trabajos,reps:L,mano:+d.mano,costo,est:dg.total,km:+d.km,obs:d.obs,fecha:f,...stamp()});
   db.hist.push({id:uid('h'),vid:v.id,rid:r.id,fecha:f,km:+d.km,costo,desc:d.trabajos,...stamp()});
   v.km=+d.km;r.estado='Finalizada';Object.assign(r,stamp());save();toast(`Servicio finalizado · estimado ${bs(dg.total)} · final ${bs(costo)}`,1);go('job')
  }catch(x){db=JSON.parse(snap);toast('Error: no se guardó nada',0);return false}},fm=>repsUI($('.rp',fm),L,fm))};
function docRes(r){const v=by('vehiculos',r.vid),c=by('clientes',v.cid),d=db.diags.find(x=>x.rid==r.id),m=db.mants.find(x=>x.rid==r.id);if(!d)return toast('Aún no hay diagnóstico',0);const s=m||d;
 modal(`<div><h3>${m?'Orden de trabajo · Finalizada':'Presupuesto de servicio'}</h3><p><b>Pistonia · Taller Mecánico «El Pistón»</b> — La Paz, Bolivia</p><p>Cliente: <b>${esc(c.nombre)}</b> (CI ${esc(c.ci)}) · Vehículo: <b>${esc(v.placa)}</b> ${esc(v.marca+' '+v.modelo)}<br>Cita: ${r.fecha} ${r.hora} · Mecánico: ${esc(mn(r.mec))}</p><p><b>Falla:</b> ${esc(d.falla)}<br><b>Causa probable:</b> ${esc(d.causa)}<br><b>Trabajos:</b> ${esc(s.trabajos)}</p>`+tbl(['Detalle','Monto'],[...s.reps.map(x=>[`${x.c} × ${esc(x.n)}`,bs(x.p*x.c)]),['Mano de obra',bs(s.mano)],[`<b>Total ${m?'final':'estimado'}</b>`,`<b>${bs(s.total??s.costo)}</b>`]])+`<p><small>Emitido por ${esc(me.n)} · ${now()}</small></p><div class="act noprint"><button class="b2" data-x>Cerrar</button><button class="b" onclick="print()">Imprimir</button></div></div>`,'doc')}

/* ---------- RF-09 Repuestos y proveedores ---------- */
const fRep=id=>{if(!db.provs.length)return toast('Registre primero un proveedor',0);form(id?'Editar repuesto':'Nuevo repuesto',[
 {n:'cod',l:'Código (AA-123)',a:'maxlength=6',v:v=>/^[A-Za-z]{2}-\d{3}$/.test(v)?(db.repuestos.some(x=>x.id!=id&&x.cod==v.toUpperCase())?'Código ya registrado':''):'Formato: dos letras, guion y 3 números'},
 {n:'precio',l:'Precio unitario (Bs)',a:'inputmode=decimal',v:v=>V.money(99999)(v)||(+v>0?'':'Debe ser mayor a 0')},
 {n:'nom',l:'Nombre del repuesto',w:'w2',a:'maxlength=60',v:V.txt(3,60)},
 {n:'pid',l:'Proveedor',w:'w2',opts:[['','Seleccione…'],...db.provs.map(p=>[p.id,p.nom])],v:V.req}],id?by('repuestos',id):{},d=>{d.cod=d.cod.toUpperCase();d.precio=+d.precio;put('repuestos',id,d,'r');toast('Repuesto guardado',1);go('rep')})};
const fProv=id=>form(id?'Editar proveedor':'Nuevo proveedor',[
 {n:'nom',l:'Nombre',w:'w2',a:'maxlength=60',v:V.txt(3,60)},{n:'tel',l:'Teléfono',a:'maxlength=8 inputmode=numeric',v:v=>/^\d{7,8}$/.test(v)?'':'7 u 8 dígitos'},
 {n:'ciudad',l:'Ciudad',a:'maxlength=40',v:v=>new RegExp(`^[${L_} ]{3,40}$`).test(v)?'':'Solo letras (3 a 40)'}],id?by('provs',id):{},d=>{put('provs',id,d,'p');toast('Proveedor guardado',1);go('rep')});

/* ---------- Vistas ---------- */
const VIEWS={
 dash(){const t=ymd(new Date()),R=me.rol=='Mecánico'?db.reservas.filter(r=>r.mec==me.u):db.reservas,c=(...e)=>R.filter(r=>e.includes(r.estado)).length,k=(n,l)=>`<div class="kpi"><b>${n}</b>${l}</div>`;
  main(`<div><h1>Hola, ${esc(me.n.split(' ')[0])}</h1><p class="sub">${new Date().toLocaleDateString('es-BO',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div><div class="kpis">${k(R.filter(r=>r.fecha==t&&r.estado!='Cancelada').length,'Citas de hoy')}${k(c('Solicitada'),'Por confirmar')}${k(c('Confirmada'),'Por diagnosticar')}${k(c('Aprobada'),'En mantenimiento')}</div><section class="dark"><h2>Ruta del servicio</h2><div class="flow"><div><b>${c('Solicitada')}</b>P1 Gestión de reservas<br><small>Administrador</small></div><div><b>${c('Confirmada','Presupuestada')}</b>P2 Diagnóstico y presupuesto<br><small>Mecánico</small></div><div><b>${c('Aprobada')}</b>P3 Ejecución del mantenimiento<br><small>Mecánico</small></div><div><b>${c('Finalizada')}</b>P4 Registro del historial<br><small>Administrador</small></div></div></section>`)},
 cli(){main(`<div class="hd"><h1>Clientes y vehículos</h1><button class="b" id="nc">+ Nuevo cliente</button></div>`+tbl(['CI','Cliente','Contacto','Vehículos','Registro',''],db.clientes.map(c=>[esc(c.ci),`<b>${esc(c.nombre)}</b>`,esc(c.tel)+(c.email?`<br><small>${esc(c.email)}</small>`:''),db.vehiculos.filter(v=>v.cid==c.id).map(v=>`<button class="chip" title="Editar ${esc(v.marca+' '+v.modelo)}" data-ev="${v.id}">${esc(v.placa)}</button>`).join(' ')||'—',tr(c),`<button class="b2" data-ec="${c.id}">Editar</button> <button class="b2" data-nv="${c.id}">+ Vehículo</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nc')fCli();if(d.ec)fCli(d.ec);if(d.nv)fVeh(d.nv);if(d.ev)fVeh(null,d.ev)})},
 res(){main(`<div class="hd"><h1>Reservas</h1><button class="b" id="nr">+ Nueva reserva</button></div>`+resTbl(db.reservas),e=>{if(e.target.id=='nr')return fRes();resAct(e)})},
 job(){main('<h1>Mis trabajos</h1>'+resTbl(db.reservas.filter(r=>r.mec==me.u)),resAct)},
 his(){main(`<h1>Historial de mantenimiento</h1><label class="f"><span>Buscar por placa, CI o nombre</span><input id="q" maxlength="30" placeholder="Ej. 2845-KLM"></label><div id="hr" style="display:grid;gap:16px"></div>`);
  const draw=()=>{const q=$('#q').value.replace(/[^\p{L}\d\- ]/gu,'').toLowerCase();$('#hr').innerHTML=db.vehiculos.filter(v=>{const c=by('clientes',v.cid);return!q||[v.placa,c.ci,c.nombre].some(s=>s.toLowerCase().includes(q))}).map(v=>{const c=by('clientes',v.cid),H=db.hist.filter(h=>h.vid==v.id).sort((a,b)=>b.fecha.localeCompare(a.fecha));return`<section class="card"><div class="vh"><span class="plate">${esc(v.placa)}</span><div><b>${esc(v.marca)} ${esc(v.modelo)} ${v.anio}</b><br><small>${v.km.toLocaleString('es-BO')} km · ${esc(c.nombre)} · CI ${esc(c.ci)}</small></div></div>${H.length?`<ol class="tl">${H.map(h=>`<li><b>${h.fecha}</b> · ${h.km.toLocaleString('es-BO')} km · ${bs(h.costo)}<br>${esc(h.desc)}<br>${tr(h)}</li>`).join('')}</ol>`:'<p class="empty">Sin servicios registrados.</p>'}</section>`}).join('')||'<p class="empty">No se encontraron vehículos.</p>'};
  $('#q').oninput=draw;draw()},
 rep(){main(`<div class="hd"><h1>Catálogo de repuestos</h1><button class="b" id="nr">+ Repuesto</button></div>`+tbl(['Código','Repuesto','Precio','Proveedor','Registro',''],db.repuestos.map(r=>[esc(r.cod),esc(r.nom),bs(r.precio),esc(by('provs',r.pid).nom||'—'),tr(r),`<button class="b2" data-er="${r.id}">Editar</button>`]))+`<div class="hd"><h1>Proveedores</h1><button class="b" id="np">+ Proveedor</button></div>`+tbl(['Proveedor','Teléfono','Ciudad','Registro',''],db.provs.map(p=>[esc(p.nom),esc(p.tel),esc(p.ciudad),tr(p),`<button class="b2" data-ep="${p.id}">Editar</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nr')fRep();if(e.target.id=='np')fProv();if(d.er)fRep(d.er);if(d.ep)fProv(d.ep)})},
 rpt(){const t=ymd(new Date());main(`<h1>Reportes operativos</h1><section class="card"><h2>Reservas del día</h2><label class="f"><span>Fecha</span><input type="date" id="d1" value="${t}"></label><div id="o1"></div></section><section class="card"><h2>Servicios realizados</h2><div class="rng"><label class="f"><span>Desde</span><input type="date" id="d2" value="${t.slice(0,8)}01"></label><label class="f"><span>Hasta</span><input type="date" id="d3" value="${t}"></label></div><div id="o2"></div></section><div><button class="b noprint" onclick="print()">Imprimir reporte</button></div>`);
  const a=()=>{const d=$('#d1').value;$('#o1').innerHTML=d?tbl(['Hora','Vehículo','Mecánico','Estado'],db.reservas.filter(r=>r.fecha==d&&r.estado!='Cancelada').sort((x,y)=>x.hora.localeCompare(y.hora)).map(r=>[r.hora,esc(by('vehiculos',r.vid).placa),esc(mn(r.mec)),chip(r.estado)])):'<p class="empty err-t">Seleccione una fecha</p>'},
  b=()=>{const f=$('#d2').value,g=$('#d3').value;if(!f||!g||f>g)return $('#o2').innerHTML='<p class="empty err-t">Rango inválido: «Desde» debe ser menor o igual a «Hasta»</p>';const M=db.mants.filter(m=>m.fecha>=f&&m.fecha<=g);$('#o2').innerHTML=tbl(['Fecha','Vehículo','Trabajos','Estimado','Final'],M.map(m=>[m.fecha,esc(by('vehiculos',by('reservas',m.rid).vid).placa),esc(m.trabajos),bs(m.est),bs(m.costo)]))+`<p class="sum">${M.length} servicios · Total <b>${bs(M.reduce((s,m)=>s+m.costo,0))}</b></p>`};
  $('#d1').oninput=a;$('#d2').oninput=$('#d3').oninput=b;a();b()}};
const NAV={Administrador:[['dash','Panel'],['cli','Clientes y vehículos'],['res','Reservas'],['his','Historial'],['rep','Repuestos'],['rpt','Reportes']],Mecánico:[['dash','Panel'],['job','Mis trabajos'],['his','Historial']]};
const go=v=>{cur=v;$$('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v==v));VIEWS[v]()};

/* ---------- Acceso por rol (RNF-02) ---------- */
function login(){const A=$('#app');A.className='lg';A.innerHTML=`<section class="hero"><p class="tag">Taller mecánico · La Paz</p><h1>Pistonia</h1><p>Reservas sin cruces, diagnósticos claros, costos conocidos antes de trabajar y el historial de cada vehículo a un clic.</p></section><form id="lf" class="card lf" novalidate><h2>Ingresar</h2><label class="f"><span>Usuario</span><input id="lu" autocomplete="username" maxlength="20"></label><label class="f"><span>Contraseña</span><input id="lp" type="password" autocomplete="current-password" maxlength="30"></label><em id="le"></em><button class="b">Entrar</button><p class="hint">Demo · Administrador: admin / admin123<br>Mecánico: carlos / mec123 · luis / mec123</p></form>`;
 $('#lf').onsubmit=e=>{e.preventDefault();const u=$('#lu').value.trim().toLowerCase(),p=$('#lp').value,m=$('#le'),x=db.users.find(y=>y.u==u&&y.p==p);if(!u||!p)return m.textContent='Complete usuario y contraseña';if(!x)return m.textContent='Usuario o contraseña incorrectos';me={u:x.u,n:x.n,rol:x.rol};sessionStorage.setItem('me',JSON.stringify(me));boot()}}
function boot(){if(!me)return login();const A=$('#app');A.className='';A.innerHTML=`<aside><div class="logo">${LOGO}<b>Pistonia</b></div><nav>${NAV[me.rol].map(([k,l])=>`<a data-v="${k}" tabindex="0">${l}</a>`).join('')}</nav><div class="me"><small>${esc(me.rol)}</small><b>${esc(me.n)}</b><button class="b2" id="bk">Descargar respaldo</button><button class="b2" id="out">Salir</button></div></aside><main id="main"></main>`;
 $('nav').onclick=e=>e.target.dataset.v&&go(e.target.dataset.v);
 $('#bk').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:'application/json'}));a.download=`respaldo-pistonia-${ymd(new Date())}.json`;a.click()};
 $('#out').onclick=()=>{sessionStorage.removeItem('me');me=null;login()};go('dash')}
boot();
