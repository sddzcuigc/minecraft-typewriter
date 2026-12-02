'use strict';
const E=window.EssayEngine, main=document.querySelector('main'), modal=document.querySelector('dialog'), KEY='cui-writing-studio-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opt=(a,value)=>a.map(v=>'<option '+(v===value?'selected':'')+'>'+esc(v)+'</option>').join('');
const btn=(action,label,cls='plain',id='')=>'<button class="'+cls+'" data-action="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
const field=(name,label,vals,value)=>'<label>'+label+'<select id="'+name+'">'+opt(vals,value)+'</select></label>';
const input=(name,label,val='')=>'<label>'+label+'<input id="'+name+'" value="'+esc(val)+'"></label>';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let db={records:[],prompts:[],materials:[],examples:[]},page='home',active=null,chosen='',filters={},timer;
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved?.records)Object.assign(db,saved)}catch{setTimeout(()=>notify('读取记录失败，请导入备份'),300)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(db));return true}catch{notify('保存空间不足或不可用，请立即导出备份');return false}}
function notify(t){const x=document.querySelector('#toast');x.textContent=t;x.className='show';clearTimeout(timer);timer=setTimeout(()=>x.className='',2600)}
function popup(h){document.querySelector('#dialogBody').innerHTML=h;modal.showModal()}
const val=id=>document.getElementById(id)?.value||'';
const record=()=>db.records.find(r=>r.id===active);
const materials=()=>[...E.materials,...db.materials];
const material=id=>materials().find(m=>m.id===id)||E.materials[0];
const heading=(s,h)=>'<span class="kicker">'+s+'</span><h1>'+h+'</h1>';
const colors=['#b96337','#3b745c','#527b97','#a98442','#865e81'];
const paths=['<path d="M4 21l2-6L18 3l4 4L10 19zM15 6l4 4M4 22l6-3"/>','<path d="M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>','<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 8l6 4-6 4z"/>'];
function icon(i){return '<span class="icon" style="--ink:'+colors[i]+';--wash:'+['#f6e5d4','#dfede0','#e1ebef'][i]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+paths[i]+'</svg></span>'}
function tiles(ts){return '<div class="tiles">'+ts.map(t=>'<button class="tile" style="--ink:'+colors[E.themes.indexOf(t)%5]+'" data-action="theme" data-id="'+esc(t)+'"><i class="dot"></i>'+esc(t)+'</button>').join('')+'</div>'}
function home(){return workshopHome()}
function mapPage(){return heading('选题与迁移','主题地图')+'<p class="desc">选一个主题，看看哪些生活素材能用在这个题目里。</p>'+tiles(E.themes)+'<section class="panel"><h2>我的素材与题库</h2><div class="row actions">'+btn('addMaterial','添加素材')+btn('addPrompt','添加题目')+btn('addExample','收藏范文')+'</div>'+[...db.materials.map(x=>x.name),...db.prompts.map(x=>x.title),...db.examples.map(x=>x.title)].map(x=>'<span class="chip">'+esc(x)+'</span>').join('')+db.examples.map(x=>'<details><summary>'+esc(x.title)+'</summary><p style="white-space:pre-line">'+esc(x.body)+'</p></details>').join('')+'</section>'}
function start(theme=chosen||E.themes[0],mid='',src=''){
  chosen=theme;
  page='new';
  active=src||null;
  const parent=record();
  const m=mid||E.materials.find(x=>x.themes.includes(theme))?.id||E.materials[0].id;
  const themeOptions=parent?.mid===catWorkshop.material.id ? catWorkshop.material.themes : E.themes;
  main.innerHTML=heading(src?'保留原稿 · 另写新篇':'写作工坊','搭起这篇作文')
    +'<section class="panel"><div class="grid">'+field('theme','主题',themeOptions,theme)
    +'<label>核心素材<select id="material" '+(parent?'disabled':'')+'>'
    +materials().map(x=>'<option value="'+esc(x.id)+'" '+(x.id===m?'selected':'')+'>'+esc(x.name)+'</option>').join('')
    +'</select></label>'+field('style','语言风格',E.styles,parent?.style)
    +'</div><div id="facts" class="note"></div><div class="two">'+input('title','题目（可改写）')
    +field('grade','年级',['三年级','四年级','五年级','六年级'],parent?.grade||'四年级')
    +field('type','文章类型',['记叙文','观察日记','想象作文','写人记事','读书随笔'],parent?.type)
    +'</div><p id="ideas" class="row"></p>'+btn('generate','生成两个版本','primary')+'</section>';
  refresh(true);
  nav();
  window.scrollTo(0,0);
}
function refresh(resetTitle){
  const t=val('theme');
  const cat=catWorkshop.material;
  const picker=document.querySelector('#material');
  const catOption=[...picker.options].find(option=>option.value===cat.id);
  catOption.disabled=!cat.themes.includes(t);
  if(catOption.disabled && picker.value===cat.id){
    picker.value=E.materials.find(x=>x.themes.includes(t))?.id||E.materials[0].id;
  }
  const m=material(picker.value);
  const story=m.id===cat.id ? catWorkshop.stories[t] : null;
  document.querySelector('#style').disabled=Boolean(story);
  document.querySelector('#facts').innerHTML='<b>'+esc(m.name)+'</b>　'+esc(m.core)
    +'<br>人物 · '+esc(m.people)+'　场景 · '+esc(m.scene)+'　情绪 · '+esc(m.emotion)
    +(story?'<br>写法 · '+esc(story.angle)+' 这组范文提供按顺序写和从一个细节切入两版。':'');
  const ideas=[...(story?[story.title]:E.prompts[t]||[]),...db.prompts.filter(x=>x.theme===t).map(x=>x.title)];
  document.querySelector('#ideas').innerHTML=ideas.map(x=>btn('useTitle',x,'mini',x)).join('');
  if(resetTitle)document.querySelector('#title').value=ideas[0]||t;
}
const clone=x=>JSON.parse(JSON.stringify(x));
function generate(){
  const theme=val('theme'), m=material(val('material')), style=val('style');
  const title=val('title').trim()||theme, src=record(), date=new Date().toISOString();
  const cat=m.id===catWorkshop.material.id ? catWorkshop.stories[theme] : null;
  const versions=[0,1].map(i=>{
    const generated=cat
      ? {paragraphs:i?cat.alternate:cat.paragraphs,quote:catWorkshop.quote}
      : E.generate({theme,materialId:m.base||m.id,style,variant:i,title});
    const parts=m.custom ? ownDraft(m,i) : generated.paragraphs.slice();
    if(src) src.locks.forEach((lock,j)=>{if(lock)parts[j]=src.parts[j]});
    return {name:cat?(i?'从细节切入':'按顺序讲'):(i?'写法乙':'写法甲'),date,parts,quote:generated.quote};
  });
  const r={id:uid(),title,theme,mid:m.id,style:cat?'范文示范':style,grade:val('grade'),
    type:val('type'),status:'初稿',parts:versions[0].parts.slice(),quote:versions[0].quote,
    versions,locks:src?src.locks.slice():Array(6).fill(false),notes:Array(6).fill(''),review:{},date,parent:src?.id};
  db.records.unshift(r);
  active=r.id;
  persist();
  go('edit');
}
function editor(){const r=record();if(!r)return archive();const m=material(r.mid);return heading(esc(r.grade)+' · '+esc(r.theme)+' · '+esc(r.style),esc(r.title))+'<div class="note"><b>本篇练习</b>　'+esc(practiceGoal(r))+'</div><div class="row editor-tools">'+btn('readDraft','通读全文','mini')+btn('versions','版本对照（'+r.versions.length+'）','mini')+btn('migrate','换题迁移','mini')+btn('review','使用与复盘','mini')+'</div><details class="note"><summary>核心素材 · '+esc(m.name)+'</summary>'+esc([m.core,m.people,m.scene,m.emotion].join(' / '))+'</details><p class="desc">改动自动记在本机。勾选保留的段落，换题时会沿用原文。</p>'+r.parts.map((p,i)=>'<article class="section"><div class="head" style="margin:0 0 10px"><h2>'+esc(E.labels[i])+'</h2><label class="row"><input style="width:auto" type="checkbox" data-lock="'+i+'" '+(r.locks[i]?'checked':'')+'>迁移时保留</label></div><textarea data-part="'+i+'" aria-label="'+esc(E.labels[i])+'">'+esc(p)+'</textarea><details class="section-diagnosis"><summary>本段修改建议</summary><div id="tip'+i+'">'+tips(p,i)+'</div></details><details '+(r.notes[i]?'open':'')+'><summary>老师或家长批注</summary><textarea data-note="'+i+'" aria-label="段落批注">'+esc(r.notes[i])+'</textarea></details></article>').join('')+'<section class="panel"><h2>好句怎么用</h2><p>'+esc(r.quote.text)+'　'+esc(r.quote.source)+'</p><p>自然使用 · '+esc(r.quote.use)+'</p><p>不要使用 · '+esc(r.quote.avoid)+(r.quote.idiom?'</p><p><b>'+esc(r.quote.idiom)+'</b>　'+esc(r.quote.idiomUse):'')+'</p></section><div class="row">'+btn('snapshot','保存为新版本','primary')+btn('review','填写复盘')+'</div>'}
function tips(p,i){const r=record();const coach=r&&material(r.mid).custom?'<p class="desc">换题练习 · '+esc(skillFocus[r.theme])+'。'+['开头先给读者一条线索。','写一个推动这件事的选择。','圈出一个能让读者看见的动作。','补一句当时没说出口的话。','写出下一次不同的做法。','回到开头那件小东西。'][i]+'</p>':'';return coach+E.diagnose(p,i).map(x=>'<div class="note"><b>'+esc(x.action)+'</b>　'+esc(x.reason)+' '+esc(x.suggestion)+'</div>').join('')}
function list(rs){return rs.map(r=>'<article class="ebook"><span class="kicker">'+esc([r.theme,r.grade,r.status].join('　/　'))+'</span><h3>'+esc(r.title)+'</h3><p>'+esc(r.parts[0].slice(0,72))+'</p><div class="row">'+btn('open','接着写','mini',r.id)+btn('readReview','复盘','mini',r.id)+btn('move','换个题目','mini',r.id)+'</div></article>').join('')}
function archive(){const cfg={theme:['主题',E.themes],grade:['年级',['三年级','四年级','五年级','六年级']],type:['文章类型',['记叙文','观察日记','想象作文','写人记事','读书随笔']],mid:['素材',materials().map(m=>m.name)],style:['语言风格',[...E.styles,'范文示范']],status:['状态',['初稿','修改中','已完成']]};const rs=db.records.filter(r=>Object.keys(cfg).every(k=>!filters[k]||filters[k]==='全部'||filters[k]===(k==='mid'?material(r.mid).name:r[k])));return heading('练习档案','我的作文本')+'<div class="row">'+btn('new','写新作文','primary')+btn('backup','导出备份','mini')+btn('restore','导入备份','mini')+'</div><p class="desc">记录保存在当前浏览器。换设备前请导出备份。</p><div class="grid panel">'+Object.entries(cfg).map(([k,[l,vs]])=>field('f-'+k,l,['全部',...vs],filters[k])).join('')+'</div><div class="panel"><b>'+rs.length+' 篇练习</b>'+(list(rs)||'<p>还没有符合条件的作文。</p>')+'</div>'}
function review(){const r=record(),v=r.review;return heading('使用与复盘',esc(r.title))+'<section class="panel"><div class="two">'+field('status','完成状态',['初稿','修改中','已完成'],r.status)+field('recall','背诵情况',['尚未练习','看提示复述','独立复述','能换题表达'],v.recall)+input('actual','实际使用题目',v.actual)+input('score','实际得分 / 满分',v.score)+'</div><p><label>老师或家长反馈<textarea id="feedback">'+esc(v.feedback)+'</textarea></label></p><label>下次我想怎么改<textarea id="next">'+esc(v.next)+'</textarea></label><div class="row actions">'+btn('saveReview','保存复盘','primary')+btn('open','返回作文','plain',r.id)+'</div></section>'}
function nav(){document.querySelectorAll('nav [data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===(['edit','review'].includes(page)?'archive':page==='new'?'home':page)))}
function go(p){page=p;main.innerHTML=({home,map:mapPage,archive,edit:editor,review,cat:renderWorkshop}[p]||home)();nav();window.scrollTo(0,0)}
function snap(r,name){r.versions.push({name,date:new Date().toISOString(),parts:r.parts.slice(),quote:clone(r.quote)})}
function versions(){const r=record();popup('<h2>版本对照</h2><p>展开查看六段。采用某版前会自动保存当前草稿。</p>'+r.versions.map((v,i)=>'<details><summary>'+esc(v.name)+' · '+esc(new Date(v.date).toLocaleDateString())+'</summary>'+v.parts.map((p,j)=>'<p><b>'+esc(E.labels[j])+'</b>　'+esc(p)+'</p>').join('')+btn('applyVersion','采用此版','mini',i)+'</details>').join(''))}
function custom(kind){let body=kind==='addPrompt'?field('ct','主题',E.themes)+input('cn','新题目'):kind==='addExample'?input('cn','范文标题')+'<label>范文正文<textarea id="cb"></textarea></label>':input('cn','素材名称')+input('cc','核心事件')+input('cp','人物关系')+input('cs','场景')+input('ce','情绪变化')+E.labels.map((l,i)=>'<label>'+esc(l)+'<textarea id="mp'+i+'"></textarea></label>').join('');popup('<h2>'+({addPrompt:'添加题目',addExample:'收藏范文',addMaterial:'添加自己的素材'}[kind])+'</h2>'+body+btn('saveCustom','保存','primary',kind))}
function saveCustom(kind){let name=val('cn').trim();if(!name)return notify('请填写名称');if(kind==='addPrompt')db.prompts.push({theme:val('ct'),title:name});else if(kind==='addExample'){if(!val('cb').trim())return notify('请填写正文');db.examples.push({title:name,body:val('cb')})}else{let parts=E.labels.map((_,i)=>val('mp'+i).trim());if(parts.some(x=>!x))return notify('请为素材填写六段底稿');db.materials.push({id:uid(),name,core:val('cc'),people:val('cp'),scene:val('cs'),emotion:val('ce'),custom:true,base:E.materials[0].id,parts,themes:E.themes})}persist();modal.close();go('map')}
document.addEventListener('input',e=>{const n=e.target,r=record();if(!r)return;if(n.dataset.part!==undefined){const i=Number(n.dataset.part);r.parts[i]=n.value;document.querySelector('#tip'+i).innerHTML=tips(n.value,i);persist()}if(n.dataset.note!==undefined){r.notes[n.dataset.note]=n.value;persist()}});
document.addEventListener('change',e=>{const n=e.target;if(n.id==='theme'||n.id==='material')refresh(true);if(n.id.startsWith('f-')){filters[n.id.slice(2)]=n.value;go('archive')}if(n.dataset.lock!==undefined){record().locks[n.dataset.lock]=n.checked;persist()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-action]');if(!b)return;if(b.dataset.go){go(b.dataset.go);return}const a=b.dataset.action,id=b.dataset.id,r=record();switch(a){case 'cat':case 'catStep':case 'catTheme':case 'catEditor':case 'startSpeaking':workshopAction(a,id);break;case 'readDraft':popup('<article class="reading-page"><h2>'+esc(r.title)+'</h2>'+readParagraphs(r.parts.filter(p=>p.trim()))+'</article>');break;case 'course':location.href='courses/index.html';break;case 'new':start();break;case 'theme':start(id);break;case 'useTitle':document.querySelector('#title').value=id;break;case 'transfer':if(db.records.length)go('archive');else start(E.themes[0]);break;case 'generate':generate();break;case 'open':active=id;go('edit');break;case 'move':active=id;case 'migrate':{const s=record();start((s.mid===catWorkshop.material.id?catWorkshop.material.themes:E.themes).find(x=>x!==s.theme),s.mid,s.id);break}case 'readReview':active=id;case 'review':go('review');break;case 'saveReview':r.status=val('status');r.review=Object.fromEntries(['actual','score','recall','feedback','next'].map(k=>[k,val(k)]));if(persist())notify('复盘已保存');break;case 'snapshot':snap(r,'我的修改稿 '+(r.versions.length-1));if(persist())notify('新版本已保存');go('edit');break;case 'versions':versions();break;case 'applyVersion':{const v=r.versions[Number(id)];snap(r,'切换前的草稿');r.parts=v.parts.slice();r.quote=clone(v.quote);persist();modal.close();go('edit');break}case 'addMaterial':case 'addPrompt':case 'addExample':custom(a);break;case 'saveCustom':saveCustom(id);break;case 'backup':{const u=URL.createObjectURL(new Blob([JSON.stringify({...db,courseNotes:Array.from({length:6},(_,i)=>localStorage.getItem('cui-course-note-'+i))},null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=u;link.download='崔护作文训练备份.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),2000);break}case 'restore':restore();break}});
function restore(){const f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{const x=JSON.parse(await f.files[0].text());for(const k of ['records','prompts','materials','examples'])if(!Array.isArray(x[k]))throw Error();for(const r of x.records)if(!Array.isArray(r.parts)||r.parts.length!==6||r.parts.some(p=>typeof p!=='string')||!Array.isArray(r.versions)||!r.review||!r.quote||!Array.isArray(r.notes)||!Array.isArray(r.locks))throw Error();const merged={};for(const k of ['records','prompts','materials','examples']){const key=o=>o.id||JSON.stringify(o);merged[k]=[...new Map([...x[k],...db[k]].map(o=>[key(o),o])).values()]}merged.workshop={...db.workshop};for(const t of Object.keys(catWorkshop.stories)){const w=x.workshop?.[t];if(!merged.workshop[t]&&typeof w?.draft==='string'&&Array.isArray(w.evidence)&&typeof w.recall==='string')merged.workshop[t]=w}db=merged;if(Array.isArray(x.courseNotes))x.courseNotes.slice(0,6).forEach((n,i)=>{if(typeof n==='string'&&!localStorage.getItem('cui-course-note-'+i))localStorage.setItem('cui-course-note-'+i,n)});if(persist())notify('备份已合并');go('archive')}catch{notify('文件格式不正确，请选择本站导出的 JSON')}};f.click()}
go(location.hash==='#cat'?'cat':'home');
