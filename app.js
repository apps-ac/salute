'use strict';
const VERSIONE='1.1.0';
const $=i=>document.getElementById(i),K='misure-di-casa-v1',KC='misure-di-casa-collegamento',p2=n=>String(n).padStart(2,'0');
const M='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
const G='domenica lunedì martedì mercoledì giovedì venerdì sabato'.split(' ');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cap=s=>s[0].toUpperCase()+s.slice(1);
const kg=n=>String(n).replace('.',','),num=s=>{s=String(s).trim().replace(',','.');return /^\d{1,3}(\.\d)?$/.test(s)?+s:NaN};
const oggi=()=>{const o=new Date;return o.getFullYear()+'-'+p2(o.getMonth()+1)+'-'+p2(o.getDate())};
const gs=d=>{const[a,b,c]=d.split('-').map(Number);return G[new Date(a,b-1,c).getDay()]},nm=k=>cap(M[+k.slice(5,7)-1])+' '+k.slice(0,4);
const casuale=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b&31]).join('');

/* ---------- Dati ----------
   S.r: ogni voce ha un percorso e un campo u (ora della modifica): vince la modifica piu recente. x:1 = eliminata.
   "m/AAAA-MM-GG-a" misure di un giorno e di una persona (a o b): p peso, s massima, d minima, b battiti, f fibrillazione, n nota
   t: ora della modifica di ogni valore (p, s = pressione, b, f, n), se diversa da u: due dispositivi
   che segnano valori diversi dello stesso giorno si uniscono. Senza t vale u per tutto.
   "p/a", "p/b" nomi delle persone
   S.q: percorsi ancora da mandare agli altri dispositivi.
   P e D si ricavano da S.r con ricava(). */
let S,D={},P=[['a','',1],['b','',0]];
const LIM={p:['peso',20,250],s:['massima',50,280],d:['minima',30,180],b:['battiti',25,250]};
const okMis=x=>{for(const c in LIM)if(x[c]!==undefined&&!(typeof x[c]==='number'&&x[c]>=LIM[c][1]&&x[c]<=LIM[c][2]))return false;return(x.s===undefined)===(x.d===undefined)&&(x.s===undefined||x.s>x.d)&&(x.f===undefined||typeof x.f==='boolean')&&(x.n===undefined||typeof x.n==='string'&&x.n.length<=200)};
const CAMPI=['p','s','d','b','f','n'];
const GR={p:['p'],s:['s','d'],b:['b'],f:['f'],n:['n']},J=JSON.stringify;
const ora=(r,g)=>!r?0:r.t?r.t[g]||0:r.u,val=(r,g)=>J(GR[g].map(c=>r?.[c]??null)),prendi=(o,r,g)=>{for(const c of GR[g])if(r?.[c]!==undefined)o[c]=r[c];else delete o[c]};
// Ore dei singoli valori, in ordine fisso; niente se sono tutte uguali a u
function ore(r){if(!r.t||typeof r.t!=='object')return{};const t={};let pari=true;for(const g in GR){const q=r.t[g],h=Number.isSafeInteger(q)&&q>0?q:val(r,g)===val(null,g)?0:r.u;if(h)t[g]=h;if(h!==r.u)pari=false}return pari?{}:{t}}
// Unisce due versioni dello stesso giorno: per ogni valore vince il piu recente
function fondi(p,a,b){const o={u:Math.max(a.u,b.u),t:{}};for(const g in GR){const x=ora(a,g),y=ora(b,g),w=x>y||x===y&&val(a,g)>=val(b,g)?a:b;prendi(o,w,g);if(ora(w,g))o.t[g]=ora(w,g)}
  if(!CAMPI.some(c=>o[c]!==undefined))o.x=1;return valida(p,o)}
function valida(p,r){if(!r||typeof r!=='object'||!Number.isSafeInteger(r.u))return null;
  const m=p.match(/^m\/(\d{4})-(\d\d)-(\d\d)-[ab]$/);
  if(m){if(r.x)return{u:r.u,x:1,...ore({u:r.u,t:r.t})};const mi=+m[2],g=+m[3];if(mi<1||mi>12||g<1||g>new Date(+m[1],mi,0).getDate()||!okMis(r))return null;const o={u:r.u};for(const c of CAMPI)if(r[c]!==undefined)o[c]=r[c];return Object.keys(o).length>1?{...o,...ore(r)}:null}
  if(/^p\/[ab]$/.test(p))return typeof r.n==='string'&&r.n&&r.n.length<=40?{u:r.u,n:r.n}:null;
  return null}
function ricava(){D={};for(const p in S.r)if(p[0]==='m'&&!S.r[p].x)(D[p.slice(2,12)]=D[p.slice(2,12)]||{})[p[13]]=S.r[p];for(const q of P)q[1]=S.r['p/'+q[0]]?.n||''}
const nomiOk=()=>P.every(p=>p[1]);
// rotto: testo salvato che non si riesce a leggere (niente viene sovrascritto finche non si sceglie cosa fare).
// S.z: singole voci non valide, tenute da parte e incluse nella copia di sicurezza.
let rotto=null;
const ogg=o=>!!o&&typeof o==='object'&&!Array.isArray(o),vuoto=()=>({r:{},q:{},z:{}});
function carica(){S=vuoto();rotto=null;let t=null,o;try{t=localStorage.getItem(K)}catch{}
  if(t!==null){try{o=JSON.parse(t)}catch{}
    if(!ogg(o)||!ogg(o.r))rotto=t;
    else{for(const p in o.r){const r=valida(p,o.r[p]);if(r)S.r[p]=r;else S.z[p]=o.r[p]}
      if(ogg(o.z))for(const p in o.z)if(!S.r[p]){const r=valida(p,o.z[p]);if(r){S.r[p]=r;S.q[p]=1}else S.z[p]=o.z[p]}
      if(ogg(o.q))for(const p in o.q)if(S.r[p])S.q[p]=1}}
  ricava()}
function salva(){if(rotto!==null)return false;try{localStorage.setItem(K,JSON.stringify(S));return true}catch{avviso('Memoria piena: modifica non salvata');return false}}
let prima=null,dopo=null;
function scrivi(m){ // m: {percorso: dati}. Ritorna i valori di prima, per "Annulla", o null se non salvata.
  const v={},q={...S.q};for(const p in m){const l=v[p]=S.r[p]||null,u=Math.max(Date.now(),(l?.u||0)+1);
    if(p[0]!=='m')S.r[p]={n:m[p].n,u};else if(m[p].x)S.r[p]={u,x:1};
    else{const o={u,t:{}};for(const g in GR){prendi(o,m[p],g);const h=val(o,g)!==val(l,g)?u:ora(l,g);if(h)o.t[g]=h}S.r[p]=valida(p,o)}
    S.q[p]=1}
  if(!salva()){for(const p in v)if(v[p])S.r[p]=v[p];else delete S.r[p];S.q=q;return null} // non salvata: si torna a prima
  for(const p in m)delete S.z[p];Sinc.manda();return v}
