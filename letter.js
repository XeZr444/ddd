
const byId = id => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotion = () => motion.matches;
function mountChapter(root) {
const active = () => root.isConnected;
const night = byId('night-stars');
if (night) for (let i = 0; i < 19; i++) {
  const star = document.createElement('i');
  star.style.setProperty('--x', (i * 67 % 93 + 4) + '%');
  star.style.setProperty('--y', (i * 37 % 87 + 6) + '%');
  star.style.setProperty('--size', (i % 9 === 0 ? 4 : i % 4 === 0 ? 3 : 2) + 'px');
  star.style.setProperty('--duration', (1.05 + i % 7 * .21) + 's');
  star.style.setProperty('--delay', -(i % 11) * .19 + 's');
  night.append(star);
}

const stars = [...document.querySelectorAll('.star-pick')];
const bag = byId('star-bag');
if (bag) {
  const status = byId('star-progress');
  let selected = null, drag = null, collected = 0;
  const caught = new Set();
  function choose(star) {
    if (selected) selected.setAttribute('aria-pressed','false');
    selected = star;
    if (star) {
      star.setAttribute('aria-pressed','true');
      status.textContent = 'เลือกดาวแล้ว แตะกระเป๋าเพื่อเก็บ';
    }
  }
  function collect(star) {
    if (!star || caught.has(star)) return;
    choose(null);
    caught.add(star);
    star.classList.add('caught');
    star.setAttribute('aria-disabled','true');
    star.setAttribute('aria-label','เก็บดาวดวงที่ ' + (stars.indexOf(star) + 1) + ' แล้ว');
    const focused = document.activeElement === star;
    if (focused) bag.focus({preventScroll:true});
    star.tabIndex = -1;
    collected += 1;
    byId('bag-count').textContent = collected + ' / ' + stars.length;
    bag.setAttribute('aria-label','กระเป๋าเก็บดาว มี ' + collected + ' จาก ' + stars.length + ' ดวง');
    bag.classList.remove('bag-pop');
    void bag.offsetWidth;
    bag.classList.add('bag-pop');
    playEffect(collected === stars.length ? 'starsDone' : 'star');
    byId('next-game').hidden = collected !== stars.length;
    status.textContent = star.dataset.note + (collected === stars.length ? ' · ดาวครบแล้ว' : ' · ' + collected + ' / ' + stars.length + ' ดวง');
  }
  function overBag(x,y) {
    const bounds = bag.getBoundingClientRect();
    return x >= bounds.left-7 && x <= bounds.right+7 && y >= bounds.top-7 && y <= bounds.bottom+7;
  }
  bag.addEventListener('click', () => {
    if (selected) collect(selected);
    else if (collected < stars.length) status.textContent = 'แตะเลือกดาวก่อน แล้วค่อยแตะกระเป๋านะ';
  });
  stars.forEach(star => {
    let draggedAt = -Infinity;
    star.addEventListener('click', event => {
      if (caught.has(star) || (event.detail && performance.now() - draggedAt < 500)) return;
      choose(star);
    });
    star.addEventListener('pointerdown', event => {
      if (event.button !== 0 || drag || caught.has(star)) return;
      drag = {star, id:event.pointerId, x:event.clientX, y:event.clientY, moved:false};
      star.setPointerCapture(event.pointerId);
    });
    star.addEventListener('pointermove', event => {
      if (drag?.star !== star || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx,dy) < 5) return;
      drag.moved = true;
      star.classList.add('dragging');
      star.style.setProperty('--drag-x',dx + 'px');
      star.style.setProperty('--drag-y',dy + 'px');
      bag.classList.toggle('bag-target',overBag(event.clientX,event.clientY));
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      star.addEventListener(type, event => {
        if (drag?.star !== star || drag.id !== event.pointerId) return;
        if (drag.moved) {
          draggedAt = performance.now();
          if (type === 'pointerup' && overBag(event.clientX,event.clientY)) collect(star);
          else status.textContent = 'ลองลากดาวให้ถึงปากกระเป๋านะ';
        }
        drag = null;
        star.classList.remove('dragging');
        star.style.removeProperty('--drag-x');
        star.style.removeProperty('--drag-y');
        bag.classList.remove('bag-target');
      });
    }
  });
}
let sparkTimer;
function spark(count) {
  if (reducedMotion() || !active()) return;
  const sky = byId('sky-spark');
  clearTimeout(sparkTimer);
  sky.replaceChildren(...Array.from({length:count}, (_, i) => {
    const bit = document.createElement('span');
    const angle = 2 * Math.PI * i / count;
    const radius = 48 + Math.random() * 68;
    bit.textContent = i % 2 ? '✦' : '✧';
    bit.style.setProperty('--x', Math.cos(angle) * radius + 'px');
    bit.style.setProperty('--y', Math.sin(angle) * radius + 'px');
    return bit;
  }));
  sparkTimer = setTimeout(() => sky.replaceChildren(), 800);
}
if (byId('cards')) {
const symbols = [
  {glyph:'✦', name:'ดาว'}, {glyph:'☾', name:'พระจันทร์'}, {glyph:'♡', name:'หัวใจ'}
];
const deck = [...symbols, ...symbols];
for (let i = deck.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [deck[i],deck[j]] = [deck[j],deck[i]];
}
let firstCard = null, resolving = false, pairs = 0;
const cardStatus = byId('match-status');
function renderCard(card, face, matched = false) {
  card.button.classList.toggle('face',face);
  card.button.classList.toggle('matched',matched);

  card.button.setAttribute('aria-label','การ์ดใบที่ ' + card.index + (face ? ': ' + card.symbol.name : ': คว่ำอยู่') + (matched ? ' จับคู่แล้ว' : ''));
  card.button.setAttribute('aria-disabled',String(matched));
}
deck.forEach((symbol, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card-pick';
  const card = {button, symbol, index:index + 1};
  const art = document.createElement('span');
  art.className = 'card-art';
  art.setAttribute('aria-hidden','true');
  const back = document.createElement('span');
  back.className = 'card-back';
  back.textContent = '✧';
  const front = document.createElement('span');
  front.className = 'card-front';
  const big = document.createElement('span');
  big.className = 'card-symbol';
  big.textContent = symbol.glyph;
  const label = document.createElement('small');
  label.textContent = symbol.name;
  front.append(big,label);
  art.append(back,front);
  button.append(art);
  renderCard(card,false);
  byId('cards').append(button);
  button.addEventListener('click', () => {
    if (!active() || resolving || firstCard === card || button.getAttribute('aria-disabled') === 'true') return;
    renderCard(card,true);
    playEffect('flip');
    if (!firstCard) {
      firstCard = card;
      cardStatus.textContent = 'เจอ ' + symbol.name + ' ลองเปิดอีกใบ';
      return;
    }
    const previous = firstCard;
    firstCard = null;
    if (previous.symbol === symbol) {
      renderCard(previous,true,true);
      renderCard(card,true,true);
      pairs += 1;
      playEffect(pairs === 3 ? 'starsDone' : 'pair');
      document.querySelector('[data-pair="' + symbol.name + '"]')?.classList.add('found');
      spark(9);
      cardStatus.textContent = pairs === 3 ? 'จับคู่ครบแล้วทั้ง 3 คู่!' : 'จับคู่ได้ ' + pairs + ' / 3 คู่';
      byId('next-seal').hidden = pairs !== 3;
    } else {
      resolving = true;
      playEffect('retry');
      cardStatus.textContent = previous.symbol.name + ' กับ ' + symbol.name + ' ยังไม่ตรงกัน ลองคู่ใหม่ได้เลย';
      previous.button.classList.add('missed');
      button.classList.add('missed');
      setTimeout(() => {
        for (const item of [previous,card]) {
          item.button.classList.remove('missed');
          renderCard(item,false);
        }
        resolving = false;
      }, 820);
    }
  });
});
}

const envelope = byId('open-envelope');
envelope?.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const hero = byId('hero');
  if (hero.classList.contains('unsealed')) return;
  hero.classList.add('unsealed');
  playEffect('open');
  const gentle = reducedMotion();
  if (!gentle) setTimeout(() => spark(10), 450);
  byId('seal-status').textContent = 'กำลังเปิดจดหมาย…';
  setTimeout(() => {if (active()) transitionTo(envelope.href);}, gentle ? 320 : 1450);
});
const ready = byId('ready-hold');
if (ready) {
  const duration = 950;
  const hint = byId('hold-hint');
  const status = byId('hold-status');
  let timer, pointer = null, key = null, complete = false;
  function begin() {
    if (!active() || timer || complete) return;
    ready.classList.add('holding');
    playEffect('hold');
    hint.textContent = 'กดค้างอีกนิด…';
    timer = setTimeout(() => {
      timer = undefined;
      if (!active()) return;
      complete = true;
      playEffect('ready');
      ready.classList.add('complete');
      hint.textContent = 'พร้อมแล้ว';
      status.textContent = 'กำลังไปหน้าเก็บดาว';
      transitionTo('stars.html');
    }, duration);
  }
  function cancel() {
    if (complete) return;
    clearTimeout(timer);
    timer = undefined;
    pointer = key = null;
    ready.classList.remove('holding');
    hint.textContent = 'กดค้างไว้เพื่อเริ่ม';
  }
  ready.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || timer || complete) return;
    pointer = event.pointerId;
    ready.setPointerCapture(pointer);
    begin();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    ready.addEventListener(type, event => { if (event.pointerId === pointer) cancel(); });
  }
  ready.addEventListener('contextmenu', event => event.preventDefault());
  ready.addEventListener('keydown', event => {
    if (!['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat && !timer && !complete) {key = event.key;begin();}
  });
  ready.addEventListener('keyup', event => {
    if (event.key === key) {event.preventDefault();cancel();}
  });
  ready.addEventListener('click', event => { if (event.detail === 0) begin(); });
  ready.addEventListener('blur', cancel);
}
}

