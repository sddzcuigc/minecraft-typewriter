'use strict';

let workshopTheme = '成长';
let workshopStep = 'read';
let workshopCompare = '观察';
let speakingTimer = null;

const workshopSteps = [
  ['read', '读范文'],
  ['compare', '比换题'],
  ['practice', '写自己的'],
  ['speak', '关稿复述']
];

function workshopDraft(theme = workshopTheme) {
  return db.workshop?.[theme] || {draft: '', evidence: [], recall: ''};
}

function saveWorkshop(field, value) {
  db.workshop ||= {};
  db.workshop[workshopTheme] = {...workshopDraft(), [field]: value};
  return persist();
}

function workshopHome() {
  const recent = db.records[0];
  const refined = Object.values(db.workshop || {}).filter(entry => entry.draft?.trim()).length;
  return `<section class="studio-hero">
    <div class="studio-intro">
      <span class="edition">小学三至六年级 · 作文与口语</span>
      <h1>把你看见的事<br>写给别人看<span>。</span></h1>
      <p>先看一只猫怎样跳上椅子。再把它写成观察作文、成长故事，或者讲给别人听。</p>
      <div class="row">${btn('cat', '开始第一课', 'primary')}${btn('new', '打开写作工坊')}</div>
    </div>
    <div class="cover-art">
      <img src="studio.svg" alt="孩子坐在窗前写作，窗外是远山">
      <div class="cover-caption"><small>本课范文</small><strong>我家的运动员猫</strong><span>一把木椅，两次起跳。</span></div>
    </div>
  </section>
  <div class="studio-layout">
    <section>
      <div class="head"><h2>从读到讲</h2><a class="link" href="courses/index.html">六节视频微课</a></div>
      <div class="studio-route">${[
        ['看一次起跳', '圈出范文里你能看见的动作', 'read'],
        ['同一件事，换个题', '并排读六段，看作者把篇幅放在哪儿', 'compare'],
        ['写你自己的经历', '写完一小段，让家长指给你看哪里最清楚', 'practice'],
        ['合上文章，说给人听', '只看三个提示词，讲清楚一件事', 'speak']
      ].map(([title, description, step], index) => `<button class="route-item" data-action="cat" data-id="${step}"><span class="route-index">${index + 1}</span><span><b>${title}</b><small>${description}</small></span><span aria-hidden="true" class="route-chevron">›</span></button>`).join('')}</div>
    </section>
    <aside>
      <div class="head"><h2>我的练习</h2></div>
      <div class="studio-progress">
        <p><b>${recent ? esc(recent.title) : '写下第一篇'} </b></p>
        <p class="muted">${db.records.length} 篇作文 · ${refined} 项课后练习</p>
        ${recent ? btn('open', '继续上次的作文', 'plain', recent.id) : btn('new', '选题写作文')}
      </div>
      <div class="head"><h2>主题地图</h2><button class="link" data-go="map">全部 14 个主题</button></div>
      ${tiles(['成长','亲情','友情','校园生活','劳动','观察'])}
    </aside>
  </div>`;
}

function readParagraphs(parts) {
  return parts.map(part => '<p>' + esc(part) + '</p>').join('');
}

function renderWorkshop() {
  const story = catWorkshop.stories[workshopTheme];
  const choices = Object.keys(catWorkshop.stories);
  const stepNav = workshopSteps.map(([step, label], index) =>
    `<button data-action="catStep" data-id="${step}" aria-current="${workshopStep === step ? 'step' : 'false'}"><span>${index+1}</span>${label}</button>`).join('');
  const activeButtons = choices.map(theme =>
    `<button data-action="catTheme" data-id="${theme}" aria-pressed="${workshopTheme === theme}">${theme}</button>`).join('');
  return `<div class="lesson-top"><span class="edition">崔护作文提分班 · 第 1 课</span><h1>我家的运动员猫</h1><p>练习选细节、换题和复述。</p></div>
    <nav class="lesson-steps" aria-label="课程步骤">${stepNav}</nav>
    <section class="lesson-page"><div class="lesson-toolbar"><div class="lesson-tabs" aria-label="范文主题">${activeButtons}</div></div>
      ${({read: workshopReading, compare: workshopContrast, practice: workshopWriting, speak: workshopSpeaking})[workshopStep](story)}
    </section>`;
}

function workshopReading(story) {
  return `<div class="reader-layout"><article class="reading-page"><h2>${story.title}</h2>
    ${readParagraphs(story.paragraphs)}</article>
    <aside class="lesson-aside"><h3>读这一版时</h3><p>${story.angle}</p><div class="inset"><b>看关键段</b><p>${story.focus}</p></div>
    <details><summary>试试换个开头</summary><p>${story.alternate[0]}</p></details>
    <div class="row actions">${btn('catStep', '对照另一版', 'primary', 'compare')}${btn('catEditor', '带这篇去编辑')}</div></aside></div>`;
}

