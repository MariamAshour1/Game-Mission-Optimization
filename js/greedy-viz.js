/* =========================================================
   UPGRADED INTERACTIVE GREEDY ALGORITHM VISUALIZER
   Live Decision Table, Remaining Energy Meter (Before → After),
   Decision Rationale, Unaffordable Explanations & Child Unlocks.
   ========================================================= */

(function () {
  function initGreedyVisualizer() {
    const rootEl = document.getElementById('greedy-viz-root');
    if (!rootEl) return;

    const state = {
      preset: 'trap',
      missions: window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS.trap.missions),
      budget: window.GMO_ALGO.PRESETS.trap.budget,
      trace: null,
      stepIdx: 0,
      playing: false,
      timer: null,
      speedMs: 1800,
    };

    const editorContainer = document.getElementById('greedy-editor');
    const prevBtn = document.getElementById('gr-prev');
    const nextBtn = document.getElementById('gr-next');
    const playBtn = document.getElementById('gr-play');
    const resetBtn = document.getElementById('gr-reset');
    const speedSel = document.getElementById('gr-speed');
    const slider = document.getElementById('gr-slider');
    const counter = document.getElementById('gr-counter');
    const explainBox = document.getElementById('gr-explain');
    const kpiBox = document.getElementById('gr-kpi');
    const treeBox = document.getElementById('gr-tree');
    const tableBox = document.getElementById('gr-table');
    const decisionBox = document.getElementById('gr-decision-detail');
    const quickBtns = document.querySelectorAll('[data-gr-preset]');

    function stopPlayback() {
      state.playing = false;
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      playBtn.innerHTML = '▶ Play';
    }

    function scheduleNextTick() {
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      if (!state.playing) return;
      state.timer = setTimeout(() => {
        if (!state.playing) return;
        if (state.stepIdx < state.trace.steps.length - 1) {
          state.stepIdx += 1;
          renderStep();
          scheduleNextTick();
        } else {
          stopPlayback();
        }
      }, state.speedMs);
    }

    function startPlayback() {
      if (state.stepIdx >= state.trace.steps.length - 1) {
        state.stepIdx = 0;
        renderStep();
      }
      state.playing = true;
      playBtn.innerHTML = '⏸ Pause';
      scheduleNextTick();
    }

    function rebuildTrace() {
      stopPlayback();
      state.trace = window.GMO_ALGO.traceGreedy(state.missions, state.budget);
      state.stepIdx = 0;
      slider.max = String(Math.max(0, state.trace.steps.length - 1));
      quickBtns.forEach((b) => b.classList.toggle('active', b.dataset.grPreset === state.preset));
      renderStep();
    }

    function statusBadge(status) {
      const labels = {
        selected:     ['Selected', 'pill-selected'],
        best:         ['Highest Ratio', 'pill-best'],
        available:    ['Available', 'pill-available'],
        unaffordable: ['Unaffordable', 'pill-unaffordable'],
        locked:       ['Locked', 'pill-locked'],
      };
      const [text, cls] = labels[status] || ['Locked', 'pill-locked'];
      return `<span class="pill ${cls}">${text}</span>`;
    }

    function renderDecisionDetail(step) {
      if (!decisionBox) return;
      const b = Math.max(state.budget, 1);
      const usedBefore = step.deltaEnergy ? step.totalEnergy - step.deltaEnergy : step.totalEnergy;
      const deltaPct = step.deltaEnergy ? (100 * step.deltaEnergy) / b : 0;
      const usedPct = (100 * usedBefore) / b;

      const reasonsHtml = [];
      if (step.whyChosen) reasonsHtml.push(`<li><strong style="color:var(--yellow);">Selection rule:</strong> ${step.whyChosen}</li>`);
      if (step.energyBefore !== undefined && step.energyAfter !== undefined && step.phase !== 'intro') {
        reasonsHtml.push(`<li><strong style="color:var(--cyan);">Remaining energy:</strong> ${step.energyBefore} → <strong>${step.energyAfter}</strong></li>`);
      }
      if (step.unlocked && step.unlocked.length) {
        reasonsHtml.push(`<li><strong style="color:var(--green-accent);">Newly unlocked children:</strong> ${step.unlocked.map((c) => `M${c}`).join(', ')}</li>`);
      }
      if (step.unaffordableReasons && step.unaffordableReasons.length) {
        step.unaffordableReasons.forEach((msg) => {
          reasonsHtml.push(`<li style="color:var(--pink);"><strong>Rejected / Unaffordable:</strong> ${msg}</li>`);
        });
      }

      if (step.phase === 'done') {
        reasonsHtml.push(`<li><strong style="color:var(--white);">Greedy vs Exact DP:</strong> Greedy got <strong>${step.totalReward}</strong>, DP got <strong>${step.dpOptimalReward}</strong>${step.matchedOptimal ? ' (matched on this example — still not guaranteed in general!)' : ` (Greedy missed optimum by <strong>${step.dpOptimalReward - step.totalReward}</strong> pts).`}</li>`);
      }

      const energyDeductionHtml = (step.phase === 'select' || step.phase === 'unlock') && step.deltaEnergy
        ? `<div class="energy-deduction-row">
             <span class="merge-chip e1">Prev: ⚡${step.energyBefore}</span>
             <span class="merge-op">−</span>
             <span class="merge-chip e2">Cost M${step.best}: ⚡${step.deltaEnergy}</span>
             <span class="merge-op">=</span>
             <span class="merge-chip out-new">Remaining: ⚡${step.energyAfter}</span>
           </div>`
        : '';

      // Visual Ratio Comparison bars during evaluate step
      let ratioBarsHtml = '';
      if (step.phase === 'evaluate' && step.candidates && step.candidates.length) {
        const maxRatio = Math.max(...step.candidates.map((c) => c.ratio), 0.01);
        ratioBarsHtml = `
          <div class="calc-card" style="margin-top:12px;border-color:rgba(255,212,71,0.45);">
            <div class="calc-card-title" style="color:var(--yellow);">Candidate Ratio Comparison (🏆 Reward ÷ ⚡ Energy)</div>
            <div class="mini-bar-list">
              ${step.candidates.map((c) => `
                <div class="mini-bar-row${c.isBest ? ' winner-yellow' : ''}">
                  <span class="mbr-lbl">M${c.id} (${c.reward}/${c.energy})</span>
                  <div class="bar-track"><div class="bar-fill ${c.isBest ? 'greedy' : 'dp'}" style="width:${Math.max(5, (100 * c.ratio) / maxRatio)}%;"></div></div>
                  <span class="mbr-val">${c.ratio.toFixed(2)}${c.isBest ? ' ★' : ''}</span>
                </div>`).join('')}
            </div>
          </div>`;
      }

      // Greedy vs Exact DP final showdown card (especially clear on Greedy Trap!)
      let showdownHtml = '';
      if (step.phase === 'done' && step.dpOptimalMissions) {
        const gSel = step.selected.slice().sort((a, b) => a - b);
        const dSel = step.dpOptimalMissions;
        const gap = step.dpOptimalReward - step.totalReward;
        showdownHtml = `
          <div class="showdown-grid">
            <div class="showdown-card greedy">
              <div class="calc-card-title" style="color:var(--pink);">Greedy Result (Heuristic)</div>
              <div class="calc-line"><span>Selected:</span><strong style="color:var(--yellow);">${gSel.length ? gSel.map((id) => `M${id}`).join(', ') : 'None'}</strong></div>
              <div class="calc-line"><span><span class="er-icon">⚡</span> Energy:</span><strong>${step.totalEnergy} / ${state.budget}</strong></div>
              <div class="calc-line"><span><span class="er-icon">🏆</span> Reward:</span><strong style="color:var(--pink);">${step.totalReward}</strong></div>
            </div>
            <div class="showdown-card dp">
              <div class="calc-card-title" style="color:var(--green-accent);">Exact DP Result (Optimal)</div>
              <div class="calc-line"><span>Selected:</span><strong style="color:var(--green-accent);">${dSel.length ? dSel.map((id) => `M${id}`).join(', ') : 'None'}</strong></div>
              <div class="calc-line"><span><span class="er-icon">⚡</span> Energy:</span><strong>${step.dpOptimalEnergy} / ${state.budget}</strong></div>
              <div class="calc-line"><span><span class="er-icon">🏆</span> Reward:</span><strong style="color:var(--cyan);">${step.dpOptimalReward}</strong></div>
            </div>
          </div>
          <div class="showdown-verdict ${gap === 0 ? 'match' : 'miss'}">
            ${gap === 0
              ? `Exact match on this input (🏆 ${step.totalReward}), though Greedy still cannot guarantee optimality on all trees.`
              : `<strong>Gap: −${gap} 🏆</strong> — Picking the locally highest ratio blocked a higher-value descendant subtree!`}
          </div>`;
      }

      decisionBox.innerHTML = `
        <div class="energy-meter">
          <div class="energy-meter-label">
            <span><span class="er-icon">⚡</span> Energy Budget Usage: <strong>${step.totalEnergy} / ${state.budget}</strong></span>
            <span><span class="er-icon">⚡</span> Remaining: <strong style="color:var(--yellow);">${step.remainingEnergy}</strong></span>
          </div>
          <div class="energy-meter-track">
            <div class="energy-meter-used" style="width:${Math.min(100, usedPct)}%;"></div>
            <div class="energy-meter-delta" style="width:${Math.min(100 - usedPct, deltaPct)}%;"></div>
          </div>
        </div>
        ${energyDeductionHtml}
        ${ratioBarsHtml}
        ${reasonsHtml.length ? `<ul class="decision-reasons">${reasonsHtml.join('')}</ul>` : ''}
        ${showdownHtml}
      `;
    }

    function renderStep() {
      const steps = state.trace.steps;
      const step = steps[state.stepIdx];

      slider.value = String(state.stepIdx);
      counter.textContent = `Step ${state.stepIdx + 1} / ${steps.length}`;
      prevBtn.disabled = state.stepIdx === 0;
      nextBtn.disabled = state.stepIdx >= steps.length - 1;

      let phaseCls = 'step-explanation';
      if (step.phase === 'evaluate') phaseCls += ' phase-select';
      else if (step.phase === 'unlock' || step.phase === 'select') phaseCls += ' phase-unlock';
      else if (step.phase === 'stop') phaseCls += ' phase-stop';
      else if (step.phase === 'done') phaseCls += step.matchedOptimal ? ' phase-done' : ' phase-stop';

      const grEduMap = {
        intro:    ['Place root mission in frontier.', 'Only root has no prerequisite parent.', `Available = [M${state.trace.root}], ⚡ left = ${state.budget}.`],
        evaluate: ['Score affordable frontier missions.', 'Greedy always picks highest local 🏆/⚡ ratio.', `Winner: M${step.best} selected next.`],
        select:   [`Pick M${step.best} & deduct ⚡${step.deltaEnergy}.`, 'Commits permanently (no backtracking).', `⚡ remaining: ${step.energyBefore} → ${step.energyAfter}.`],
        unlock:   [`Pick M${step.best} & unlock children.`, 'Direct children become eligible once parent is picked.', `Added ${step.unlocked.map((c) => `M${c}`).join(', ')} to frontier.`],
        stop:     ['Stop greedy loop.', 'No remaining available mission fits budget.', 'Outputs current selection as final result.'],
        done:     ['Compare Greedy vs Exact DP.', 'Highlights why heuristics can miss global optima.', step.matchedOptimal ? 'Matched DP on this example.' : `Missed DP optimum by ${step.dpOptimalReward - step.totalReward} 🏆.`],
      };
      const gEdu = grEduMap[step.phase];
      const gEduHtml = gEdu ? `
        <div class="edu-triad">
          <div><span>What:</span> ${gEdu[0]}</div>
          <div><span>Why:</span> ${gEdu[1]}</div>
          <div><span>Result:</span> ${gEdu[2]}</div>
        </div>` : '';

      explainBox.className = phaseCls;
      explainBox.innerHTML = `
        <span class="step-phase-tag">${step.phaseLabel}</span>
        <h4>${step.title}</h4>
        <p>${step.explanation}</p>
        ${gEduHtml}
        ${step.formula ? `<div class="merge-formula">${step.formula}</div>` : ''}
      `;

      kpiBox.innerHTML = `
        <div class="kpi-box">
          <div class="kpi-label">Selected</div>
          <div class="kpi-value" style="color:var(--green-accent);">${step.selected.length ? step.selected.map((id) => `M${id}`).join(', ') : 'None'}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label"><span class="er-icon">⚡</span> Energy Used</div>
          <div class="kpi-value" style="color:var(--cyan);">${step.totalEnergy} / ${state.budget}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label"><span class="er-icon">⚡</span> Remaining Energy</div>
          <div class="kpi-value" style="color:var(--yellow);">${step.remainingEnergy}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label"><span class="er-icon">🏆</span> Total Reward</div>
          <div class="kpi-value" style="color:var(--pink);">${step.totalReward}</div>
        </div>
      `;

      renderDecisionDetail(step);

      const statusMap = {};
      const unlockedSet = new Set(step.phase === 'unlock' && step.unlocked ? step.unlocked : []);
      step.rows.forEach((r) => {
        statusMap[r.id] = unlockedSet.has(r.id) ? 'unlocked' : r.status;
      });

      treeBox.innerHTML = window.GMO_TREE.renderMissionTreeSVG(state.missions, {
        budget: state.budget,
        statusMap,
        showRatios: true,
        compact: true,
        animatedEdges: !document.body.classList.contains('reduce-motion'),
      });

      // Live Decision Table (put available / best rows clearly marked with dynamic R/E ratio)
      const tableRows = step.rows.map((r) => {
        const rowCls =
          r.status === 'selected' ? 'row-selected' :
          r.status === 'best' ? 'row-best' :
          r.status === 'unaffordable' ? 'row-unaffordable' :
          r.status === 'available' ? 'row-available' : '';

        return `
          <tr class="${rowCls}">
            <td><strong>M${r.id}</strong>${r.parent === null ? ' <span style="color:var(--text-muted);font-size:0.72em;">(Root)</span>' : ''}</td>
            <td>${r.energy}</td>
            <td>${r.reward}</td>
            <td style="color:${r.status === 'best' ? 'var(--yellow)' : 'var(--cyan)'};font-weight:700;">${r.ratio.toFixed(2)}</td>
            <td>${r.parent === null ? 'N/A' : (r.parentSelected ? `<span style="color:var(--green-accent);">Yes (M${r.parent})</span>` : `<span style="color:var(--text-muted);">No (M${r.parent})</span>`)}</td>
            <td>${r.parentSelected || r.status === 'selected' ? (r.isAffordable ? `<span style="color:var(--green-accent);">Yes</span>` : `<span style="color:var(--pink);">No</span>`) : '—'}</td>
            <td>${statusBadge(r.status)}</td>
          </tr>`;
      }).join('');

      tableBox.innerHTML = `
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mission</th>
                <th><span class="er-icon">⚡</span> Energy</th>
                <th><span class="er-icon">🏆</span> Reward</th>
                <th><span class="er-icon">🏆/⚡</span> Ratio</th>
                <th>Parent Selected</th>
                <th>Affordable</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
      `;
    }

    const editorApi = window.GMO_TREE.buildMissionEditor(editorContainer, state, () => {
      rebuildTrace();
    });

    quickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.grPreset;
        if (!window.GMO_ALGO.PRESETS[key]) return;
        state.preset = key;
        state.missions = window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS[key].missions);
        state.budget = window.GMO_ALGO.PRESETS[key].budget;
        editorApi.refresh();
        rebuildTrace();
      });
    });

    prevBtn.addEventListener('click', () => {
      stopPlayback();
      if (state.stepIdx > 0) { state.stepIdx -= 1; renderStep(); }
    });

    nextBtn.addEventListener('click', () => {
      stopPlayback();
      if (state.stepIdx < state.trace.steps.length - 1) { state.stepIdx += 1; renderStep(); }
    });

    playBtn.addEventListener('click', () => {
      if (state.playing) stopPlayback();
      else startPlayback();
    });

    resetBtn.addEventListener('click', () => {
      stopPlayback();
      state.stepIdx = 0;
      renderStep();
    });

    speedSel.addEventListener('change', (e) => {
      state.speedMs = Number(e.target.value);
      if (state.playing) {
        scheduleNextTick(); // seamless speed update without restarting playback
      }
    });

    slider.addEventListener('input', (e) => {
      stopPlayback();
      state.stepIdx = Number(e.target.value);
      renderStep();
    });

    rebuildTrace();

    window.GMO_GREEDY_VIZ = {
      stopPlayback,
      loadPreset(key) {
        if (!window.GMO_ALGO.PRESETS[key]) return;
        state.preset = key;
        state.missions = window.GMO_ALGO.cloneMissions(window.GMO_ALGO.PRESETS[key].missions);
        state.budget = window.GMO_ALGO.PRESETS[key].budget;
        editorApi.refresh();
        rebuildTrace();
      },
    };
  }

  window.initGreedyVisualizer = initGreedyVisualizer;
})();
