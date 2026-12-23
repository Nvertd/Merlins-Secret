// Shows an element's title in a small bubble almost at once when a mouse rests on it.
// The browser's own tooltips take about a second, so the title is set aside meanwhile.
const DELAY_MS = 80, GAP = 8, EDGE = 8; // ms, px, px
const bubble = document.createElement('div');
bubble.className = 'hint';
bubble.popover = 'manual'; // above open windows, where the browser can
bubble.ariaHidden = 'true'; // screen readers get the element's own label

let at = null, text = '', timer, watch;

function take() {
  if (!at.title) return false;
  text = at.title;
  at.removeAttribute('title');
  return true;
}
function show() {
  // Words already written on the element need no bubble.
  if (!at?.isConnected || at.innerText?.includes(text)) return;
  bubble.textContent = text;
  if (!bubble.isConnected) document.body.append(bubble);
  if (!bubble.matches('.on')) { bubble.showPopover?.(); bubble.classList.add('on'); }
  const a = at.getBoundingClientRect(), b = bubble.getBoundingClientRect();
  const below = a.bottom + GAP + b.height + EDGE <= innerHeight;
  bubble.style.left = Math.max(EDGE, Math.min(innerWidth - b.width - EDGE, a.left + (a.width - b.width) / 2)) + 'px';
  bubble.style.top = Math.max(EDGE, below ? a.bottom + GAP : a.top - GAP - b.height) + 'px';
}
function hide() {
  clearTimeout(timer);
  if (!bubble.matches('.on')) return;
  bubble.classList.remove('on');
  bubble.hidePopover?.();
}
function leave() {
  hide();
  clearInterval(watch);
  if (at && !at.title) at.title = text;
  at = null;
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const next = e.target.closest('[title]') ?? (at?.contains(e.target) ? at : null);
  if (next === at) return;
  leave();
  if (!next) return;
  at = next;
  take();
  timer = setTimeout(show, DELAY_MS);
  // Redraws can remove the element or change its title without the mouse moving.
  watch = setInterval(() => {
    if (!at.isConnected) leave();
    else if (take() && bubble.matches('.on')) show();
  }, 100);
});
document.documentElement.addEventListener('pointerleave', leave);
document.addEventListener('pointerdown', hide, true);
document.addEventListener('keydown', hide, true);
document.addEventListener('scroll', hide, true);
