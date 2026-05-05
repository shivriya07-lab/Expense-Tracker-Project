// CONFIG 
const USERS_KEY='rw_users',TX_KEY='rw_tx',BUDGET_KEY='rw_budget',SESSION_KEY='rw_session';
const CAT_COLORS={General:'#818cf8',Food:'#fbbf24',Shopping:'#6af0c8',Transport:'#fb923c',Health:'#ff6b7a',Entertainment:'#f472b6',Bills:'#34d399',Salary:'#6af0c8',Other:'#94a3b8'};
const CAT_ICONS={General:'📦',Food:'🍛',Shopping:'🛍️',Transport:'🚌',Health:'❤️',Entertainment:'🎬',Bills:'💸',Salary:'💼',Other:'✨'};

// STATE 
let me=null,txs=[],budget=0,filter='all';

//  STORAGE 
const getUsers=()=>JSON.parse(localStorage.getItem(USERS_KEY)||'{}');
const saveUsers=u=>localStorage.setItem(USERS_KEY,JSON.stringify(u));
const uk=i=>`${i}_${me}`;
const loadTx=()=>{try{return JSON.parse(localStorage.getItem(uk(TX_KEY)))||[];}catch{return[]}};
const saveTx=()=>localStorage.setItem(uk(TX_KEY),JSON.stringify(txs));
const loadBudget=()=>parseFloat(localStorage.getItem(uk(BUDGET_KEY)))||0;
const saveBudget=()=>localStorage.setItem(uk(BUDGET_KEY),budget);

// SCREENS 
function showScreen(name,sub){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(name+'Screen').classList.add('active');
  if(name==='login'&&sub)toggleView(sub);
}
function toggleView(v){
  document.getElementById('viewSignin').style.display=v==='signin'?'':'none';
  document.getElementById('viewSignup').style.display=v==='signup'?'':'none';
  document.getElementById('siErr').classList.remove('show');
}

// AUTH 
function doSignIn(){
  const u=document.getElementById('siUser').value.trim();
  const p=document.getElementById('siPass').value;
  const users=getUsers();
  if(!u||!p){setErr('siErr','Please fill all fields.');return;}
  if(!users[u]||users[u]!==btoa(p)){setErr('siErr','Incorrect username or password.');return;}
  loginAs(u,false);
}
function doSignUp(){
  const u=document.getElementById('suUser').value.trim();
  const p=document.getElementById('suPass').value;
  const p2=document.getElementById('suPass2').value;
  const users=getUsers();
  if(!u||!p){setErr('suErr','Please fill all fields.');return;}
  if(p.length<4){setErr('suErr','Password must be at least 4 characters.');return;}
  if(p!==p2){setErr('suErr','Passwords do not match.');return;}
  if(users[u]){setErr('suErr','Username already taken.');return;}
  users[u]=btoa(p);saveUsers(users);loginAs(u,false);
}
function demoLogin(){
  const users=getUsers();
  if(!users['demo']){users['demo']=btoa('demo123');saveUsers(users);}
  loginAs('demo',true);
}
function loginAs(username,isDemo){
  me=username;
  localStorage.setItem(SESSION_KEY,username);
  txs=loadTx();budget=loadBudget();
  if(isDemo&&txs.length===0)seedDemo();
  document.getElementById('userAv').textContent=username[0].toUpperCase();
  document.getElementById('userName').textContent=isDemo?'Demo':username;
  showScreen('app');switchTab('dashboard');render();
  showToast('Welcome, '+(isDemo?'Demo User':username)+' 👋');
}
function doLogout(){
  me=null;localStorage.removeItem(SESSION_KEY);
  showScreen('hero');showToast('Signed out.');
}
function setErr(id,msg){const e=document.getElementById(id);e.textContent=msg;e.classList.add('show');}

// DEMO SEED 
function seedDemo(){
  const n=Date.now();
  const add=(desc,amt,type,cat,ago)=>txs.push({id:(n-ago).toString(),desc,amount:amt,type,cat,date:new Date(n-ago).toISOString()});
  add('Monthly Salary',85000,'income','Salary',8e6);
  add('Groceries',4200,'expense','Food',6e6);
  add('Bus & Uber',2300,'expense','Transport',4e6);
  add('Doctor Visit',3500,'expense','Health',3.5e6);
  add('Pharmacy',1200,'expense','Health',3e6);
  add('Electricity Bill',4800,'expense','Bills',2.5e6);
  add('Netflix',1599,'expense','Entertainment',2e6);
  add('Movie Tickets',2400,'expense','Entertainment',1.5e6);
  add('Internet Bill',2999,'expense','Bills',1e6);
  add('Restaurant',3200,'expense','Food',5e5);
  budget=70000;saveTx();saveBudget();
}

