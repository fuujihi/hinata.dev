// 趣味の仕掛け。キューブ: 写真が3x3に崩れて、自分で揃う。手品: 写真がひまわりに変わる
(() => {
  const photo = document.querySelector('.photo');
  const img = photo.querySelector('img');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const N = 3;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const mod = (n) => ((n % N) + N) % N;
  let busy = false;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 216;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const cell = canvas.width / N;
  let tiles = [];

  // move = { row: 行を回すか, line: 何本目か, dir: 1 か -1 }
  const draw = (move, progress = 0) => {
    const src = img.naturalWidth / N;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    tiles.forEach((tile, i) => {
      const x = i % N;
      const y = Math.floor(i / N);
      const active = move && (move.row ? y : x) === move.line;
      const shift = active ? move.dir * progress : 0;
      const put = (px, py) => ctx.drawImage(
        img, (tile % N) * src, Math.floor(tile / N) * src, src, src,
        px * cell + 1, py * cell + 1, cell - 2, cell - 2);
      const dx = active && move.row ? shift : 0;
      const dy = active && !move.row ? shift : 0;
      put(x + dx, y + dy);
      // はみ出した分は反対側から出てくる
      if (dx) put(x + dx - move.dir * N, y);
      if (dy) put(x, y + dy - move.dir * N);
    });
  };

  const turn = async (move, ms) => {
    if (!still.matches) {
      await new Promise((done) => {
        const start = performance.now();
        const step = (now) => {
          const p = Math.min(Math.max((now - start) / ms, 0), 1);
          draw(move, 1 - (1 - p) ** 3);
          if (p < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      });
    }
    tiles = tiles.map((_, i) => {
      const x = i % N;
      const y = Math.floor(i / N);
      if ((move.row ? y : x) !== move.line) return tiles[i];
      return move.row ? tiles[y * N + mod(x - move.dir)] : tiles[mod(y - move.dir) * N + x];
    });
    draw();
  };

  const reveal = () => photo.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });

  const setFlower = (on) => {
    photo.classList.toggle('is-flower', on);
    photo.setAttribute('aria-label', on ? 'ひまわりを写真に戻す' : '写真をシャッフルする');
  };

  const cube = async () => {
    if (busy || !img.naturalWidth) return;
    busy = true;
    if (photo.classList.contains('is-flower')) {
      setFlower(false);
      await wait(still.matches ? 0 : 700);
    }
    tiles = Array.from({ length: N * N }, (_, i) => i);
    draw();
    img.after(canvas);
    img.style.visibility = 'hidden';
    const moves = Array.from({ length: 7 }, (_, i) => ({
      row: i % 2 === 0,
      line: Math.floor(Math.random() * N),
      dir: Math.random() < 0.5 ? 1 : -1,
    }));
    for (const m of moves) await turn(m, 130);
    await wait(still.matches ? 900 : 450);
    for (const m of moves.reverse()) await turn({ ...m, dir: -m.dir }, 230);
    img.style.visibility = '';
    canvas.remove();
    busy = false;
  };

  const magic = () => {
    if (!busy) setFlower(!photo.classList.contains('is-flower'));
  };

  photo.addEventListener('click', () => (photo.classList.contains('is-flower') ? magic() : cube()));
  document.querySelector('[data-toy="cube"]').addEventListener('click', () => { reveal(); cube(); });
  document.querySelector('[data-toy="magic"]').addEventListener('click', () => { reveal(); magic(); });
})();
