// 床の上を歩くネヴァマスカレード。歩く、こちらを見る、座る、毛づくろい、眠る、伸びをするを
// 気まぐれに繰り返す。なでると喜ぶ
(() => {
  const cat = document.querySelector('.cat');
  const floor = cat.parentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // cat.png のコマ番号
  const WALK = [0, 1, 2, 3, 4, 5, 6, 7];
  const LOOK = [8, 9];
  const LOOK_BLINK = 10;
  const SIT = [11, 12, 13, 12];
  const BLINK = 14;
  const GROOM = [15, 16, 15, 17];
  const STRETCH = [18, 19, 20];
  const SLEEP = [21, 22];
  const WIDTH = 80;
  const SPEED = 30; // px/秒

  let state = 'walk';
  let since = 0;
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
  const rest = (name, now, ms) => { state = name; since = now; until = now + ms; };

  // 立ち止まったときに何をするか
  const pause = (now) => {
    const dice = Math.random();
    if (dice < 0.35) rest('look', now, rand(1400, 2600));
    else if (dice < 0.7) rest('sit', now, rand(2500, 6000));
    else if (dice < 0.85) rest('groom', now, rand(3000, 5000));
    else rest('sleep', now, rand(7000, 12000));
  };

  // いまの動きが終わったら次へ
  const next = (now) => {
    if (state === 'sleep') rest('stretch', now, 2400);
    else if (state === 'sit' && Math.random() < 0.4) rest('groom', now, rand(3000, 5000));
    else walk();
  };

  const pose = (now) => {
    const t = now - since;
    const loop = (frames, ms) => frames[Math.floor(t / ms) % frames.length];
    switch (state) {
      case 'look': return t % 1500 > 1340 ? LOOK_BLINK : loop(LOOK, 500);
      case 'sit': return t % 2800 > 2640 ? BLINK : loop(SIT, 350);
      case 'groom': return loop(GROOM, 220);
      // ぐーっと伸びて、おしりをふって、戻る
      case 'stretch':
        if (t < 250 || t > 2150) return STRETCH[0];
        return t < 1200 ? STRETCH[1] : loop([STRETCH[1], STRETCH[2]], 140);
      case 'sleep': return loop(SLEEP, 900);
      default: return BLINK; // happy
    }
  };

  const tick = (now) => {
    const dt = Math.min(now - last, 100) / 1000;
    last = now;
    x = Math.min(x, room());
    if (state === 'walk') {
      const step = SPEED * dt;
      target = Math.min(target, room());
      if (Math.abs(target - x) <= step) {
        x = target;
        pause(now);
      } else {
        x += Math.sign(target - x) * step;
        // 足が滑って見えないよう、進む速さに合わせた間隔
        show(WALK[Math.floor(now / 100) % WALK.length]);
      }
    } else if (now > until) {
      next(now);
    }
    if (state !== 'walk') show(pose(now));
    place();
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
    else if (state === 'happy') until = now + 1200;
    else rest('happy', now, 1200);
  });
  cat.addEventListener('pointerleave', () => { stroked = 0; });

  // タップやキー操作。眠っていたら起きる
  cat.addEventListener('click', () => {
    heart();
    if (still.matches) return;
    if (state === 'sleep') rest('stretch', performance.now(), 2400);
    else rest('happy', performance.now(), 1600);
  });

  cat.hidden = false;
  // 始まる位置と動きは毎回変わる
  x = rand(0, room());
  place();
  if (Math.random() < 0.5) cat.style.setProperty('--face', -1);
  if (still.matches) {
    show(SIT[0]);
    return;
  }
  if (Math.random() < 0.6) walk();
  else pause(performance.now());
  // 画面の外では止める
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }).observe(floor);
})();
