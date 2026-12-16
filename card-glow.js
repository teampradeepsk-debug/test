/* Adds the drifting color pools (card-glow.css) behind each glass card
   and runs them only while that card is on screen. */
(() => {
  const cards = document.querySelectorAll('.band > .in, .gamecard');
  const seen = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('on', e.isIntersecting));
  }, { rootMargin: '80px' });

  cards.forEach(card => {
    const pools = document.createElement('div');
    pools.className = 'pools';
    pools.setAttribute('aria-hidden', 'true');
    pools.innerHTML = '<i></i><i></i><i></i><i></i>';
    card.prepend(pools);
    if (seen) seen.observe(pools); else pools.classList.add('on');
  });

  /* Hold the drift while the visitor scrolls or plays, so those get all the speed.
     The pools simply wait where they are, then carry on. */
  const root = document.documentElement;
  let playing = false, timer = 0;
  const hold = () => {
    root.classList.add('glow-hold');
    clearTimeout(timer);
    if (!playing) timer = setTimeout(() => root.classList.remove('glow-hold'), 180);
  };
  addEventListener('scroll', hold, { passive: true });

  const game = document.getElementById('game');
  const stage = game && game.shadowRoot && game.shadowRoot.getElementById('stage');
  if (stage) new MutationObserver(() => {
    const now = stage.classList.contains('live');
    if (now !== playing) { playing = now; hold(); }
  }).observe(stage, { attributes: true, attributeFilter: ['class'] });
})();