function cambia(msg,m){const v=scrivi(m);if(v){prima=v;dopo={};for(const p in m)dopo[p]=S.r[p]}disegna();if(v)avviso(msg,true);return!!v}
// Annulla solo cio che ha cambiato questo dispositivo: i valori arrivati dopo dagli altri restano
function annulla(){if(!prima)return;const m={};for(const p in prima){if(p[0]!=='m'){if(prima[p])m[p]=prima[p];continue}
    const o={},l=S.r[p];for(const g in GR)prendi(o,val(prima[p],g)!==val(dopo[p],g)&&val(l,g)===val(dopo[p],g)?prima[p]:l,g);m[p]=Object.keys(o).length?o:{x:1}}
  if(!scrivi(m))return;prima=null;disegna();$('toast').hidden=true}
const date=()=>Object.keys(D).sort(),del=k=>date().filter(d=>d.startsWith(k));
const eliminaG=d=>{const m={};for(const[k]of P)if(D[d]?.[k])m[`m/${d}-${k}`]={x:1};if(Object.keys(m).length)cambia(`Eliminato: ${gs(d)} ${+d.slice(8)} ${M[+d.slice(5,7)-1]}`,m)};

const conLimite=(u,o,ms)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);return fetch(u,{...o,signal:c.signal}).finally(()=>clearTimeout(t))};

/* ---------- Cifratura ----------
   Dal codice del link si ricavano tre cose diverse: la stanza (unica a vedersi nel database), la chiave dei dati (AES-GCM) e quella dei nomi delle voci (HMAC).
   Il codice non arriva mai al database. Ogni voce: nome = impronta del percorso, valore = "1" + base64(iv + [percorso, dati] cifrati). */
const Cif={te:new TextEncoder(),
  hex:b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),
  async chiavi(c){const s=crypto.subtle,h=x=>s.digest('SHA-256',this.te.encode(`misure-${x}/${c}`));
    return{c,stanza:this.hex(await h('stanza')).slice(0,40),dati:await s.importKey('raw',await h('dati'),'AES-GCM',false,['encrypt','decrypt']),nomi:await s.importKey('raw',await h('nomi'),{name:'HMAC',hash:'SHA-256'},false,['sign'])}},
  async nome(k,p){return this.hex(await crypto.subtle.sign('HMAC',k.nomi,this.te.encode(p))).slice(0,40)},
  async chiudi(k,p,r){const n=await this.nome(k,p),iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:this.te.encode(n)},k.dati,this.te.encode(JSON.stringify([p,r]))));
    return[n,'1'+btoa(String.fromCharCode(...iv,...x))]},
  async apri(k,n,v){try{if(typeof v!=='string'||v[0]!=='1')return null;const b=Uint8Array.from(atob(v.slice(1)),c=>c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:this.te.encode(n)},k.dati,b.subarray(12))))}catch{return null}}};

