/* =========================================================
   GAME MISSION OPTIMIZATION — MAIN APPLICATION CONTROLLER
   Handles hash navigation, homepage widgets, source viewer,
   animation/reduced-motion toggle, and keyboard shortcuts.
   ========================================================= */

(function () {
  const PAGES = ['home', 'source', 'dp', 'greedy', 'comparison', 'about'];
  let activePage = 'home';

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function navigate(page) {
    const target = PAGES.includes(page) ? page : 'home';
    const previousPage = activePage;
    const changedPage = target !== previousPage;
    activePage = target;

    // Reset headings of the section we are leaving so they replay on revisit
    if (changedPage && window._headingReveal) {
      window._headingReveal.resetSection(previousPage);
    }

    // Pause visualizer timers when switching away
    if (target !== 'dp' && window.GMO_DP_VIZ) window.GMO_DP_VIZ.stopPlayback();
    if (target !== 'greedy' && window.GMO_GREEDY_VIZ) window.GMO_GREEDY_VIZ.stopPlayback();

    document.querySelectorAll('.page-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `page-${target}`);
    });

    document.querySelectorAll('.nav-link').forEach((link) => {
      const isCurrent = link.dataset.page === target;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    // Close mobile drawer if open
    const navList = document.getElementById('nav-links');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (navList) navList.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');

    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
    window.scrollTo({ top: 0, behavior: document.body.classList.contains('reduce-motion') ? 'auto' : 'smooth' });

    // Arm headings in the newly entered section so they reveal from letter 1
    if (changedPage && window._headingReveal) {
      window._headingReveal.activateSection(target);
    }
  }

  function initBrandAndWallpaper() {
    const logo = document.getElementById('brand-logo-icon');
    if (logo && window.buildPixelSprite) {
      logo.innerHTML = window.buildPixelSprite('cyanCrab', 24);
    }
    if (window.renderCreatureWallpaper) {
      window.renderCreatureWallpaper();
    }
  }

  function initAnimationToggle() {
    const btn = document.getElementById('anim-toggle-btn');
    const label = document.getElementById('anim-toggle-label');
    if (!btn) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      document.body.classList.add('reduce-motion');
      btn.classList.add('paused');
      label.textContent = 'ANIM: REDUCED';
      btn.setAttribute('aria-pressed', 'true');
    }

    btn.addEventListener('click', () => {
      const paused = document.body.classList.toggle('reduce-motion');
      btn.classList.toggle('paused', paused);
      btn.setAttribute('aria-pressed', String(paused));
      label.textContent = paused ? 'ANIM: PAUSED' : 'ANIM: ACTIVE';
    });
  }

  function initHeroTree() {
    const svgBox = document.getElementById('hero-tree-svg');
    const footerBox = document.getElementById('hero-tree-footer');
    const subBox = document.getElementById('hero-tree-sub');
    const tabBtns = document.querySelectorAll('[data-hero-tree]');
    if (!svgBox) return;

    function render(presetKey) {
      const preset = window.GMO_ALGO.PRESETS[presetKey] || window.GMO_ALGO.PRESETS.main;
      const { root, children } = window.GMO_ALGO.validateTree(preset.missions, preset.budget);
      const height = window.GMO_ALGO.computeTreeHeight(root, children);

      svgBox.innerHTML = window.GMO_TREE.renderMissionTreeSVG(preset.missions, {
        budget: preset.budget,
        animatedEdges: !document.body.classList.contains('reduce-motion'),
      });

      const levels = Array.from({ length: height }, (_, i) => (i === 0 ? '[Root]' : `[Level ${i}]`)).join(' – ');
      subBox.textContent = `${levels} · Example Data`;
      footerBox.innerHTML = `
        <span>Total Nodes: <strong>${preset.missions.length}</strong></span>
        <span>Tree Height: <strong>${height}</strong></span>
        <span><span class="er-icon">⚡</span> Energy Capacity: <strong>${preset.budget}</strong></span>
      `;
      tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.heroTree === presetKey));
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => render(btn.dataset.heroTree));
    });
    render('main');
  }

  function initHomePreviewStrip() {
    const container = document.getElementById('home-preview-strip');
    if (!container) return;

    // Show real measured Python output summary from comparison.py
    const row120 = window.VERIFIED_PYTHON_BENCHMARK.bySize.find((r) => r.label === '120');
    const trap = window.GMO_ALGO.runBothTimed(
      window.GMO_ALGO.PRESETS.trap.missions,
      window.GMO_ALGO.PRESETS.trap.budget
    );
    const maxTrap = Math.max(trap.dp.total_reward, trap.greedy.total_reward, 1);

    container.innerHTML = `
      <div class="stat-card">
        <div class="stat-card-label">Greedy Trap · <span class="er-icon">⚡</span> Budget 7 (Example)</div>
        <div class="bar-row">
          <span style="color:var(--cyan);">DP</span>
          <div class="bar-track"><div class="bar-fill dp" style="width:${(100 * trap.dp.total_reward) / maxTrap}%;"></div></div>
          <span style="text-align:right;color:var(--cyan);font-weight:700;">🏆 ${trap.dp.total_reward}</span>
        </div>
        <div class="bar-row">
          <span style="color:var(--pink);">Greedy</span>
          <div class="bar-track"><div class="bar-fill greedy" style="width:${Math.max(4, (100 * trap.greedy.total_reward) / maxTrap)}%;"></div></div>
          <span style="text-align:right;color:var(--pink);font-weight:700;">🏆 ${trap.greedy.total_reward}</span>
        </div>
        <div class="stat-note">DP picks [${trap.dp.selected_missions.join(', ')}] vs Greedy [${trap.greedy.selected_missions.join(', ')}].</div>
      </div>

      <div class="stat-card">
        <div class="stat-card-label">Python Benchmark · n = 120 (30 Trials)</div>
        <div class="bar-row">
          <span style="color:var(--cyan);">DP</span>
          <div class="bar-track"><div class="bar-fill dp" style="width:100%;"></div></div>
          <span style="text-align:right;color:var(--cyan);font-weight:700;">🏆 ${row120.dpReward.toFixed(1)}</span>
        </div>
        <div class="bar-row">
          <span style="color:var(--pink);">Greedy</span>
          <div class="bar-track"><div class="bar-fill greedy" style="width:${row120.greedyPercentOfDp}%;"></div></div>
          <span style="text-align:right;color:var(--pink);font-weight:700;">🏆 ${row120.greedyReward.toFixed(1)}</span>
        </div>
        <div class="stat-note">Greedy averaged ${row120.greedyPercentOfDp.toFixed(1)}% of DP 🏆 reward (⚡ budget = 50).</div>
      </div>

      <div class="stat-card">
        <div class="stat-card-label">Avg Runtime · n = 120 (Python)</div>
        <div class="bar-row">
          <span style="color:var(--cyan);">DP</span>
          <div class="bar-track"><div class="bar-fill dp" style="width:100%;"></div></div>
          <span style="text-align:right;color:var(--cyan);font-weight:700;">${row120.dpMs.toFixed(2)} ms</span>
        </div>
        <div class="bar-row">
          <span style="color:var(--pink);">Greedy</span>
          <div class="bar-track"><div class="bar-fill greedy" style="width:${(100 * row120.greedyMs) / row120.dpMs}%;"></div></div>
          <span style="text-align:right;color:var(--pink);font-weight:700;">${row120.greedyMs.toFixed(3)} ms</span>
        </div>
        <div class="stat-note">Exact optimality match rate at n=120: ${row120.optimalPercent.toFixed(1)}%.</div>
      </div>
    `;
  }

  function initSourceCodeViewer() {
    const tabsBox = document.getElementById('code-tabs');
    const metaBox = document.getElementById('code-file-meta');
    const descBox = document.getElementById('code-file-desc');
    const scrollBox = document.getElementById('code-scroll');
    const copyBtn = document.getElementById('code-copy-btn');
    const downloadBtn = document.getElementById('code-download-btn');
    if (!tabsBox || !window.PROJECT_SOURCE_FILES) return;

    const files = window.PROJECT_SOURCE_FILES;
    let currentKey = 'dynamic.py';

    function selectFile(key) {
      currentKey = key;
      const f = files[key];
      const lineCount = f.content.replace(/\n$/, '').split('\n').length;

      tabsBox.querySelectorAll('.code-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.file === key);
      });

      metaBox.innerHTML = `<strong style="color:${f.color};">${f.name}</strong> <span class="badge">${f.badge}</span> <span style="color:var(--text-muted);">${lineCount} lines</span>`;
      descBox.textContent = f.description;
      scrollBox.innerHTML = window.renderHighlightedPython(f.content);
      scrollBox.scrollTop = 0;
    }

    tabsBox.innerHTML = Object.keys(files).map((key) => {
      const f = files[key];
      return `<button type="button" class="code-tab" data-file="${key}"><span class="dot" style="background:${f.color};"></span>${f.name}</button>`;
    }).join('');

    tabsBox.querySelectorAll('.code-tab').forEach((btn) => {
      btn.addEventListener('click', () => selectFile(btn.dataset.file));
    });

    copyBtn.addEventListener('click', async () => {
      const text = files[currentKey].content;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied ${currentKey} to clipboard!`);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast(`Copied ${currentKey} to clipboard!`);
      }
    });

    downloadBtn.addEventListener('click', () => {
      const blob = new Blob([files[currentKey].content], { type: 'text/x-python;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = currentKey;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloading ${currentKey}`);
    });

    selectFile('dynamic.py');
  }

  function initNavigation() {
    document.querySelectorAll('[data-page]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(el.dataset.page);
      });
    });

    const menuBtn = document.getElementById('mobile-menu-btn');
    const navList = document.getElementById('nav-links');
    if (menuBtn && navList) {
      menuBtn.addEventListener('click', () => {
        const open = navList.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
    }

    window.addEventListener('hashchange', () => {
      const h = window.location.hash.replace('#', '');
      navigate(h || 'home');
    });

    // Keyboard shortcuts on visualizer pages
    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (activePage === 'dp') {
        if (e.key === 'ArrowRight') document.getElementById('dp-next')?.click();
        else if (e.key === 'ArrowLeft') document.getElementById('dp-prev')?.click();
        else if (e.key === ' ') { e.preventDefault(); document.getElementById('dp-play')?.click(); }
      } else if (activePage === 'greedy') {
        if (e.key === 'ArrowRight') document.getElementById('gr-next')?.click();
        else if (e.key === 'ArrowLeft') document.getElementById('gr-prev')?.click();
        else if (e.key === ' ') { e.preventDefault(); document.getElementById('gr-play')?.click(); }
      }
    });
  }

  function initScrollReveal() {
    // Letter-by-letter pixel reveal for major page titles & section headings only
    // (excludes #hero-heading which has its own special opening animation)
    const headings = document.querySelectorAll('h1.page-title, .section-head > h2');
    if (!headings.length) return;

    const reduced = document.body.classList.contains('reduce-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (reduced || !('IntersectionObserver' in window)) {
      return;
    }

    function pickGlowClass(el) {
      const id = el.id || '';
      if (id === 'dp-heading' || id === 'dp-complexity-heading') return 'glow-purple';
      if (id === 'greedy-heading' || id === 'gr-complexity-heading') return 'glow-yellow';
      if (id === 'cmp-heading') return 'glow-pink';
      if (id === 'source-heading' || id === 'about-heading') return 'glow-cyan';
      return 'glow-cyan';
    }

    function prepareHeading(el) {
      if (el.dataset.pixelPrepared) return;
      el.dataset.pixelPrepared = '1';

      const originalText = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!originalText) return;

      el.setAttribute('aria-label', originalText);
      el.classList.add('pixel-reveal-heading', pickGlowClass(el));
      el.textContent = '';

      const chars = [];
      const tokens = originalText.split(' ');
      tokens.forEach((word, wIdx) => {
        const wordSpan = document.createElement('span');
        wordSpan.className = 'reveal-word';
        wordSpan.setAttribute('aria-hidden', 'true');
        for (const ch of word) {
          const chSpan = document.createElement('span');
          chSpan.className = 'title-char';
          chSpan.textContent = ch;
          wordSpan.appendChild(chSpan);
          chars.push(chSpan);
        }
        el.appendChild(wordSpan);
        if (wIdx < tokens.length - 1) {
          el.appendChild(document.createTextNode(' '));
        }
      });

      el._pixelChars = chars;
    }

    function cancelHeadingTimers(el) {
      if (el._pixelTimers && el._pixelTimers.length) {
        el._pixelTimers.forEach((id) => clearTimeout(id));
      }
      el._pixelTimers = [];
    }

    function resetHeading(el) {
      cancelHeadingTimers(el);
      delete el.dataset.pixelRevealed;
      el.classList.remove('revealed-done');
      const chars = el._pixelChars || [];
      chars.forEach((sp) => sp.classList.remove('revealed'));
    }

    function triggerHeadingReveal(el) {
      if (el.dataset.pixelRevealed) return;
      el.dataset.pixelRevealed = '1';
      cancelHeadingTimers(el);

      const chars = el._pixelChars || [];
      if (!chars.length) return;

      if (document.body.classList.contains('reduce-motion')) {
        chars.forEach((sp) => sp.classList.add('revealed'));
        el.classList.add('revealed-done');
        return;
      }

      // Smooth delay per character, capped around ~1.1s total for long headings
      const stepMs = Math.max(18, Math.min(48, Math.floor(1100 / chars.length)));
      chars.forEach((sp, idx) => {
        const tid = setTimeout(() => {
          sp.classList.add('revealed');
        }, idx * stepMs);
        el._pixelTimers.push(tid);
      });

      const doneTid = setTimeout(() => {
        el.classList.add('revealed-done');
      }, chars.length * stepMs + 140);
      el._pixelTimers.push(doneTid);
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          triggerHeadingReveal(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -20px 0px' });

    function getSectionHeadings(page) {
      const sec = document.getElementById(`page-${page}`);
      if (!sec) return [];
      return Array.from(sec.querySelectorAll('h1.page-title, .section-head > h2'));
    }

    headings.forEach((el) => {
      prepareHeading(el);
      el._pixelTimers = [];
    });

    function resetSection(page) {
      getSectionHeadings(page).forEach((el) => {
        observer.unobserve(el);
        resetHeading(el);
      });
      if (page === 'home') {
        resetHeroTitle();
      }
    }

    function activateSection(page) {
      const list = getSectionHeadings(page);
      list.forEach((el) => {
        observer.unobserve(el);
        resetHeading(el);
        void el.offsetWidth; // ensure clean style flush before re-observing
      });

      const observeAll = () => {
        list.forEach((el) => observer.observe(el));
      };

      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(observeAll);
      } else {
        observeAll();
      }

      if (page === 'home') {
        playHeroTitle();
      }
    }

    window._headingReveal = { resetSection, activateSection };

    // Arm initial active section (if starting on home, playHeroTitle runs below)
    listInitial();

    function listInitial() {
      const list = getSectionHeadings(activePage);
      list.forEach((el) => observer.observe(el));
    }
  }

  let heroPrepared = false;
  let heroChars = [];
  let heroTimers = [];

  function cancelHeroTimers() {
    if (heroTimers.length) {
      heroTimers.forEach((id) => clearTimeout(id));
      heroTimers = [];
    }
  }

  function prepareHeroTitle() {
    if (heroPrepared) return;
    heroPrepared = true;

    const lineEls = document.querySelectorAll('[data-reveal-line]');
    if (!lineEls.length) return;

    heroChars = [];
    lineEls.forEach((lineEl) => {
      const text = lineEl.dataset.revealLine || lineEl.textContent || '';
      lineEl.innerHTML = '';
      for (const ch of text) {
        const span = document.createElement('span');
        span.className = ch === ' ' ? 'title-char space' : 'title-char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        lineEl.appendChild(span);
        heroChars.push(span);
      }
    });
  }

  function resetHeroTitle() {
    cancelHeroTimers();
    const cursor = document.getElementById('hero-cursor');
    const bar = document.getElementById('hero-title-bar');
    const seqItems = document.querySelectorAll('.hero-seq');

    heroChars.forEach((span) => span.classList.remove('revealed'));
    if (bar) bar.classList.remove('show');
    if (cursor) cursor.classList.remove('done');
    seqItems.forEach((el) => el.classList.remove('show'));
  }

  function playHeroTitle() {
    prepareHeroTitle();
    resetHeroTitle();

    const cursor = document.getElementById('hero-cursor');
    const bar = document.getElementById('hero-title-bar');
    const seqItems = document.querySelectorAll('.hero-seq');
    if (!heroChars.length) return;

    const reduced = document.body.classList.contains('reduce-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (reduced) {
      heroChars.forEach((span) => span.classList.add('revealed'));
      seqItems.forEach((el) => el.classList.add('show'));
      if (bar) bar.classList.add('show');
      if (cursor) cursor.classList.add('done');
      return;
    }

    const stepMs = 52;
    heroChars.forEach((span, idx) => {
      heroTimers.push(setTimeout(() => {
        span.classList.add('revealed');
      }, 120 + idx * stepMs));
    });

    const titleDoneMs = 120 + heroChars.length * stepMs + 120;

    heroTimers.push(setTimeout(() => {
      if (bar) bar.classList.add('show');
    }, titleDoneMs));

    seqItems.forEach((el, idx) => {
      heroTimers.push(setTimeout(() => {
        el.classList.add('show');
      }, titleDoneMs + 90 + idx * 100));
    });

    heroTimers.push(setTimeout(() => {
      if (cursor) cursor.classList.add('done');
    }, titleDoneMs + 900));
  }

  document.addEventListener('DOMContentLoaded', () => {
    initBrandAndWallpaper();
    initAnimationToggle();
    initNavigation();
    initHeroTree();
    initHomePreviewStrip();
    initSourceCodeViewer();

    if (window.initDPVisualizer) window.initDPVisualizer();
    if (window.initGreedyVisualizer) window.initGreedyVisualizer();
    if (window.initComparisonPage) window.initComparisonPage();

    initScrollReveal();

    const initialHash = window.location.hash.replace('#', '');
    const startPage = PAGES.includes(initialHash) ? initialHash : 'home';
    navigate(startPage);

    // Play the homepage hero title reveal when starting directly on Home
    if (startPage === 'home') {
      playHeroTitle();
    }
  });
})();
