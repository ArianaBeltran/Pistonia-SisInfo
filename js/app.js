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
const busy=(a,ex)=>db.reservas.some(r=>r.id!=ex&&r.estado!='Cancelada'&&r.fecha==a.fecha&&Math.abs(mins(r.hora)-mins(a.hora))<60&&(r.mec==a.mec||r.vid==a.vid)); // el mecánico (o vehículo) queda ocupado 1 h desde el inicio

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
const fCli=id=>{const c=id?by('clientes',id):{};form(id?'Editar cliente':'Nuevo cliente',[
 {n:'ci',l:'CI',a:'maxlength=11',v:v=>V.ci(v)||(db.clientes.some(x=>x.id!=id&&x.ci.toUpperCase()==v.toUpperCase())?'Ya existe un cliente con ese CI':'')},
 {n:'nombre',l:'Nombre completo',a:'maxlength=60',v:V.nom},
 {n:'tel',l:'Celular',a:'maxlength=8 inputmode=numeric',v:V.tel},
 {n:'email',l:'Correo (opcional)',t:'email',a:'maxlength=60',v:V.mail}],c,d=>{d.ci=d.ci.toUpperCase();put('clientes',id,d,'c');toast('Cliente guardado',1);go('cli')})};
const fVeh=(cid,id)=>{const x=id?by('vehiculos',id):{};cid=cid||x.cid;form(`${id?'Editar':'Nuevo'} vehículo · ${esc(by('clientes',cid).nombre)}`,[
 {n:'placa',l:'Placa',a:'maxlength=8',v:v=>V.placa(v)||(db.vehiculos.some(y=>y.id!=id&&y.placa==np(v))?'Esa placa ya está registrada':'')},
 {n:'anio',l:'Año',a:'maxlength=4 inputmode=numeric',v:V.num(1980,new Date().getFullYear()+1)},
 {n:'marca',l:'Marca',a:'maxlength=30',v:V.txt(2,30)},{n:'modelo',l:'Modelo',a:'maxlength=30',v:V.txt(1,30)},
 {n:'km',l:'Kilometraje',w:'w2',a:'maxlength=6 inputmode=numeric',v:V.num(0,999999)}],x,d=>{d.placa=np(d.placa);d.anio=+d.anio;d.km=+d.km;put('vehiculos',id,{...d,cid},'v');toast('Vehículo guardado',1);go(cur)})};

