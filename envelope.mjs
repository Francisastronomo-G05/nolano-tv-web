const enc = new TextEncoder();
function from64(text) {
  const binary=atob(text.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(text.length/4)*4,'='));
  return Uint8Array.from(binary,c=>c.charCodeAt(0));
}
function base64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
export async function envelope(publicKey,id,url,crypto=globalThis.crypto) {
  const raw=enc.encode(url);
  if(raw.length>4096)throw new RangeError('URL demasiado larga');
  const recipient=await crypto.subtle.importKey('spki',from64(publicKey),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(`NolanoTV/1:${id}`)},key,raw);
  const wrapped=await crypto.subtle.encrypt({name:'RSA-OAEP'},recipient,await crypto.subtle.exportKey('raw',key));
  return {v:1,key:base64(wrapped),iv:base64(iv),body:base64(body)};
}