/* ---------- Sincronizzazione (Firebase Realtime Database) ---------- */
const Sinc={col:null,es:null,pronto:false,stato:'',tentativo:0,battito:0,inVolo:false,k:null,vecchi:[],giro:0,coda:Promise.resolve(),
  init(){try{const c=JSON.parse(localStorage.getItem(KC));if(c&&this.url(c.u)&&/^[a-z0-9]{24,64}$/.test(c.c))this.col=c}catch{}
    addEventListener('online',()=>this.apri());addEventListener('offline',()=>{this.chiudi();this.di('In attesa di internet')});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.apri()});
    setInterval(()=>{if(this.col&&!document.hidden&&Date.now()-this.battito>75000)this.apri()},20000);this.apri()},
  url(s){try{const u=new URL(String(s).trim()),loc=u.hostname==='localhost'&&location.hostname==='localhost';return loc||u.protocol==='https:'&&/\.(firebasedatabase\.app|firebaseio\.com)$/.test(u.hostname)?u.origin:''}catch{return''}},
  base(){return`${this.col.u}/misure/${this.k.stanza}.json`},
  baseV(){return`${this.col.u}/misure/${this.col.c}.json`}, // posto delle versioni fino alla 1.0.2, in chiaro
  di(s){this.stato=s;mostraStato()},
  chiudi(){this.giro++;clearTimeout(this.tentativo);this.es?.close();this.es=null;this.pronto=false},
  async apri(){this.chiudi();if(rotto!==null)return;if(!this.col)return this.di('');if(!navigator.onLine)return this.di('In attesa di internet');
    this.battito=Date.now();this.di('Collegamento in corso');const g=this.giro,c=this.col;this.vecchi=[];this.coda=Promise.resolve();
    if(this.k?.c!==c.c){let k;try{k=await Cif.chiavi(c.c)}catch{if(g===this.giro)this.di('Cifratura non disponibile su questo browser');return}if(g!==this.giro)return;this.k=k}
    const es=this.es=new EventSource(this.base());
    const ric=e=>{if(es!==this.es)return;this.battito=Date.now();let o;try{o=JSON.parse(e.data)}catch{return}if(!o)return;
      this.coda=this.coda.then(async()=>{const arr=await this.decifra(o.path,o.data);if(es!==this.es)return;
        if(this.pronto||e.type!=='put'||o.path!=='/')this.unisci(arr,false);
        else{let v;try{v=await this.leggiV()}catch{return this.errore(es)}if(es!==this.es)return;this.travasa(arr,v);this.pronto=true}
        this.manda()}).catch(()=>this.errore(es))};
    es.addEventListener('put',ric);es.addEventListener('patch',ric);es.addEventListener('keep-alive',()=>this.battito=Date.now());
    for(const t of['cancel','auth_revoked'])es.addEventListener(t,()=>this.errore(es));es.onerror=()=>this.errore(es)},
  async errore(es){if(es!==this.es)return;this.chiudi();let m='In attesa di internet';
    try{const r=await conLimite(this.base()+'?shallow=true',{cache:'no-store'},15000);m=r.status===401||r.status===403?'Accesso negato: controlla le regole del database':r.status===404?'Database non trovato: controlla l\'indirizzo':'Collegamento in corso'}catch{}
    if(this.es||!this.col)return;this.di(m);clearTimeout(this.tentativo);this.tentativo=setTimeout(()=>this.apri(),8000)},
  // voci cifrate del database -> {percorso: dati}
  async decifra(path,dati){const s=path.split('/').filter(Boolean),v=s.length?s.length===1?[[s[0],dati]]:[]:Object.entries(ogg(dati)?dati:{}),arr={};
    for(const x of await Promise.all(v.map(([n,t])=>Cif.apri(this.k,n,t))))if(Array.isArray(x)&&typeof x[0]==='string')arr[x[0]]=x[1];return arr},
  // dati in chiaro lasciati dalle versioni vecchie: si leggono a ogni collegamento, si uniscono, si rimandano cifrati e solo dopo si tolgono (pulisci)
  async leggiV(){const r=await conLimite(this.baseV(),{cache:'no-store'},15000);if(!r.ok)throw 0;const d=await r.json(),v={};
    if(ogg(d))for(const a in d)if(ogg(d[a]))for(const b in d[a])v[a+'/'+b]=d[a][b];return v},
  travasa(arr,v){const t={...arr},via=[];for(const p in v){const r=valida(p,v[p]);if(!r)continue;via.push(p);const a=valida(p,arr[p]);
      t[p]=!a?r:p[0]==='m'?fondi(p,a,r):r.u>a.u||r.u===a.u&&JSON.stringify(r)>JSON.stringify(a)?r:a}
    this.unisci(t,true);for(const p of via)if(JSON.stringify(S.r[p])!==JSON.stringify(valida(p,arr[p])))S.q[p]=1;
    if(!via.length||salva())this.vecchi=via},
  async pulisci(){const v=this.vecchi.splice(0,400),b={};for(const p of v)b[p]=null;try{const r=await conLimite(this.baseV()+'?print=silent',{method:'PATCH',body:JSON.stringify(b)},30000);if(!r.ok)this.vecchi=[]}catch{this.vecchi=[]}},
  unisci(arr,iniziale){ // tiene la modifica piu recente
    if(iniziale&&this.col.n)this.primaVolta(arr);
    let cambi=0;for(const p in arr){const r=valida(p,arr[p]);if(!r)continue;const l=S.r[p];
      if(l&&p[0]==='m'){const o=fondi(p,l,r);if(J(o)!==J(l)){S.r[p]=o;cambi++}if(J(o)===J(r))delete S.q[p];else S.q[p]=1;continue}
      if(!l||r.u>l.u||r.u===l.u&&JSON.stringify(r)>JSON.stringify(l)){S.r[p]=r;delete S.q[p];delete S.z[p];cambi++}else if(l.u===r.u)delete S.q[p];else S.q[p]=1}
    if(iniziale)for(const p in S.r)if(!(p in arr))S.q[p]=1;
    salva();if(cambi)disegna()},
  primaVolta(arr){ // appena collegato: valgono i nomi del gruppo, e le misure di qui vanno alla persona giusta
    const n=(r,k)=>(r?.n||'').trim().toLowerCase(),[ra,rb]=['p/a','p/b'].map(p=>valida(p,arr[p]||null)),la=S.r['p/a'],lb=S.r['p/b'];
    if(ra&&rb){const mie=Object.keys(S.r).filter(p=>p[0]==='m');
      if(la&&lb&&mie.length){const dritti=n(la)===n(ra)||n(lb)===n(rb),storti=n(la)===n(rb)||n(lb)===n(ra);
        if(storti&&!dritti||storti===dritti&&!confirm(`Nel gruppo i nomi sono ${ra.n} e ${rb.n}, qui ${la.n} e ${lb.n}.\n\n${la.n} è ${ra.n}?\n\nOK = sì. Annulla = no, è ${rb.n}.`)){
          const r={};for(const p in S.r)r[p[0]==='m'?p.slice(0,-1)+(p.endsWith('a')?'b':'a'):p]=S.r[p];S.r=r}}
      delete S.r['p/a'];delete S.r['p/b'];S.q={};for(const p in S.r)S.q[p]=1;prima=null;ricava()}
    delete this.col.n;try{localStorage.setItem(KC,J(this.col))}catch{}},
  async manda(){if(!this.col)return;if(!this.pronto||this.inVolo)return mostraStato();
    const ps=Object.keys(S.q).filter(p=>S.r[p]).slice(0,400);if(!ps.length){this.di('Sincronizzato');while(this.vecchi.length&&this.pronto&&!Object.keys(S.q).length)await this.pulisci();return}
    this.inVolo=true;this.di('Invio in corso');const b={},c=this.col,k=this.k;for(const p of ps)b[p]=S.r[p];let ok=false;
    try{const x=Object.fromEntries(await Promise.all(ps.map(p=>Cif.chiudi(k,p,b[p]))));if(c!==this.col){this.inVolo=false;return}
      const r=await conLimite(this.base()+'?print=silent',{method:'PATCH',body:JSON.stringify(x)},30000);ok=r.ok}catch{}
    this.inVolo=false;if(c!==this.col)return;
    if(!ok)return this.errore(this.es);
    for(const p of ps)if(S.r[p]?.u===b[p].u)delete S.q[p];salva();this.manda()},
  collega(u,c){this.chiudi();this.col={u,c,n:1};try{localStorage.setItem(KC,JSON.stringify(this.col))}catch{}for(const p in S.r)S.q[p]=1;salva();this.apri();disegna()},
  scollega(){this.chiudi();this.col=null;try{localStorage.removeItem(KC)}catch{}this.di('');disegna()},
  link(){return location.href.split('#')[0]+'#collega='+btoa(JSON.stringify({u:this.col.u,c:this.col.c})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  leggiLink(t){const m=String(t).match(/#collega=([\w-]+)/);if(!m)return null;try{const o=JSON.parse(atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))),u=this.url(o.u);return u&&/^[a-z0-9]{24,64}$/.test(o.c)?{u,c:o.c}:null}catch{return null}}};

/* ---------- Schermate: elenco e testata ---------- */
let mese=oggi().slice(0,7),vista='mis',chi='a',sel=null,per='mese',cambiaNomi=false,tt;
const riga=(n,x)=>`<div class="ri"><span>${esc(n)}</span><b>${x.p?kg(x.p):''}</b><i>${x.s?`<b>${x.s}/${x.d}</b>`:''}${x.b?`<span class="bt">${x.b} battiti</span>`:''}</i>${x.f===true?'<em class="fa" style="font-style:normal">F. A.</em>':x.f===false?'<em class="nofa" style="font-style:normal">No F. A.</em>':''}${x.n?`<span class="no">${esc(x.n)}</span>`:''}</div>`;
function lista(){const a=del(mese).reverse(),u=date().at(-1)?.slice(0,7);
  $('lista').innerHTML=a.map(d=>`<div class="sw" data-id="${d}"><button class="rm" tabindex="-1" aria-hidden="true">Elimina</button><button class="r g" data-d="${d}"><h3>${cap(gs(d))} ${+d.slice(8)}</h3>${P.filter(p=>D[d][p[0]]).map(p=>riga(p[1],D[d][p[0]])).join('')}</button></div>`).join('')||`<p class="ok">Nessuna misura in questo mese.</p>${u&&u!==mese?`<button class="sec" data-m="${u}">Vai a ${nm(u)}</button>`:''}`}
function testa(){const a=del(mese);$('mese').textContent=nm(mese);
  $('ult').innerHTML=P.map(([k,n])=>{const d=a.filter(d=>D[d][k]?.p).at(-1);return`<div><span>${esc(n)}</span><b>${d?kg(D[d][k].p)+'<small>kg</small>':'–'}</b><p>${d?'ultimo peso, '+gs(d)+' '+ +d.slice(8):'nessun peso'}</p></div>`}).join('')}

/* ---------- Grafici ---------- */
const giorni=()=>new Date(+mese.slice(0,4),+mese.slice(5),0).getDate();
function asse(mi,ma,minimo){let st=[.5,1,2,5,10,20,50].find(s=>Math.max(ma-mi,minimo)/s<=4)||50;let a=Math.floor((mi-.0001)/st)*st,b=Math.ceil((ma+.0001)/st)*st;while(b-a<minimo)b+=st;const t=[];for(let y=a;y<=b+1e-9;y+=st)t.push(+y.toFixed(1));return{a,b,t}}
function graf(el,tipo,a){ // a: [[giorno, misura]]
  const W=el.clientWidth;if(!W)return;const H=200,L=38,R=12,T=10,B=26,N=Math.min(giorni(),Math.max(14,a.at(-1)[0]));
  const vals=tipo==='pr'?a.flatMap(x=>[x[1].s,x[1].d]):a.map(x=>x[1][tipo]),ax=asse(Math.min(...vals),Math.max(...vals),tipo==='p'?2:20);
  const X=g=>L+14+(g-1)*(W-L-R-24)/(N-1),Y=v=>T+(ax.b-v)*(H-T-B)/(ax.b-ax.a),on=a.find(x=>x[0]===sel)||a.at(-1);
  let s=ax.t.map(t=>`<line x1="${L}" x2="${W-R}" y1="${Y(t)}" y2="${Y(t)}" stroke="#dededb"/><text x="${L-8}" y="${Y(t)+5}" text-anchor="end">${kg(t)}</text>`).join('');
  for(let g=1;g<=N;g++)if(g===1||g%5===0)s+=`<text x="${X(g)}" y="${H-5}" text-anchor="middle">${g}</text>`;
  s+=`<line x1="${X(on[0])}" x2="${X(on[0])}" y1="${T}" y2="${H-B}" stroke="#5a5a57"/>`;
  if(tipo==='pr'){const w=Math.min(14,(W-L-R)/N*.62);s+=a.map(([g,x])=>`<rect x="${X(g)-w/2}" y="${Y(x.s)}" width="${w}" height="${Y(x.d)-Y(x.s)}" fill="#0b57d0"/><path d="M${X(g)-w/2} ${Y(x.s)}h${w}M${X(g)-w/2} ${Y(x.d)}h${w}" stroke="#161512" stroke-width="3"/>`).join('')}
  else{let p='',pg=-9;for(const[g,x]of a){p+=(g===pg+1?'L':'M')+X(g)+' '+Y(x[tipo]);pg=g}
    s+=`<path d="${p}" fill="none" stroke="#0b57d0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`+a.map(([g,x])=>`<circle cx="${X(g)}" cy="${Y(x[tipo])}" r="${g===on[0]?7:4}" fill="#0b57d0" stroke="#fff" stroke-width="2"/>`).join('')}
  el.innerHTML=s;
  el.onpointerdown=e=>{const x=e.clientX-el.getBoundingClientRect().left;scegli(a.reduce((m,v)=>Math.abs(X(v[0])-x)<Math.abs(X(m[0])-x)?v:m)[0])};el.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)el.onpointerdown(e)};
  el.onkeydown=e=>{const i=a.indexOf(on)+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0);if(a[i]&&a[i]!==on){e.preventDefault();scegli(a[i][0])}}}
const scegli=g=>{if(g!==sel){sel=g;disegnaGr()}};
const DEF=[['p','Peso','kg'],['pr','Pressione','massima/minima'],['b','Battiti','al minuto']];
function dati(t){return del(mese).map(d=>[+d.slice(8),D[d][chi]||{}]).filter(x=>t==='pr'?x[1].s:x[1][t])}
const med=(a,f,n=0)=>kg((a.reduce((t,x)=>t+f(x[1]),0)/a.length).toFixed(n));
function disegnaGr(){for(const[t,,u]of DEF){const el=$('graf-'+t);if(!el)continue;const a=dati(t),on=a.find(x=>x[0]===sel)||a.at(-1);
  $('r-'+t).innerHTML=`${t==='pr'?on[1].s+'/'+on[1].d:kg(on[1][t])}<small>${u}, ${on[0]} ${M[+mese.slice(5)-1]}</small>`;graf(el,t,a)}}
function grafici(){
  $('chi').innerHTML=P.map(([k,n])=>`<button data-k="${k}" aria-pressed="${k===chi}">${esc(n)}</button>`).join('');
  let h='';for(const[t,n]of DEF){const a=dati(t);if(!a.length)continue;const v=f=>a.map(x=>f(x[1])),r=f=>kg(Math.min(...v(f)))+'-'+kg(Math.max(...v(f)));
    h+=`<div><h2>${n}</h2><p class="v" id="r-${t}"></p><svg id="graf-${t}" tabindex="0" role="img" aria-label="${n}, ${nm(mese)}"></svg><p class="note">${t==='p'?`Media ${med(a,x=>x.p,1)} kg. Da ${kg(Math.min(...v(x=>x.p)))} a ${kg(Math.max(...v(x=>x.p)))}.`:t==='pr'?`Media ${med(a,x=>x.s)}/${med(a,x=>x.d)}. Massima ${r(x=>x.s)}, minima ${r(x=>x.d)}.`:`Media ${med(a,x=>x.b)}. Da ${Math.min(...v(x=>x.b))} a ${Math.max(...v(x=>x.b))}.`}</p></div>`}
  const f=del(mese).filter(d=>typeof D[d][chi]?.f==='boolean');
  if(f.length){const o=(new Date(+mese.slice(0,4),+mese.slice(5)-1,1).getDay()+6)%7,si=f.filter(d=>D[d][chi].f).length;let c=['L','M','M','G','V','S','D'].map(x=>`<span class="h">${x}</span>`).join('')+'<span></span>'.repeat(o);
    for(let g=1;g<=giorni();g++){const x=D[mese+'-'+p2(g)]?.[chi]?.f;c+=`<span class="${x===true?'s':x===false?'n':''}">${g}</span>`}
    h+=`<div><h2>Fibrillazione</h2><p class="v">${si} su ${f.length}<small>giorni segnati F. A.</small></p><div class="cal">${c}</div><p class="leg"><span><i style="background:#0b57d0"></i>F. A.</span><span><i style="box-shadow:inset 0 0 0 2px #161512"></i>No F. A.</span><span>Solo numero: non segnata</span></p></div>`}
  $('gr').innerHTML=h||'<p class="ok">Nessuna misura in questo mese.</p>';$('gnote').hidden=!h;disegnaGr()}
const ro=new ResizeObserver(()=>{if(vista==='gra')disegnaGr()});ro.observe($('gr'));

/* ---------- Nota ---------- */
const rn=(n,x)=>[n.toUpperCase()+(x?.p?' '+kg(x.p):''),x?.s&&x.s+'/'+x.d,x?.b&&(x.s?x.b:x.b+' battiti'),x?.f===true?'F. A.':x?.f===false&&'No F. A.',x?.n&&(/\d|^(no\s+)?f\s*\.?\s*a\b|^"/i.test(x.n)?`"${x.n}"`:x.n)].filter(Boolean).join('   ');
const mesiE=()=>per==='mese'?[mese]:[...new Set(del(mese.slice(0,4)).map(d=>d.slice(0,7)))];
const unMese=k=>{const a=del(k);return'\u00a0'.repeat(28)+[...M[+k.slice(5)-1].toUpperCase()].join(' ')+'  '+[...k.slice(0,4)].join(' ')+'\n\n'+a.map(d=>`${gs(d).toUpperCase()} ${+d.slice(8)} ${M[+k.slice(5)-1].toUpperCase()}\n`+P.map(([p,n])=>rn(n,D[d][p])).join('\n')).join('\n\n')};
const comeNota=()=>mesiE().filter(k=>del(k).length).map(unMese).join('\n\n\n');
function leggi(t){let anno=+mese.slice(0,4),d=null;const o={},no=[];
  for(const r of t.split('\n')){const l=r.replace(/[\u200b\ufeff]/g,'').replace(/\u00a0/g,' ').trim();if(!l)continue;let m=l.replace(/\s/g,'').toLowerCase().match(/^([a-z]+)(20\d\d)$/);if(m&&M.includes(m[1])){anno=+m[2];continue}
    m=l.toLowerCase().match(/^(?:[a-zì]+\s+)?(\d{1,2})\s+([a-z]+)(?:\s+(20\d\d))?$/);if(m&&M.includes(m[2])){const mi=M.indexOf(m[2]),y=+(m[3]||anno);d=+m[1]>=1&&+m[1]<=new Date(y,mi+1,0).getDate()?`${y}-${p2(mi+1)}-${p2(m[1])}`:null;if(!d)no.push(l);continue}
    const p=P.find(p=>{const n=p[1].toLowerCase();return n&&l.toLowerCase().startsWith(n)&&!/[a-zà-ù]/i.test(l[n.length]||'')});if(!p||!d){no.push(l);continue}
    let s=l.slice(p[1].length).trim();const x={};s=s.replace(/^(\d{1,3}(?:[.,]\d)?)(?![\d/.,]|\s*battiti\b)/i,(_,a)=>{x.p=num(a);return''}).trim().replace(/^(\d{2,3})\s*\/\s*(\d{2,3})/,(_,a,b)=>{x.s=+a;x.d=+b;return''}).trim();
    if(x.s)s=s.replace(/^(\d{2,3})(?!\d)/,(_,a)=>{x.b=+a;return''}).trim();else s=s.replace(/^(\d{2,3})\s*battiti\b/i,(_,a)=>{x.b=+a;return''}).trim();
    s=s.replace(/^(no\s+)?f\s*\.?\s*a\b\.?/i,(_,a)=>{x.f=!a;return''}).trim();const tra=s.match(/^"(.*)"$/);
    if(!tra&&/\d/.test(s)||!okMis(x)){no.push(l);continue}if(tra)s=tra[1];if(s)x.n=s.slice(0,200);if(Object.keys(x).length)(o[d]=o[d]||{})[p[0]]=x}
  return{o,no}}
let nuovi={};
function notaV(){const vuota=!$('nota').value.trim(),{o,no}=leggi($('nota').value);nuovi={};let gia=0;const V={};
  for(const d of Object.keys(o).sort())for(const[k]of P){const x=o[d][k];if(!x)continue;if(D[d]?.[k])gia++;else{nuovi[`m/${d}-${k}`]=x;(V[d]=V[d]||{})[k]=x}}
  const n=Object.keys(V);
  $('esito').innerHTML=(!nomiOk()?'<p class="ko">Prima scrivi i nomi nella pagina Misure: servono per leggere la nota.</p>':'')+(!vuota&&no.length?`<div class="ko">Righe non capite, da aggiungere a mano:${no.map(x=>'<br>'+esc(x)).join('')}</div>`:'')+(gia?`<p class="ok">Misure già presenti, lasciate come sono: ${gia}</p>`:'')+n.map(d=>`<div class="g"><h3>${cap(gs(d))} ${+d.slice(8)} ${M[+d.slice(5,7)-1]} ${d.slice(0,4)}</h3>${P.filter(p=>V[d][p[0]]).map(p=>riga(p[1],V[d][p[0]])).join('')}</div>`).join('');
  $('importa').hidden=!n.length;$('importa').textContent=n.length===1?'Aggiungi 1 giorno':`Aggiungi ${n.length} giorni`}

/* ---------- Schermate ---------- */
const TAB=[['mis','Misure'],['gra','Grafici'],['nota','Nota'],['esp','Esporta']];
function coper(){$('sr').innerHTML=P.map(([k,n])=>{const u=c=>date().filter(d=>D[d][k]?.[c]).at(-1),dp=u('p'),ds=u('s'),y=ds&&D[ds][k],g=d=>`${gs(d)} ${+d.slice(8)} ${M[+d.slice(5,7)-1]}`;
  return n?`<div><span>${esc(n)}</span><b>${dp?kg(D[dp][k].p)+'<small>kg</small>':'–'}</b><p>${dp?cap(g(dp)):'Nessun peso'}</p>${y?`<p>${[y.s+'/'+y.d,y.b&&y.b+' battiti',y.f===true?'F.\u00a0A.':y.f===false?'no\u00a0F.\u00a0A.':''].filter(Boolean).join(', ')}${ds!==dp?', '+g(ds):''}</p>`:''}</div>`:''}).join('')}
function mostraStato(){const z=Object.keys(S.z).length;$('scarti').hidden=!z;$('scarti').textContent=z===1?'1 voce non leggibile: tenuta da parte, è nella copia di sicurezza.':z+' voci non leggibili: tenute da parte, sono nella copia di sicurezza.';const n=Object.keys(S.q).length,s=Sinc.col?Sinc.stato+(n&&!/^(Invio|Sincr)/.test(Sinc.stato)?` (${n} da inviare)`:''):'';$('stato').textContent=s;$('sstato').textContent=s||'Non attiva: i dati stanno solo su questo dispositivo.';$('sstato').className=/negato|non trovato/.test(s)?'ko':'ok'}
function disegna(){ricava();const chiede=cambiaNomi||!nomiOk();
  $('testa').hidden=vista==='nota'||vista==='imp'||vista==='mis'&&chiede;testa();$('ult').hidden=vista!=='mis';
  $('nav').innerHTML=TAB.map(([k,n])=>`<button data-v="${k}" aria-current="${k===vista}">${n}</button>`).join('');for(const k of[...TAB.map(t=>t[0]),'imp'])$('v-'+k).hidden=k!==vista;
  const era=$('nomi').hidden;$('nomi').hidden=!chiede;if(era&&chiede){$('na').value=P[0][1];$('nb').value=P[1][1]}for(const i of['add','lista','aiuto'])$(i).hidden=chiede;
  if(vista==='mis')lista();if(vista==='gra')grafici();if(vista==='nota')notaV();
  if(vista==='esp'){const y=mese.slice(0,4),t=comeNota();$('per').innerHTML=[['mese',nm(mese)],['anno','Tutto il '+y]].map(([k,n])=>`<button data-p="${k}" aria-pressed="${k===per}">${n}</button>`).join('');$('out').textContent=t||'Nessuna misura in questo periodo.';$('copia').disabled=$('csv').disabled=!t;$('cond').hidden=!navigator.share||!t}
  if(vista==='imp'){$('nocol').hidden=!!Sinc.col;$('sicol').hidden=!Sinc.col;$('condl').hidden=!navigator.share}
  coper();mostraStato()}
function avviso(m,u){$('tmsg').textContent=m;$('undo').hidden=!u;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,7000)}
function home(si){document.querySelector('meta[name=theme-color]').content=si?'#0b57d0':'#ffffff';$('home').hidden=!si;document.querySelectorAll('header,main,nav').forEach(x=>x.inert=si);if(si){$('toast').hidden=true;coper()}}
const vai=v=>{vista=v;cambiaNomi=false;home(false);disegna();scrollTo(0,0)};
const sposta=n=>{const t=new Date(+mese.slice(0,4),+mese.slice(5)-1+n,1);mese=t.getFullYear()+'-'+p2(t.getMonth()+1);sel=null;disegna()};
async function copia(t,h,msg,el){try{if(!h)throw 0;await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([t],{type:'text/plain'}),'text/html':new Blob([h],{type:'text/html'})})]);avviso(msg)}
  catch{try{await navigator.clipboard.writeText(t);avviso(msg)}catch{if(el){getSelection().selectAllChildren(el);avviso('Testo selezionato: ora copialo')}else avviso('Copia non riuscita')}}}