/* ---------- P1 Gestión de reservas (RF-02/03) ---------- */
const ROL=()=>`<span class="rol">Rol: ${me.rol}</span>`,lastH=id=>db.hist.filter(x=>x.vid==id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
const TL=v=>{const l=v.split('\n').map(s=>s.trim()).filter(Boolean);return!l.length?'Ingrese al menos un trabajo':l.length>10?'Máximo 10 trabajos':l.some(s=>s.length<3||s.length>80)?'Cada trabajo debe tener entre 3 y 80 caracteres':''};
const fRes=()=>{const t=ymd(new Date());form('',[
 {n:'cid',l:'Cliente',opts:[['','Seleccionar cliente'],...db.clientes.map(c=>[c.id,c.nombre])],v:V.req},
 {n:'ci',l:'CI',a:'readonly placeholder="Se completa solo"'},
 {n:'vid',l:'Vehículo',opts:[['','Seleccionar vehículo']],v:V.req},
 {n:'placa',l:'Placa',a:'readonly placeholder="Se completa solo"'},
 {n:'fecha',l:'Fecha',t:'date',a:`min=${t}`,v:V.fecha},
 {n:'hora',l:'Hora',opts:[['','Seleccionar hora'],...SL.map(s=>[s,s])],dep:1,v:(v,a)=>!v?'Seleccione una hora':a.fecha==t&&v<=hm()?'Esa hora ya pasó':busy({...a,hora:v})?'Horario ocupado: se cruza con otra cita (cada diagnóstico dura 1 hora)':''},
 {n:'motivo',l:'Motivo de consulta',t:'textarea',a:'maxlength=200',v:V.txt(5,200)},
 {n:'mec',l:'Mecánico asignado',opts:[['','Seleccionar mecánico'],...mecs().map(u=>[u.u,`${u.n} · ${u.esp}`])],v:V.req}],{},d=>{const{cid,ci,placa,...x}=d;put('reservas',null,{...x,estado:'Solicitada'},'r');toast('Reserva solicitada',1);go('res')},fm=>{
 const E=n=>fm.elements[n],av=$('#av'),
 sync=()=>{const c=by('clientes',E('cid').value),vs=db.vehiculos.filter(v=>v.cid==c.id);E('ci').value=c.ci||'';E('placa').value='';E('vid').innerHTML=`<option value="">${vs.length||!c.id?'Seleccionar vehículo':'Cliente sin vehículos'}</option>`+vs.map(v=>`<option value="${v.id}">${esc(v.marca+' '+v.modelo)}</option>`).join('')},
 pa=()=>{const f=E('fecha').value,m=E('mec').value;if(V.fecha(f)||!m)return av.innerHTML='<h3>Disponibilidad</h3><p>Seleccione una fecha válida y un mecánico para ver los horarios libres.</p>';
  const F=SL.filter(h=>!(f==t&&h<=hm())&&!busy({fecha:f,hora:h,mec:m,vid:E('vid').value})),B=db.reservas.filter(r=>r.fecha==f&&r.mec==m&&r.estado!='Cancelada').map(r=>r.hora).sort().map(h=>h+'–'+fin(h)).join(', '),N=B?`<br>Ocupado: ${B}`:'';
  av.innerHTML=F.length?`<div class="okb"><b>✔ Horario disponible</b><br>Cada diagnóstico dura 1 hora${N}</div><p>Horas libres (clic para elegir):</p><div class="slots">${F.map(h=>`<button type="button" class="chip" data-h="${h}" title="${h} a ${fin(h)}">${h}</button>`).join('')}</div>`:'<div class="okb no"><b>✖ Sin horarios libres</b><br>Pruebe otra fecha u otro mecánico.${N}</div>'};
 E('cid').addEventListener('change',()=>{sync();pa()});E('vid').addEventListener('change',()=>{E('placa').value=by('vehiculos',E('vid').value).placa||'';pa()});fm.addEventListener('input',pa);
 av.onclick=e=>{const h=e.target.dataset.h;if(h){E('hora').value=h;E('hora').dispatchEvent(new Event('input',{bubbles:true}))}};sync();pa()},$('#rf'),'Guardar reserva')};
const BASE=50; // costo base del diagnóstico (Bs)
const resTbl=list=>tbl(['Fecha','Vehículo / Cliente','Motivo','Mecánico','Estado','Último movimiento','Acciones'],[...list].sort((a,b)=>(b.fecha+b.hora).localeCompare(a.fecha+a.hora)).map(r=>{const v=by('vehiculos',r.vid),E=r.estado,adm=me.rol=='Administrador',A=(a,t,c='b2')=>`<button class="${c}" data-a="${a}" data-id="${r.id}">${t}</button>`;
 const cl=me.rol=='Cliente',act=[adm&&E=='Solicitada'&&A('conf','Confirmar','b'),adm&&['Solicitada','Confirmada'].includes(E)&&A('can','Cancelar'),me.rol=='Mecánico'&&E=='Confirmada'&&A('dx','Diagnosticar','b'),adm&&E=='Diagnosticada'&&A('pre','Elaborar presupuesto','b'),cl&&E=='Presupuestada'&&A('apr','Aprobar presupuesto','b')+' '+A('rej','Rechazar'),(adm||cl)&&['Presupuestada','Aprobada','Rechazada','Finalizada'].includes(E)&&A('doc',cl?'Ver presupuesto':'Documento'),me.rol=='Mecánico'&&E=='Aprobada'&&A('mt','Informe final','b')].filter(Boolean).join(' ');
 return[`<b>${r.fecha}</b><br>${r.hora}–${fin(r.hora)}`,`<b>${esc(v.placa)}</b><br><small>${esc(by('clientes',v.cid).nombre)}</small>`,esc(r.motivo),esc(mn(r.mec)),chip(E),tr(r),act||'—']}));
const resAct=e=>{const b=e.target.closest('[data-a]');if(!b)return;const r=by('reservas',b.dataset.id),a=b.dataset.a,rol=me.rol,
 P={Administrador:['conf','can','pre','doc'],Mecánico:['dx','mt'],Cliente:['apr','rej','doc']};
 if(!P[rol].includes(a))return toast('Acción no permitida para su rol',0);
 if(rol=='Mecánico'&&r.mec!=me.u)return toast('Esta reserva está asignada a otro mecánico',0);
 if(rol=='Cliente'&&by('vehiculos',r.vid).cid!=me.cid)return toast('Esta reserva no le pertenece',0);
 if(a=='conf'){if(busy(r,r.id))return toast('Conflicto: ya existe otra cita en ese horario',0);r.estado='Confirmada'}
 else if(a=='can'){if(!confirm('¿Cancelar esta reserva?'))return;r.estado='Cancelada'}
 else if(a=='apr'){if(r.estado!='Presupuestada')return toast('Este presupuesto ya fue respondido',0);const q=db.pres.find(x=>x.rid==r.id);
  if(!confirm(`¿Aprueba el presupuesto por ${bs(q.total)}? Incluye el diagnóstico (${bs(BASE)}). El mecánico realizará el trabajo.`))return;r.estado='Aprobada'}
 else if(a=='rej'){if(r.estado!='Presupuestada')return toast('Este presupuesto ya fue respondido',0);
  if(!confirm(`Si rechaza el presupuesto deberá pagar igualmente el diagnóstico (${bs(BASE)}). ¿Desea rechazarlo?`))return;const d=db.diags.find(x=>x.rid==r.id);
  db.hist.push({id:uid('h'),vid:r.vid,rid:r.id,fecha:ymd(new Date()),km:d.km,costo:BASE,desc:'Diagnóstico pagado (presupuesto rechazado por el cliente)',by:mn(r.mec),at:now()});r.estado='Rechazada'}
 else return a=='doc'?docRes(r):a=='pre'?pPre(r):a=='dx'?pDx(r):pMt(r);
 Object.assign(r,stamp());save();toast('Estado actualizado: '+r.estado,1);go(cur)};

/* ---------- Repuestos que pide el mecánico ---------- */
function reqUI(box,L){const draw=()=>{box.innerHTML=`<h2>Repuestos que necesita</h2><div class="rr"><input maxlength="60" placeholder="Nombre del repuesto" aria-label="Repuesto"><input type="number" min="1" max="99" value="1" aria-label="Cantidad"><button type="button" class="b2">Agregar</button></div><em></em><ul>${L.map((x,i)=>`<li>${x.c} × ${esc(x.n)} <button type="button" class="lnk" data-i="${i}">quitar</button></li>`).join('')||'<li>Ninguno</li>'}</ul>`};
 box.onclick=e=>{const t=e.target;if(t.dataset.i){L.splice(+t.dataset.i,1);draw()}else if(t.tagName=='BUTTON'){const[n,q]=$$('input',box),nm=n.value.trim(),c=+q.value,er=!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ()\/.\-]{3,60}$/.test(nm)?'Nombre del repuesto: 3 a 60 caracteres':!Number.isInteger(c)||c<1||c>99?'Cantidad de 1 a 99':L.length>=15?'Máximo 15 repuestos':'';if(er)return $('em',box).textContent=er;L.push({n:nm,c});draw()}};draw()}

