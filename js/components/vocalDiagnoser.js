/**
 * 六维唱功自测雷达图（中立 2.0 初始对称六边形，无任何个人水平预设）
 * + 每日科学开嗓/冷身打卡清单与每周干声录音复盘清单（localStorage 持久化）
 */

const CHECK_KEY = 'vocal_mastery_checks_v1';

const AXES = [
  {
    key: 'breath',
    label: '气息支撑',
    advice: '每天做 4 分钟“4-4-8 肋腹匀吐 Ssss”与唇颤音，确保吸气沉肩扩肋、尾音稳托不塌胸。'
  },
  {
    key: 'pitch',
    label: '音准与乐感',
    advice: '配合本站练声机单音模唱 + Singing Carrots 网页实时音准仪，每周录 1 次无原唱清唱纠偏。'
  },
  {
    key: 'closure',
    label: '闭合与放松',
    advice: '优先练轻柔气泡音 + Ma/Ge 五度音阶，消除漏气虚飘和伸脖子挤卡，保证连唱 30 分钟喉咙轻松。'
  },
  {
    key: 'mix',
    label: '混声换声区',
    advice: '每天用 Nay / Mum / Gug 练 1.5 八度阶梯跨桥，并结合“高音母音修饰”告别换声点破音。'
  },
  {
    key: 'resonance',
    label: '共鸣与音色',
    advice: '通过 Ng 哼鸣找面罩前焦点，胸腔稳低中音、软腭微抬开高音，让声音立体圆润告别大白嗓。'
  },
  {
    key: 'expression',
    label: '律动与情感',
    advice: '拆解主歌到副歌的强弱动态（气声→平衡实声→强混），慢速练准五声音阶转音与自然放松颤音。'
  }
];

const PRESETS = [
  { name: '零基础参考 (LV.0–1)', scores: [1.0, 1.5, 1.0, 0.5, 1.0, 1.5] },
  { name: '中级进阶参考 (LV.3)', scores: [3.2, 3.5, 3.0, 2.8, 3.0, 3.2] },
  { name: '业余高阶参考 (LV.5)', scores: [5.0, 5.2, 5.0, 4.8, 5.0, 5.2] }
];

const DAILY_ITEMS = [
  '练前 2 小时喝足常温水，避开冰饮与暴力清嗓',
  '3 分钟腹式呼吸与 Ssss 匀吐（沉肩、下肋 360° 扩张）',
  '4 分钟 SOVT 唇颤音（Brrr）或细吸管水中吹泡滑音热身',
  '5 分钟面罩哼鸣（Ng）+ 1.5 八度混声阶梯（不硬顶挤嗓）',
  '练后 3 分钟轻柔高→低滑音冷身（Cool-down）保护声带弹性'
];

const RECORD_ITEMS = [
  '录一段 60 秒不加修音的纯干声，闭眼检查长音音准是否偏低/漂移',
  '听气口位置：换气是否仓促刺耳、长句尾音有没有掉气虚弱',
  '听换声区衔接：进入副歌高音时是否突然变紧刺耳或断层',
  '听强弱对比：主歌和副歌的音量、气声与咬字层次是否拉开差距'
];

function estimateLevel(avg) {
  if (avg < 1.0) return { code: 'LV.0 零基础破冰', desc: '建议先集中攻克腹式呼吸、单音模唱与唇颤音放松，暂不硬冲高音。' };
  if (avg < 2.0) return { code: 'LV.1 胸声与吐字', desc: '重点稳固中音区平衡闭合与自然拆字，建立舒适不累嗓的胸声底座。' };
  if (avg < 3.0) return { code: 'LV.2 头声与共鸣', desc: '继续开发闭合头声与面罩共鸣，用滑音打通胸声与头声的边界。' };
  if (avg < 4.0) return { code: 'LV.3 混声破局期', desc: '正处于攻克换声区的关键分水岭！坚持 1.5 八度混声与高音母音修饰。' };
  if (avg < 4.8) return { code: 'LV.4 音色与乐感', desc: '基本功已较扎实，重点雕琢强弱动态、律动 Groove、自然颤音与转音细节。' };
  if (avg < 5.5) return { code: 'LV.5 高阶技巧期', desc: '已进入业余高阶梯队！可安全深耕强混 Belting、复杂转音或美声/音乐剧曲目。' };
  return { code: 'LV.6 业余天花板', desc: '准演出/录音棚级全面掌控！专注个人艺术风格、完整曲目库与终身嗓音续航。' };
}