async function dai(nome,testo,tipo){const f=new File([testo],nome,{type:tipo});
  if(navigator.canShare?.({files:[f]})&&/iPad|iPhone|Macintosh|Android/.test(navigator.userAgent)&&navigator.maxTouchPoints>0){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
const condividi=async o=>{try{await navigator.share(o)}catch(e){if(e.name!=='AbortError')avviso('Condivisione non riuscita')}};

/* Trascinare una riga di lato per eliminarla (come nel diario del cibo): una sola aperta alla volta */
function swipe(box,via){
  const W=104;let open=null,s=null,block=false,hit=null;
  const set=(r,x)=>{r.classList.toggle('on',x!==0);r.classList.toggle('dx',x>0);const a=Math.min(Math.abs(x),r.offsetWidth*.52),e=r.querySelector('.r');e.style.width=x?`calc(100% - ${a}px)`:'';e.style.marginLeft=x>0?a+'px':'';r.style.height=x?r.dataset.h+'px':'';
    const b=r.querySelector('.rm');b.textContent=Math.abs(x)>r.offsetWidth*.6?'Rilascia: elimina':'Elimina';b.tabIndex=x?0:-1;x?b.removeAttribute('aria-hidden'):b.setAttribute('aria-hidden','true')};
  const close=()=>{if(open){const r=open;open=null;r.dataset.x=0;const e=r.querySelector('.r');e.style.width='100%';e.style.marginLeft='';setTimeout(()=>{if(r!==open&&!r.classList.contains('drag'))set(r,0)},200)}};
  const togli=r=>{open=null;if(!r.isConnected||r.dataset.via)return;r.dataset.via=1;r.style.height=r.offsetHeight+'px';r.offsetHeight;r.style.height=0;r.style.opacity=0;setTimeout(()=>via(r.dataset.id),200)};
  box.addEventListener('pointerdown',e=>{block=false;hit=null;const r=e.target.closest('.sw');if(!r){close();return}if(open&&open!==r)close();if(e.button||r.dataset.via)return;if(e.target.closest('.rm')){hit={r,x:e.clientX,y:e.clientY};return}s={r,x:e.clientX,y:e.clientY,b:+r.dataset.x||0,go:false,id:e.pointerId}});
  box.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s.id)return;if(!s.r.isConnected){s=null;return}const dx=e.clientX-s.x;
    if(!s.go){if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-s.y))return;s.go=true;if(!s.r.classList.contains('on'))s.r.dataset.h=s.r.offsetHeight;s.r.classList.add('drag');try{s.r.setPointerCapture(s.id)}catch{}}
    s.d=s.b+dx;set(s.r,s.d)});
  const end=e=>{if(!s||e.pointerId!==s.id)return;const{r,go,d=0,b}=s;s=null;if(!go||!r.isConnected)return;block=true;r.classList.remove('drag');
    if(e.type==='pointercancel'){r.dataset.x=0;open=r;close();return}
    if(Math.abs(d)>r.offsetWidth*.6){togli(r);return}
    if(Math.abs(d)>W*.45&&!(b&&Math.abs(d)<Math.abs(b)-15)){const x=Math.sign(d)*W;open=r;r.dataset.x=x;set(r,x)}else{open=r;close()}};
  box.addEventListener('pointerup',e=>{const h=hit;hit=null;if(h&&Math.hypot(e.clientX-h.x,e.clientY-h.y)<12){block=true;togli(h.r)}end(e)});box.addEventListener('pointercancel',end);
  box.addEventListener('click',e=>{const r=e.target.closest('.sw');if(block){block=false;e.stopPropagation();e.preventDefault();return}
    if(!r)return;if(e.target.closest('.rm')){togli(r);e.stopPropagation()}else if(+r.dataset.x){close();e.stopPropagation()}},true)}

