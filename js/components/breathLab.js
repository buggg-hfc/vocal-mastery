/**
 * 交互式腹式呼吸节拍器（可视化肋腹扩张 SVG + 提示音）& 气息耐力 Ssss 计时测试仪
 */

import { playBreathCue } from '../audioEngine.js';

const BREATH_MODES = [
  {
    id: 'steady-448',
    name: '① 4-4-8 基础支点匀吐（Ssss）',
    phases: [
      { key: 'inhale', label: '安静闻花香深吸 · 沉肩扩肋', sec: 4, scale: 1.14, color: '#1e5c6b' },
      { key: 'hold', label: '下肋微微撑住对抗（不憋紧喉咙）', sec: 4, scale: 1.14, color: '#b87d22' },
      { key: 'exhale', label: '牙齿轻合均匀发 Ssss（声响稳如细流）', sec: 8, scale: 0.94, color: '#b8432a' }
    ],
    desc: '零基础必练黄金节拍：建立“吸气沉肩扩肋 → 保持腰腹对抗 → 稳定控气输出”的完整 Appoggio 回路。'
  },
  {
    id: 'pop-2012',
    name: '② 2-0-12 流行急吸缓吐',
    phases: [
      { key: 'inhale', label: '2 秒口鼻同吸（模拟歌句间快速换气口）', sec: 2, scale: 1.16, color: '#1e5c6b' },
      { key: 'exhale', label: '12 秒均匀超长 Ssss 吐气（尾段绝不塌胸）', sec: 12, scale: 0.92, color: '#b8432a' }
    ],
    desc: '专门贴合流行演唱实战：歌曲气口往往只有 0.5–1.5 秒，练会快速无声下沉吸气与超长乐句续航。'
  },
  {
    id: 'staccato-dog',
    name: '③ 横膈膜弹性跳音（短促 S!）',
    phases: [
      { key: 'inhale', label: '轻柔快吸放松腹部', sec: 2, scale: 1.12, color: '#1e5c6b' },
      { key: 'pulse', label: '连续 6 下短促弹性 "S! S! S!"（小腹微弹）', sec: 6, scale: 1.0, color: '#b87d22' }
    ],
    desc: '激活横膈膜与腹斜肌的敏捷弹性，为节奏感强的流行律动、高音爆发力与跳音断奏提供核心动力。'
  }
];