export function initVocalDiagnoser(container) {
  // Neutral symmetric default across all 6 axes (no user-specific bias)
  const scores = [2.0, 2.0, 2.0, 2.0, 2.0, 2.0];

  let checks = {};
  try {
    checks = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}');
  } catch {
    checks = {};
  }

  function saveChecks() {
    try {
      localStorage.setItem(CHECK_KEY, JSON.stringify(checks));
    } catch {
      // ignore storage errors
    }
  }

  function renderRadarSvg() {
    const cx = 175;
    const cy = 165;
    const maxR = 108;
    const rings = [1, 2, 3, 4, 5, 6];

    const pointAt = (axisIdx, val) => {
      const angle = -Math.PI / 2 + (axisIdx * 2 * Math.PI) / 6;
      const r = (val / 6) * maxR;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    };

    const ringPolys = rings
      .map((rVal) => {
        const pts = AXES.map((_, i) => pointAt(i, rVal).map((n) => n.toFixed(1)).join(',')).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="${rVal === 6 ? '#cfc4b2' : '#e5ddd0'}" stroke-width="${rVal === 6 ? 1.4 : 1}" />`;
      })
      .join('');

    const spokes = AXES.map((ax, i) => {
      const [x2, y2] = pointAt(i, 6);
      const [lx, ly] = pointAt(i, 7.25);
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#dfd7c9" stroke-width="1" />
        <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1c1917" font-family="Noto Sans SC, sans-serif">${ax.label}</text>
      `;
    }).join('');

    const dataPts = scores.map((val, i) => pointAt(i, val).map((n) => n.toFixed(1)).join(',')).join(' ');
    const dots = scores
      .map((val, i) => {
        const [x, y] = pointAt(i, val);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#b8432a" stroke="#ffffff" stroke-width="1.6" />`;
      })
      .join('');

    return `
      <svg viewBox="0 0 350 330" role="img" aria-label="六维唱功能力雷达图">
        ${ringPolys}
        ${spokes}
        <polygon points="${dataPts}" fill="rgba(184, 67, 42, 0.22)" stroke="#b8432a" stroke-width="2.4" stroke-linejoin="round" />
        ${dots}
      </svg>
    `;
  }

  function updateAnalysis() {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const est = estimateLevel(avg);

    container.querySelector('#vd-radar').innerHTML = renderRadarSvg();
    container.querySelector('#vd-level-code').textContent = est.code;
    container.querySelector('#vd-avg-score').textContent = avg.toFixed(1);
    container.querySelector('#vd-level-desc').textContent = est.desc;

    // Top 2 lowest axes as priority bottlenecks
    const sorted = AXES.map((ax, i) => ({ ...ax, score: scores[i] })).sort((a, b) => a.score - b.score);
    const bottlenecks = sorted.slice(0, 2);
    container.querySelector('#vd-bottlenecks').innerHTML = bottlenecks
      .map(
        (b, idx) => `
        <div class="diagram-point" style="margin-top:8px;">
          <strong>优先短板 #${idx + 1}：${b.label}（${b.score.toFixed(1)} 分）</strong>
          ${b.advice}
        </div>
      `
      )
      .join('');

    scores.forEach((s, i) => {
      const valEl = container.querySelector(`#vd-val-${i}`);
      const sliderEl = container.querySelector(`#vd-slider-${i}`);
      if (valEl) valEl.textContent = `${s.toFixed(1)} / 6.0`;
      if (sliderEl && Number(sliderEl.value) !== s) sliderEl.value = String(s);
    });
  }

  function renderChecklists() {
    const dailyDone = DAILY_ITEMS.filter((_, i) => checks[`daily_${i}`]).length;
    const recDone = RECORD_ITEMS.filter((_, i) => checks[`rec_${i}`]).length;

    container.querySelector('#vd-daily-count').textContent = `${dailyDone} / ${DAILY_ITEMS.length}`;
    container.querySelector('#vd-rec-count').textContent = `${recDone} / ${RECORD_ITEMS.length}`;

    container.querySelector('#vd-daily-list').innerHTML = DAILY_ITEMS.map((txt, i) => {
      const key = `daily_${i}`;
      const done = Boolean(checks[key]);
      return `
        <li>
          <label class="checklist-item ${done ? 'is-done' : ''}">
            <input type="checkbox" data-chk="${key}" ${done ? 'checked' : ''} />
            <span>${txt}</span>
          </label>
        </li>
      `;
    }).join('');

    container.querySelector('#vd-rec-list').innerHTML = RECORD_ITEMS.map((txt, i) => {
      const key = `rec_${i}`;
      const done = Boolean(checks[key]);
      return `
        <li>
          <label class="checklist-item ${done ? 'is-done' : ''}">
            <input type="checkbox" data-chk="${key}" ${done ? 'checked' : ''} />
            <span>${txt}</span>
          </label>
        </li>
      `;
    }).join('');
  }

  container.innerHTML = `
    <div class="diagnoser-grid">
      <div class="lab-card">
        <span class="tag tag--terracotta">客观六维自评（默认中立起步）</span>
        <h3 style="margin:6px 0 8px 0;font-size:1.2rem;">拖动滑块生成你的个人唱功诊断</h3>
        <div class="lab-controls-row" id="vd-presets">
          ${PRESETS.map((p, idx) => `<button type="button" class="pill-btn" data-preset="${idx}">${p.name}</button>`).join('')}
        </div>
        <div class="slider-list">
          ${AXES.map(
            (ax, i) => `
            <div>
              <div class="slider-item__top">
                <label for="vd-slider-${i}"><strong>${ax.label}</strong></label>
                <span class="slider-item__score" id="vd-val-${i}">2.0 / 6.0</span>
              </div>
              <input type="range" class="quiz-slider" id="vd-slider-${i}" data-axis="${i}" min="0" max="6" step="0.5" value="2" />
            </div>
          `
          ).join('')}
        </div>
      </div>

      <div class="lab-card">
        <div class="radar-wrap">
          <div id="vd-radar"></div>
          <div style="text-align:center;">
            <span class="tag tag--ochre">综合评估定位</span>
            <div style="font-family:var(--font-display);font-size:1.4rem;font-weight:700;margin:6px 0 2px;" id="vd-level-code"></div>
            <div style="font-family:var(--font-mono);font-size:0.86rem;color:var(--ink-muted);">六维综合均分：<strong id="vd-avg-score" style="color:var(--terracotta);">2.0</strong> / 6.0</div>
            <p id="vd-level-desc" style="font-size:0.88rem;color:var(--ink-secondary);margin:8px 0 0 0;"></p>
          </div>
        </div>
        <div id="vd-bottlenecks" style="margin-top:12px;"></div>
      </div>
    </div>

    <div class="card-grid-2" style="margin-top:24px;">
      <div class="lab-card">
        <div class="info-card__head">
          <h3 style="margin:0;font-size:1.12rem;">每日 15 分钟科学开嗓与冷身打卡</h3>
          <span class="tag tag--sage" id="vd-daily-count">0 / 5</span>
        </div>
        <ul class="checklist" id="vd-daily-list"></ul>
      </div>
      <div class="lab-card">
        <div class="info-card__head">
          <h3 style="margin:0;font-size:1.12rem;">每周手机干声录音复盘清单</h3>
          <span class="tag tag--teal" id="vd-rec-count">0 / 4</span>
        </div>
        <ul class="checklist" id="vd-rec-list"></ul>
      </div>
    </div>
  `;

  container.addEventListener('input', (e) => {
    const slider = e.target.closest('[data-axis]');
    if (!slider) return;
    const idx = Number(slider.dataset.axis);
    scores[idx] = Number(slider.value);
    updateAnalysis();
  });

  container.querySelector('#vd-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    const preset = PRESETS[Number(btn.dataset.preset)];
    preset.scores.forEach((v, i) => {
      scores[i] = v;
    });
    updateAnalysis();
  });

  container.addEventListener('change', (e) => {
    const box = e.target.closest('[data-chk]');
    if (!box) return;
    checks[box.dataset.chk] = box.checked;
    saveChecks();
    renderChecklists();
  });

  updateAnalysis();
  renderChecklists();
}
