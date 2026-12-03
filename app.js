const K = window.KAAEW;
const $ = s => document.querySelector(s);
function el(tag, text, cls) { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
function cid() {
  try { let c = localStorage.getItem('cid'); if (!c) { c = Math.random().toString(36).slice(2, 12); localStorage.setItem('cid', c); } return c; }
  catch (e) { return 'anon'; }
}
// GET kapag walang data, POST (text/plain para walang CORS preflight) kapag may data
async function api(action, data) {
  try {
    const r = data
      ? await fetch(K.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({}, data, { action })) })
      : await fetch(K.API_URL + '?action=' + action);
    return await r.json();
  } catch (e) { return { ok: false, error: 'network' }; }
}
// Kinukuha ang content (video, caption) mula sa Google Sheet. Isang beses lang tatawag kada page.
let _content = null;
function savedContent() {
  try { return JSON.parse(localStorage.getItem('kc') || '{}'); } catch (e) { return {}; }
}
function getContent() {
  if (!_content) _content = api('content').then(r => {
    if (r && r.ok && r.content) { try { localStorage.setItem('kc', JSON.stringify(r.content)); } catch (e) {} return r.content; }
    return savedContent();
  });
  return _content;
}
function contentFast(ms) {
  return Promise.race([getContent().catch(() => savedContent()), new Promise(r => setTimeout(() => r(savedContent()), ms || 9000))]);
}
function track(page, act) { api('log', { page, act, cid: cid() }); }
function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|shorts\/|v=|embed\/)([\w-]{11})/); return m ? m[1] : ''; }
function ytFrame(u, cls) {
  const id = ytId(u); if (!id) return null;
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube.com/embed/' + id + '?rel=0'; f.allowFullscreen = true; if (cls) f.className = cls; return f;
}
function videoBox(u) { const f = ytFrame(u); if (!f) return null; const d = el('div', '', 'video'); d.append(f); return d; }
function fileUrl(f) {
  f = String(f || '').trim(); if (f.length < 6) return '';
  return f.indexOf('http') === 0 ? f : 'https://docs.google.com/document/d/' + f + '/export?format=pdf';
}
function initChat() {
  document.body.insertAdjacentHTML('beforeend', '<div id="cc">💬</div><div id="cb"><header>AEW Assistant</header><div id="ms"></div><form><input id="ci" placeholder="Mag-type dito..." autocomplete="off"><button>➤</button></form></div>');
  const box = $('#cb'), ms = $('#ms');
  const say = (t, c) => { const d = el('div', t, c); ms.append(d); ms.scrollTop = ms.scrollHeight; return d; };
  say('Kumusta! Ako si AEW Assistant ni Joel Azaña. May maitutulong ba ako tungkol sa e-book?', 'b');
  $('#cc').onclick = () => { box.style.display = box.style.display === 'flex' ? 'none' : 'flex'; };
  box.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const i = $('#ci'), q = i.value.trim(); if (!q) return;
    i.value = ''; say(q, 'u');
    const w = say('...', 'b');
    const r = await api('chat', { message: q, cid: cid() });
    w.textContent = r.ok ? r.answer : 'May problema sa koneksyon. Subukan ulit.';
    if (r.video) { const f = ytFrame(r.video, 'chatvid'); if (f) w.append(f); }
    const fu = fileUrl(r.file);
    if (fu) { const a = el('a', '📂 VIEW ATTACHMENT', 'filebtn'); a.href = fu; a.target = '_blank'; a.rel = 'noopener'; w.append(a); }
    ms.scrollTop = ms.scrollHeight;
  };
}