// Soft, short cues synthesized locally. Nothing plays before the first interaction.
const effectNotes = {
  hold: [[330, 0, .13, .027]],
  ready: [[523, 0, .09, .035], [659, .045, .12, .035], [784, .095, .12, .032]],
  star: [[784, 0, .12, .038], [1047, .05, .15, .026]],
  starsDone: [[587, 0, .11, .042], [784, .07, .13, .037], [1175, .15, .19, .029]],
  flip: [[270, 0, .065, .028, 'triangle']],
  pair: [[659, .045, .10, .032], [880, .10, .13, .034]],
  retry: [[330, .055, .09, .025], [277, .13, .105, .02]],
  open: [[330, 0, .10, .022, 'triangle'], [440, .09, .13, .026], [659, .23, .17, .025], [880, .40, .21, .02]],
  page: [[440, 0, .10, .021], [554, .035, .10, .019]]
};
let sfxContext;
function playEffect(effect) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !effectNotes[effect]) return;
  try {
    if (!sfxContext || sfxContext.state === 'closed') sfxContext = new Audio();
    const ctx = sfxContext;
    const schedule = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime + .012;
      for (const [hz, delay, length, level, type] of effectNotes[effect]) {
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        const start = now + delay;
        tone.type = type || 'sine';
        tone.frequency.setValueAtTime(hz,start);
        volume.gain.setValueAtTime(.0001,start);
        volume.gain.exponentialRampToValueAtTime(level,start+.012);
        volume.gain.exponentialRampToValueAtTime(.0001,start+length);
        tone.connect(volume).connect(ctx.destination);
        tone.onended = () => {tone.disconnect();volume.disconnect();};
        tone.start(start);
        tone.stop(start+length+.012);
      }
    };
    if (ctx.state === 'running') schedule();
    else ctx.resume().then(schedule).catch(() => {});
  } catch { /* The interaction still works if audio is unavailable. */ }
}
window.addEventListener('pagehide', () => {
  if (!sfxContext || sfxContext.state === 'closed') return;
  sfxContext.close().catch(() => {});
  sfxContext = undefined;
});