/* ---------- P2 Diagnóstico (mecánico) ---------- */
const pDx=r=>{const v=by('vehiculos',r.vid),c=by('clientes',v.cid),h=lastH(v.id),L=[];
 main(`<h1 class="ph">P2. Diagnóstico del vehículo ${ROL()}</h1><div class="bar">🚗 <b>Vehículo: ${esc(v.marca+' '+v.modelo)}</b> | <b>Placa: ${esc(v.placa)}</b> | Cliente: ${esc(c.nombre)}<br>Costo base del diagnóstico: <b>${bs(BASE)}</b> · <small>Último servicio: ${h?esc(h.fecha+' — '+h.desc):'sin registros'}</small></div><div id="df" class="card one"></div>`);
 form('',[
 {n:'km',l:'Kilometraje (km)',a:'maxlength=6 inputmode=numeric',v:x=>V.num(v.km,999999)(x)},
 {n:'falla',l:'Falla detectada',t:'textarea',a:'maxlength=300',v:V.txt(5,300)},
 {n:'causa',l:'Causa probable',t:'textarea',a:'maxlength=300',v:V.txt(5,300)},
 {n:'hecho',l:'Qué se hizo en el diagnóstico',t:'textarea',a:'maxlength=400',v:V.txt(5,400)},
 {n:'trabajos',l:'Trabajos necesarios para reparar (uno por línea)',t:'textarea',a:'maxlength=600 placeholder="Un trabajo por línea"',v:TL},
 {n:'rp',t:'reps'}],{km:v.km},d=>{
  db.diags.push({id:uid('d'),rid:r.id,km:+d.km,falla:d.falla,causa:d.causa,hecho:d.hecho,trabajos:d.trabajos.split('\n').map(s=>s.trim()).filter(Boolean),pedidos:L.map(x=>({...x})),base:BASE,...stamp()});
  r.estado='Diagnosticada';Object.assign(r,stamp());save();toast('Diagnóstico enviado al administrador',1);go('dx')},
 fm=>reqUI($('.rp',fm),L),$('#df'),'Enviar diagnóstico')};

