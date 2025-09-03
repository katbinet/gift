(() => {
  const card = document.querySelector('.card');
  const balloonsLayer = document.getElementById('balloons');
  const confettiLayer = document.getElementById('confetti');
  const message = document.getElementById('message');
  const musicBtn = document.getElementById('musicBtn');
  const audio = document.getElementById('bgm');
  const photo = document.getElementById('photo');
  const photoPlaceholder = document.getElementById('photoPlaceholder');
  const themeBtn = document.getElementById('themeBtn');
  const printBtn = document.getElementById('printBtn');
  const sfxOpen = document.getElementById('sfxOpen');
  const scratchCanvas = document.getElementById('scratchCanvas');
  const resetBtn = document.getElementById('resetBtn');
  const scratchHint = document.querySelector('.scratch-hint');

  let revealed = false;
  let musicReady = true;
  const themes = ['cotton', 'ocean', 'sunny'];

  function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

  function releaseBalloons(count = 14) {
    const emojis = ['🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈','🎈'];
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      b.className = 'balloon';
      b.textContent = emojis[i % emojis.length];
      b.style.left = `${rand(0, 92)}%`;
      b.style.bottom = `${rand(0, 10)}%`;
      b.style.setProperty('--dur', `${rand(5, 9)}s`);
      b.style.animationDelay = `${i * 100}ms`;
      balloonsLayer.appendChild(b);
      setTimeout(() => b.remove(), 10000);
    }
  }

  function burstConfetti(pieces = 120) {
    const colors = ['#7b6cff', '#ff7ac6', '#5ce1e6', '#b2ff59', '#ffe066', '#ffb86b'];
    const width = confettiLayer.clientWidth || window.innerWidth;
    // Avoid too many nodes: keep at most ~300 on screen
    const maxNodes = 300;
    const excess = (confettiLayer.childElementCount + pieces) - maxNodes;
    if (excess > 0) {
      for (let i = 0; i < excess; i++) {
        const first = confettiLayer.firstElementChild;
        if (first) first.remove();
      }
    }
    for (let i = 0; i < pieces; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.left = `${rand(0, width)}px`;
      el.style.top = `-10px`;
      el.style.background = colors[rand(0, colors.length - 1)];
      el.style.setProperty('--fall', `${rand(1800, 3200)}ms`);
      el.style.setProperty('--spin', `${rand(700, 1200)}ms`);
      el.style.setProperty('--sx', `${rand(-80, 80)}px`);
      confettiLayer.appendChild(el);
      setTimeout(() => el.remove(), 3600);
    }
  }

  // SCRATCH CARD LOGIC
  if (scratchCanvas) {
    const ctx = scratchCanvas.getContext('2d');
    let isDrawing = false;
    let lastX = 0, lastY = 0;
    let dpr = Math.max(1, window.devicePixelRatio || 1);

    function sizeCanvas() {
      const rect = scratchCanvas.getBoundingClientRect();
      scratchCanvas.width = Math.floor(rect.width * dpr);
      scratchCanvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      drawCover();
    }

    function drawCover() {
      const rect = scratchCanvas.getBoundingClientRect();
      ctx.globalCompositeOperation = 'source-over';
      // Foil-like gradient
      const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      grad.addColorStop(0, '#cfd3d6');
      grad.addColorStop(0.5, '#b7bec4');
      grad.addColorStop(1, '#d7dde1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, rect.height);
      // Diagonal shine lines
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = -rect.height; i < rect.width; i += 18) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + rect.height, rect.height);
        ctx.stroke();
      }
      // Instruction text
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.font = 'bold 18px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Scratch to reveal ✨', rect.width / 2, 34);

      scratchCanvas.style.opacity = '1';
      scratchCanvas.style.pointerEvents = 'auto';
      revealed = false;
      if (scratchHint) scratchHint.style.opacity = '1';
    }

    function scratchAt(x, y) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      lastX = x; lastY = y;
    }

    function clearedPercent(sampleStep = 8) {
      const w = scratchCanvas.width;
      const h = scratchCanvas.height;
      const step = Math.max(1, Math.floor(sampleStep * dpr));
      const img = ctx.getImageData(0, 0, w, h).data;
      let cleared = 0; let total = 0;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const idx = (y * w + x) * 4 + 3; // alpha channel
          const a = img[idx];
          if (a < 64) cleared++;
          total++;
        }
      }
      return cleared / total;
    }

    function revealAll() {
      if (revealed) return;
      revealed = true;
      scratchCanvas.style.transition = 'opacity 600ms ease';
      scratchCanvas.style.opacity = '0';
      scratchCanvas.style.pointerEvents = 'none';
      if (scratchHint) scratchHint.style.opacity = '0';
      // Celebrations
      releaseBalloons(12);
      burstConfetti(180);
      if (musicBtn && musicBtn.getAttribute('aria-pressed') === 'true') {
        audio.play().catch(() => {});
      }
      if (sfxOpen && sfxOpen.src) {
        sfxOpen.currentTime = 0; sfxOpen.play().catch(() => {});
      }
      // Focus message for a11y
      setTimeout(() => message && message.focus(), 50);
    }

    function pointerPos(ev) {
      const rect = scratchCanvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      return { x, y };
    }

    scratchCanvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      scratchCanvas.setPointerCapture(e.pointerId);
      const { x, y } = pointerPos(e);
      lastX = x; lastY = y;
      isDrawing = true;
      scratchAt(x, y);
    });
    scratchCanvas.addEventListener('pointermove', (e) => {
      if (!isDrawing) return;
      const { x, y } = pointerPos(e);
      scratchAt(x, y);
    });
    function endScratch() {
      if (!isDrawing) return;
      isDrawing = false;
      // Check cleared percent
      try {
        const p = clearedPercent(6);
        if (p > 0.45) revealAll();
      } catch {}
    }
    scratchCanvas.addEventListener('pointerup', endScratch);
    scratchCanvas.addEventListener('pointercancel', endScratch);
    scratchCanvas.addEventListener('pointerleave', endScratch);

    window.addEventListener('resize', () => {
      // Reset on resize to ensure crisp cover
      sizeCanvas();
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        scratchCanvas.style.transition = '';
        sizeCanvas();
      });
    }

    // init
    sizeCanvas();
  }

  // Music toggle
  function toggleMusic() {
    if (!musicReady) return;
    const on = musicBtn.getAttribute('aria-pressed') === 'true';
    if (on) {
      audio.pause();
      musicBtn.setAttribute('aria-pressed', 'false');
      musicBtn.textContent = '🔈 Music';
    } else {
      audio.play().then(() => {
        musicBtn.setAttribute('aria-pressed', 'true');
        musicBtn.textContent = '🔊 Music On';
      }).catch(() => {
        // Likely missing file or blocked. Disable gracefully.
        musicReady = false;
        musicBtn.disabled = true;
        musicBtn.textContent = '🎵 Add assets/music.mp3';
      });
    }
  }
  if (musicBtn && audio) {
    musicBtn.addEventListener('click', toggleMusic);
  }

  // Photo handling: show image when it loads; fallback to placeholder on error
  if (photo) {
    photo.addEventListener('load', () => {
      if (photo.naturalWidth > 0) {
        photo.style.display = 'block';
        if (photoPlaceholder) photoPlaceholder.style.display = 'none';
      }
    });
    photo.addEventListener('error', () => {
      if (photoPlaceholder) photoPlaceholder.style.display = 'grid';
      photo.style.display = 'none';
    });
  }

  // Theme cycling
  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === 'ocean') root.setAttribute('data-theme', 'ocean');
    else if (theme === 'sunny') root.setAttribute('data-theme', 'sunny');
    else root.removeAttribute('data-theme'); // default cotton
  }
  const savedTheme = localStorage.getItem('gift_theme') || 'cotton';
  applyTheme(savedTheme);

  function nextTheme(current) {
    const idx = themes.indexOf(current);
    return themes[(idx + 1) % themes.length];
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = localStorage.getItem('gift_theme') || 'cotton';
      const t = nextTheme(current);
      localStorage.setItem('gift_theme', t);
      applyTheme(t);
      // subtle confetti ping
      burstConfetti(40);
    });
  }

  // Print/save button
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  // No open button; focus handled on reveal
})();
