/* 梁未安 · 交互逻辑（置顶版） */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = t => DB.esc(t);
const ME = localStorage.getItem('lwa_me') || (() => { const i = DB.uid(); localStorage.setItem('lwa_me', i); return i; })();
const arr = k => JSON.parse(localStorage.getItem(k) || '[]');
const likeKey = t => 'lwa_like_' + t, favKey = t => 'lwa_fav_' + t;
const isAuthor = () => sessionStorage.getItem('lwa_author') === '1';
let S = null, view = { page: 'home', tab: '梁未安', filter: 'all', cur: null }, audio = null;
const st = () => (S && S.settings) || DEFAULT_SETTINGS;

// 置顶优先，再按时间倒序
const byTime = (a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.time || '').localeCompare(String(a.time || ''));
const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); requestAnimationFrame(() => e.classList.add('on')); setTimeout(() => { e.classList.remove('on'); setTimeout(() => e.remove(), 300); }, 1800); };

async function boot() {
  S = await DB.get();
  bindNav();
  render();
  pv();
  petals();
  if (!CFG.URL) toast('本地模式：配置云端后全站共享');
  const first = isAuthor() ? (S.music || []).slice().sort(byTime)[0] : null;
  if (first && first.url) { autoPlayTried = true; play(first.url, null, true); }
}
async function pv() {
  if (sessionStorage.getItem('pv')) return; sessionStorage.setItem('pv', '1');
  S.stats = S.stats || { pv: 0, uv: 0 };
  S.stats.pv++; S.stats.uv++;
  await DB.save({ stats: S.stats }); paintStats();
}
function bindNav() { $$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go)); }
function go(p) { view.page = p; render(); window.scrollTo({ top: 0 }); }

function applySettings() {
  const s = st();
  document.title = s.siteTitle;
  $('#pageTitle').textContent = s.siteTitle;
  $('#topTitle').textContent = s.siteTitle;
  $('#pillText').textContent = s.pillText;
  $('#heroName').innerHTML = esc(s.heroName);
  $('#heroSign').textContent = s.heroSign;
  $('#noteTitle').textContent = s.noteTitle;
  $('#gridTitle').textContent = s.gridTitle;
  $('#musicTitle').textContent = s.musicTitle;
  $('#favTitle').textContent = s.favTitle;
  $('#postTitle').textContent = s.postTitle;
  $('#msgTitle').textContent = s.msgTitle;
  $('#dkHome').textContent = s.dkHome; $('#dkGrid').textContent = s.dkGrid;
  $('#dkMusic').textContent = s.dkMusic; $('#dkPost').textContent = s.dkPost; $('#dkMsg').textContent = s.dkMsg;
  $('#lbPV').textContent = s.lbPV; $('#lbUV').textContent = s.lbUV; $('#lbLike').textContent = s.lbLike; $('#lbMsg').textContent = s.lbMsg;
}
function render() {
  applySettings();
  const slot = document.getElementById('authSlot'); if (slot) { slot.innerHTML = authBarHTML(); bindAuthBar(); }
  $$('.page').forEach(x => x.classList.toggle('on', x.id === 'pg-' + view.page));
  $$('.dock b').forEach(d => d.classList.toggle('on', d.dataset.go === view.page));
  ({ home: renderHome, grid: renderGrid, list: renderList, detail: renderDetail, music: renderMusic, fav: renderFav, post: renderPost, msg: renderMsg }[view.page])();
  paintStats();
}
function paintStats() {
  const s = S.stats || {};
  $('#stPV').textContent = s.pv | 0; $('#stUV').textContent = s.uv | 0;
  $('#stLike').textContent = arr('lwa_like_post').length + arr('lwa_like_music').length;
  $('#stFav').textContent = arr('lwa_fav_post').length;
  $('#stMsg').textContent = (S.msgs || []).length;
}