/* ---------- Presupuesto (administrador) ---------- */
const rowErr=x=>!/^.{3,60}$/.test(String(x.n).trim())?'n':!x.pid?'pid':(V.money(99999)(String(x.p).trim())||!(+x.p>0))?'p':V.num(1,99)(String(x.c).trim())?'c':'';
const pPre=r=>{const v=by('vehiculos',r.vid),c=by('clientes',v.cid),d=db.diags.find(x=>x.rid==r.id),R=d.pedidos.map(x=>({n:x.n,c:x.c,pid:'',p:''}));
 main(`<h1 class="ph">Elaborar presupuesto ${ROL()}</h1><div class="bar">🚗 <b>${esc(v.marca+' '+v.modelo)}</b> | Placa: <b>${esc(v.placa)}</b> | Cliente: ${esc(c.nombre)} | Mecánico: ${esc(mn(r.mec))}</div><section class="card"><h2>Diagnóstico del mecánico</h2><p><b>Kilometraje:</b> ${d.km} km<br><b>Falla:</b> ${esc(d.falla)}<br><b>Causa probable:</b> ${esc(d.causa)}<br><b>Qué se hizo:</b> ${esc(d.hecho)}<br><b>Trabajos necesarios:</b> ${esc(d.trabajos.join(', '))}</p></section><section class="card"><h2>Repuestos y proveedor</h2><div id="pr"></div><p><button class="b2" id="ar">+ Agregar repuesto</button></p></section><section class="card"><label class="f"><span>Mano de obra (Bs)</span><input id="mo" inputmode="decimal" maxlength="8" value="0"><em></em></label><p class="tot" id="tt" style="margin:12px 0"></p><em id="pe"></em><div class="act"><button class="b2" id="ca">Cancelar</button><button class="b" id="gp">Guardar presupuesto</button></div></section>`);
 const sum=()=>R.reduce((s,x)=>s+(+x.p||0)*(+x.c||0),0),mo=()=>parseFloat($('#mo').value)||0,
 tt=()=>$('#tt').innerHTML=`Diagnóstico ${bs(BASE)} + Repuestos ${bs(sum())} + Mano de obra ${bs(mo())} = <b>${bs(BASE+sum()+mo())}</b>`,
 draw=()=>{$('#pr').innerHTML=`<div class="tw"><table><thead><tr><th>Repuesto</th><th>Proveedor</th><th>Precio unit. (Bs)</th><th>Cant.</th><th></th></tr></thead><tbody>${R.map((x,i)=>`<tr><td><input data-i="${i}" data-k="n" value="${esc(x.n)}" maxlength="60" list="cat" aria-label="Repuesto"></td><td><select data-i="${i}" data-k="pid" aria-label="Proveedor"><option value="">Seleccione</option>${db.provs.map(p=>`<option value="${p.id}" ${p.id==x.pid?'selected':''}>${esc(p.nom)}</option>`).join('')}</select></td><td><input data-i="${i}" data-k="p" value="${esc(x.p)}" inputmode="decimal" maxlength="8" aria-label="Precio"></td><td><input data-i="${i}" data-k="c" value="${esc(x.c)}" inputmode="numeric" maxlength="2" aria-label="Cantidad"></td><td><button class="lnk" data-del="${i}">quitar</button></td></tr>`).join('')||'<tr><td colspan="5">Sin repuestos (solo mano de obra)</td></tr>'}</tbody></table></div><datalist id="cat">${db.repuestos.map(x=>`<option value="${esc(x.nom)}">`).join('')}</datalist>`;tt()};
 $('#pr').oninput=e=>{const t=e.target,i=t.dataset.i;if(i==null)return;R[i][t.dataset.k]=t.value;tt()};
 $('#pr').onchange=e=>{const t=e.target,i=t.dataset.i;if(i==null||t.dataset.k!='n')return;const k=db.repuestos.find(x=>x.nom.toLowerCase()==t.value.trim().toLowerCase());if(k&&!R[i].p){R[i].pid=k.pid;R[i].p=k.precio;draw()}}; // autocompleta desde el catálogo
 $('#pr').onclick=e=>{if(e.target.dataset.del!=null){R.splice(+e.target.dataset.del,1);draw()}};
 $('#ar').onclick=()=>{if(R.length>=15)return toast('Máximo 15 repuestos',0);R.push({n:'',c:1,pid:'',p:''});draw()};
 $('#mo').oninput=tt;$('#ca').onclick=()=>go(cur);
 $('#gp').onclick=()=>{const bad=R.map(rowErr),m=V.money(50000)($('#mo').value.trim()),l=$('#mo').closest('label');l.classList.toggle('err',!!m);$('em',l).textContent=m;
  $$('#pr [data-i]').forEach(el=>el.classList.toggle('bad',bad[el.dataset.i]==el.dataset.k));
  if(bad.some(Boolean)||m){$('#pe').textContent='Complete correctamente los campos marcados en rojo';return toast('Corrija los campos marcados',0)}
  $('#pe').textContent='';const items=R.map(x=>({n:x.n.trim(),c:+x.c,p:+x.p,pid:x.pid})),mano=+$('#mo').value,total=BASE+sum()+mano;
  db.pres.push({id:uid('q'),rid:r.id,items,mano,base:BASE,total,...stamp()});r.estado='Presupuestada';Object.assign(r,stamp());save();toast('Presupuesto enviado al cliente: '+bs(total),1);go('pre')};
 draw()};

/* ---------- P3 Informe del trabajo final (mecánico) ---------- */
const pMt=r=>{const v=by('vehiculos',r.vid),q=db.pres.find(x=>x.rid==r.id),N='#'+String(db.pres.indexOf(q)+1).padStart(6,'0');
 main(`<h1 class="ph">P3. Informe del trabajo final ${ROL()}</h1><div class="bar">📄 <b>Presupuesto aprobado: ${N}</b> | Vehículo: ${esc(v.marca+' '+v.modelo)} – Placa: ${esc(v.placa)}<br><small>Registre solo los repuestos que realmente utilizó (0 si no usó alguno).</small></div><div id="mf" class="card one"></div>`);
 form('',[{n:'hecho',l:'Trabajo realizado',t:'textarea',a:'maxlength=400',v:V.txt(5,400)},
 ...q.items.map((x,i)=>({n:'u'+i,l:`${esc(x.n)} — cantidad usada (presupuestado: ${x.c})`,a:'inputmode=numeric maxlength=2',v:t=>V.num(0,x.c)(t)})),
 {n:'km',l:'Kilometraje actual',a:'maxlength=6 inputmode=numeric',v:x=>V.num(v.km,999999)(x)},
 {n:'obs',l:'Observaciones (opcional)',t:'textarea',a:'maxlength=200',v:V.txt(0,200)}],
 {km:v.km,...Object.fromEntries(q.items.map((x,i)=>['u'+i,x.c]))},d=>{const snap=JSON.stringify(db);
  try{const f=ymd(new Date()),reps=q.items.map((x,i)=>({n:x.n,p:x.p,c:+d['u'+i]})).filter(x=>x.c>0),costo=q.base+q.mano+reps.reduce((a,x)=>a+x.p*x.c,0); // atomicidad: todo o nada
   db.mants.push({id:uid('m'),rid:r.id,hecho:d.hecho,reps,base:q.base,mano:q.mano,costo,est:q.total,km:+d.km,obs:d.obs,fecha:f,...stamp()});
   db.hist.push({id:uid('h'),vid:v.id,rid:r.id,fecha:f,km:+d.km,costo,desc:d.hecho,...stamp()});
   v.km=+d.km;r.estado='Finalizada';Object.assign(r,stamp());save();toast(`Informe registrado · presupuestado ${bs(q.total)} · final ${bs(costo)}`,1);go('mt')
  }catch(x){db=JSON.parse(snap);toast('Error: no se guardó nada',0);return false}},null,$('#mf'),'Finalizar trabajo')};