// TABS
function switchTab(tab){
  document.querySelectorAll('.app-tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.app-page').forEach(p=>p.classList.remove('active'));
  document.getElementById('tab-'+tab).classList.add('active');
  document.getElementById('page-'+tab).classList.add('active');
  if(tab==='history')renderHistory();
  if(tab==='add'&&budget>0)document.getElementById('budgetInput').value=budget;
}

// FORMAT 
const fmt=n=>'Rs. '+Math.abs(n).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtS=n=>{const a=Math.abs(n);if(a>=100000)return'Rs.'+(a/1000).toFixed(0)+'K';if(a>=10000)return'Rs.'+(a/1000).toFixed(1)+'K';return'Rs.'+a.toLocaleString('en-LK',{maximumFractionDigits:0});};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

// RENDER 
function render(){
  const inc=txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const exp=txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const bal=inc-exp;
  const bd=document.getElementById('balDisplay');
  bd.textContent=(bal<0?'-':'')+fmt(bal);
  bd.className='bal-num '+(bal>0?'pos':bal<0?'neg':'neu');
  bd.classList.add('pop');setTimeout(()=>bd.classList.remove('pop'),300);
  document.getElementById('incDisplay').textContent=fmt(inc);
  document.getElementById('expDisplay').textContent=fmt(exp);
  renderBudget(exp);renderDonut();renderCategories();
}

function renderBudget(exp){
  const pct=budget>0?Math.min((exp/budget)*100,100):0;
  const cls=pct>=100?'over':pct>=75?'warn':'ok';
  document.getElementById('progFill').style.width=pct+'%';
  document.getElementById('progFill').className='prog-fill '+cls;
  const b=document.getElementById('budgBadge');
  b.textContent=budget>0?Math.round((exp/budget)*100)+'%':'0%';
  b.className='bpct '+cls;
  document.getElementById('progSpent').textContent=fmt(exp)+' spent';
  document.getElementById('progBudget').textContent=budget>0?'Budget: '+fmt(budget):'Set a budget in the Add tab';
}

function renderDonut(){
  const exps=txs.filter(t=>t.type==='expense');
  const total=exps.reduce((s,t)=>s+t.amount,0);
  const arcs=document.getElementById('donutArcs');
  const legend=document.getElementById('donutLegend');
  document.getElementById('donutTotal').textContent=total>0?fmtS(total):'Rs. 0';
  if(!total){arcs.innerHTML='';legend.innerHTML='<div style="font-size:0.78rem;color:var(--text-muted)">No expense data yet</div>';return;}
  const cats={};
  exps.forEach(t=>{const c=t.cat||'General';cats[c]=(cats[c]||0)+t.amount;});
  const sorted=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const R=48,circ=2*Math.PI*R;
  let offset=0;arcs.innerHTML='';
  sorted.forEach(([cat,amt])=>{
    const pct=amt/total,dash=pct*circ,gap=circ-dash;
    const col=CAT_COLORS[cat]||'#94a3b8';
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx','60');c.setAttribute('cy','60');c.setAttribute('r',String(R));
    c.setAttribute('fill','none');c.setAttribute('stroke',col);c.setAttribute('stroke-width','18');
    c.setAttribute('stroke-dasharray',`${dash} ${gap}`);
    c.setAttribute('stroke-dashoffset',String(-offset));
    arcs.appendChild(c);offset+=dash;
  });
  legend.innerHTML='';
  sorted.forEach(([cat,amt])=>{
    const pct=((amt/total)*100).toFixed(0);
    const col=CAT_COLORS[cat]||'#94a3b8';
    const li=document.createElement('div');li.className='leg-item';
    li.innerHTML=`<div class="leg-dot" style="background:${col}"></div><div class="leg-name">${CAT_ICONS[cat]||'📦'} ${cat}</div><div class="leg-pct">${pct}%</div>`;
    legend.appendChild(li);
  });
}

function renderCategories(){
  const grid=document.getElementById('catGrid');
  const exps=txs.filter(t=>t.type==='expense');
  const total=exps.reduce((s,t)=>s+t.amount,0);
  if(!exps.length){grid.innerHTML='<div style="grid-column:1/-1;padding:20px;text-align:center;color:var(--text-muted);font-size:0.85rem">Add expense transactions to see categories.</div>';return;}
  const cats={};
  exps.forEach(t=>{const c=t.cat||'General';cats[c]=(cats[c]||0)+t.amount;});
  const sorted=Object.entries(cats).sort((a,b)=>b[1]-a[1]);
  grid.innerHTML='';
  sorted.forEach(([cat,amt])=>{
    const pct=total>0?(amt/total)*100:0;
    const col=CAT_COLORS[cat]||'#94a3b8';
    const count=exps.filter(t=>(t.cat||'General')===cat).length;
    const div=document.createElement('div');div.className='cat-card';
    div.innerHTML=`<div class="cat-icon" style="background:${col}22">${CAT_ICONS[cat]||'📦'}</div><div class="cat-info"><div class="cat-name">${cat}</div><div class="cat-prog"><div class="cat-prog-fill" style="width:${pct}%;background:${col}"></div></div><div class="cat-meta">${count} transaction${count!==1?'s':''} · ${pct.toFixed(0)}%</div></div><div class="cat-amt" style="color:${col}">${fmtS(amt)}</div>`;
    grid.appendChild(div);
  });
}