/* ---------- Inserimento ---------- */
let edit=null,base={},giornoC='',daLista=false,toccato=false,fa={},conf='';
function campi(d){const x=D[d]||{};edit=D[d]?d:null;base={...x};giornoC=d;toccato=false;fa={};conf='';$('err').hidden=true;$('salva').textContent='Salva';$('dt').textContent=edit?'Correggi le misure':'Nuove misure';$('del').hidden=!edit;
  const ult=(k,c)=>{const g=date().filter(y=>y<d&&D[y][k]?.[c]).at(-1);return g?D[g][k][c]:''};
  $('campi').innerHTML=P.map(([k,n,pr])=>{const y=x[k]||{},v=c=>y[c]?kg(y[c]):'',I=(c,l,m)=>`<input class="num" id="${k}-${c}" aria-label="${l} ${esc(n)}" inputmode="${m}" autocomplete="off" maxlength="5" value="${v(c)}" placeholder="${ult(k,c)?kg(ult(k,c)):''}">`;if(typeof y.f==='boolean')fa[k]=y.f;const ap=pr||ult(k,'s')||y.s||y.b||typeof y.f==='boolean';
    return`<fieldset><legend>${esc(n)}</legend><p class="l">Peso (kg)</p>${I('p','Peso','decimal')}<button type="button" class="sec" data-ap="${k}" style="margin-top:12px"${ap?' hidden':''}>Aggiungi anche la pressione</button><div id="x-${k}"${ap?'':' hidden'}><p class="l">Pressione (massima / minima)</p><div class="pr">${I('s','Massima','numeric')}<span>/</span>${I('d','Minima','numeric')}</div><div class="due"><div><p class="l">Battiti</p>${I('b','Battiti','numeric')}</div><div><p class="l">Fibrillazione</p><div class="chips" data-fa="${k}"><button type="button" data-f="1" aria-pressed="${y.f===true}">Sì</button><button type="button" data-f="0" aria-pressed="${y.f===false}">No</button></div></div></div></div><label for="${k}-n">Nota</label><input id="${k}-n" autocomplete="off" maxlength="200" value="${esc(y.n||'')}" placeholder="Facoltativa"></fieldset>`}).join('')}