function workshopContrast(story) {
  const choices = Object.keys(catWorkshop.stories).filter(theme => theme !== workshopTheme);
  if (!choices.includes(workshopCompare)) workshopCompare = choices[0];
  const second = catWorkshop.stories[workshopCompare];
  return `<h2>一把椅子，两种写法</h2><p>人物和横档都保留了。读两列，找出它们各自放大的一个瞬间。</p>
    <label class="compare-select">对照主题<select id="workshopCompare">${opt(choices, workshopCompare)}</select></label>
    <div class="comparison">${E.labels.map((label, index) => `<section><h3>${label}</h3><div class="two">
    <div><span class="chip">${workshopTheme}</span><p>${esc(story.paragraphs[index])}</p></div>
    <div><span class="chip warm">${workshopCompare}</span><p>${esc(second.paragraphs[index])}</p></div></div></section>`).join('')}</div>
    ${btn('catStep', '写一段自己的', 'primary', 'practice')}`;
}

function workshopWriting(story) {
  const saved = workshopDraft();
  return `<div class="reader-layout"><div><h2>从你见过的事里选一件</h2><p>${story.task}</p>
    <p class="cue-list">${story.cues.map(cue=>'<span class="chip">'+esc(cue)+'</span>').join('')}</p>
    <label>我的一段话<textarea class="practice-input" id="workshopText" placeholder="先写眼前的一幕。">${esc(saved.draft)}</textarea></label>
    <div class="row actions"><span id="workshopSave" role="status">${saved.draft ? '已保存 · '+saved.draft.trim().length+' 字符' : '写下第一句后自动保存'}</span>${btn('catStep','练习复述','primary','speak')}</div></div>
    <aside class="lesson-aside"><h3>写完自己检查</h3><p>逐项找出原文里的证据，再勾选。</p>
    ${story.cues.map((cue, i)=>`<label class="check-line"><input type="checkbox" data-evidence="${i}" ${saved.evidence.includes(i)?'checked':''}> 写清了「${cue}」</label>`).join('')}
    <details><summary>需要时看参考段</summary><p>${esc(story.paragraphs[2])}</p><p>${esc(story.focus)}</p></details></aside></div>`;
}

function workshopSpeaking(story) {
  const saved = workshopDraft();
  return `<div class="reader-layout"><div><h2>合上稿子，说给人听</h2><p>${saved.draft?.trim()?'讲你刚写的那件事。':'先复述猫的故事，再试着讲自己的经历。'}</p>
    <p class="cue-list">${story.cues.map(cue=>'<span class="chip">'+esc(cue)+'</span>').join('')}</p>
    <div class="row actions">${btn('startSpeaking','开始 60 秒','primary')}<time id="speakClock" aria-label="剩余秒数">60 秒</time></div>
    <p class="muted">每到一个提示词，可以停半秒。讲完后问听的人，哪一个动作他记住了。</p></div>
    <aside class="lesson-aside"><h3>这次讲得怎么样？</h3>${field('workshopRecall','我的复述情况',['请选择','看提示能讲清','关掉提示也能讲清','还要再试一次'],saved.recall)}
    <details><summary>讲完再看稿</summary>${readParagraphs(saved.draft?.trim() ? [saved.draft] : story.paragraphs)}</details></aside></div>`;
}

function startSpeaking() {
  clearInterval(speakingTimer);
  const end = Date.now() + 60000;
  const clock = document.getElementById('speakClock');
  clock.textContent = '60 秒';
  speakingTimer = setInterval(() => {
    if (!clock.isConnected) { clearInterval(speakingTimer); return; }
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    clock.textContent = left ? left + ' 秒' : '时间到，记下这次复述';
    if (!left) clearInterval(speakingTimer);
  }, 200);
}

function workshopAction(action, id) {
  switch (action) {
    case 'cat':
      workshopStep = workshopSteps.some(([step]) => step === id) ? id : 'read';
      go('cat');
      break;
    case 'catStep': workshopStep = id; go('cat'); break;
    case 'catTheme': workshopTheme = id; go('cat'); break;
    case 'catEditor': start(workshopTheme, catWorkshop.material.id); break;
    case 'startSpeaking': startSpeaking(); break;
  }
}

document.addEventListener('input', ({target}) => {
  if (target.id !== 'workshopText') return;
  if (saveWorkshop('draft', target.value)) {
    document.getElementById('workshopSave').textContent = '已保存 · ' + target.value.trim().length + ' 字符';
  }
});

document.addEventListener('change', ({target}) => {
  if (target.id === 'workshopRecall' && saveWorkshop('recall', target.value)) notify('复述记录已保存');
  if (target.id === 'workshopCompare') {
    workshopCompare = target.value;
    const top = window.scrollY;
    go('cat');
    window.scrollTo(0, top);
    document.getElementById('workshopCompare').focus({preventScroll: true});
  }
  if (target.dataset.evidence !== undefined) {
    const index = Number(target.dataset.evidence);
    const checked = new Set(workshopDraft().evidence);
    if (target.checked) checked.add(index);
    else checked.delete(index);
    saveWorkshop('evidence', [...checked]);
  }
});