function renderHome() {
  const s = st();
  $('#tabs').innerHTML = [s.tab1, s.tab2, s.tab3].map(t => `<button class="tab ${view.tab === t ? 'on' : ''}" data-t="${t}">${esc(t)}</button>`).join('');
  $$('#tabs .tab').forEach(b => b.onclick = () => {
    view.tab = b.dataset.t;
    const map = {}; map[s.tab1] = 'emo'; map[s.tab2] = 'text'; map[s.tab3] = 'all';
    view.filter = map[view.tab]; go('list');
  });
  const l = (S.posts || []).slice().sort(byTime).slice(0, 3);
  $('#homeList').innerHTML = l.map(card).join('') || '<div class="empty">等待作者更新</div>';
  acts();
  $('#noteList').innerHTML = (S.notes || []).map(n => `<div class="note"><i></i><p>${esc(n)}</p></div>`).join('');
}
const ICO = ['☀', '☕', '✎', '☂', '✤', '☾', '♫', '✉', '☆'];
const NAM = ['晴', '慢', '写', '雨', '书', '夜', '歌', '信', '星'];
const GRAD = ['linear-gradient(135deg,#ffd1dc,#ffb6c1)','linear-gradient(135deg,#ffe0b2,#ffcc80)','linear-gradient(135deg,#ffcdd2,#f48fb1)','linear-gradient(135deg,#e1bee7,#ce93d8)','linear-gradient(135deg,#d1c4e9,#b39ddb)','linear-gradient(135deg,#bbdefb,#90caf9)','linear-gradient(135deg,#b2dfdb,#80cbc4)','linear-gradient(135deg,#c8e6c9,#a5d6a7)','linear-gradient(135deg,#e6ee9c,#fff59d)'];
const DEF = ['text', 'image', 'post', 'text', 'text', 'emo', 'music', 'msg', 'msg'];
window.GRIDC = null;
function GRID() {
  const auth = isAuthor();
  const G = (S.grid || []).slice(); while (G.length < 9) G.push(['', '', '', '']);
  return G.slice(0, 9).map((g, i) => {
    const icon = g[0] || ICO[i], text = g[1] || NAM[i], bg = GRAD[i % GRAD.length], img = g[3] || '';
    const go2 = t => { view.filter = t; go('list'); };
    const act = { text: () => go2('text'), image: () => go2('image'), emo: () => go2('emo'), post: () => go('post'), music: () => go('music'), msg: () => go('msg'), fav: () => go('fav'), home: () => go('home') }[g[2]] ||
      (i === 6 ? () => go('music') : i === 7 ? () => go('msg') : () => go2(DEF[i] === 'post' || DEF[i] === 'music' || DEF[i] === 'msg' ? null : DEF[i]));
    return { icon, text, bg, img, act, auth, i };
  });
}
function renderGrid() {
  $('#gridBox').innerHTML = GRID().map(c => `<div class="cell" data-i="${c.i}" style="background:${c.img ? '#fff' : c.bg}">
    ${c.img ? `<img class="cimg" src="${esc(c.img)}" alt="">` : `<span class="ci">${esc(c.icon)}</span>`}
    <span class="ct${c.img ? ' onImg' : ''}">${esc(c.text)}</span>${c.auth ? `<button class="cEdit" data-i="${c.i}" title="编辑">✎</button>` : ''}</div>`).join('');
  $$('#gridBox .cell').forEach(b => b.onclick = e => {
    if (e.target.classList.contains('cEdit')) { e.stopPropagation(); editCell(+b.dataset.i); return; }
    const c = GRID()[+b.dataset.i]; if (c && c.act) c.act();
  });
}
function editCell(i) {
  if (!isAuthor()) return toast('请先解锁作者');
  const c = GRID()[i]; const box = $('#cellEdit'); if (!box) return;
  box.style.display = 'block'; box.dataset.i = i;
  $('#ceTitle').textContent = `编辑第 ${i + 1} 格`;
  $('#ceIcon').value = c.img ? '' : c.icon; $('#ceText').value = c.text;
  $('#ceImg').value = ''; ceBuf = ''; $('#ceTip').textContent = c.img ? '当前是照片，换图会覆盖' : '上传照片后这一格显示照片';
  $('#ceTip').classList.remove('ok');
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
let ceBuf = '';
(function(){const u=document.getElementById('ceUp'),f=document.getElementById('cef');if(u&&f){u.onclick=()=>f.click();f.onchange=e=>{const x=e.target.files[0];if(!x)return;const r=new FileReader();r.onload=()=>{ceBuf=r.result;const t=document.getElementById('ceTip');t.textContent='已就绪 · '+x.name;t.classList.add('ok');};r.readAsDataURL(x);};}})();
async function saveCell() {
  const i = +$('#cellEdit').dataset.i; const g = (S.grid || []).slice(); while (g.length < 9) g.push(['', '', '', '']);
  g[i] = [$('#ceIcon').value.trim() || ICO[i], $('#ceText').value.trim() || NAM[i], (g[i] && g[i][2]) || '', ceBuf || $('#ceImg').value.trim()];
  try { await DB.save({ grid: g }); } catch (e) { toast('图片太大，请用图片直链'); return; }
  S = await DB.get(); closeCell(); renderGrid(); toast('九宫格已更新');
}
function closeCell() { const b = $('#cellEdit'); if (b) b.style.display = 'none'; ceBuf = ''; }
async function delCellImg() {
  const i = +$('#cellEdit').dataset.i; const g = (S.grid || []).slice(); while (g.length < 9) g.push(['', '', '', '']);
  g[i] = [g[i][0] || ICO[i], g[i][1] || NAM[i], g[i][2] || '', ''];
  await DB.save({ grid: g }); S = await DB.get(); closeCell(); renderGrid(); toast('已恢复为图标');
}
window.editCell = editCell; window.saveCell = saveCell; window.closeCell = closeCell; window.delCellImg = delCellImg;
function card(p) {
  const L = arr(likeKey('post')).includes(p.id), F = arr(favKey('post')).includes(p.id);
  return `<article class="card">${p.cover ? `<div class="cover" style="background-image:url('${esc(p.cover)}')"></div>` : ''}
    <div class="body"><div class="kicker">${p.top ? '<span class="pin">📌 置顶</span> · ' : ''}${p.type === 'voice' ? '♪ 声音' : p.type === 'image' ? '❀ 图文' : '✎ 文字'} · ${esc(p.time)}</div>
    <h3>${esc(p.title)}</h3>${p.en ? `<div class="en">${esc(p.en)}</div>` : ''}
    <p>${esc((p.body || '').slice(0, 50))}</p>
    <div class="acts"><button data-a="open" data-id="${p.id}">阅读</button>
    <button data-a="like" data-id="${p.id}" class="${L ? 'on' : ''}">♡ ${p.likes | 0}</button>
    <button data-a="fav" data-id="${p.id}" class="${F ? 'on' : ''}">☆ ${p.favs | 0}</button>
    <button data-a="share" data-id="${p.id}">⤴</button></div></div></article>`;
}
function acts() {
  $$('[data-a]').forEach(b => b.onclick = async e => {
    e.stopPropagation(); const id = b.dataset.id, a = b.dataset.a;
    if (a === 'open') { return needLogin(() => { view.cur = id; go('detail'); }, '登录后可阅读完整内容'); }
    if (a === 'share') {
      const u = location.origin + location.pathname + '?p=' + id;
      if (navigator.share) navigator.share({ url: u }); else { await navigator.clipboard.writeText(u).catch(() => {}); toast('链接已复制'); }
      return;
    }
    if (!isLogin()) return needLogin(null, '登录后可点赞收藏');
    const f = a === 'like' ? likeKey('post') : favKey('post'), cur = arr(f);
    const on = cur.includes(id);
    localStorage.setItem(f, JSON.stringify(on ? cur.filter(x => x !== id) : cur.concat(id)));
    const p = (S.posts || []).find(x => x.id === id); if (!p) return;
    if (a === 'like') p.likes = Math.max(0, (p.likes | 0) + (on ? -1 : 1)); else p.favs = Math.max(0, (p.favs | 0) + (on ? -1 : 1));
    await DB.save({ posts: S.posts }); S = await DB.get(); render(); toast(on ? '已取消' : '已记录');
  });
}
function renderList() {
  const s = st();
  $('#listTitle').textContent = view.filter === 'emo' ? s.tab1 : view.filter === 'text' ? s.tab2 : s.tab3;
  $$('#filters b').forEach(x => {
    x.classList.toggle('on', x.dataset.f === view.filter);
    x.onclick = () => { view.filter = x.dataset.f; renderList(); };
  });
  let a = (S.posts || []).slice();
  if (view.filter === 'emo' || view.filter === 'text') a = a.filter(p => (p.type || 'text') !== 'voice');
  if (view.filter === 'emo') a = a.filter(p => /(想|夜|雨|离|散|孤单|打扰)/.test(p.title + p.body));
  $('#listBox').innerHTML = a.sort(byTime).map(card).join('') || '<div class="empty">这里还空着</div>';
  acts();
}
function renderDetail() {
  const p = (S.posts || []).find(x => x.id === view.cur);
  if (!p) { $('#detailBox').innerHTML = '<div class="empty">这篇不见了</div>'; return; }
  if (!isLogin()) { $('#detailBox').innerHTML = '<div class="empty">登录后查看完整内容</div>'; return; }
  const L = arr(likeKey('post')).includes(p.id), F = arr(favKey('post')).includes(p.id);
  $('#detailBox').innerHTML = `<div class="kicker">${p.top ? '<span class="pin">📌 置顶</span> · ' : ''}${esc(p.time)}</div><h1 class="artitle">${esc(p.title)}</h1>
    ${p.cover ? `<img class="artcover" src="${esc(p.cover)}">` : ''}
    <div class="artxt">${esc(p.body).replace(/\n/g, '<br>')}</div>
    ${p.enBody ? `<div class="aren">${esc(p.enBody).replace(/\n/g, '<br>')}</div>` : ''}
    ${p.music ? `<div class="player" data-s="${esc(p.music)}"><span class="pp">▶</span><span class="pn">♫ ${esc(st().musicPlayerName)}</span></div>` : ''}
    <div class="bar"><button data-a="share" data-id="${p.id}">⤴ 分享</button>
    <button data-a="like" data-id="${p.id}" class="${L ? 'on' : ''}">♡ ${p.likes | 0}</button>
    <button data-a="fav" data-id="${p.id}" class="${F ? 'on' : ''}">☆ ${p.favs | 0}</button></div>
    <div class="tools"><button data-t="poster">海报</button><button data-t="fx">特效</button><button data-t="link">链接</button><button data-t="back">${esc(st().tab3)}</button></div>
    <div class="cmt"><h4>留言 ${(p.cmts || []).length}</h4>
    ${(p.cmts || []).map(c => `<div class="cmti"><b>${esc(c.name)}</b><span>${esc(c.text)}</span><em>${esc(c.time)}</em></div>`).join('') || '<div class="empty">写一句就好</div>'}
    <div class="cmtIn"><input id="cn" placeholder="名字"><input id="ct" placeholder="写一句就好"><button id="cs">发送</button></div></div>`;
  acts(); player($('#detailBox'));
  $$('[data-t]').forEach(b => b.onclick = () => {
    const t = b.dataset.t;
    if (t === 'back') go('home'); else if (t === 'fx') { document.body.classList.toggle('fx'); }
    else if (t === 'link') { const u = location.origin + location.pathname + '?p=' + p.id; navigator.clipboard.writeText(u).catch(() => {}); toast('链接已复制'); }
    else poster(p);
  });
  $('#cs').onclick = async () => {
    if (!isLogin()) return needLogin(null, '登录后可留言');
    const v = $('#ct').value.trim(); if (!v) return toast('写一句就好');
    p.cmts = (p.cmts || []).concat({ name: ($('#cn').value.trim() || profile().name || '匿名'), text: v, time: DB.now() });
    await DB.save({ posts: S.posts }); S = await DB.get(); renderDetail();
  };
}
let autoPlayTried = false;
function stopAll() {
  if (audio) { audio.pause(); }
  document.body.classList.remove('playing');
  $$('.player.on,.playerBig.on,.mitem.on').forEach(e => e.classList.remove('on'));
}
function play(src, el, forcePlay) {
  if (!src) return toast('这首还没有音频地址');
  if (forcePlay !== true && !isLogin()) { return needLogin(() => play(src, el, true), '登录后可播放原声'); }
  if (!audio) { audio = new Audio(); audio.preload = 'auto'; audio.playsInline = true; audio.autoplay = true; }
  const same = audio.currentSrc === src || audio.src === src;
  const others = $$('.player,.playerBig,.mitem').filter(e => e !== el);
  others.forEach(e => e.classList.remove('on'));
  if (!same) { audio.pause(); audio.src = src; }
  const wantPlay = forcePlay !== false && (audio.paused || !same);
  if (wantPlay) { audio.play().then(() => { if (el) el.classList.add('on'); document.body.classList.add('playing'); }).catch(() => {}); }
  else { audio.pause(); if (el) el.classList.remove('on'); document.body.classList.remove('on'); document.body.classList.remove('playing'); }
}
function armAutoPlay() { if (audio && audio.paused && autoPlayTried) audio.play().then(() => document.body.classList.add('playing')).catch(() => {}); }
document.addEventListener('click', armAutoPlay, { once: true });
document.addEventListener('touchstart', armAutoPlay, { once: true });
function player(root) { $$('.player,.playerBig', root).forEach(p => p.onclick = e => { e.stopPropagation(); play(p.dataset.s, p); }); }
function isVid(x){ return !!x && (x.type==='video' || !!x.video || /\.(mp4|mov|webm|m3u8|mkv)(\?|#|$)/i.test(x.url||'')); }
function renderMusic() {
  const auth = isAuthor(), m = (S.music || []).slice().sort(byTime), s = st();
  const mc = $('#musicCount'); if (mc) { const mv = m.filter(x => isVid(x)).length; mc.textContent = `${esc(s.musicTitle || '作品原声')} ${m.length}` + (mv ? ` · 视频 ${mv}` : ''); }
  $('#musicBox').innerHTML = `<div class="playerBig" data-s="${m[0] ? esc(m[0].url) : ''}"><div class="disc">♫</div>
    <div class="mname"><i class="goldName">${esc(s.heroName || '梁未安')}</i>${esc(s.musicPlayerName || '的作品原声')}</div>
    <div class="mbar"><span class="pp">▶</span><div class="wave"><i></i><i></i><i></i><i></i><i></i></div></div></div>
    <h4 class="sub">${esc(s.musicTitle || '作品原声')} ${m.length}</h4>
    ${m.map(x => isVid(x) ? `
    <div class="vitem"><div class="vbox" data-v="${esc(x.url)}"><video src="${esc(x.url)}" playsinline webkit-playsinline preload="metadata"></video><span class="vplay">▶</span></div>
      <div class="mtx"><b><i class="goldName">${esc(s.heroName || '梁未安')}</i>${esc(x.name || '梁未安的视频')}</b><em>${esc(x.time)}</em></div>
      <div class="vrow">${auth ? `<button class="mdel" data-del="${x.id}" title="删除">✕</button>` : ''}
      <button class="mlk ${arr(likeKey('music')).includes(x.id) ? 'on' : ''}" data-m="${x.id}">♡ ${x.likes | 0}</button></div></div>` : `<div class="mitem" data-s="${esc(x.url)}"><span class="mi">✿</span><div class="mtx"><b><i class="goldName">${esc(s.heroName || '梁未安')}</i>${esc(x.name || s.musicPlayerName)}</b><em>${esc(x.time)}</em></div>
    ${auth ? `<button class="mdel" data-del="${x.id}" title="删除">✕</button>` : ''}
    <button class="mlk ${arr(likeKey('music')).includes(x.id) ? 'on' : ''}" data-m="${x.id}">♡ ${x.likes | 0}</button></div>`).join('') || '<div class="empty">暂无原声</div>'}`;
  player($('#musicBox'));
  if (m[0] && m[0].url) { autoPlayTried = true; play(m[0].url, $('#musicBox .playerBig'), true); }
  $$('.vbox').forEach(b => {
    const v = b.querySelector('video');
    b.onclick = () => {
      if (!isLogin()) return needLogin(null, '登录后可播放视频');
      if (audio) { audio.pause(); document.body.classList.remove('playing'); $$('.player,.playerBig').forEach(x=>x.classList.remove('on')); }
      if (v.paused) { v.play().then(()=>b.classList.add('on')).catch(()=>toast('再点一次即可播放')); } else { v.pause(); b.classList.remove('on'); }
    };
    v.onplay = () => b.classList.add('on'); v.onpause = () => b.classList.remove('on');
  });
  $$('.mitem').forEach(d => d.onclick = async e => {
    if (e.target.dataset.m) {
      if (!isLogin()) return needLogin(null, '登录后可点赞');
      const k = likeKey('music'), c = arr(k), id = e.target.dataset.m;
      localStorage.setItem(k, JSON.stringify(c.includes(id) ? c.filter(x => x !== id) : c.concat(id)));
      const o = (S.music || []).find(x => x.id === id); o.likes = Math.max(0, (o.likes | 0) + (c.includes(id) ? -1 : 1));
      DB.save({ music: S.music }); S = await DB.get(); renderMusic(); return;
    }
    if (e.target.dataset.del) {
      if (!isAuthor()) return toast('只有作者可以删除');
      S.music = (S.music || []).filter(x => x.id !== e.target.dataset.del);
      await DB.save({ music: S.music }); S = await DB.get(); renderMusic(); toast('已删除这首原声'); return;
    }
    play(d.dataset.s, d); const n = $('.mname'); if (n) n.textContent = d.querySelector('b').textContent;
  });
  $('#musicAuthor').innerHTML = auth ? authorPanel() : lockPanel();
  if (!auth) return;
  let buf = '', vbuf = '', cbuf = '', open = false;
  const card = $('#apCard'), head = $('#apHead');
  head.onclick = () => { open = !open; card.classList.toggle('on', open); head.querySelector('.apArrow').textContent = open ? '︿' : '﹀'; };
  $('#apUp').onclick = () => $('#mf').click();
  $('#mf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { buf = r.result; $('#apName').value = f.name.replace(/\.[^.]+$/, ''); $('#apTip').textContent = `已就绪 · ${f.name}（存本机）`; $('#apTip').classList.add('ok'); };
    r.readAsDataURL(f);
  };
  $('#mu').oninput = () => { if ($('#mu').value.trim()) { $('#apTip').textContent = '链接已填入'; $('#apTip').classList.add('ok'); } };
  $('#apCup').onclick = () => $('#cf').click();
  $('#cf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { cbuf = r.result; $('#cTip').textContent = '封面已就绪'; $('#cTip').classList.add('ok'); };
    r.readAsDataURL(f);
  };
  $('#mv').oninput = () => { if ($('#mv').value.trim()) { $('#vTip').textContent = '视频链接已填入'; $('#vTip').classList.add('ok'); } };
  $('#apReset').onclick = () => { vbuf = ''; cbuf = ''; $('#cf').value = ''; $('#mv').value = ''; $('#mc2').value = ''; $('#vTip').textContent = ''; $('#vTip').classList.remove('ok'); $('#cTip').textContent = ''; $('#cTip').classList.remove('ok'); buf = ''; $('#mn').value = ''; $('#mu').value = ''; $('#mf').value = ''; $('#apTip').textContent = ''; $('#apTip').classList.remove('ok'); };
  $('#ms').onclick = async () => {
    const n = $('#mn').value.trim() || st().musicPlayerName, u = buf || $('#mu').value.trim();
    const vu = $('#mv').value.trim(), vc = cbuf || $('#mc2').value.trim();
    if (!u && !vu) return toast('先填 mp3 链接或上传音频，也可只发视频');
    S.music = (S.music || []).concat({ id: DB.uid(), name: n, url: u, time: DB.now(), likes: 0, video: vu || '', cover: vc || '' });
    try { await DB.save({ music: S.music }); } catch (err) { S.music.pop(); toast('本地存储已超，请改用视频/音乐直链'); return; }
    S = await DB.get(); buf = ''; vbuf = ''; cbuf = ''; renderMusic();
    if (u) { const list = S.music.slice().sort(byTime); const last = list[list.length - 1]; if (last && last.url) play(last.url, null, true); }
    toast(vu ? '已发布视频 · 共 ' + S.music.length + ' 条' : '已加入原声 · 共 ' + S.music.length + ' 首');
  };
  $$('[data-tpl]').forEach(b => b.onclick = () => {
    const t = b.dataset.tpl;
    $('#mv').value = ''; $('#mc2').value = '';
    $('#mn').value = { love: '今天也要亮亮的', night: '写给夜晚的一段话', poem: '梁未安读诗' }[t] || '';
    $('#mu').value = '';
    toast('已套用模板，补上音频即可');
  });
}
function authorPanel() {
  return `<div class="ap" id="apCard">
    <div class="apHead" id="apHead"><div class="disc sm">♫</div><div class="apTx"><b>发布原声</b><em>${esc(st().musicPlayerName)}</em></div><span class="apArrow">﹀</span></div>
    <div class="apBody" id="apBody">
      <div class="apRow"><label>歌名</label><input id="mn" placeholder="${esc(st().musicPlayerName)}"></div>
      <div class="apRow"><label>音频</label><div class="apUp"><button id="apUp">⇧ 选择本地音频</button><input id="mu" placeholder="或粘贴 mp3 直链"></div><input type="file" id="mf" accept="audio/*" hidden><em class="apTip" id="apTip">支持 mp3 / wav / m4a</em></div>
      <div class="apRow"><label>视频</label><div class="apUp"><input id="mv" placeholder="粘贴 mp4 直链（推荐 GitHub Release / 图床）" style="width:100%"></div><em class="apTip" id="vTip">视频只走直链，不会存手机、不会丢；本地视频栏已隐藏</em></div>
      <div class="apRow"><label>视频封面</label><div class="apUp"><button id="apCup">⇧ 选择封面图</button><input id="mc2" placeholder="或粘贴封面图直链（可不填）"></div><input type="file" id="cf" accept="image/*" hidden><em class="apTip" id="cTip">选填</em></div>
      <div class="apRow"><label>模板</label><div class="apTpl"><button data-tpl="love">☀ 今天也要亮亮的</button><button data-tpl="night">☾ 写给夜晚</button><button data-tpl="poem">✎ 读诗</button></div></div>
      <div class="apBtns"><button class="apOk" id="ms">♫ 发布到原声</button><button class="apNo" id="apReset">重填</button></div>
    </div></div>`;
}
function lockPanel() {
  return `<div class="lock"><div class="lockIc">♫</div><b>${esc(st().lockMusic)}</b><span>${esc(st().lockMusicSub)}</span></div>`;
}

function renderFav() {
  if (!isLogin()) { $('#favBox').innerHTML = '<div class="empty">登录后查看我的收藏</div>'; return; }
  const p = (S.posts || []).filter(x => arr(favKey('post')).includes(x.id));
  $('#favBox').innerHTML = `<h4 class="sub">${esc(st().favTitle)} ${p.length}</h4>` + (p.map(card).join('') || '<div class="empty">还没有收藏</div>');
  acts();
}
function settingsForm() {
  const s = st(), keys = [
    ['siteTitle', '网站 / 顶栏标题'], ['heroName', '首页大标题'], ['heroSign', '首页签名（你✿我…）'], ['pillText', '右上角小标签'],
    ['tab1', '切换栏1 / emoji版'], ['tab2', '切换栏2 / 治愈版'], ['tab3', '切换栏3 / 梁未安'], ['noteTitle', '作者随手写标题'],
    ['gridTitle', '九宫格页标题'], ['listTitle', '作品列表标题'], ['musicTitle', '原声页标题'], ['musicPlayerName', '原声播放器名'],
    ['favTitle', '我的收藏标题'], ['postTitle', '作者页标题'], ['msgTitle', '留言墙标题'], ['dkHome', '底栏-主页'], ['dkGrid', '底栏-页面'],
    ['dkMusic', '底栏-原声'], ['dkPost', '底栏-作者'], ['dkMsg', '底栏-留言'], ['lbPV', '统计-总浏览'], ['lbUV', '统计-今日到访'],
    ['lbLike', '统计-赞藏'], ['lbMsg', '统计-留言'], ['unlockTip', '作者解锁提示'], ['lockMusic', '游客发歌提示'], ['lockMusicSub', '游客发歌副提示'], ['posterSign', '海报底部签名']
  ];
  return `<h4 class="sub">全站标题 / 文案设置</h4><div class="setGrid">${keys.map(([k, l]) => `<div class="fld"><label>${l}</label><input data-set="${k}" value="${esc(s[k] || '')}"></div>`).join('')}</div><button class="send" id="saveSet">保存全部文案</button>`;
}
function renderPost() {
  if (!isAuthor()) {
    $('#postBox').innerHTML = `<div class="lock">${st().unlockTip}</div>
      <div class="fld"><input type="password" id="pw" placeholder="作者密码"></div>
      <button class="send" id="unlock">解锁</button>`;
    $('#unlock').onclick = () => {
      if ($('#pw').value === CFG.AUTHOR_PW) { sessionStorage.setItem('lwa_author', '1'); render(); toast('欢迎回来，作者'); }
      else toast('密码不对');
    };
    return;
  }
  let type = 'text', topFlag = false, cbuf = '', mbuf = '', editingId = '';
  $('#postBox').innerHTML = `
    ${settingsForm()}
    <h4 class="sub">九宫格图片 / 文字（点页面页每格✎也可改）</h4><p class="hint">游客不能修改；这里和「▦页面」里的九宫格共用同一份数据。</p><button class="send" id="goGrid" style="background:#eee;color:#888">去九宫格编辑</button>
    <h4 class="sub">发布新内容</h4>
    <div class="fld"><label>标题</label><input id="t1" placeholder="就这样吧"></div>
    <div class="fld"><label>英文小标</label><input id="t2" placeholder="Just let it be"></div>
    <div class="fld"><label>类型</label><div class="seg"><b data-s="text" class="on">文字</b><b data-s="image">图文</b><b data-s="voice">声音</b></div></div>
    <div class="fld"><label>置顶</label><div class="seg"><b data-top="1">📌 置顶</b><b data-top="0" class="on">不置顶</b></div></div>
    <div class="fld"><label>正文</label><textarea id="t3" rows="6"></textarea></div>
    <div class="fld"><label>英文正文</label><textarea id="t4" rows="2"></textarea></div>
    <div class="fld"><label>封面直链</label><input id="t5"></div>
    <div class="fld"><label>配乐直链</label><input id="t6"></div>
    <div class="fld"><label>上传封面/音频</label><input type="file" id="tf" accept="image/*,audio/*"><em id="tt"></em></div>
    <button class="send" id="pub">发布更新</button>
    <h4 class="sub">已发布 ${(S.posts || []).length}</h4>
    ${(S.posts || []).slice().sort(byTime).map(p => `<div class="row"><b>${p.top ? '📌 ' : ''}${esc(p.title)}</b><em>${esc(p.time)}</em><button data-e="${p.id}">改</button><button data-d="${p.id}">删</button></div>`).join('')}
    <button class="send" id="off" style="background:#eee;color:#888">退出作者模式</button>`;
  if ($('#goGrid')) $('#goGrid').onclick = () => go('grid');
  $('#saveSet').onclick = async () => {
    const next = Object.assign({}, st());
    $$('[data-set]').forEach(i => next[i.dataset.set] = i.value);
    S.settings = next; await DB.save({ settings: next }); S = await DB.get(); applySettings(); toast('文案已全站更新');
  };
  $$('.seg b[data-s]').forEach(b => b.onclick = () => { $$('.seg b[data-s]').forEach(x => x.classList.remove('on')); b.classList.add('on'); type = b.dataset.s; });
  $$('.seg b[data-top]').forEach(b => b.onclick = () => { $$('.seg b[data-top]').forEach(x => x.classList.remove('on')); b.classList.add('on'); topFlag = b.dataset.top === '1'; });
  $('#tf').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { if (f.type.startsWith('image')) { cbuf = r.result; $('#tt').textContent = '封面就绪'; } else { mbuf = r.result; $('#tt').textContent = '音频就绪'; } }; r.readAsDataURL(f); };
  $('#pub').onclick = async () => {
    const t = $('#t1').value.trim(), b = $('#t3').value.trim(); if (!t) return toast('给个标题');
    if (editingId) {
      const idx = S.posts.findIndex(x => x.id === editingId);
      if (idx > -1) S.posts[idx] = Object.assign({}, S.posts[idx], { type, top: topFlag, title: t, en: $('#t2').value.trim(), body: b, enBody: $('#t4').value.trim(), cover: cbuf || $('#t5').value.trim(), music: mbuf || $('#t6').value.trim() });
      await DB.save({ posts: S.posts }); S = await DB.get(); toast('已保存修改'); editingId = ''; topFlag = false; renderPost(); return;
    }
    S.posts = (S.posts || []).concat({ id: DB.uid(), type, top: topFlag, title: t, en: $('#t2').value.trim(), body: b, enBody: $('#t4').value.trim(), cover: cbuf || $('#t5').value.trim(), music: mbuf || $('#t6').value.trim(), time: DB.now(), likes: 0, favs: 0, cmts: [] });
    await DB.save({ posts: S.posts }); S = await DB.get(); toast('已发布'); topFlag = false; go('home');
  };
  $$('[data-e]').forEach(b => b.onclick = () => { editingId = b.dataset.e; const p = S.posts.find(x => x.id === editingId); if (!p) return; $('#t1').value = p.title || ''; $('#t2').value = p.en || ''; $('#t3').value = p.body || ''; $('#t4').value = p.enBody || ''; $('#t5').value = p.cover || ''; $('#t6').value = p.music || ''; type = p.type || 'text'; topFlag = !!p.top; $$('.seg b[data-s]').forEach(x => x.classList.toggle('on', x.dataset.s === type)); $$('.seg b[data-top]').forEach(x => x.classList.toggle('on', (x.dataset.top === '1') === topFlag)); $('#pub').textContent = '保存修改'; window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $$('[data-d]').forEach(b => b.onclick = async () => { S.posts = S.posts.filter(x => x.id !== b.dataset.d); await DB.save({ posts: S.posts }); S = await DB.get(); renderPost(); });
  $('#off').onclick = () => { sessionStorage.removeItem('lwa_author'); render(); };
}
function renderMsg() {
  $('#msgBox').innerHTML = `<div class="cmtIn big"><input id="gn" placeholder="名字"><input id="gt" placeholder="写一句就好"><button id="gs">发送</button></div>
    <h4 class="sub">${esc(st().msgTitle)} ${(S.msgs || []).length}</h4>
    ${(S.msgs || []).slice().reverse().map(m => `<div class="cmti"><b>${esc(m.name)}</b><span>${esc(m.text)}</span><em>${esc(m.time)}</em></div>`).join('') || '<div class="empty">还没有留言</div>'}`;
  $('#gs').onclick = async () => {
    if (!isLogin()) return needLogin(null, '登录后可留言');
    const v = $('#gt').value.trim(); if (!v) return toast('写一句就好');
    S.msgs = (S.msgs || []).concat({ id: DB.uid(), name: $('#gn').value.trim() || profile().name || '匿名', text: v, time: DB.now() });
    await DB.save({ msgs: S.msgs }); S = await DB.get(); renderMsg(); toast('已留下痕迹');
  };
}
function poster(p) {
  const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 720, 1080); gr.addColorStop(0, '#ffd9ec'); gr.addColorStop(1, '#d6f7e6');
  g.fillStyle = gr; g.fillRect(0, 40, 640, 1000); g.fillStyle = '#fff'; g.fillRect(40, 40, 640, 1000);
  g.fillStyle = '#2b2b33'; g.font = 'bold 40px sans-serif'; g.fillText(p.title, 80, 130);
  g.font = '20px sans-serif'; g.fillStyle = '#9a9aa6'; g.fillText('梁未安 · ' + p.time, 80, 170);
  g.fillStyle = '#333'; g.font = '26px serif';
  let y = 230; String(p.body).split('\n').forEach(l => { g.fillText(l, 80, y); y += 42; });
  g.fillStyle = '#c86fb0'; g.font = '20px sans-serif'; g.fillText(st().posterSign, 80, 990);
  const a = document.createElement('a'); a.download = p.title + '.png'; a.href = c.toDataURL('image/png'); a.click();
}
function petals() {
  const box = document.getElementById('petals'); if (!box) return;
  const emojis = ['✿', '♡', '☁', '✦'];
  for (let i = 0; i < 12; i++) {
    const e = document.createElement('i');
    e.textContent = emojis[i % emojis.length];
    e.style.left = Math.random() * 100 + '%';
    e.style.animationDelay = Math.random() * 9 + 's';
    box.appendChild(e);
  }
}
boot();
