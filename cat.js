// 床の上を歩くネヴァマスカレード。歩く、座る、眠るを気まぐれに繰り返す。なでると喜ぶ
(() => {
  const cat = document.querySelector('.cat');
  const floor = cat.parentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const WALK = [0, 1, 2, 3];
  const SIT = [4, 5];
  const BLINK = 6;
  const SLEEP = [7, 8];
  const WIDTH = 80;
  const SPEED = 30; // px/秒

  let state = 'walk';
  let until = 0;
  let x = 0;
  let target = 0;
  let last = 0;
  let raf = 0;

  const room = () => Math.max(floor.clientWidth - WIDTH, 0);
  const rand = (min, max) => min + Math.random() * (max - min);
  const show = (frame) => cat.style.setProperty('--frame', frame);
  const place = () => { cat.style.transform = `translateX(${Math.round(x / 2) * 2}px)`; };

  const walk = () => {
    state = 'walk';
    // 近すぎる行き先は選ばない
    do { target = rand(0, room()); } while (room() > 120 && Math.abs(target - x) < 60);
    cat.style.setProperty('--face', target < x ? -1 : 1);
  };
  const rest = (name, now, ms) => { state = name; until = now + ms; };

  const tick = (now) => {
    const dt = Math.min(now - last, 100) / 1000;
    last = now;
    if (state === 'walk') {
      const step = SPEED * dt;
      target = Math.min(target, room());
      if (Math.abs(target - x) <= step) {
        x = target;
        if (Math.random() < 0.25) rest('sleep', now, rand(7000, 12000));
        else rest('sit', now, rand(2500, 6000));
      } else {
        x += Math.sign(target - x) * step;
        show(WALK[Math.floor(now / 150) % 4]);
      }
      place();
    } else {
      if (state === 'sit') show(now % 2800 < 160 ? BLINK : SIT[Math.floor(now / 600) % 2]);
      if (state === 'sleep') show(SLEEP[Math.floor(now / 900) % 2]);
      if (state === 'happy') show(BLINK);
      if (now > until) walk();
    }
    raf = requestAnimationFrame(tick);
  };

  const heart = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'heart');
    svg.setAttribute('viewBox', '0 0 7 6');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.innerHTML = '<path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/>';
    cat.append(svg);
    setTimeout(() => svg.remove(), 1000);
  };

  // マウスでなでる。動かしているあいだ喜び、離れるとまた歩き出す。眠っていたら起こさない
  let lastHeart = 0;
  let stroked = 0;
  cat.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    stroked += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (stroked > 40 && now - lastHeart > 700) {
      heart();
      lastHeart = now;
      stroked = 0;
    }
    if (still.matches) return;
    if (state === 'sleep') until = Math.max(until, now + 2000);
    else rest('happy', now, 1200);
  });
  cat.addEventListener('pointerleave', () => { stroked = 0; });

  // タップやキー操作。眠っていたら起きる
  cat.addEventListener('click', () => {
    heart();
    if (still.matches) return;
    if (state === 'sleep') rest('sit', performance.now(), 2500);
    else rest('happy', performance.now(), 1600);
  });

  cat.hidden = false;
  if (still.matches) {
    show(SIT[0]);
    return;
  }
  walk();
  // 画面の外では止める
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }).observe(floor);
})();
