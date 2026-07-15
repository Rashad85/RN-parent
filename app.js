
const C = window.RN_CONFIG || {};
const app = document.getElementById('app');
const SESSION_KEY = 'rn_parent_session';

function esc(v=''){return String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function fmtDate(v){try{return new Date(v).toLocaleDateString('az-AZ')}catch{return v||''}}
function gradeClass(v){return v>=80?'green':v>=60?'amber':'red'}

async function rpc(name, body){
  const url=String(C.SUPABASE_URL||'').replace(/\/+$/,'');
  const key=String(C.SUPABASE_ANON_KEY||'').trim();
  if(!url || !key || /YOUR_/.test(url+key)) throw new Error('Supabase məlumatları config.js faylında tamamlanmayıb.');
  const headers={apikey:key,'Content-Type':'application/json'};
  if(key.startsWith('eyJ')) headers.Authorization='Bearer '+key;
  const res=await fetch(`${url}/rest/v1/rpc/${name}`,{method:'POST',headers,body:JSON.stringify(body)});
  const text=await res.text();
  let data=null; try{data=text?JSON.parse(text):null}catch{data=text}
  if(!res.ok) throw new Error(data?.message||data||('HTTP '+res.status));
  return data;
}

function shell(content, logged=false){
  return `<div class="shell">
    <div class="topbar"><div class="brand">
      <div class="logo">${esc(C.BRAND||'RN')}</div>
      <div><small>VALİDEYN TƏTBİQİ</small><h1>${esc(C.TEACHER_NAME||'Rashad Nasibov')}</h1></div>
      ${logged?'<button class="logout" onclick="logout()">Çıxış</button>':''}
    </div></div>
    <main class="main">${content}</main>
  </div>`;
}

function showLogin(message=''){
  app.innerHTML=shell(`<section class="card login-card">
    <h2>Şagirdin inkişafını izləyin</h2>
    <p class="note">Daimi şagird kodunu və valideyn PIN-ni daxil edin.</p>
    <div class="field"><label>Şagird kodu</label><input id="studentCode" autocomplete="username" placeholder="Məsələn: RN7K2M9Q"></div>
    <div class="field"><label>Valideyn PIN</label><input id="parentPin" type="password" inputmode="numeric" autocomplete="current-password" placeholder="4–6 rəqəm"></div>
    <button class="primary" onclick="login()">Daxil ol</button>
    <div id="loginStatus" class="status ${message?'bad':''}">${message||'Məlumatlar yalnız valideyn üçün göstərilir.'}</div>
  </section>
  <p class="install-hint">Android: Chrome → Add to Home screen · iPhone: Safari → Share → Add to Home Screen</p>`);
}

async function login(){
  const code=document.getElementById('studentCode').value.trim().toUpperCase();
  const pin=document.getElementById('parentPin').value.trim();
  const s=document.getElementById('loginStatus');
  if(code.length<4||pin.length<4){s.className='status bad';s.textContent='Kod və PIN-ni tam daxil edin.';return}
  s.className='status';s.textContent='Yoxlanılır...';
  try{
    const data=await rpc('rn_parent_dashboard',{p_student_code:code,p_parent_pin:pin});
    if(!data || data.error) throw new Error(data?.error||'Giriş məlumatları yanlışdır.');
    localStorage.setItem(SESSION_KEY,JSON.stringify({code,pin}));
    renderDashboard(data);
  }catch(err){
    s.className='status bad';s.textContent=err.message;
  }
}

async function restoreSession(){
  const raw=localStorage.getItem(SESSION_KEY);
  if(!raw){showLogin();return}
  app.innerHTML=shell('<div class="loading">Məlumatlar yüklənir...</div>',true);
  try{
    const {code,pin}=JSON.parse(raw);
    const data=await rpc('rn_parent_dashboard',{p_student_code:code,p_parent_pin:pin});
    if(!data || data.error) throw new Error(data?.error||'Sessiya bitib.');
    renderDashboard(data);
  }catch(err){
    localStorage.removeItem(SESSION_KEY);
    showLogin(err.message);
  }
}

function logout(){localStorage.removeItem(SESSION_KEY);showLogin()}

function renderDashboard(d){
  const exams=Array.isArray(d.recent_exams)?d.recent_exams:[];
  const readiness=Array.isArray(d.readiness_items)?d.readiness_items:[];
  app.innerHTML=shell(`
    <section class="card">
      <div class="student-head">
        <div><span class="group-pill">${esc(d.group_name||'Qrup')}</span><h2>${esc(d.student_name||'Şagird')}</h2><p class="note">Son yenilənmə: ${fmtDate(d.updated_at)}</p></div>
      </div>
      <div class="hero-score">
        <div class="label">Ümumi dərsə hazırlıq səviyyəsi</div>
        <div class="value"><b>${Number(d.readiness_score||0)}%</b><span>${esc(d.readiness_label||'')}</span></div>
        <div class="progress"><i style="width:${Math.max(0,Math.min(100,Number(d.readiness_score||0)))}%"></i></div>
      </div>
      <div class="grid">
        <div class="card metric"><small>Son sınaq</small><b class="${gradeClass(Number(d.latest_exam_score||0))}">${Number(d.latest_exam_score||0)}%</b></div>
        <div class="card metric"><small>Orta nəticə</small><b class="${gradeClass(Number(d.average_score||0))}">${Number(d.average_score||0)}%</b></div>
        <div class="card metric"><small>Davamiyyət</small><b class="${gradeClass(Number(d.attendance_percent||0))}">${Number(d.attendance_percent||0)}%</b></div>
        <div class="card metric"><small>Ev tapşırığı</small><b class="${gradeClass(Number(d.homework_percent||0))}">${Number(d.homework_percent||0)}%</b></div>
      </div>
    </section>

    <div class="section-title"><h3>Hazırlıq göstəriciləri</h3></div>
    <section class="card">
      ${readiness.map(x=>`<div class="readiness-row"><header><span>${esc(x.title)}</span><b>${Number(x.value||0)}%</b></header><div class="mini-progress"><i style="width:${Math.max(0,Math.min(100,Number(x.value||0)))}%"></i></div></div>`).join('')||'<p class="note">Hazırlıq göstəriciləri daxil edilməyib.</p>'}
    </section>

    <div class="section-title"><h3>Son sınaq nəticələri</h3></div>
    <section class="card">
      ${exams.map(x=>`<div class="exam"><div><h4>${esc(x.exam_name)}</h4><p>${fmtDate(x.exam_date)} · ${Number(x.correct_count||0)} düzgün / ${Number(x.total||0)} sual</p></div><div class="score-badge">${Number(x.percent||0)}%</div></div>`).join('')||'<p class="note">Hələ sınaq nəticəsi yoxdur.</p>'}
    </section>

    <div class="section-title"><h3>Müəllim qeydi</h3></div>
    <section class="card"><div class="teacher-note">${esc(d.teacher_note||'Müəllim qeydi daxil edilməyib.')}</div></section>
  `,true);
}

if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
}
restoreSession();