export function initBreathLab(container) {
  let activeMode = BREATH_MODES[0];
  let running = false;
  let phaseIdx = 0;
  let secLeft = activeMode.phases[0].sec;
  let intervalId = null;
  let cycleCount = 0;

  // Endurance stopwatch state
  let swRunning = false;
  let swStart = 0;
  let swElapsed = 0;
  let swRaf = null;

  function stopPacer() {
    running = false;
    if (intervalId) clearInterval(intervalId);
    intervalId = null;
    phaseIdx = 0;
    secLeft = activeMode.phases[0].sec;
    updatePacerDom();
  }

  function updatePacerDom() {
    const phase = activeMode.phases[phaseIdx];
    const titleEl = container.querySelector('#br-phase-title');
    const timerEl = container.querySelector('#br-phase-timer');
    const toggleBtn = container.querySelector('#br-toggle');
    const ribsEl = container.querySelector('#br-ribs-group');
    const domeEl = container.querySelector('#br-diaphragm-dome');
    const cycleEl = container.querySelector('#br-cycles');
    if (!titleEl) return;

    titleEl.textContent = running ? phase.label : `准备就绪：${activeMode.name}`;
    titleEl.style.color = running ? phase.color : 'var(--ink-primary)';
    timerEl.textContent = running ? `${secLeft}s` : `${activeMode.phases.map((p) => p.sec).join(' – ')}s`;
    toggleBtn.textContent = running ? '■ 停止呼吸节拍' : '▶ 启动呼吸带练';
    cycleEl.textContent = String(cycleCount);

    const sx = running ? phase.scale : 1;
    if (ribsEl) {
      ribsEl.style.transform = `scale(${sx}, ${1 + (sx - 1) * 0.35})`;
    }
    if (domeEl) {
      const dy = running ? (phase.key === 'inhale' || phase.key === 'hold' ? 14 : -4) : 0;
      domeEl.style.transform = `translateY(${dy}px)`;
    }
  }

  function startPacer() {
    running = true;
    phaseIdx = 0;
    secLeft = activeMode.phases[0].sec;
    playBreathCue(activeMode.phases[0].key);
    updatePacerDom();

    intervalId = setInterval(() => {
      secLeft--;
      if (secLeft <= 0) {
        phaseIdx++;
        if (phaseIdx >= activeMode.phases.length) {
          phaseIdx = 0;
          cycleCount++;
        }
        const nextP = activeMode.phases[phaseIdx];
        secLeft = nextP.sec;
        playBreathCue(nextP.key);
      } else {
        playBreathCue(activeMode.phases[phaseIdx].key === 'pulse' ? 'pulse' : 'tick');
      }
      updatePacerDom();
    }, 1000);
  }

  function gradeEndurance(sec) {
    if (sec < 12) return { tag: 'LV.0 起步', msg: '气息偏短或有漏气：检查是否吸气太浅耸肩，吐气时把牙缝再收窄一点控制细流。' };
    if (sec < 20) return { tag: 'LV.1–2 达标', msg: '稳健入门！已足够应对大多数常规抒情主歌乐句，继续练到 25 秒以上更从容。' };
    if (sec < 30) return { tag: 'LV.3–4 稳健', msg: '出色的气息对抗能力！唱高音长乐句与副歌爆发时已具备充足底气。' };
    return { tag: 'LV.5–6 歌手级', msg: '专业级控气耐力！重点转向将这股平稳气流丝滑迁移到实际带词演唱的弱声与强混中。' };
  }

  function tickStopwatch() {
    if (!swRunning) return;
    swElapsed = (performance.now() - swStart) / 1000;
    const el = container.querySelector('#sw-time');
    if (el) el.textContent = `${swElapsed.toFixed(1)} s`;
    swRaf = requestAnimationFrame(tickStopwatch);
  }

  container.innerHTML = `
    <div class="lab-split">
      <!-- Left: Visual Breathing Pacer -->
      <div class="lab-card">
        <span class="tag tag--teal">可视化肋腹呼吸带练</span>
        <h3 style="margin:6px 0 8px 0;font-size:1.2rem;">腹式呼吸节拍器（Appoggio 对抗训练）</h3>
        <div class="lab-controls-row" id="br-mode-btns">
          ${BREATH_MODES.map(
            (m) => `<button type="button" class="pill-btn ${m.id === activeMode.id ? 'is-active' : ''}" data-bm="${m.id}">${m.name}</button>`
          ).join('')}
        </div>

        <div class="breath-phase-banner">
          <div class="breath-phase-title" id="br-phase-title"></div>
          <div class="breath-phase-timer" id="br-phase-timer"></div>
        </div>

        <div class="stage-box" style="margin-bottom:14px;">
          <svg viewBox="0 0 420 190" role="img" aria-label="横膈膜下沉与360度肋骨扩张动态示意图">
            <rect x="0" y="0" width="420" height="190" rx="8" fill="#faf7f2" />
            <!-- Shoulders stay calm and still -->
            <path d="M 110 42 Q 210 26 310 42" fill="none" stroke="#9e958a" stroke-width="3" stroke-linecap="round" />
            <text x="210" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#786f66" font-family="Noto Sans SC, sans-serif">双肩全程放松下沉 · 不耸肩</text>

            <!-- Expanding lower rib cage -->
            <g id="br-ribs-group" style="transform-origin:210px 104px;transition:transform 0.9s ease;">
              <ellipse cx="210" cy="102" rx="78" ry="48" fill="#e5f0f3" stroke="#1e5c6b" stroke-width="2.4" />
              <path d="M 148 84 Q 210 74 272 84" fill="none" stroke="#1e5c6b" stroke-width="1.6" opacity="0.55" />
              <path d="M 140 102 Q 210 92 280 102" fill="none" stroke="#1e5c6b" stroke-width="1.6" opacity="0.55" />
              <path d="M 148 120 Q 210 112 272 120" fill="none" stroke="#1e5c6b" stroke-width="1.6" opacity="0.55" />
              <!-- Outward arrows -->
              <path d="M 118 102 L 96 102 M 102 96 L 95 102 L 102 108" fill="none" stroke="#1e5c6b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M 302 102 L 324 102 M 318 96 L 325 102 L 318 108" fill="none" stroke="#1e5c6b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            </g>

            <!-- Moving diaphragm dome -->
            <g id="br-diaphragm-dome" style="transition:transform 0.9s ease;">
              <path d="M 138 144 Q 210 116 282 144" fill="none" stroke="#b8432a" stroke-width="4" stroke-linecap="round" />
              <text x="210" y="162" text-anchor="middle" font-size="11" font-weight="700" fill="#b8432a" font-family="Noto Sans SC, sans-serif">横膈膜（吸气下沉 · 唱歌稳托）</text>
            </g>
          </svg>
        </div>

        <p id="br-mode-desc" style="font-size:0.86rem;color:var(--ink-secondary);margin:0 0 12px 0;">${activeMode.desc}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn--primary" id="br-toggle">▶ 启动呼吸带练</button>
          <span style="font-size:0.84rem;color:var(--ink-muted);">本次已完成循环：<strong id="br-cycles" style="font-family:var(--font-mono);color:var(--ink-primary);">0</strong> 轮</span>
        </div>
      </div>

      <!-- Right: Ssss Breath Endurance Timer -->
      <div class="lab-card">
        <span class="tag tag--ochre">气息稳控体能测试</span>
        <h3 style="margin:6px 0 6px 0;font-size:1.2rem;">单口气 <code>Ssss</code> 匀吐耐力计时</h3>
        <p style="font-size:0.87rem;color:var(--ink-secondary);margin:0 0 14px 0;">
          安静深吸一口腹式气，点击开始并稳定发出细长均匀的 <code>Ssss</code> 音（音量不忽大忽小、不猛憋脸红），气尽前瞬间点击停止！
        </p>

        <div style="text-align:center;padding:18px 12px;border-radius:12px;background:var(--bg-canvas);border:1px solid var(--border);margin-bottom:14px;">
          <div id="sw-time" style="font-family:var(--font-mono);font-size:2.5rem;font-weight:800;color:var(--terracotta);line-height:1;">0.0 s</div>
          <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:6px;">参考基准：新手 12–15s · 进阶 20–28s · 歌手级 30s+</div>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:14px;">
          <button type="button" class="btn btn--teal" style="flex:1;" id="sw-toggle">▶ 开始深吸后吐 Ssss</button>
          <button type="button" class="btn btn--ghost" id="sw-reset">重置</button>
        </div>

        <div class="info-card" style="background:var(--bg-canvas);" id="sw-result-box">
          <h4 style="margin:0;">待测评级</h4>
          <p style="font-size:0.85rem;">重点不是拼命憋到缺氧，而是感受<strong>从第 1 秒到最后 1 秒气流声响完全均匀平稳</strong>！</p>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#br-mode-btns').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bm]');
    if (!btn) return;
    stopPacer();
    activeMode = BREATH_MODES.find((m) => m.id === btn.dataset.bm) || BREATH_MODES[0];
    secLeft = activeMode.phases[0].sec;
    container.querySelector('#br-mode-desc').textContent = activeMode.desc;
    container.querySelectorAll('#br-mode-btns .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    updatePacerDom();
  });

  container.querySelector('#br-toggle').addEventListener('click', () => {
    if (running) stopPacer();
    else startPacer();
  });

  const swToggle = container.querySelector('#sw-toggle');
  const swResult = container.querySelector('#sw-result-box');

  swToggle.addEventListener('click', () => {
    if (!swRunning) {
      swRunning = true;
      swStart = performance.now();
      playBreathCue('exhale');
      swToggle.textContent = '■ 气尽停止并查看评级';
      swToggle.className = 'btn btn--primary';
      tickStopwatch();
    } else {
      swRunning = false;
      if (swRaf) cancelAnimationFrame(swRaf);
      swElapsed = (performance.now() - swStart) / 1000;
      container.querySelector('#sw-time').textContent = `${swElapsed.toFixed(1)} s`;
      swToggle.textContent = '▶ 再测一次';
      swToggle.className = 'btn btn--teal';
      const res = gradeEndurance(swElapsed);
      swResult.innerHTML = `
        <div class="info-card__head">
          <h4 style="margin:0;">本次控气评级：${swElapsed.toFixed(1)} 秒</h4>
          <span class="tag tag--sage">${res.tag}</span>
        </div>
        <p style="font-size:0.85rem;">${res.msg}</p>
      `;
    }
  });

  container.querySelector('#sw-reset').addEventListener('click', () => {
    swRunning = false;
    if (swRaf) cancelAnimationFrame(swRaf);
    swElapsed = 0;
    container.querySelector('#sw-time').textContent = '0.0 s';
    swToggle.textContent = '▶ 开始深吸后吐 Ssss';
    swToggle.className = 'btn btn--teal';
    swResult.innerHTML = `
      <h4 style="margin:0;">待测评级</h4>
      <p style="font-size:0.85rem;">重点不是拼命憋到缺氧，而是感受<strong>从第 1 秒到最后 1 秒气流声响完全均匀平稳</strong>！</p>
    `;
  });

  updatePacerDom();
}