/* ---------- Documento imprimible ---------- */
function docRes(r){const v=by('vehiculos',r.vid),c=by('clientes',v.cid),d=db.diags.find(x=>x.rid==r.id),q=db.pres.find(x=>x.rid==r.id),m=db.mants.find(x=>x.rid==r.id);if(!d||!q)return toast('Aún no hay presupuesto',0);
 const rej=r.estado=='Rechazada',S=rej?[['Diagnóstico (costo base)',bs(BASE)]]:m?[['Diagnóstico',bs(m.base)],...m.reps.map(x=>[`${x.c} × ${esc(x.n)}`,bs(x.p*x.c)]),['Mano de obra',bs(m.mano)]]:[['Diagnóstico',bs(q.base)],...q.items.map(x=>[`${x.c} × ${esc(x.n)} <small>(${esc(by('provs',x.pid).nom||'—')})</small>`,bs(x.p*x.c)]),['Mano de obra',bs(q.mano)]],tot=rej?BASE:m?m.costo:q.total;
 modal(`<div><h3>${rej?'Comprobante de diagnóstico':m?'Orden de trabajo · Finalizada':'Presupuesto de servicio'}</h3><p><b>Pistonia · Taller Mecánico «El Pistón»</b> — La Paz, Bolivia</p><p>Cliente: <b>${esc(c.nombre)}</b> (CI ${esc(c.ci)}) · Vehículo: <b>${esc(v.placa)}</b> ${esc(v.marca+' '+v.modelo)}<br>Cita: ${r.fecha} ${r.hora}–${fin(r.hora)} · Mecánico: ${esc(mn(r.mec))}</p><p><b>Falla:</b> ${esc(d.falla)}<br><b>Causa probable:</b> ${esc(d.causa)}${m?`<br><b>Trabajo realizado:</b> ${esc(m.hecho)}`:rej?'<br><b>Presupuesto no aprobado por el cliente</b>':`<br><b>Trabajos necesarios:</b> ${esc(d.trabajos.join(', '))}`}</p>`+tbl(['Detalle','Monto'],[...S,[`<b>${rej||m?'Total a pagar':'Total presupuestado'}</b>`,`<b>${bs(tot)}</b>`]])+`<p><small>Emitido por ${esc(me.n)} · ${now()}</small></p><div class="act noprint"><button class="b2" data-x>Cerrar</button><button class="b" onclick="print()">Imprimir</button></div></div>`,'doc')}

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
 {n:'pid',l:'Proveedor',w:'w2',opts:[['','Seleccione…'],...db.provs.map(p=>[p.id,p.nom])],v:V.req}],id?by('repuestos',id):{},d=>{d.cod=d.cod.toUpperCase();d.precio=+d.precio;put('repuestos',id,d,'r');toast('Repuesto guardado',1);go('rep')})};
const fProv=id=>form(id?'Editar proveedor':'Nuevo proveedor',[
 {n:'nom',l:'Nombre',w:'w2',a:'maxlength=60',v:V.txt(3,60)},{n:'tel',l:'Teléfono',a:'maxlength=8 inputmode=numeric',v:v=>/^\d{7,8}$/.test(v)?'':'7 u 8 dígitos'},
 {n:'ciudad',l:'Ciudad',a:'maxlength=40',v:v=>new RegExp(`^[${L_} ]{3,40}$`).test(v)?'':'Solo letras (3 a 40)'}],id?by('provs',id):{},d=>{put('provs',id,d,'p');toast('Proveedor guardado',1);go('rep')});