function apri(d,lista){daLista=!!lista;$('data').value=d;$('data').max=oggi();campi(d);$('dlg').showModal();$('dlg').scrollTop=0}
const errF=(m,id)=>{$('err').textContent=m;$('err').hidden=false;$('err').scrollIntoView({block:'nearest'});if(id)$(id).focus()};
$('f').onsubmit=e=>{e.preventDefault();const d=$('data').value;if(!/^\d{4}-\d\d-\d\d$/.test(d)||d>oggi())return errF('Controlla il giorno.','data');
  if(!edit&&d===giornoC&&D[d])edit=d; // arrivato da un altro dispositivo mentre si scriveva
  if(d!==edit&&D[d])return errF(`${cap(gs(d))} ${+d.slice(8)} ci sono già misure: chiudi e tocca quel giorno per correggerle.`,'data');
  const o={},strano=[];
  for(const[k,n]of P){const x={};
    for(const c in LIM){const t=$(k+'-'+c).value.trim();if(!t)continue;const v=num(t);if(!(v>=LIM[c][1]&&v<=LIM[c][2])||c!=='p'&&v%1)return errF(`${n}, ${LIM[c][0]}: "${t}" non va bene.`,k+'-'+c);x[c]=v}
    if(!x.s!==!x.d)return errF(`${n}: servono massima e minima.`,k+(x.s?'-d':'-s'));if(x.s&&x.s<=x.d)return errF(`${n}: la massima deve essere più alta della minima.`,k+'-s');
    if(typeof fa[k]==='boolean')x.f=fa[k];const t=$(k+'-n').value.trim();if(t)x.n=t;
    if(x.p){const g=date().filter(y=>y<d&&D[y][k]?.p).at(-1);if(g&&Math.abs(D[g][k].p-x.p)>3)strano.push(`${n}: ${kg(x.p)} kg, l'ultima volta ${kg(D[g][k].p)}.`)}
    if(Object.keys(x).length)o[k]=x}
  // Valori non toccati qui ma cambiati intanto da un altro dispositivo: restano i nuovi
  if(edit)for(const[k]of P){const l=D[edit]?.[k];if(!l||l===base[k])continue;const x=o[k]||{};for(const g in GR)if(val(x,g)===val(base[k],g))prendi(x,l,g);if(Object.keys(x).length)o[k]=x}
  if(!Object.keys(o).length)return errF('Scrivi almeno una misura.');
  const s=strano.join(' ');if(s&&conf!==s){conf=s;$('salva').textContent='È giusto, salva';return errF(s+' È giusto?')}
  const m={};for(const[k]of P){const v=D[d]?.[k];if(o[k]){if(!v||CAMPI.some(c=>v[c]!==o[k][c]))m[`m/${d}-${k}`]=o[k]}else if(v)m[`m/${d}-${k}`]={x:1};if(daLista&&edit&&edit!==d&&D[edit]?.[k])m[`m/${edit}-${k}`]={x:1}}
  const m0=mese;mese=d.slice(0,7);sel=null;if(Object.keys(m).length&&!cambia(edit?'Misure corrette':'Misure salvate',m)){mese=m0;disegna();return errF('Memoria piena: misure non salvate.')}$('dlg').close()};
