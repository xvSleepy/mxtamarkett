
(function(){
  function read(){ try{return JSON.parse(localStorage.getItem('mm_cart')||'[]')}catch(e){return[]} }
  function write(items){ localStorage.setItem('mm_cart', JSON.stringify(items)); window.MM.updateNavCartCount(); render(); }
  function total(items){ return items.reduce((a,x)=>a+x.price*(x.qty||1),0); }
  function inc(i){ const it=read(); it[i].qty=(it[i].qty||1)+1; write(it); }
  function dec(i){ const it=read(); it[i].qty=Math.max(1,(it[i].qty||1)-1); write(it); }
  function del(i){ const it=read(); it.splice(i,1); write(it); }

  function render(){
    const items=read();
    const box=document.getElementById('cartItems');
    const tot=document.getElementById('cartTotal');
    if(!box||!tot) return;
    if(items.length===0){ box.innerHTML='<p class="muted">Your cart is empty.</p>'; tot.textContent='0.00'; return; }
    box.innerHTML=items.map((x,i)=>`
      <div style="display:flex;gap:12px;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.08);padding:10px 0">
        <div>
          <div style="font-weight:800">${x.name}</div>
          <div class="muted">${x.detail||''}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <a href="#" class="cta" onclick="return inc_${i}()">+</a>
          <span>${x.qty||1}</span>
          <a href="#" class="cta" onclick="return dec_${i}()">−</a>
          <span style="width:90px;text-align:right">€${(x.price*(x.qty||1)).toFixed(2)}</span>
          <a href="#" class="cta" onclick="return del_${i}()">Remove</a>
        </div>
      </div>
    `).join('');
    tot.textContent = total(items).toFixed(2);
    items.forEach((x,i)=>{
      window['inc_'+i]=function(){ inc(i); return false; };
      window['dec_'+i]=function(){ dec(i); return false; };
      window['del_'+i]=function(){ del(i); return false; };
    });
  }

  // Copy order summary for Discord
  function copyMsg(){
    const items=read(); if(!items.length) return;
    const ttl=items.reduce((a,x)=>a+x.price*(x.qty||1),0);
    const lines=['**Meta Market Order**', '```', ...items.map((x,i)=>`${i+1}. ${x.name} — ${x.detail||''} × ${x.qty||1} = €${(x.price*(x.qty||1)).toFixed(2)}`), `Total: €${ttl.toFixed(2)}`, '```', 'Open a ticket and paste your platform + details.'];
    const ta=document.createElement('textarea'); ta.value=lines.join('\n'); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    const t=document.createElement('div'); t.textContent='Copied order summary to clipboard'; Object.assign(t.style,{position:'fixed',bottom:'20px',left:'20px',padding:'10px 14px',background:'linear-gradient(90deg,#a855f7,#7c3aed)',color:'#fff',borderRadius:'12px',zIndex:9999}); document.body.appendChild(t); setTimeout(()=>t.remove(),1300);
  }

  function renderPage(){
    const btn=document.getElementById('copyDiscord');
    if(btn){ btn.addEventListener('click', copyMsg); }
    render();
    window.MM && MM.updateNavCartCount();
  }
  document.addEventListener('DOMContentLoaded', renderPage);
})();