/* ---------- Vistas ---------- */
const VIEWS={
 dash(){const t=ymd(new Date()),R=me.rol=='Mecánico'?db.reservas.filter(r=>r.mec==me.u):db.reservas,c=(...e)=>R.filter(r=>e.includes(r.estado)).length,k=(n,l)=>`<div class="kpi"><b>${n}</b>${l}</div>`;
  main(`<div><h1>Hola, ${esc(me.n.split(' ')[0])}</h1><p class="sub">${new Date().toLocaleDateString('es-BO',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div><div class="kpis">${k(R.filter(r=>r.fecha==t&&r.estado!='Cancelada').length,'Citas de hoy')}${k(c('Solicitada'),'Por confirmar')}${k(c('Confirmada'),'Por diagnosticar')}${k(c('Diagnosticada'),'Por presupuestar')}${k(c('Aprobada','En ejecución'),'En mantenimiento')}</div><section class="dark"><h2>Ruta del servicio</h2><div class="flow"><div><b>${c('Solicitada')}</b>P1 Gestión de reservas<br><small>Administrador</small></div><div><b>${c('Confirmada','Diagnosticada','Presupuestada')}</b>P2 Diagnóstico y presupuesto<br><small>Mecánico</small></div><div><b>${c('Aprobada','En ejecución')}</b>P3 Ejecución del mantenimiento<br><small>Mecánico</small></div><div><b>${c('Finalizada')}</b>P4 Registro del historial<br><small>Administrador</small></div></div></section>`)},
 mec(){main(`<div class="hd"><h1>Mecánicos</h1><button class="b" id="nm">+ Nuevo mecánico</button></div>`+tbl(['Nombre','Usuario','Especialidad','Celular','Estado','Registro',''],mecs(1).map(u=>[`<b>${esc(u.n)}</b>`,esc(u.u),esc(u.esp),esc(u.tel||'—'),`<span class="chip ${u.activo===false?'s-Cancelada':'s-Finalizada'}">${u.activo===false?'Inactivo':'Activo'}</span>`,tr(u),`<button class="b2" data-em="${u.u}">Editar</button> <button class="b2" data-tg="${u.u}">${u.activo===false?'Activar':'Desactivar'}</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nm')fMec();if(d.em)fMec(d.em);if(d.tg)togMec(d.tg)})},
 cli(){main(`<div class="hd"><h1>Clientes y vehículos</h1><button class="b" id="nc">+ Nuevo cliente</button></div>`+tbl(['CI','Cliente','Contacto','Vehículos','Registro',''],db.clientes.map(c=>[esc(c.ci),`<b>${esc(c.nombre)}</b>`,esc(c.tel)+(c.email?`<br><small>${esc(c.email)}</small>`:''),db.vehiculos.filter(v=>v.cid==c.id).map(v=>`<button class="chip" title="Editar ${esc(v.marca+' '+v.modelo)}" data-ev="${v.id}">${esc(v.placa)}</button>`).join(' ')||'—',tr(c),`<button class="b2" data-ec="${c.id}">Editar</button> <button class="b2" data-nv="${c.id}">+ Vehículo</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nc')fCli();if(d.ec)fCli(d.ec);if(d.nv)fVeh(d.nv);if(d.ev)fVeh(null,d.ev)})},
 res(){main(`<h1 class="ph">P1. Gestión de reservas ${ROL()}</h1><div class="p1"><div id="rf" class="card one"></div><div id="av" class="card"></div></div><h2>Reservas registradas</h2>`+resTbl(db.reservas),resAct);fRes()},
 dx(){main(`<h1 class="ph">P2. Diagnóstico ${ROL()}</h1>`+resTbl(db.reservas.filter(r=>r.mec==me.u&&['Confirmada','Diagnosticada'].includes(r.estado))),resAct)},
 mt(){main(`<h1 class="ph">P3. Informe del trabajo final ${ROL()}</h1>`+resTbl(db.reservas.filter(r=>r.mec==me.u&&['Aprobada','Finalizada'].includes(r.estado))),resAct)},
 pre(){main(`<h1 class="ph">Presupuestos ${ROL()}</h1><p>Diagnósticos recibidos de los mecánicos y presupuestos que esperan la respuesta del cliente.</p>`+resTbl(db.reservas.filter(r=>['Diagnosticada','Presupuestada'].includes(r.estado))),resAct)},
 his(){main(`<h1 class="ph">P4. Registro del historial ${ROL()}</h1><div class="sr"><input id="q" maxlength="30" placeholder="Buscar vehículo por placa, CI o nombre…" aria-label="Buscar"><button class="b" id="bq">Buscar</button></div><em id="qe"></em><div id="hr" style="display:grid;gap:16px"></div><div><button class="b noprint" onclick="print()">Imprimir historial</button></div>`);
  const draw=()=>{const raw=$('#q').value.trim(),q=raw.toLowerCase(),e=/[^\p{L}\d\- ]/u.test(raw)?'Caracteres no permitidos (use letras, números y guion)':raw&&raw.length<3?'Ingrese al menos 3 caracteres':'';$('#qe').textContent=e;if(e)return;
   $('#hr').innerHTML=db.vehiculos.filter(v=>{const c=by('clientes',v.cid);return(me.rol!='Cliente'||v.cid==me.cid)&&(!q||[v.placa,c.ci,c.nombre].some(s=>s.toLowerCase().includes(q)))}).map(v=>{const c=by('clientes',v.cid),H=db.hist.filter(h=>h.vid==v.id).sort((a,b)=>b.fecha.localeCompare(a.fecha));return`<section class="card"><div class="vh"><span class="plate">${esc(v.placa)}</span><div><b>${esc(v.marca)} ${esc(v.modelo)} ${v.anio}</b><br><small>${esc(c.nombre)} · CI ${esc(c.ci)}</small></div><div style="margin-left:auto;text-align:right"><small>Kilometraje actual</small><br><b>${v.km.toLocaleString('es-BO')} km</b></div></div>${tbl(['Fecha','Kilometraje','Servicio realizado','Mecánico','Costo'],H.map(h=>[h.fecha,h.km.toLocaleString('es-BO')+' km',esc(h.desc),esc(h.by),bs(h.costo)]))}</section>`}).join('')||'<p class="empty">No se encontraron vehículos.</p>'};
  $('#q').oninput=draw;$('#bq').onclick=draw;draw()},
 rep(){main(`<div class="hd"><h1>Catálogo de repuestos</h1><button class="b" id="nr">+ Repuesto</button></div>`+tbl(['Código','Repuesto','Precio','Proveedor','Registro',''],db.repuestos.map(r=>[esc(r.cod),esc(r.nom),bs(r.precio),esc(by('provs',r.pid).nom||'—'),tr(r),`<button class="b2" data-er="${r.id}">Editar</button>`]))+`<div class="hd"><h1>Proveedores</h1><button class="b" id="np">+ Proveedor</button></div>`+tbl(['Proveedor','Teléfono','Ciudad','Registro',''],db.provs.map(p=>[esc(p.nom),esc(p.tel),esc(p.ciudad),tr(p),`<button class="b2" data-ep="${p.id}">Editar</button>`])),e=>{const d=e.target.dataset;if(e.target.id=='nr')fRep();if(e.target.id=='np')fProv();if(d.er)fRep(d.er);if(d.ep)fProv(d.ep)})},
 rpt(){const t=ymd(new Date());main(`<h1>Reportes operativos</h1><section class="card"><h2>Reservas del día</h2><label class="f"><span>Fecha</span><input type="date" id="d1" value="${t}"></label><div id="o1"></div></section><section class="card"><h2>Servicios realizados</h2><div class="rng"><label class="f"><span>Desde</span><input type="date" id="d2" value="${t.slice(0,8)}01"></label><label class="f"><span>Hasta</span><input type="date" id="d3" value="${t}"></label></div><div id="o2"></div></section><div><button class="b noprint" onclick="print()">Imprimir reporte</button></div>`);
  const a=()=>{const d=$('#d1').value;$('#o1').innerHTML=d?tbl(['Hora','Vehículo','Mecánico','Estado'],db.reservas.filter(r=>r.fecha==d&&r.estado!='Cancelada').sort((x,y)=>x.hora.localeCompare(y.hora)).map(r=>[r.hora,esc(by('vehiculos',r.vid).placa),esc(mn(r.mec)),chip(r.estado)])):'<p class="empty err-t">Seleccione una fecha</p>'},
  b=()=>{const f=$('#d2').value,g=$('#d3').value;if(!f||!g||f>g)return $('#o2').innerHTML='<p class="empty err-t">Rango inválido: «Desde» debe ser menor o igual a «Hasta»</p>';const M=db.hist.filter(h=>h.fecha>=f&&h.fecha<=g);$('#o2').innerHTML=tbl(['Fecha','Vehículo','Servicio','Mecánico','Cobro'],M.map(h=>[h.fecha,esc(by('vehiculos',h.vid).placa),esc(h.desc),esc(h.by),bs(h.costo)]))+`<p class="sum">${M.length} servicios · Total <b>${bs(M.reduce((a,h)=>a+h.costo,0))}</b></p>`};
  $('#d1').oninput=a;$('#d2').oninput=$('#d3').oninput=b;a();b()}};
/* ---------- Rol Cliente ---------- */
const dashCli=()=>{const ids=db.vehiculos.filter(v=>v.cid==me.cid).map(v=>v.id),R=db.reservas.filter(r=>ids.includes(r.vid)),n=(...e)=>R.filter(r=>e.includes(r.estado)).length,p=n('Presupuestada');
 main(`<div><h1>Hola, ${esc(me.n.split(' ')[0])}</h1><p class="sub">${new Date().toLocaleDateString('es-BO',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div>${p?`<div class="bar">💰 Tiene <b>${p}</b> presupuesto(s) esperando su respuesta. <button class="b" id="gm">Responder</button></div>`:''}<section class="dark"><h2>Su servicio paso a paso</h2><div class="flow"><div><b>${ids.length}</b>Mis vehículos<br><small>Usted los registra</small></div><div><b>${n('Solicitada','Confirmada','Diagnosticada')}</b>Cita y diagnóstico<br><small>Costo fijo ${bs(BASE)}</small></div><div><b>${p}</b>Presupuesto<br><small>Usted aprueba o rechaza</small></div><div><b>${n('Aprobada','Finalizada')}</b>Trabajo e historial<br><small>Realiza el taller</small></div></div></section>`,e=>{if(e.target.id=='gm')go('mis')})};
const dash0=VIEWS.dash;VIEWS.dash=()=>me.rol=='Cliente'?dashCli():dash0();

VIEWS.veh=()=>{const L=db.vehiculos.filter(v=>v.cid==me.cid);
 main(`<div class="hd"><h1>Mis vehículos</h1><button class="b" id="nv">+ Registrar vehículo</button></div>`+tbl(['Placa','Vehículo','Año','Kilometraje','Registro',''],L.map(v=>[`<span class="chip">${esc(v.placa)}</span>`,`<b>${esc(v.marca)} ${esc(v.modelo)}</b>`,v.anio,v.km.toLocaleString('es-BO')+' km',tr(v),`<button class="b2" data-ev="${v.id}">Editar</button>`])),e=>{if(e.target.id=='nv')fVeh(me.cid);if(e.target.dataset.ev)fVeh(null,e.target.dataset.ev)})};

VIEWS.mis=()=>{const ids=db.vehiculos.filter(v=>v.cid==me.cid).map(v=>v.id),R=db.reservas.filter(r=>ids.includes(r.vid)),p=R.filter(r=>r.estado=='Presupuestada').length;
 main(`<h1 class="ph">Mis servicios ${ROL()}</h1><div class="bar">ℹ️ El diagnóstico tiene un costo obligatorio de <b>${bs(BASE)}</b>. Se cobra siempre, apruebe o rechace el presupuesto (si aprueba, queda incluido en el total).</div>${p?`<div class="okb">💰 Tiene <b>${p}</b> presupuesto(s) esperando su respuesta.</div>`:''}${ids.length?'':'<p class="empty">Primero registre un vehículo en «Mis vehículos».</p>'}`+resTbl(R),resAct)};

VIEWS.cli=()=>main(`<div class="hd"><h1>Clientes registrados</h1></div><p>Los clientes se registran solos desde la pantalla de ingreso y registran sus propios vehículos.</p>`+tbl(['CI','Cliente','Contacto','Usuario','Vehículos','Registro'],db.clientes.map(c=>[esc(c.ci),`<b>${esc(c.nombre)}</b>`,esc(c.tel)+(c.email?`<br><small>${esc(c.email)}</small>`:''),esc(db.users.find(u=>u.cid==c.id)?.u||'—'),db.vehiculos.filter(v=>v.cid==c.id).map(v=>`<span class="chip" title="${esc(v.marca+' '+v.modelo)}">${esc(v.placa)}</span>`).join(' ')||'—',tr(c)])));
const NAV={Administrador:[['dash','Panel','🏠'],['cli','Clientes y vehículos','🚗'],['mec','Mecánicos','👷'],['res','Reservas','📅'],['pre','Presupuestos','💰'],['his','Historial','🕘'],['rep','Repuestos','🔧'],['rpt','Reportes','📊']],Mecánico:[['dash','Panel','🏠'],['dx','Diagnóstico','🩺'],['mt','Informe final','🔧'],['his','Historial','🕘']],Cliente:[['dash','Mi panel','🏠'],['veh','Mis vehículos','🚗'],['mis','Mis servicios','📋'],['his','Historial','🕘']]};
const go=v=>{if(!NAV[me.rol].some(n=>n[0]==v))v='dash';cur=v;$$('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v==v));VIEWS[v]()};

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
function login(){const A=$('#app');A.className='lg';A.innerHTML=`<section class="hero"><p class="tag">Taller mecánico · La Paz</p><h1>Pistonia</h1><p>Reservas sin cruces, diagnósticos claros, costos conocidos antes de trabajar y el historial de cada vehículo a un clic.</p></section><form id="lf" class="card lf" novalidate><h2>Ingresar</h2><label class="f"><span>Usuario</span><input id="lu" autocomplete="username" maxlength="20"></label><label class="f"><span>Contraseña</span><input id="lp" type="password" autocomplete="current-password" maxlength="30"></label><em id="le"></em><button class="b">Entrar</button><button type="button" class="b2" id="reg">Crear cuenta de cliente</button><p class="hint">Demo · Administrador: admin / admin123<br>Mecánico: carlos / mec123 · luis / mec123<br>Cliente: maria / cli123</p></form>`;
 $('#reg').onclick=()=>fReg();
 $('#lf').onsubmit=e=>{e.preventDefault();const u=$('#lu').value.trim().toLowerCase(),p=$('#lp').value,m=$('#le'),x=db.users.find(y=>y.u==u&&y.p==p);if(!u||!p)return m.textContent='Complete usuario y contraseña';if(!x)return m.textContent='Usuario o contraseña incorrectos';if(x.activo===false)return m.textContent='Usuario desactivado. Contacte al administrador';me={u:x.u,n:x.n,rol:x.rol,cid:x.cid};sessionStorage.setItem('me',JSON.stringify(me));boot()}}
function boot(){if(!me)return login();const A=$('#app');A.className='';A.innerHTML=`<aside><div class="logo">${LOGO}<b>Pistonia</b></div><nav>${NAV[me.rol].map(([k,l,i])=>`<a data-v="${k}" tabindex="0">${i} ${l}</a>`).join('')}</nav><div class="me"><small>${esc(me.rol)}</small><b>${esc(me.n)}</b><button class="b2" id="bk">Descargar respaldo</button><button class="b2" id="out">Salir</button></div></aside><main id="main"></main>`;
 $('nav').onclick=e=>e.target.dataset.v&&go(e.target.dataset.v);
 $('#bk').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:'application/json'}));a.download=`respaldo-pistonia-${ymd(new Date())}.json`;a.click()};
 $('#out').onclick=()=>{sessionStorage.removeItem('me');me=null;login()};go('dash')}
boot();
