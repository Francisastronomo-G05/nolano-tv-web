import {envelope} from './envelope.mjs';
const $=key=>document.getElementById(key);
const form=$('pair-form');
const submit=$('send');
const status=$('status');
const base=document.querySelector('meta[name="nolano-relay"]').content;
function say(text){status.textContent=text;}
function relayUrl(path){const u=new URL(base);if(u.protocol!=='https:' && !(location.hostname==='127.0.0.1'&&u.hostname==='127.0.0.1'&&u.protocol==='http:'))throw new Error('relay');return new URL(`/api/v1/${path}`,u);}
async function request(path,data){
 const res=await fetch(relayUrl(path),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12_000)});
 if(!res.ok)throw Object.assign(new Error('reply'),{status:res.status});return res.json();
}
if(!base){submit.disabled=true;say('El emparejamiento aún no está disponible. Puedes añadir la URL directamente en la app.');}
form.addEventListener('submit',async event=>{
 event.preventDefault();if(submit.disabled)return;
 const code=$('code').value.replace(/\s/g,'');let url=$('list').value.trim();
 try{
  const u=new URL(url);
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.hash||/[\\\u0000-\u001F\u007F]/.test(url)||new TextEncoder().encode(url).length>4096)throw Error();
 }catch{say('Pega un enlace M3U válido que empiece por https:// o http://.');return;}
 if(!/^\d{6}$/.test(code)){say('Escribe las 6 cifras que aparecen en la tele.');return;}
 submit.disabled=true;say('Conectando con la tele…');
 try{
  const {id,key}=await request('lookup',{code});
  const sealed=await envelope(key,id,url);url='';
  await request('submit',{id,code,envelope:sealed});
  $('list').value='';$('code').value='';say('Lista enviada. Confirma la carga en la tele.');
 }catch(e){say(e.status===404?'El código no está disponible. Genera otro en la tele.':e.status===429?'Demasiados intentos. Espera antes de volver a probar.':'No se pudo enviar. Revisa la conexión y prueba de nuevo.');}
 finally{submit.disabled=false;}
});
