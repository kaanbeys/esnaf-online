const $=id=>document.getElementById(id);let me=null;const socket=io();
async function api(path){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('username').value.trim(),password:$('password').value})});const data=await r.json();if(!r.ok)throw Error(data.error||'İşlem başarısız');return data}
$('register').onclick=async()=>{try{const d=await api('/api/register');$('status').textContent='Kayıt tamamlandı. Şimdi giriş yapabilirsin.'}catch(e){$('status').textContent=e.message}};
$('login').onclick=async()=>{try{me=await api('/api/login');$('auth').classList.add('hidden');$('game').classList.remove('hidden');$('player').textContent=me.username;$('cash').textContent=Number(me.cash).toLocaleString('tr-TR');}catch(e){$('status').textContent=e.message}};
$('join').onclick=()=>socket.emit('join',{username:me?.username,room:$('room').value});
$('send').onclick=()=>{socket.emit('chat',$('chatInput').value);$('chatInput').value=''};
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('send').click()});
$('list').onclick=()=>socket.emit('list-item',{product:$('product').value,price:$('price').value,quantity:$('quantity').value});
socket.on('notice',m=>alert(m));socket.on('players',list=>{$('players').innerHTML=list.map(x=>`<li>${escapeHtml(x)}</li>`).join('')});
socket.on('market',list=>{$('market').innerHTML=list.map(x=>`<li>${escapeHtml(x.product)} · ${x.quantity} adet · ${x.price} TL — ${escapeHtml(x.seller)}</li>`).join('')||'<li>Henüz ilan yok.</li>'});
socket.on('chat',m=>{const p=document.createElement('p');p.textContent=m.username+': '+m.message;$('messages').appendChild(p);$('messages').scrollTop=$('messages').scrollHeight});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
