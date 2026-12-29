/* Adds the Share button beside "Copy address". It shares the page you are on. */
{
const by = document.getElementById('copymail');
if (by) {
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const LINK = svg('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'), DONE = svg('<path d="M5 12.500l5 5L19.500 7"/>');
  const url = document.querySelector('link[rel=canonical]').href, title = document.querySelector('meta[property="og:title"]').content;
  const box = document.createElement('div'); box.className = 'share';
  box.innerHTML = `<button class="btn alt" type="button" aria-expanded="false" aria-controls="shareout">${svg('<path d="M12 15V3.500M7.500 7.500L12 3l4.500 4.500M6 11.500H5v9h14v-9h-1"/>')}Share</button><div class="out" id="shareout" role="group" aria-label="Share this page"><button type="button" aria-label="Copy link" title="Copy link">${LINK}</button><a aria-label="Share on WhatsApp" title="WhatsApp" target="_blank" rel="noopener">${svg('<path d="M4 20l1.300-4A8.500 8.500 0 1 1 8.500 19z"/><path d="M8.500 11.500h.1M12 11.500h.1M15.500 11.500h.1"/>')}</a><a aria-label="Share by email" title="Email">${svg('<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M4 7.500l8 5.500 8-5.500"/>')}</a></div>`;
  by.after(box);
  const main = box.firstElementChild, [copy, wa, mail] = box.lastElementChild.children; let t;
  wa.href = 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url);
  mail.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`;
  const set = (on, back) => { clearTimeout(t); box.classList.toggle('open', on); main.setAttribute('aria-expanded', on); if (!on) { copy.classList.remove('done'); copy.innerHTML = LINK; copy.setAttribute('aria-label', 'Copy link'); if (back) main.focus({ preventScroll: true }); } };
  main.addEventListener('click', () => { set(true); copy.focus({ preventScroll: true }); });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); } catch { return; }
    copy.classList.add('done'); copy.innerHTML = DONE; copy.setAttribute('aria-label', 'Link copied');
    clearTimeout(t); t = setTimeout(() => set(false, true), 1500);
  });
  document.addEventListener('click', e => { if (!box.contains(e.target)) set(false); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') set(false, true); });
}
}
