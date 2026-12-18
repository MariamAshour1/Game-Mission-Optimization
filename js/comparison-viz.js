/* =========================================================
   COMPARISON PAGE — SIDE-BY-SIDE & REAL BENCHMARK CHARTS
   Supports both Verified Python Benchmark output (comparison.py)
   and live interactive JS benchmark execution.
   ========================================================= */

(function () {
  function svgGroupedBarChart(rows, options) {
    const w = 520;
    const h = 235;
    const padL = 52;
    const padR = 18;
    const padT = 30;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const maxVal = Math.max(
      ...rows.flatMap((r) => [r[options.aKey], r[options.bKey]]),
      0.001
    ) * 1.16;

    const ticks = 4;
    const gridLines = [];
    for (let i = 0; i <= ticks; i++) {
      const y = padT + (plotH * i) / ticks;
      const val = maxVal * (1 - i / ticks);
      gridLines.push(
        `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(85,199,242,0.12)" stroke-dasharray="3 4"/>` +
        `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#7F98B0" font-family="'JetBrains Mono', monospace" font-size="10">${options.formatY(val)}</text>`
      );
    }

    const groupW = plotW / rows.length;
    const barW = Math.min(28, Math.max(12, groupW * 0.28));
    const bars = [];

    rows.forEach((r, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const hA = Math.max(2, (r[options.aKey] / maxVal) * plotH);
      const hB = Math.max(2, (r[options.bKey] / maxVal) * plotH);
      const yA = padT + plotH - hA;
      const yB = padT + plotH - hB;

      bars.push(
        `<rect x="${cx - barW - 3}" y="${yA}" width="${barW}" height="${hA}" rx="4" fill="url(#grad-dp-${options.id})"/>` +
        `<text x="${cx - barW / 2 - 3}" y="${yA - 5}" text-anchor="middle" fill="#55C7F2" font-family="'JetBrains Mono', monospace" font-size="9">${options.formatVal(r[options.aKey])}</text>` +
        `<rect x="${cx + 3}" y="${yB}" width="${barW}" height="${hB}" rx="4" fill="url(#grad-gr-${options.id})"/>` +
        `<text x="${cx + barW / 2 + 3}" y="${yB - 5}" text-anchor="middle" fill="#FFD447" font-family="'JetBrains Mono', monospace" font-size="9">${options.formatVal(r[options.bKey])}</text>` +
        `<text x="${cx}" y="${h - 18}" text-anchor="middle" fill="#B7C9DA" font-family="'JetBrains Mono', monospace" font-size="10">${options.xPrefix || ''}${r.label}</text>`
      );
    });

    const legend = `
      <g transform="translate(${padL}, 10)">
        <rect x="0" y="0" width="11" height="11" rx="2" fill="#8B78E6"/>
        <text x="16" y="9" fill="#B7C9DA" font-family="'JetBrains Mono', monospace" font-size="10">${options.aLabel}</text>
        <rect x="115" y="0" width="11" height="11" rx="2" fill="#F58B9B"/>
        <text x="131" y="9" fill="#B7C9DA" font-family="'JetBrains Mono', monospace" font-size="10">${options.bLabel}</text>
      </g>
    `;

    return `
      <svg viewBox="0 0 ${w} ${h}" class="chart-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${options.ariaLabel}">
        <defs>
          <linearGradient id="grad-dp-${options.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#55C7F2"/><stop offset="100%" stop-color="#8B78E6"/>
          </linearGradient>
          <linearGradient id="grad-gr-${options.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFD447"/><stop offset="100%" stop-color="#F58B9B"/>
          </linearGradient>
        </defs>
        ${legend}
        ${gridLines.join('')}
        ${bars.join('')}
        <text x="${w / 2}" y="${h - 3}" text-anchor="middle" fill="#7F98B0" font-family="'JetBrains Mono', monospace" font-size="9.5">${options.xAxisLabel}</text>
      </svg>
    `;
  }

  function svgPercentLineChart(rows, options) {
    const w = 520;
    const h = 235;
    const padL = 52;
    const padR = 24;
    const padT = 30;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const gridLines = [];
    for (let i = 0; i <= 4; i++) {
      const pct = 100 - i * 25;
      const y = padT + (plotH * i) / 4;
      gridLines.push(
        `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(85,199,242,0.12)" stroke-dasharray="3 4"/>` +
        `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#7F98B0" font-family="'JetBrains Mono', monospace" font-size="10">${pct}%</text>`
      );
    }

    const pts = rows.map((r, i) => {
      const x = rows.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (rows.length - 1);
      const y = padT + plotH * (1 - r[options.valueKey] / 100);
      return { x, y, val: r[options.valueKey], label: r.label };
    });

    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${padT + plotH} L ${pts[0].x} ${padT + plotH} Z`;

    const dots = pts.map((p) => {
      const labelY = p.y < padT + 18 ? p.y + 16 : p.y - 9;
      return `
        <circle cx="${p.x}" cy="${p.y}" r="5" fill="${options.color}" stroke="#0B1422" stroke-width="2"/>
        <text x="${p.x}" y="${labelY}" text-anchor="middle" fill="${options.color}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">${p.val.toFixed(1)}%</text>
        <text x="${p.x}" y="${h - 18}" text-anchor="middle" fill="#B7C9DA" font-family="'JetBrains Mono', monospace" font-size="10">${options.xPrefix || ''}${p.label}</text>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" class="chart-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${options.ariaLabel}">
        <defs>
          <linearGradient id="area-${options.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${options.color}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${options.color}" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        ${gridLines.join('')}
        <path d="${areaPath}" fill="url(#area-${options.id})"/>
        <path d="${linePath}" fill="none" stroke="${options.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
        ${dots}
        <text x="${w / 2}" y="${h - 3}" text-anchor="middle" fill="#7F98B0" font-family="'JetBrains Mono', monospace" font-size="9.5">${options.xAxisLabel}</text>
      </svg>
    `;
  }

  function initComparisonPage() {
    const editorContainer = document.getElementById('cmp-editor');
    if (!editorContainer) return;

    const state = {
      preset: 'trap',
      missions: window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS.trap.missions),
      budget: window.GMO_ALGO.PRESETS.trap.budget,
      benchSource: 'python', // 'python' | 'live'
      benchSlice: 'bySize',  // 'bySize' | 'byBudget'
      liveData: null,
    };

    const quickBtns = document.querySelectorAll('[data-cmp-preset]');
    const randomBtn = document.getElementById('cmp-random-tree');
    const verdictBox = document.getElementById('cmp-verdict');
    const h2hBox = document.getElementById('cmp-h2h-bars');
    const liveBudgetSlider = document.getElementById('cmp-budget-slider');
    const liveBudgetBadge = document.getElementById('cmp-budget-badge');
    const dpMetricsBox = document.getElementById('cmp-dp-metrics');
    const grMetricsBox = document.getElementById('cmp-gr-metrics');
    const dpTreeBox = document.getElementById('cmp-dp-tree');
    const grTreeBox = document.getElementById('cmp-gr-tree');

    const benchSourceBtns = document.querySelectorAll('[data-bench-src]');
    const benchSliceBtns = document.querySelectorAll('[data-bench-slice]');
    const runLiveBtn = document.getElementById('cmp-run-live');
    const benchLabel = document.getElementById('cmp-bench-label');
    const chartReward = document.getElementById('chart-reward');
    const chartTime = document.getElementById('chart-time');
    const chartPct = document.getElementById('chart-pct');
    const chartOpt = document.getElementById('chart-opt');
    const benchTable = document.getElementById('cmp-bench-table');

    function renderSideBySide() {
      quickBtns.forEach((b) => b.classList.toggle('active', b.dataset.cmpPreset === state.preset));

      const { dp, dpMs, greedy, greedyMs } = window.GMO_ALGO.runBothTimed(state.missions, state.budget);
      const dpRem = state.budget - dp.total_energy;
      const grRem = state.budget - greedy.total_energy;
      const gap = dp.total_reward - greedy.total_reward;
      const pct = dp.total_reward > 0 ? ((100 * greedy.total_reward) / dp.total_reward).toFixed(1) : '100.0';

      const dpSel = dp.selected_missions.slice().sort((a, b) => a - b);
      const grSel = greedy.selected_missions.slice().sort((a, b) => a - b);
      const dpSet = new Set(dpSel);
      const grSet = new Set(grSel);
      const onlyDp = dpSel.filter((id) => !grSet.has(id));
      const onlyGr = grSel.filter((id) => !dpSet.has(id));
      const bothSel = dpSel.filter((id) => grSet.has(id));

      verdictBox.innerHTML = gap === 0
        ? `<div><span class="badge badge-good">EXACT MATCH ON THIS INPUT</span><p style="margin:6px 0 0;color:var(--text-secondary);font-size:0.92rem;">Both algorithms reached <span class="er-icon">🏆</span> <strong style="color:var(--white);">${dp.total_reward}</strong> on this tree and budget (${state.budget}). Try the <strong>Greedy Trap</strong> or a random tree to see where Greedy misses the global optimum.</p></div>`
        : `<div style="width:100%;">
             <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
               <span class="badge badge-warn">GREEDY MISSED OPTIMUM BY ${gap} 🏆 (${pct}% OF DP)</span>
               <div class="diff-pills">
                 ${bothSel.length ? `<span class="pill pill-selected">Both: ${bothSel.map((i) => `M${i}`).join(', ')}</span>` : ''}
                 ${onlyDp.length ? `<span class="pill pill-available">Only DP: ${onlyDp.map((i) => `M${i}`).join(', ')}</span>` : ''}
                 ${onlyGr.length ? `<span class="pill pill-unaffordable">Only Greedy: ${onlyGr.map((i) => `M${i}`).join(', ')}</span>` : ''}
               </div>
             </div>
             <p style="margin:8px 0 0;color:var(--text-secondary);font-size:0.92rem;">DP captured <span class="er-icon">🏆</span> <strong style="color:var(--cyan);">${dp.total_reward}</strong> vs Greedy's <span class="er-icon">🏆</span> <strong style="color:var(--pink);">${greedy.total_reward}</strong> using the exact same mission tree and <span class="er-icon">⚡</span> budget (${state.budget}).</p>
           </div>`;

      // Sync live budget slider
      const totalTreeEnergy = state.missions.reduce((a, m) => a + m.energy, 0);
      if (liveBudgetSlider) {
        liveBudgetSlider.max = String(Math.max(10, totalTreeEnergy + 2));
        liveBudgetSlider.value = String(state.budget);
      }
      if (liveBudgetBadge) {
        liveBudgetBadge.textContent = `B = ${state.budget}`;
      }

      // Animated Head-to-Head Comparison Bars
      if (h2hBox) {
        const maxRew = Math.max(dp.total_reward, greedy.total_reward, 1);
        const maxE = Math.max(state.budget, 1);
        const maxMs = Math.max(dpMs, greedyMs, 0.001);
        h2hBox.innerHTML = `
          <div class="stat-card" style="padding:14px 16px;">
            <div class="stat-card-label"><span class="er-icon">🏆</span> Total Reward (Higher is Better)</div>
            <div class="bar-row">
              <span style="color:var(--cyan);">DP</span>
              <div class="bar-track"><div class="bar-fill dp" style="width:${(100 * dp.total_reward) / maxRew}%;"></div></div>
              <span style="text-align:right;color:var(--cyan);font-weight:700;">${dp.total_reward}</span>
            </div>
            <div class="bar-row">
              <span style="color:var(--pink);">Greedy</span>
              <div class="bar-track"><div class="bar-fill greedy" style="width:${greedy.total_reward === 0 ? 0 : Math.max(3, (100 * greedy.total_reward) / maxRew)}%;"></div></div>
              <span style="text-align:right;color:var(--pink);font-weight:700;">${greedy.total_reward}</span>
            </div>
            <div class="stat-note">${gap === 0 ? 'Tie on this budget.' : `DP beats Greedy by +${gap} pts (${pct}% of optimal).`}</div>
          </div>

          <div class="stat-card" style="padding:14px 16px;">
            <div class="stat-card-label"><span class="er-icon">⚡</span> Energy Consumed (Budget ${state.budget})</div>
            <div class="bar-row">
              <span style="color:var(--cyan);">DP</span>
              <div class="bar-track"><div class="bar-fill dp" style="width:${(100 * dp.total_energy) / maxE}%;"></div></div>
              <span style="text-align:right;color:var(--cyan);font-weight:700;">${dp.total_energy}/${state.budget}</span>
            </div>
            <div class="bar-row">
              <span style="color:var(--pink);">Greedy</span>
              <div class="bar-track"><div class="bar-fill greedy" style="width:${(100 * greedy.total_energy) / maxE}%;"></div></div>
              <span style="text-align:right;color:var(--pink);font-weight:700;">${greedy.total_energy}/${state.budget}</span>
            </div>
            <div class="stat-note">Remaining: DP ${dpRem}E · Greedy ${grRem}E</div>
          </div>

          <div class="stat-card" style="padding:14px 16px;">
            <div class="stat-card-label">Live JS Execution Time</div>
            <div class="bar-row">
              <span style="color:var(--cyan);">DP</span>
              <div class="bar-track"><div class="bar-fill dp" style="width:${Math.max(4, (100 * dpMs) / maxMs)}%;"></div></div>
              <span style="text-align:right;color:var(--cyan);font-weight:700;">${dpMs.toFixed(3)}ms</span>
            </div>
            <div class="bar-row">
              <span style="color:var(--pink);">Greedy</span>
              <div class="bar-track"><div class="bar-fill greedy" style="width:${Math.max(4, (100 * greedyMs) / maxMs)}%;"></div></div>
              <span style="text-align:right;color:var(--pink);font-weight:700;">${greedyMs.toFixed(3)}ms</span>
            </div>
            <div class="stat-note">Measured live with <code>performance.now()</code>.</div>
          </div>
        `;
      }

      dpMetricsBox.innerHTML = `
        <div class="compare-metric"><div class="m-lbl">Selected Missions</div><div class="m-val" style="color:var(--green-accent);">${dpSel.length ? dpSel.map((id) => `M${id}`).join(', ') : 'None'}</div></div>
        <div class="compare-metric"><div class="m-lbl"><span class="er-icon">🏆</span> Total Reward</div><div class="m-val" style="color:var(--cyan);">${dp.total_reward}</div></div>
        <div class="compare-metric"><div class="m-lbl"><span class="er-icon">⚡</span> Total / Remaining Energy</div><div class="m-val">${dp.total_energy} <span style="color:var(--text-muted);font-size:0.8em;">(${dpRem} left)</span></div></div>
        <div class="compare-metric"><div class="m-lbl">Execution Time (JS)</div><div class="m-val">${dpMs.toFixed(3)} ms</div></div>
      `;

      grMetricsBox.innerHTML = `
        <div class="compare-metric"><div class="m-lbl">Selected Missions</div><div class="m-val" style="color:var(--yellow);">${grSel.length ? grSel.map((id) => `M${id}`).join(', ') : 'None'}</div></div>
        <div class="compare-metric"><div class="m-lbl"><span class="er-icon">🏆</span> Total Reward</div><div class="m-val" style="color:var(--pink);">${greedy.total_reward}</div></div>
        <div class="compare-metric"><div class="m-lbl"><span class="er-icon">⚡</span> Total / Remaining Energy</div><div class="m-val">${greedy.total_energy} <span style="color:var(--text-muted);font-size:0.8em;">(${grRem} left)</span></div></div>
        <div class="compare-metric"><div class="m-lbl">Execution Time (JS)</div><div class="m-val">${greedyMs.toFixed(3)} ms</div></div>
      `;

      const dpStatus = {};
      const grStatus = {};
      state.missions.forEach((m) => {
        dpStatus[m.id] = dpSel.includes(m.id) ? 'selected' : 'locked';
        grStatus[m.id] = grSel.includes(m.id) ? 'selected' : 'locked';
      });

      dpTreeBox.innerHTML = window.GMO_TREE.renderMissionTreeSVG(state.missions, {
        budget: state.budget,
        statusMap: dpStatus,
        compact: true,
        animatedEdges: !document.body.classList.contains('reduce-motion'),
      });
      grTreeBox.innerHTML = window.GMO_TREE.renderMissionTreeSVG(state.missions, {
        budget: state.budget,
        statusMap: grStatus,
        compact: true,
        showRatios: true,
        animatedEdges: !document.body.classList.contains('reduce-motion'),
      });
    }

    function computeLiveBenchmark() {
      const trials = 15;
      const bySize = [10, 20, 40, 80, 120].map((n) => {
        const r = window.GMO_ALGO.runBenchmarkRow(n, trials, { budget: 50 });
        return { label: String(n), ...r };
      });
      const byBudget = [0.1, 0.3, 0.6].map((frac) => {
        const r = window.GMO_ALGO.runBenchmarkRow(40, trials, { budgetFraction: frac });
        return { label: `${Math.round(frac * 100)}%`, ...r };
      });
      state.liveData = {
        sourceLabel: `Live browser JS benchmark (${trials} seeded random trees per row, matching comparison.py)`,
        trials,
        bySize,
        byBudget,
      };
    }

    function renderBenchmarks() {
      benchSourceBtns.forEach((b) => b.classList.toggle('active', b.dataset.benchSrc === state.benchSource));
      benchSliceBtns.forEach((b) => b.classList.toggle('active', b.dataset.benchSlice === state.benchSlice));

      const ds = state.benchSource === 'live' && state.liveData ? state.liveData : window.VERIFIED_PYTHON_BENCHMARK;
      const rows = ds[state.benchSlice];
      const xAxisLabel = state.benchSlice === 'bySize'
        ? 'Number of missions (fixed budget = 50)'
        : 'Budget as % of total tree energy (40 missions)';
      const xPrefix = state.benchSlice === 'bySize' ? 'n=' : '';

      benchLabel.textContent = ds.sourceLabel;

      chartReward.innerHTML = svgGroupedBarChart(rows, {
        id: 'rew',
        aKey: 'dpReward',
        bKey: 'greedyReward',
        aLabel: 'DP (Optimal)',
        bLabel: 'Greedy (Heuristic)',
        xPrefix,
        xAxisLabel,
        formatY: (v) => v.toFixed(0),
        formatVal: (v) => v.toFixed(0),
        ariaLabel: 'Total reward comparison chart between DP and Greedy',
      });

      chartTime.innerHTML = svgGroupedBarChart(rows, {
        id: 'tim',
        aKey: 'dpMs',
        bKey: 'greedyMs',
        aLabel: 'DP ms',
        bLabel: 'Greedy ms',
        xPrefix,
        xAxisLabel,
        formatY: (v) => v.toFixed(2),
        formatVal: (v) => v < 1 ? v.toFixed(2) : v.toFixed(2),
        ariaLabel: 'Execution time comparison chart in milliseconds between DP and Greedy',
      });

      chartPct.innerHTML = svgPercentLineChart(rows, {
        id: 'pct',
        valueKey: 'greedyPercentOfDp',
        color: '#FFD447',
        xPrefix,
        xAxisLabel,
        ariaLabel: 'Greedy reward as a percentage of DP reward',
      });

      chartOpt.innerHTML = svgPercentLineChart(rows, {
        id: 'opt',
        valueKey: 'optimalPercent',
        color: '#52E0A8',
        xPrefix,
        xAxisLabel,
        ariaLabel: 'Percentage of random trees where Greedy matched DP exactly',
      });

      benchTable.innerHTML = `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${state.benchSlice === 'bySize' ? 'Missions (n)' : 'Budget Fraction'}</th>
                <th><span class="er-icon">🏆</span> DP Reward</th>
                <th><span class="er-icon">🏆</span> Greedy Reward</th>
                <th>Greedy / DP %</th>
                <th>Matched DP %</th>
                <th>DP Time (ms)</th>
                <th>Greedy Time (ms)</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td><strong>${xPrefix}${r.label}</strong></td>
                  <td style="color:var(--cyan);">${r.dpReward.toFixed(1)}</td>
                  <td style="color:var(--pink);">${r.greedyReward.toFixed(1)}</td>
                  <td style="color:var(--yellow);">${r.greedyPercentOfDp.toFixed(1)}%</td>
                  <td style="color:var(--green-accent);">${r.optimalPercent.toFixed(1)}%</td>
                  <td>${r.dpMs.toFixed(3)}</td>
                  <td>${r.greedyMs.toFixed(3)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    const editorApi = window.GMO_TREE.buildMissionEditor(editorContainer, state, () => {
      renderSideBySide();
    });

    if (liveBudgetSlider) {
      liveBudgetSlider.addEventListener('input', (e) => {
        state.budget = Number(e.target.value);
        renderSideBySide();
      });
    }

    quickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.cmpPreset;
        if (!window.GMO_ALGO.PRESETS[key]) return;
        state.preset = key;
        state.missions = window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS[key].missions);
        state.budget = window.GMO_ALGO.PRESETS[key].budget;
        editorApi.refresh();
        renderSideBySide();
      });
    });

    randomBtn.addEventListener('click', () => {
      const seed = Math.floor(Math.random() * 100000);
      const missions = window.GMO_ALGO.generateRandomTree(7, seed);
      // Scale energies cleanly for interactive readability while staying positive ints
      missions.forEach((m) => { m.energy = Math.max(1, (m.energy % 5) + 1); });
      const totalE = missions.reduce((a, m) => a + m.energy, 0);
      state.preset = 'custom';
      state.missions = missions;
      state.budget = Math.max(4, Math.floor(totalE * 0.55));
      editorApi.refresh();
      renderSideBySide();
    });

    benchSourceBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.dataset.benchSrc;
        if (src === 'live' && !state.liveData) {
          runLiveBtn.disabled = true;
          runLiveBtn.textContent = 'Running...';
          setTimeout(() => {
            computeLiveBenchmark();
            state.benchSource = 'live';
            runLiveBtn.disabled = false;
            runLiveBtn.textContent = '↻ Re-run Live JS Benchmark';
            renderBenchmarks();
          }, 20);
          return;
        }
        state.benchSource = src;
        renderBenchmarks();
      });
    });

    benchSliceBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.benchSlice = btn.dataset.benchSlice;
        renderBenchmarks();
      });
    });

    runLiveBtn.addEventListener('click', () => {
      runLiveBtn.disabled = true;
      runLiveBtn.textContent = 'Running...';
      setTimeout(() => {
        computeLiveBenchmark();
        state.benchSource = 'live';
        runLiveBtn.disabled = false;
        runLiveBtn.textContent = '↻ Re-run Live JS Benchmark';
        renderBenchmarks();
      }, 20);
    });

    renderSideBySide();
    renderBenchmarks();
  }

  window.initComparisonPage = initComparisonPage;
})();