// Swap only the chapter contents. The YouTube iframe stays mounted.
const pages = new Set(['index.html','stars.html','match.html','envelope.html','letter.html']);
const chapterCache = new Map();
let navRequest = 0, navigating = false;
const currentWrap = () => document.querySelector('body > .wrap');
function chapterKey(url) {
  const key = new URL(url, location.href);
  key.hash = '';
  key.search = '';
  return key.href;
}
function snapshot(doc) {
  return {wrap:doc.querySelector('body > .wrap'), title:doc.title, page:doc.body.dataset.page};
}
function loadChapter(href) {
  const key = chapterKey(href);
  if (!chapterCache.has(key)) {
    const request = fetch(key).then(response => {
      if (!response.ok) throw Error('Page not available');
      return response.text();
    }).then(markup => {
      const chapter = snapshot(new DOMParser().parseFromString(markup,'text/html'));
      if (!chapter.wrap || !chapter.page) throw Error('Invalid chapter');
      return chapter;
    }).catch(error => {chapterCache.delete(key);throw error;});
    chapterCache.set(key,request);
  }
  return chapterCache.get(key);
}
function fullNavigation(url) {
  location.assign(window.youtubeDestination?.(url) ?? url);
}
async function openChapter(href, push) {
  const target = new URL(href,location.href);
  if (location.protocol === 'file:' || target.origin !== location.origin) {
    fullNavigation(target.href);
    return;
  }
  const request = ++navRequest;
  navigating = true;
  try {
    const chapter = await loadChapter(target.href);
    if (request !== navRequest) return;
    document.body.classList.remove('page-restored');
    document.body.classList.add('page-leaving');
    await new Promise(resolve => setTimeout(resolve,reducedMotion() ? 135 : 195));
    if (request !== navRequest) return;
    if (push) history.pushState(null,'',target.href);
    const wrap = document.importNode(chapter.wrap,true);
    currentWrap().replaceWith(wrap);
    document.title = chapter.title;
    document.body.dataset.page = chapter.page;
    document.body.classList.remove('page-leaving');
    mountChapter(wrap);
    window.scrollTo(0,0);
    const heading = wrap.querySelector('h1, #intro-title');
    if (heading) {heading.tabIndex = -1;heading.focus({preventScroll:true});}
  } catch {
    if (request === navRequest) fullNavigation(target.href);
  } finally {
    if (request === navRequest) navigating = false;
  }
}
function transitionTo(href) {
  if (!navigating) openChapter(href,true);
}
document.addEventListener('click',event => {
  const link = event.target.closest('a[href]');
  if (!link || link.id === 'open-envelope' || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.download ||
      !pages.has(link.getAttribute('href'))) return;
  event.preventDefault();
  playEffect('page');
  transitionTo(link.href);
});
window.addEventListener('popstate',() => openChapter(location.href,false));
const firstWrap = currentWrap();
if (firstWrap) {
  const original = snapshot(document);
  chapterCache.set(chapterKey(location.href),Promise.resolve({...original,wrap:firstWrap.cloneNode(true)}));
  mountChapter(firstWrap);
  if (['http:','https:'].includes(location.protocol)) {
    setTimeout(() => {
      for (const page of pages) loadChapter(page).catch(() => {});
    },250);
  }
}
