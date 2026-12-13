// Combo / fever banner. Pure DOM + CSS: the game decides when a streak
// counts and what it is worth, this layer only performs the moment.
(() => {
  'use strict';
  const layer = document.createElement('div');
  layer.id = 'combo-layer';
  layer.hidden = true;
  layer.setAttribute('role', 'status');
  layer.setAttribute('aria-live', 'polite');
  layer.dataset.count = '0';

  const banner = document.createElement('div');
  banner.className = 'combo-banner';
  layer.append(banner);
  document.body.append(layer);

  let timer = 0;

  function restart(className) {
    banner.className = 'combo-banner ' + className;
    layer.hidden = false;
    // Force a reflow so an identical class list replays the animation.
    void banner.offsetWidth;
    banner.classList.add('show');
  }

  function hide() {
    clearTimeout(timer);
    layer.hidden = true;
    layer.classList.remove('fever');
    banner.classList.remove('show', 'fever', 'breaking');
  }

  // show({count, text, fever}) — called after every successful serve from 2 up.
  function show({count = 0, text = '', fever = false} = {}) {
    if (!text) return;
    clearTimeout(timer);
    layer.dataset.count = String(count);
    layer.classList.toggle('fever', fever);
    banner.classList.toggle('fever', fever);
    restart(fever ? 'fever' : '');
    banner.textContent = text;
    timer = setTimeout(() => {
      layer.hidden = true;
      layer.classList.remove('fever');
    }, fever ? 1350 : 950);
  }

  // breakCombo({count, text}) — the streak just died; show it without celebration.
  function breakCombo({count = 0, text = ''} = {}) {
    if (!text) return;
    clearTimeout(timer);
    layer.dataset.count = '0';
    layer.classList.remove('fever');
    banner.classList.remove('fever');
    restart('breaking');
    banner.textContent = text;
    timer = setTimeout(() => {
      layer.hidden = true;
      banner.classList.remove('breaking');
    }, 900);
  }

  window.pochaCombo = {
    show,
    break: breakCombo,
    hide,
    count: () => Number(layer.dataset.count) || 0,
    visible: () => !layer.hidden,
  };
})();
