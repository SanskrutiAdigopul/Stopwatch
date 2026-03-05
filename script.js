/* =============================================
   ChronoLapse — Stopwatch Logic
   ============================================= */

(function () {
  'use strict';

  // ── DOM References ──────────────────────────────────────
  const mainTimeEl    = document.getElementById('mainTime');
  const statusLabelEl = document.getElementById('statusLabel');
  const startStopBtn  = document.getElementById('startStopBtn');
  const lapBtn        = document.getElementById('lapBtn');
  const resetBtn      = document.getElementById('resetBtn');
  const startIcon     = document.getElementById('startIcon');
  const pauseIcon     = document.getElementById('pauseIcon');
  const startStopLbl  = document.getElementById('startStopLabel');
  const lapsSection   = document.getElementById('lapsSection');
  const lapsHeader    = document.getElementById('lapsHeader');
  const lapsList      = document.getElementById('lapsList');
  const lapsStats     = document.getElementById('lapsStats');
  const progressCircle = document.getElementById('progressCircle');

  // Ring constants
  const CIRCUMFERENCE = 2 * Math.PI * 108; // ≈ 678.58

  // ── State ───────────────────────────────────────────────
  let timerInterval  = null;
  let startTimestamp = 0;    // ms when timer last started
  let elapsedBase    = 0;    // ms accumulated before last resume
  let isRunning      = false;
  let laps           = [];   // array of { split, total } in ms
  let lastLapTotal   = 0;    // total ms at last lap press

  // ── Helpers ─────────────────────────────────────────────

  /**
   * Format milliseconds → MM:SS.cc  (or H:MM:SS.cc for long runs)
   */
  function formatTime(ms) {
    const centis   = Math.floor((ms % 1000) / 10);
    const totalSec = Math.floor(ms / 1000);
    const secs     = totalSec % 60;
    const totalMin = Math.floor(totalSec / 60);
    const mins     = totalMin % 60;
    const hours    = Math.floor(totalMin / 60);

    const cc = String(centis).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    const mm = String(mins).padStart(2, '0');

    if (hours > 0) {
      return `${hours}:${mm}:${ss}.${cc}`;
    }
    return `${mm}:${ss}.${cc}`;
  }

  /**
   * Drive the SVG ring: one full rotation per 60 seconds
   */
  function updateRing(ms) {
    const progress = (ms % 60000) / 60000; // 0 → 1 within each minute
    const offset   = CIRCUMFERENCE * (1 - progress);
    progressCircle.style.strokeDashoffset = offset;
  }

  /**
   * Return current elapsed ms
   */
  function getElapsed() {
    if (!isRunning) return elapsedBase;
    return elapsedBase + (Date.now() - startTimestamp);
  }

  // ── Tick ────────────────────────────────────────────────
  function tick() {
    const elapsed = getElapsed();
    mainTimeEl.textContent = formatTime(elapsed);
    updateRing(elapsed);
  }

  // ── Start / Stop ────────────────────────────────────────
  function startTimer() {
    if (isRunning) return;
    isRunning      = true;
    startTimestamp = Date.now();
    timerInterval  = setInterval(tick, 30);

    // UI
    startIcon.style.display  = 'none';
    pauseIcon.style.display  = 'block';
    startStopLbl.textContent = 'Pause';
    startStopBtn.title       = 'Pause';
    mainTimeEl.classList.add('running');
    statusLabelEl.textContent = 'Running';
    statusLabelEl.className   = 'status-label running';
    lapBtn.disabled = false;
  }

  function pauseTimer() {
    if (!isRunning) return;
    clearInterval(timerInterval);
    timerInterval = null;
    elapsedBase  += Date.now() - startTimestamp;
    isRunning     = false;

    // UI
    startIcon.style.display  = 'block';
    pauseIcon.style.display  = 'none';
    startStopLbl.textContent = 'Resume';
    startStopBtn.title       = 'Resume';
    mainTimeEl.classList.remove('running');
    statusLabelEl.textContent = 'Paused';
    statusLabelEl.className   = 'status-label paused';
  }

  function toggleStartStop() {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  // ── Reset ───────────────────────────────────────────────
  function resetTimer() {
    clearInterval(timerInterval);
    timerInterval  = null;
    isRunning      = false;
    elapsedBase    = 0;
    startTimestamp = 0;
    laps           = [];
    lastLapTotal   = 0;

    // UI
    mainTimeEl.textContent    = '00:00.00';
    mainTimeEl.classList.remove('running');
    statusLabelEl.textContent = 'Ready';
    statusLabelEl.className   = 'status-label';
    startIcon.style.display   = 'block';
    pauseIcon.style.display   = 'none';
    startStopLbl.textContent  = 'Start';
    startStopBtn.title        = 'Start';
    lapBtn.disabled           = true;
    progressCircle.style.strokeDashoffset = CIRCUMFERENCE;

    // Clear laps
    lapsList.innerHTML  = '';
    lapsHeader.style.display = 'none';
  }

  // ── Lap ─────────────────────────────────────────────────
  function recordLap() {
    if (!isRunning) return;
    const total = getElapsed();
    const split = total - lastLapTotal;
    lastLapTotal = total;
    laps.push({ split, total });

    renderLaps();

    // Animate button
    lapBtn.style.transform = 'scale(0.88)';
    setTimeout(() => (lapBtn.style.transform = ''), 150);
  }

  // ── Render Laps ─────────────────────────────────────────
  function renderLaps() {
    if (!laps.length) {
      lapsHeader.style.display = 'none';
      lapsList.innerHTML = '';
      return;
    }

    lapsHeader.style.display = 'flex';

    // Determine best / worst splits
    const splits   = laps.map(l => l.split);
    const best     = Math.min(...splits);
    const worst    = Math.max(...splits);
    const avgSplit = splits.reduce((a, b) => a + b, 0) / splits.length;

    // Rebuild stats
    lapsStats.innerHTML = `
      <div class="stat-item">
        <span class="stat-dot best"></span>
        <span class="stat-label">Best</span>
        <span class="stat-value">${formatTime(best)}</span>
      </div>
      <div class="stat-item">
        <span class="stat-dot worst"></span>
        <span class="stat-label">Worst</span>
        <span class="stat-value">${formatTime(worst)}</span>
      </div>
      <div class="stat-item">
        <span class="stat-dot avg"></span>
        <span class="stat-label">Avg</span>
        <span class="stat-value">${formatTime(Math.round(avgSplit))}</span>
      </div>
    `;

    // Rebuild list (only re-render new item to avoid flicker)
    const existingCount = lapsList.children.length;
    for (let i = existingCount; i < laps.length; i++) {
      const lap = laps[i];
      const lapIndex = i + 1;
      const isBest  = splits.length > 1 && lap.split === best;
      const isWorst = splits.length > 1 && lap.split === worst;

      const li = document.createElement('li');
      li.className = `lap-item${isBest ? ' best' : ''}${isWorst ? ' worst' : ''}`;

      li.innerHTML = `
        <div class="lap-left">
          <span class="lap-number">L${String(lapIndex).padStart(2, '0')}</span>
          ${isBest  ? '<span class="lap-badge best">Best</span>'  : ''}
          ${isWorst ? '<span class="lap-badge worst">Worst</span>' : ''}
        </div>
        <div class="lap-right">
          <span class="lap-split">${formatTime(lap.split)}</span>
          <span class="lap-total">${formatTime(lap.total)}</span>
        </div>
      `;

      lapsList.insertBefore(li, lapsList.firstChild);
    }

    // Refresh badge classes on all items when best/worst changes
    const items = lapsList.querySelectorAll('.lap-item');
    items.forEach((item, idx) => {
      // Items are in reverse order in the DOM
      const lapDataIdx = laps.length - 1 - idx;
      const lapData    = laps[lapDataIdx];
      const isBestNow  = splits.length > 1 && lapData.split === best;
      const isWorstNow = splits.length > 1 && lapData.split === worst;

      item.className = `lap-item${isBestNow ? ' best' : ''}${isWorstNow ? ' worst' : ''}`;

      const badgeContainer = item.querySelector('.lap-left');
      const existingBadge  = badgeContainer.querySelector('.lap-badge');
      if (existingBadge) existingBadge.remove();

      if (isBestNow)  badgeContainer.insertAdjacentHTML('beforeend', '<span class="lap-badge best">Best</span>');
      if (isWorstNow) badgeContainer.insertAdjacentHTML('beforeend', '<span class="lap-badge worst">Worst</span>');
    });
  }

  // ── Keyboard Shortcuts ───────────────────────────────────
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    switch (e.code) {
      case 'Space':
        e.preventDefault();
        toggleStartStop();
        break;
      case 'KeyL':
        e.preventDefault();
        if (!lapBtn.disabled) recordLap();
        break;
      case 'KeyR':
        e.preventDefault();
        resetTimer();
        break;
    }
  });

  // ── Event Listeners ──────────────────────────────────────
  startStopBtn.addEventListener('click', toggleStartStop);
  lapBtn.addEventListener('click', recordLap);
  resetBtn.addEventListener('click', resetTimer);

  // ── Init ─────────────────────────────────────────────────
  progressCircle.style.strokeDasharray  = CIRCUMFERENCE;
  progressCircle.style.strokeDashoffset = CIRCUMFERENCE;

})();
