(()=>{
if(!auth)return;
const cubuk=document.createElement('div');
cubuk.style.cssText='position:fixed;left:0;right:0;bottom:0;background:#121212;border-top:2px solid #ed1c24;padding:8px;padding-bottom:calc(8px + env(safe-area-inset-bottom));display:none;text-align:center';
cubuk.innerHTML='<small id="sd">Sesli oda</small><br><small id="sb"></small><div><button id="sk">Sese katıl</button> <button id="sm" hidden>Mikrofonu kapat</button> <button id="sh" hidden>Hoparlörü kapat</button></div>';
document.body.append(cubuk);
const q=i=>document.getElementById(i),es={},sesler={};
let mik,ben2,aktif=false,sagir=false,zaman,durdur=[];
const yaz=()=>db.collection('ses').doc(ben2).set({t:Date.now()});
const AD2={new:'başlıyor',connecting:'bağlanıyor',connected:'bağlandı',disconnected:'koptu',failed:'bağlanamadı',closed:'kapandı'};
const durum=()=>{q('sb').textContent=Object.entries(es).map(([n,x])=>n.toUpperCase()+': '+AD2[x.pc.connectionState]+(sesler[n]?.paused?' (sesi açmak için ekrana dokun)':'')).join(' | ')};
document.addEventListener('click',()=>Object.values(sesler).forEach(a=>a.play().then(durum).catch(()=>{})));
const kes=n=>{es[n]?.pc.close();delete es[n];sesler[n]?.remove();delete sesler[n]};
function kur(n,o){kes(n);const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});es[n]={pc,o};
mik.getTracks().forEach(t=>pc.addTrack(t,mik));
pc.ontrack=e=>{const a=sesler[n]||(sesler[n]=document.body.appendChild(new Audio()));a.srcObject=e.streams[0];a.muted=sagir;a.autoplay=true;a.play().then(durum).catch(durum)};
pc.onconnectionstatechange=durum;
return pc}
const bekle=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();pc.addEventListener('icegatheringstatechange',()=>pc.iceGatheringState==='complete'&&r());setTimeout(r,3000)});
const yolla=async(kime,o,pc)=>{await bekle(pc);if(es[kime]?.pc!==pc)return;await db.collection('sinyal').add({kimden:ben2,kime,o,tur:pc.localDescription.type,sdp:pc.localDescription.sdp,zaman:Date.now()})};
async function ara(n){const o=ben2+Date.now(),pc=kur(n,o);await pc.setLocalDescription(await pc.createOffer());await yolla(n,o,pc)}
async function al(m){if(!aktif||Date.now()-m.zaman>60000)return;const n=m.kimden;
if(m.tur==='offer'){if(es[n]?.pc.signalingState==='have-local-offer'&&ben2<n)return;
const pc=kur(n,m.o);await pc.setRemoteDescription({type:'offer',sdp:m.sdp});await pc.setLocalDescription(await pc.createAnswer());await yolla(n,m.o,pc)}
else if(es[n]?.o===m.o&&es[n].pc.signalingState==='have-local-offer')await es[n].pc.setRemoteDescription({type:'answer',sdp:m.sdp})}
async function katil(){q('sk').disabled=true;
try{ben2=ben;mik=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});aktif=true;
const benim=db.collection('sinyal').where('kime','==',ben2);
await Promise.all((await benim.get()).docs.map(d=>d.ref.delete()));
durdur.push(benim.onSnapshot(s=>s.docChanges().forEach(c=>{if(c.type!=='added')return;al(c.doc.data()).catch(console.error);c.doc.ref.delete()}),e=>alert('Sinyal okunamadı: '+e.message)));
await yaz();zaman=setInterval(yaz,20000);
const diger=(await db.collection('ses').get()).docs.filter(d=>d.id!==ben2&&Date.now()-d.data().t<90000);
durdur.push(db.collection('ses').onSnapshot(s=>{const v=s.docs.filter(d=>Date.now()-d.data().t<90000).map(d=>d.id);
Object.keys(es).forEach(n=>{if(!v.includes(n))kes(n)});q('sd').textContent='Odada: '+v.map(n=>n.toUpperCase()).join(', ')}));
for(const d of diger)await ara(d.id);
q('sk').textContent='Ayrıl';q('sm').hidden=q('sh').hidden=false;
}catch(e){alert('Sese katılınamadı. Mikrofon iznini ve kuralları kontrol et. '+e.message);await ayril()}
q('sk').disabled=false}
async function ayril(){aktif=false;clearInterval(zaman);durdur.forEach(f=>f());durdur=[];Object.keys(es).forEach(kes);
mik?.getTracks().forEach(t=>t.stop());mik=null;sagir=false;
q('sb').textContent='';q('sk').textContent='Sese katıl';q('sd').textContent='Sesli oda';q('sm').textContent='Mikrofonu kapat';q('sh').textContent='Hoparlörü kapat';q('sm').hidden=q('sh').hidden=true;
if(ben2&&auth.currentUser)await db.collection('ses').doc(ben2).delete().catch(()=>{})}
q('sk').onclick=()=>aktif?ayril():katil();
q('sm').onclick=()=>{const t=mik.getAudioTracks()[0];t.enabled=!t.enabled;q('sm').textContent=t.enabled?'Mikrofonu kapat':'Mikrofonu aç'};
q('sh').onclick=()=>{sagir=!sagir;Object.values(sesler).forEach(a=>a.muted=sagir);q('sh').textContent=sagir?'Hoparlörü aç':'Hoparlörü kapat'};
auth.onAuthStateChanged(u=>{cubuk.style.display=u?'block':'none';document.body.style.paddingBottom=u?'100px':'0';if(!u&&aktif)ayril()});
})();