// Cambiando giorno: se non si e scritto niente mostra quel giorno, altrimenti tiene i numeri gia scritti
$('data').onchange=()=>{if($('data').value&&!daLista&&!toccato)campi($('data').value)};
$('campi').oninput=()=>toccato=true;
$('campi').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ap){b.hidden=true;$('x-'+b.dataset.ap).hidden=false;$(b.dataset.ap+'-s').focus();return}
  const w=b.closest('[data-fa]');if(w){toccato=true;const k=w.dataset.fa,v=b.dataset.f==='1';fa[k]=fa[k]===v?undefined:v;for(const q of w.children)q.setAttribute('aria-pressed',fa[k]===(q.dataset.f==='1'))}};
$('del').onclick=()=>{const d=edit;$('dlg').close();eliminaG(d)};$('chiudi').onclick=()=>$('dlg').close();

/* ---------- Comandi ---------- */
const cl=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(b)f(b)};
$('home').onclick=()=>vai('mis');$('casa').onclick=()=>home(true);$('imposta').onclick=()=>vai('imp');
$('prev').onclick=()=>sposta(-1);$('next').onclick=()=>sposta(1);$('add').onclick=()=>apri(oggi());$('nota').oninput=notaV;
cl('nav',b=>vai(b.dataset.v));cl('per',b=>{per=b.dataset.p;disegna()});cl('chi',b=>{chi=b.dataset.k;grafici()});
cl('lista',b=>{if(b.dataset.m){mese=b.dataset.m;disegna()}else if(b.dataset.d)apri(b.dataset.d,true)});
swipe($('lista'),eliminaG);
$('undo').onclick=annulla;
// Dopo uno swipe veloce il primo click puo perdersi: Annulla risponde al rilascio del dito
$('undo').onpointerup=e=>{if(!e.button&&$('undo').contains(document.elementFromPoint(e.clientX,e.clientY)))annulla()};
$('nomi').onsubmit=e=>{e.preventDefault();const t=i=>$(i).value.trim().replace(/\s+/g,' '),a=t('na'),b=t('nb'),er=!a||!b?'Scrivi tutti e due i nomi.':a.toLowerCase()===b.toLowerCase()?'I due nomi devono essere diversi.':'';$('nerr').hidden=!er;$('nerr').textContent=er;if(er)return;if(!scrivi({'p/a':{n:cap(a)},'p/b':{n:cap(b)}})){$('nerr').textContent='Memoria piena: nomi non salvati.';$('nerr').hidden=false;return}cambiaNomi=false;disegna()};
$('camb').onclick=()=>{vista='mis';cambiaNomi=true;$('nomi').hidden=true;disegna();scrollTo(0,0)};
$('importa').onclick=()=>{const n=nuovi,g=new Set(Object.keys(n).map(p=>p.slice(2,12)));if(!g.size)return;const m0=mese;mese=[...g].sort().at(-1).slice(0,7);vista='mis';if(!cambia(g.size===1?'1 giorno aggiunto':g.size+' giorni aggiunti',n)){mese=m0;vista='nota';disegna();return}$('nota').value='';scrollTo(0,0)};
$('copia').onclick=()=>{const t=$('out').textContent;copia(t,t.split('\n').map(l=>`<div>${esc(l).replace(/ {2,}/g,s=>'\u00a0'.repeat(s.length))||'<br>'}</div>`).join(''),'Nota copiata',$('out'))};
$('cond').onclick=()=>condividi({text:$('out').textContent});
$('csv').onclick=()=>{const q=s=>'"'+(/^[=+\-@]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"',v=x=>x===undefined?'':kg(x);
  dai(`misure-${per==='mese'?mese:mese.slice(0,4)}.csv`,'\ufeffData;Persona;Peso;Massima;Minima;Battiti;Fibrillazione;Nota\r\n'+del(per==='mese'?mese:mese.slice(0,4)).flatMap(d=>P.filter(p=>D[d][p[0]]).map(([k,n])=>{const x=D[d][k];return[d.split('-').reverse().join('/'),q(n),v(x.p),v(x.s),v(x.d),v(x.b),x.f===true?'Sì':x.f===false?'No':'',q(x.n||'')].join(';')})).join('\r\n')+'\r\n','text/csv')};
const errC=s=>{$('cerr').hidden=!s;$('cerr').textContent=s};
$('attiva').onclick=()=>{const u=Sinc.url($('dburl').value);if(!u)return errC("Indirizzo non valido. Deve iniziare con https:// e finire con firebasedatabase.app");errC('');$('dburl').value='';Sinc.collega(u,casuale(32))};
$('unisci').onclick=()=>{const o=Sinc.leggiLink($('linkin').value);if(!o)return errC('Link non valido: incollalo intero.');errC('');if(!okLink())return;$('linkin').value='';Sinc.collega(o.u,o.c)};
$('copial').onclick=()=>copia(Sinc.link(),'','Link copiato');$('condl').onclick=()=>condividi({text:Sinc.link()});
$('stacca').onclick=()=>{if(confirm('Scollegare questo dispositivo? Le misure restano qui, ma non si aggiornano più con gli altri.'))Sinc.scollega()};
$('bkp').onclick=()=>dai(`copia-misure-${oggi()}.json`,JSON.stringify({app:'misure-di-casa',versione:VERSIONE,r:S.r,...(Object.keys(S.z).length&&{z:S.z})}),'application/json');
$('rip').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;const r0=rotto,dice=s=>{if(r0===null)avviso(s);else{$('rerr').textContent=s;$('rerr').hidden=false}};let o;try{o=JSON.parse(await f.text());if(o.app!=='misure-di-casa'||!ogg(o.r))throw 0}catch{return dice('File non valido')}
  if(r0!==null){rotto=null;S=vuoto()}
  const m={};for(const p in o.r){const r=valida(p,o.r[p]);if(r&&!r.x&&(!S.r[p]||S.r[p].x)){delete r.u;m[p]=r}}
  const tot=Object.keys(m).length,n=Object.keys(m).filter(p=>p[0]==='m').length;let ok=false;if(tot)ok=cambia(n===1?'1 misura recuperata':n?n+' misure recuperate':'Nomi recuperati',m);
  if(r0!==null){if(ok)return risolto();rotto=r0;S=vuoto();disegna();return dice(tot?'Memoria piena: dati non recuperati':'Nel file non c\'è niente da recuperare')}
  if(!tot)avviso('Niente da recuperare: c\'è già tutto')};