function renderHistory(){
  const list=document.getElementById('txList');
  let filtered=[...txs].reverse();
  if(filter!=='all')filtered=filtered.filter(t=>t.type===filter);
  if(!filtered.length){
    list.innerHTML=`<div class="empty-state"><span class="empty-icon">💸</span><strong>No transactions yet</strong><p>Add income or expenses from the Add tab.</p></div>`;
    document.getElementById('clearBtn').style.display='none';return;
  }
  document.getElementById('clearBtn').style.display='';
  list.innerHTML='';
  filtered.forEach(tx=>{
    const div=document.createElement('div');
    div.className=`tx-item ${tx.type}`;div.dataset.id=tx.id;
    const date=new Date(tx.date).toLocaleDateString('en-LK',{day:'2-digit',month:'short',year:'numeric'});
    div.innerHTML=`<div class="tx-ib">${tx.type==='income'?'↑':'↓'}</div><div class="tx-info"><div class="tx-desc">${esc(tx.desc)}</div><div class="tx-meta"><span class="tx-date">${date}</span><span class="tx-cat">${tx.cat||'General'}</span></div></div><div class="tx-right"><div class="tx-amt">${tx.type==='expense'?'-':'+'}${fmt(tx.amount)}</div><button class="tx-del" data-id="${tx.id}">✕</button></div>`;
    list.appendChild(div);
  });
}

// ACTIONS 
function addTx(){
  const desc=document.getElementById('txDesc').value.trim();
  const amt=parseFloat(document.getElementById('txAmount').value);
  const cat=document.getElementById('txCat').value;
  const type=document.querySelector('input[name="txType"]:checked').value;
  if(!desc){showToast('Please enter a description.',true);return;}
  if(!amt||isNaN(amt)||amt<=0){showToast('Enter a valid amount.',true);return;}
  txs.push({id:Date.now().toString(),desc,amount:amt,type,cat,date:new Date().toISOString()});
  saveTx();render();
  document.getElementById('txDesc').value='';document.getElementById('txAmount').value='';
  document.getElementById('txDesc').focus();
  showToast(type==='income'?'✅ Income added!':'✅ Expense recorded!');
}

function delTx(id){
  const el=document.querySelector(`[data-id="${id}"]`);
  if(el){el.style.opacity='0';el.style.transform='translateX(20px)';el.style.transition='0.2s';}
  setTimeout(()=>{txs=txs.filter(t=>t.id!==id);saveTx();render();renderHistory();},200);
  showToast('Transaction removed.');
}

function setFilter(f,btn){
  filter=f;
  document.querySelectorAll('.ftab').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active');renderHistory();
}

// EVENTS 
document.getElementById('addBtn').addEventListener('click',addTx);
document.getElementById('txDesc').addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('txAmount').focus();});
document.getElementById('txAmount').addEventListener('keydown',e=>{if(e.key==='Enter')addTx();});
document.getElementById('txList').addEventListener('click',e=>{const b=e.target.closest('.tx-del');if(b)delTx(b.dataset.id);});
document.getElementById('clearBtn').addEventListener('click',()=>{
  if(!txs.length)return;
  if(confirm('Clear ALL transactions? This cannot be undone.')){txs=[];saveTx();render();renderHistory();showToast('All cleared.');}
});
document.getElementById('setBudgetBtn').addEventListener('click',()=>{
  const v=parseFloat(document.getElementById('budgetInput').value);
  if(!v||v<=0){showToast('Enter a valid budget.',true);return;}
  budget=v;saveBudget();render();showToast('Budget set to '+fmt(budget)+'!');
});
document.getElementById('siPass').addEventListener('keydown',e=>{if(e.key==='Enter')doSignIn();});
document.getElementById('suPass2').addEventListener('keydown',e=>{if(e.key==='Enter')doSignUp();});

// TOAST 
let tt;
function showToast(msg,isErr=false){
  document.getElementById('toastMsg').textContent=msg;
  document.getElementById('toastDot').className='toast-dot'+(isErr?' err':'');
  const t=document.getElementById('toast');t.classList.add('show');
  clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2800);
}

// AUTO LOGIN 
const saved=localStorage.getItem(SESSION_KEY);
if(saved){const users=getUsers();if(users[saved])loginAs(saved,saved==='demo');}