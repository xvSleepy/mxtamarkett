
window.MM = (function(){
  const LS_CART = 'mm_cart';
  const LS_USER = 'mm_user';
  function readCart(){ try{ return JSON.parse(localStorage.getItem(LS_CART)||'[]'); }catch(e){ return []; } }
  function writeCart(items){ localStorage.setItem(LS_CART, JSON.stringify(items)); updateNavCartCount(); }
  function updateNavCartCount(){ const n=readCart().reduce((a,x)=>a+(x.qty||1),0); const el=document.getElementById('navCartCount'); if(el) el.textContent=n; }
  function addToCart(name, detail, price){ const items=readCart(); const id=name+'|'+detail+'|'+price; const i=items.findIndex(x=>x.id===id); if(i>=0){ items[i].qty=(items[i].qty||1)+1; } else { items.push({id,name,detail,price:Number(price),qty:1}); } writeCart(items);
    const t=document.createElement('div'); t.textContent='Added to cart: '+name; Object.assign(t.style,{position:'fixed',bottom:'20px',left:'20px',padding:'10px 14px',background:'linear-gradient(90deg,#a855f7,#7c3aed)',color:'#fff',borderRadius:'12px',zIndex:9999}); document.body.appendChild(t); setTimeout(()=>t.remove(),1300); }
  function getUser(){ try{ return JSON.parse(localStorage.getItem(LS_USER)||'null'); }catch(e){ return null; } }
  function setUser(u){ localStorage.setItem(LS_USER, JSON.stringify(u)); }
  function localSignup(){ const email=document.getElementById('email')?.value?.trim(); const pwd=document.getElementById('password')?.value?.trim(); if(!email||!pwd){ alert('Enter email & password'); return; } setUser({email, provider:'local'}); alert('Guest account created for '+email); showUser(); }
  function localLogin(){ const email=document.getElementById('email')?.value?.trim(); if(!email){ alert('Enter email'); return; } setUser({email, provider:'local'}); alert('Logged in as '+email); showUser(); }
  function showUser(){ const who=document.getElementById('whoami'); if(!who) return; const u=getUser(); who.textContent=u?('Signed in as '+(u.email||'user')+' ('+(u.provider||'local')+')'):'Not signed in.'; updateNavCartCount(); }
  return { addToCart, updateNavCartCount, localSignup, localLogin, showUser };
})();