$('agg').onclick=async()=>{if(!navigator.onLine)return avviso('Serve internet per aggiornare');try{const r=await navigator.serviceWorker?.getRegistration();await r?.update()}catch{}location.reload()};
function okLink(){const n=Object.keys(S.r).filter(p=>p[0]==='m'&&!S.r[p].x).length;return confirm('Collegare questo dispositivo al gruppo del link?\n\n'+(Sinc.col?'Il collegamento di adesso finisce.\n\n':'')+(n?(n===1?'La misura che è qui viene copiata':`Le ${n} misure che sono qui vengono copiate`)+' nel database del link. ':'')+'Chi ha quel link vede e modifica le misure.')}
// Il link contiene il codice: letto una volta, si toglie dall'indirizzo
function daLink(){if(rotto!==null||!location.hash.startsWith('#collega='))return;const o=Sinc.leggiLink(location.hash);history.replaceState(null,'',location.pathname+location.search);
  if(!o)return avviso('Link non valido');if(Sinc.col&&Sinc.col.c===o.c&&Sinc.col.u===o.u)return;if(okLink()){Sinc.collega(o.u,o.c);avviso('Dispositivo collegato')}}

/* ---------- Dati non leggibili ---------- */
function mostraRotto(){const d=$('rot');if(rotto===null){if(d.open)d.close();return}$('rnuovo').textContent=Sinc.col?'Riprendi dal database condiviso':'Ricomincia da zero';$('rerr').hidden=true;if(!d.open)d.showModal()}
const risolto=()=>{mostraRotto();disegna();Sinc.apri();daLink()};
$('rot').oncancel=e=>e.preventDefault();$('rot').onclose=()=>{if(rotto!==null)mostraRotto()};
$('rscar').onclick=()=>dai(`dati-rovinati-salute-${oggi()}.txt`,rotto,'text/plain');$('rcop').onclick=()=>$('file').click();
$('rnuovo').onclick=()=>{if(!confirm('I dati rovinati vengono tolti da questo dispositivo. Hai già salvato il file rovinato?'))return;const r=rotto;rotto=null;S=vuoto();if(!salva()){rotto=r;return}risolto()};
addEventListener('hashchange',daLink);
addEventListener('storage',e=>{if(e.key===K){carica();disegna();mostraRotto();if(rotto===null&&!Sinc.es)Sinc.apri()}});
let giornoAperto=oggi();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&oggi()!==giornoAperto){if(mese===giornoAperto.slice(0,7))mese=oggi().slice(0,7);giornoAperto=oggi();disegna()}});

carica();mese=(date().at(-1)||oggi()).slice(0,7);$('ver').textContent='Versione '+VERSIONE;disegna();home(true);Sinc.init();disegna();mostraRotto();daLink();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