(function(){
  const LS_CART = 'mm_cart';
  const LS_USER = 'mm_user';
  const LS_ORDERS = 'mm_orders';
  const LS_SETTINGS = 'mm_settings';

  function R(key, fallback){ try{ return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback)); }catch(e){ return fallback; } }
  function W(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
  function orderText(items, total){
    return items.map((x,i)=>`${i+1}. ${x.name} — ${x.detail||''} × ${x.qty||1} = €${(x.price*(x.qty||1)).toFixed(2)}`).join('\n') + `\nTotal: €${total.toFixed(2)}`;
  }

  window.MM_captureOrderFromCart = async function(){
    const items = R(LS_CART, []); if(!items.length) return;
    const total = items.reduce((a,x)=>a+x.price*(x.qty||1),0);
    const u = R(LS_USER, null);
    const order = { id:'ord_'+Date.now(), user: u?(u.email||u.username||'guest'):'guest', items, total, status:'pending', created_at:new Date().toISOString(), discord:'', paid:false, rating:null };
    const orders = R(LS_ORDERS, []); orders.unshift(order); W(LS_ORDERS, orders);
    const settings = R(LS_SETTINGS, {});
    if(settings.webhook){
      try{ await fetch(settings.webhook, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ content: `**Meta Market Order**\nUser: ${order.user}\n\`\`\`\n${orderText(items,total)}\n\`\`\`\nOpen a ticket and paste your platform + details.` }) }); }catch(e){}
    }
  };

  function renderOrders(){
    const box=document.getElementById('ordersList'); if(!box) return;
    const orders=R(LS_ORDERS, []);
    if(!orders.length){ box.innerHTML='<p class="muted">No orders yet.</p>'; return; }
    box.innerHTML = orders.map(o=>`
      <div class="card">
        <div class="row" style="justify-content:space-between">
          <div><strong>#${o.id}</strong> <span class="badge">{status}</span> ${o.paid?'<span class="badge">paid</span>':''}</div>
          <div class="muted">${new Date(o.created_at).toLocaleString()}</div>
        </div>
        <ul class="muted" style="margin:6px 0 0 0">
          ${o.items.map(x=>`<li>${x.name} — ${x.detail||''} × ${x.qty||1} = €${(x.price*(x.qty||1)).toFixed(2)}</li>`).join('')}
        </ul>
        <div style="font-weight:800;margin-top:6px">Total: €${o.total.toFixed(2)}</div>
        <div class="row" style="margin-top:8px">
          <label>Discord Ticket/Link <input class="input" data-oid="${o.id}" value="${o.discord||''}" placeholder="https://discord.com/channels/..."></label>
          <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" data-paid="${o.id}" ${o.paid?'checked':''}> Mark as Paid</label>
          <a class="cta" href="javascript:void(0)" data-complete="${o.id}">Mark Completed</a>
        </div>
        <div class="row" style="margin-top:8px">
          <span class="muted">Order feedback:</span>
          <a class="cta" href="javascript:void(0)" data-pos="${o.id}">👍 Positive</a>
          <a class="cta" href="javascript:void(0)" data-neg="${o.id}">👎 Negative</a>
          <span class="muted">Current: ${o.rating?o.rating:'none'}</span>
        </div>
      </div>`).join('');
    box.innerHTML = box.innerHTML.replace("{status}", "pending");

    box.querySelectorAll('input[data-oid]').forEach(inp=>{
      inp.addEventListener('change', function(){
        const id=this.getAttribute('data-oid'); const orders=R(LS_ORDERS, []); const i=orders.findIndex(x=>x.id===id);
        if(i>=0){ orders[i].discord=this.value; const s=R(LS_SETTINGS,{autoComplete:'on'});
          if(s.autoComplete==='on' && /^https?:\/\//i.test(this.value)){ orders[i].status='completed'; }
          W(LS_ORDERS, orders); renderOrders(); updateFeedback(); renderLoyalty();
        }
      });
    });
    box.querySelectorAll('input[data-paid]').forEach(chk=>{
      chk.addEventListener('change', function(){
        const id=this.getAttribute('data-paid'); const orders=R(LS_ORDERS, []); const i=orders.findIndex(x=>x.id===id);
        if(i>=0){ orders[i].paid=this.checked; W(LS_ORDERS, orders); renderOrders(); }
      });
    });
    box.querySelectorAll('[data-complete]').forEach(btn=>{
      btn.addEventListener('click', function(){
        const id=this.getAttribute('data-complete'); const orders=R(LS_ORDERS, []); const i=orders.findIndex(x=>x.id===id);
        if(i>=0){ orders[i].status='completed'; W(LS_ORDERS, orders); renderOrders(); updateFeedback(); renderLoyalty(); }
      });
    });
    box.querySelectorAll('[data-pos]').forEach(btn=>{
      btn.addEventListener('click', function(){
        const id=this.getAttribute('data-pos'); const orders=R(LS_ORDERS, []); const i=orders.findIndex(x=>x.id===id);
        if(i>=0){ orders[i].rating='positive'; W(LS_ORDERS, orders); renderOrders(); updateFeedback(); }
      });
    });
    box.querySelectorAll('[data-neg]').forEach(btn=>{
      btn.addEventListener('click', function(){
        const id=this.getAttribute('data-neg'); const orders=R(LS_ORDERS, []); const i=orders.findIndex(x=>x.id===id);
        if(i>=0){ orders[i].rating='negative'; W(LS_ORDERS, orders); renderOrders(); updateFeedback(); }
      });
    });
  }

  function renderLoyalty(){
    const box=document.getElementById('loyaltyList'); if(!box) return;
    const orders=R(LS_ORDERS, []);
    const now=new Date(); const m=now.getMonth(), y=now.getFullYear();
    const ordMonth=orders.filter(o=>{const d=new Date(o.created_at); return d.getMonth()==m && d.getFullYear()==y;}).length;
    const cats=(function(){const s=new Set(); orders.forEach(o=>o.items.forEach(i=>{ if(i.name) s.add(i.name.split(' ')[0]); })); return s.size; })();
    const rev=orders.filter(o=>o.rating==='positive'||o.rating==='negative').length;
    const ord=orders.length;
    const row=(label,progress,target,reward)=>`<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div><strong>${label}</strong><div class="muted">Progress: ${progress}/${target}</div></div><div class="badge">+${reward} pts</div></div></div>`;
    box.innerHTML=[
      row("Write reviews for sellers", rev, 3, 300),
      row("Place 2 orders", ord, 2, 300),
      row("Place 2 orders in 1 month", ordMonth, 2, 400),
      row("Place your order in each category", cats, 6, 1000)
    ].join('');
  }

  function updateFeedback(){
    const orders=R(LS_ORDERS, []);
    const completed=orders.filter(o=>o.status==='completed').length;
    const pos=orders.filter(o=>o.rating==='positive').length;
    const neg=orders.filter(o=>o.rating==='negative').length;
    const total=pos+neg; const score= total? Math.round((pos/total)*100):0;
    const set=(id,v)=>{ const el=document.getElementById(id); if(el) el.textContent=v; };
    set('statCompleted', completed); set('statPos', pos); set('statNeg', neg); set('statScore', score+'%');
    const list=document.getElementById('feedbackList');
    if(list){ list.innerHTML = orders.slice(0,6).map(o=>`<div>• #${o.id} — ${o.status} ${o.rating?('• '+o.rating):''}</div>`).join('') || '<div class="muted">No feedback yet.</div>'; }
  }

  window.MM.profileInit = function(){
    const u = JSON.parse(localStorage.getItem(LS_USER)||'null');
    const wh = document.getElementById('whoamiHeader'); if(wh) wh.textContent = u?('Signed in as '+(u.email||u.username||'user')):'Guest profile';
    renderOrders(); updateFeedback(); renderLoyalty();
    const s = R(LS_SETTINGS, {webhook:'',autoComplete:'on'});
    const w=document.getElementById('setWebhook'), a=document.getElementById('setAutoComplete'); if(w) w.value=s.webhook||''; if(a) a.value=s.autoComplete||'on';
    const save=document.getElementById('saveSettings'); if(save){ save.addEventListener('click',()=>{ const s2=R(LS_SETTINGS,{}); s2.webhook=(w&&w.value||'').trim(); s2.autoComplete=(a&&a.value)||'on'; W(LS_SETTINGS,s2); const m=document.getElementById('settingsMsg'); if(m){ m.textContent='Settings saved.'; setTimeout(()=>m.textContent='',1500); } }); }
  };

  // Copy order summary button (cart) — handler is attached in cart.js
})();