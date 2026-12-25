/**
 * 交互式音域图谱 & 换声区（Passaggio）定位器 + 个人舒适音域自测
 * 覆盖 C2–C6 四组八度、6 大标准声部（男低/男中/男高/女低/女中/女高）实时发声对比
 */

import { playVocalPianoNote, midiToName } from '../audioEngine.js';

const VOICE_TYPES = [
  {
    id: 'bass',
    group: 'male',
    name: '男低音 (Bass)',
    range: [40, 64],      // E2 - E4
    chest: [40, 58],      // E2 - Bb3
    passaggio: [58, 63],  // Bb3 - Eb4
    head: [63, 67],       // Eb4 - G4
    desc: '低音区浑厚如大提琴，胸腔共鸣天生饱满；流行歌通常需降 2–4 个半音进入最美黄金区。',
    singers: '代表参考：赵鹏、王晰、Johnny Cash'
  },
  {
    id: 'baritone',
    group: 'male',
    name: '男中音 (Baritone)',
    range: [45, 69],      // A2 - A4
    chest: [45, 61],      // A2 - C#4
    passaggio: [61, 66],  // C#4 - F#4
    head: [66, 72],       // F#4 - C5
    desc: '最常见的男性声部！中音温暖极富叙事磁性，攻克 D4–F#4 混声桥后即可通吃绝大部分华语流行。',
    singers: '代表参考：陈奕迅、李荣浩、毛不易、Frank Sinatra'
  },
  {
    id: 'tenor',
    group: 'male',
    name: '男高音 (Tenor)',
    range: [48, 74],      // C3 - D5
    chest: [48, 64],      // C3 - E4
    passaggio: [64, 69],  // E4 - A4
    head: [69, 76],       // A4 - E5
    desc: '声线明亮具穿透力，换声区偏高（约 E4–A4），打通强混后可轻松驾驭高燃副歌与歌剧 High C。',
    singers: '代表参考：林俊杰、张杰、Bruno Mars、Pavarotti'
  },
  {
    id: 'alto',
    group: 'female',
    name: '女低音 (Alto / Contralto)',
    range: [53, 76],      // F3 - E5
    chest: [53, 67],      // F3 - G4
    passaggio: [67, 72],  // G4 - C5
    head: [72, 77],       // C5 - F5
    desc: '极具辨识度的醇厚磁性女声，中低音区极具爵士、R&B 与抒情故事感，换声区约 G4–C5。',
    singers: '代表参考：蔡琴、梅艳芳、Adele、Amy Winehouse'
  },
  {
    id: 'mezzo',
    group: 'female',
    name: '女中音 (Mezzo-Soprano)',
    range: [57, 81],      // A3 - A5
    chest: [57, 69],      // A3 - A4
    passaggio: [69, 74],  // A4 - D5
    head: [74, 81],       // D5 - A5
    desc: '最广泛的女性流行与音乐剧黄金声部！兼具胸声爆发力与头声甜美通透感，核心混声区在 A4–D5。',
    singers: '代表参考：邓紫棋、田馥甄、Lady Gaga、Beyoncé'
  },
  {
    id: 'soprano',
    group: 'female',
    name: '女高音 (Soprano)',
    range: [60, 84],      // C4 - C6
    chest: [60, 71],      // C4 - B4
    passaggio: [71, 76],  // B4 - E5
    head: [76, 84],       // E5 - C6
    desc: '高音区清澈空灵、头腔共鸣极易出彩，适合抒情高音流行、古风仙侠、美声花腔与音乐剧 Legit。',
    singers: '代表参考：张靓颖、周深（反串女高音域）、Ariana Grande、Mariah Carey'
  }
];

const RULER_MIN = 36; // C2
const RULER_MAX = 84; // C6

export function initRangeLab(container, initialVoice = 'male') {
  let activeVoiceId = initialVoice === 'male' ? 'baritone' : 'mezzo';
  let userLow = initialVoice === 'male' ? 45 : 57;   // A2 / A3
  let userHigh = initialVoice === 'male' ? 67 : 76;  // G4 / E5
  let pickTarget = null; // 'low' | 'high' | null

  function midiToX(midi, padL = 136, barW = 520) {
    return padL + ((midi - RULER_MIN) / (RULER_MAX - RULER_MIN)) * barW;
  }

  function renderMapSvg() {
    const padL = 136;
    const barW = 520;
    const totalW = padL + barW + 24;
    const rowH = 34;
    const topY = 44;
    const totalH = topY + VOICE_TYPES.length * rowH + 56;

    // Octave vertical grid lines C2, C3, C4, C5, C6
    const octaves = [36, 48, 60, 72, 84];
    const gridSvg = octaves
      .map((m) => {
        const x = midiToX(m, padL, barW);
        const isMiddleC = m === 60;
        return `
          <line x1="${x}" y1="${topY - 12}" x2="${x}" y2="${topY + VOICE_TYPES.length * rowH + 6}" stroke="${isMiddleC ? '#b8432a' : '#ddd4c5'}" stroke-width="${isMiddleC ? 1.8 : 1}" stroke-dasharray="${isMiddleC ? '' : '3 3'}" />
          <text x="${x}" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="${isMiddleC ? '#b8432a' : '#786f66'}" font-family="JetBrains Mono, monospace">${midiToName(m)}${isMiddleC ? ' (中央C)' : ''}</text>
        `;
      })
      .join('');

    const rowsSvg = VOICE_TYPES.map((vt, idx) => {
      const y = topY + idx * rowH;
      const isAct = vt.id === activeVoiceId;
      const xChest0 = midiToX(vt.chest[0], padL, barW);
      const xChest1 = midiToX(vt.chest[1], padL, barW);
      const xPass0 = midiToX(vt.passaggio[0], padL, barW);
      const xPass1 = midiToX(vt.passaggio[1], padL, barW);
      const xHead0 = midiToX(vt.head[0], padL, barW);
      const xHead1 = midiToX(vt.head[1], padL, barW);

      return `
        <g data-vtype="${vt.id}" style="cursor:pointer;">
          <rect x="4" y="${y}" width="${totalW - 8}" height="${rowH - 4}" rx="6" fill="${isAct ? '#faebe7' : 'transparent'}" stroke="${isAct ? '#e5b8ad' : 'transparent'}" />
          <text x="14" y="${y + 19}" font-size="11.5" font-weight="${isAct ? '700' : '600'}" fill="${isAct ? '#93321d' : '#1c1917'}" font-family="Noto Sans SC, sans-serif">${vt.name}</text>
          <!-- Chest band -->
          <rect x="${xChest0}" y="${y + 7}" width="${Math.max(4, xChest1 - xChest0)}" height="16" rx="3" fill="#b8432a" opacity="${isAct ? '0.92' : '0.52'}" />
          <!-- Passaggio / Mix bridge -->
          <rect x="${xPass0}" y="${y + 7}" width="${Math.max(4, xPass1 - xPass0)}" height="16" rx="2" fill="#b87d22" opacity="${isAct ? '0.96' : '0.62'}" />
          <!-- Head band -->
          <rect x="${xHead0}" y="${y + 7}" width="${Math.max(4, xHead1 - xHead0)}" height="16" rx="3" fill="#1e5c6b" opacity="${isAct ? '0.92' : '0.52'}" />
        </g>
      `;
    }).join('');

    // User self-tested range overlay bar at bottom
    const userY = topY + VOICE_TYPES.length * rowH + 18;
    const ux0 = midiToX(userLow, padL, barW);
    const ux1 = midiToX(userHigh, padL, barW);

    // Clickable reference white notes along the ruler (every 2 semitones / C D E F G A B)
    const clickableNotes = [];
    for (let m = RULER_MIN; m <= RULER_MAX; m++) {
      if ([0, 2, 4, 5, 7, 9, 11].includes(m % 12)) clickableNotes.push(m);
    }
    const dotsSvg = clickableNotes
      .map((m) => {
        const x = midiToX(m, padL, barW);
        const isEdge = m === userLow || m === userHigh;
        return `
          <g class="range-dot" data-midi="${m}" style="cursor:pointer;">
            <circle cx="${x}" cy="${userY + 12}" r="${isEdge ? 6.5 : 4}" fill="${isEdge ? '#2d6a4f' : '#ffffff'}" stroke="#2d6a4f" stroke-width="1.6" />
          </g>
        `;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${totalW} ${totalH}" role="img" aria-label="六大声部音域与换声区分布图谱">
        ${gridSvg}
        ${rowsSvg}
        <text x="14" y="${userY + 16}" font-size="11.5" font-weight="700" fill="#2d6a4f" font-family="Noto Sans SC, sans-serif">我的测试音域</text>
        <line x1="${padL}" y1="${userY + 12}" x2="${padL + barW}" y2="${userY + 12}" stroke="#d8cfc0" stroke-width="4" stroke-linecap="round" />
        <line x1="${ux0}" y1="${userY + 12}" x2="${ux1}" y2="${userY + 12}" stroke="#2d6a4f" stroke-width="8" stroke-linecap="round" opacity="0.72" />
        ${dotsSvg}
      </svg>
    `;
  }

  function estimateVoiceType(low, high) {
    const mid = (low + high) / 2;
    let best = VOICE_TYPES[0];
    let bestDist = Infinity;
    VOICE_TYPES.forEach((vt) => {
      const vtMid = (vt.range[0] + vt.range[1]) / 2;
      const d = Math.abs(mid - vtMid);
      if (d < bestDist) {
        bestDist = d;
        best = vt;
      }
    });
    return best;
  }

  function render() {
    const activeVt = VOICE_TYPES.find((v) => v.id === activeVoiceId) || VOICE_TYPES[1];
    const spanOctaves = ((userHigh - userLow) / 12).toFixed(2);
    const matchedVt = estimateVoiceType(userLow, userHigh);

    container.innerHTML = `
      <div class="lab-card">
        <div class="lab-header">
          <div>
            <span class="tag tag--teal">全声部 C2–C6 可视化对比</span>
            <h3 style="margin:6px 0 4px 0;font-size:1.22rem;">六大声部音域图谱 &amp; 换声区（Passaggio）定位器</h3>
            <p style="margin:0;font-size:0.88rem;color:var(--ink-secondary);">点击任意声部查看胸声/换声桥/头声分界；点击底部绿色音符圆点可即时发声试唱，标定你的舒适音域！</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="tag tag--terracotta">■ 胸声区</span>
            <span class="tag tag--ochre">■ 换声混声桥</span>
            <span class="tag tag--teal">■ 头声区</span>
          </div>
        </div>

        <div class="lab-controls-row" id="rl-type-btns">
          ${VOICE_TYPES.map(
            (v) => `<button type="button" class="pill-btn ${v.group === 'female' ? 'pill-btn--teal' : ''} ${v.id === activeVoiceId ? 'is-active' : ''}" data-vt="${v.id}">${v.name}</button>`
          ).join('')}
        </div>

        <div class="piano-scroll-wrap" id="rl-svg-wrap">
          ${renderMapSvg()}
        </div>

        <div class="lab-split lab-split--even" style="margin-top:18px;">
          <div class="info-card" style="background:var(--bg-canvas);">
            <div class="info-card__head">
              <h4 style="margin:0;">${activeVt.name}</h4>
              <span class="tag tag--ochre">换声区：${midiToName(activeVt.passaggio[0])} – ${midiToName(activeVt.passaggio[1])}</span>
            </div>
            <p style="font-size:0.87rem;">${activeVt.desc}</p>
            <p style="font-size:0.84rem;color:var(--ink-muted);">${activeVt.singers}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" class="btn btn--ghost btn--sm" id="rl-play-low">🔊 听低音边界 (${midiToName(activeVt.range[0])})</button>
              <button type="button" class="btn btn--primary btn--sm" id="rl-play-pass">🔊 听核心换声点 (${midiToName(activeVt.passaggio[0])}→${midiToName(activeVt.passaggio[1])})</button>
              <button type="button" class="btn btn--teal btn--sm" id="rl-play-high">🔊 听高音边界 (${midiToName(activeVt.head[1])})</button>
            </div>
          </div>

          <div class="info-card">
            <div class="info-card__head">
              <h4 style="margin:0;">自测我的舒适音域</h4>
              <span class="tag tag--sage">${midiToName(userLow)} – ${midiToName(userHigh)}（${spanOctaves} 八度）</span>
            </div>
            <p style="font-size:0.85rem;">先点下方按钮，再点击图谱底部绿色标尺上的任意白键试唱定标（选“不挤嗓、能稳唱”的舒适边界）：</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn ${pickTarget === 'low' ? 'btn--primary' : 'btn--ghost'} btn--sm" id="rl-pick-low">
                ${pickTarget === 'low' ? '● 请在上方点选最低舒适音…' : `设定最低舒适音 (${midiToName(userLow)})`}
              </button>
              <button type="button" class="btn ${pickTarget === 'high' ? 'btn--teal' : 'btn--ghost'} btn--sm" id="rl-pick-high">
                ${pickTarget === 'high' ? '● 请在上方点选最高舒适音…' : `设定最高舒适音 (${midiToName(userHigh)})`}
              </button>
            </div>
            <div class="info-card__tip">
              最接近参考声部：<strong>${matchedVt.name}</strong>；你的重点混声突破区大约在 <strong>${midiToName(matchedVt.passaggio[0])} – ${midiToName(matchedVt.passaggio[1])}</strong>。普通人经过科学训练普遍可达到 2.0–2.5 个实用八度！
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#rl-type-btns').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vt]');
      if (!btn) return;
      activeVoiceId = btn.dataset.vt;
      render();
    });

    container.querySelector('#rl-svg-wrap').addEventListener('click', (e) => {
      const row = e.target.closest('[data-vtype]');
      if (row) {
        activeVoiceId = row.dataset.vtype;
        render();
        return;
      }
      const dot = e.target.closest('.range-dot');
      if (dot) {
        const midi = Number(dot.dataset.midi);
        playVocalPianoNote(midi, { duration: 1.0, volume: 0.3 });
        if (pickTarget === 'low') {
          userLow = Math.min(midi, userHigh - 5);
          pickTarget = null;
          render();
        } else if (pickTarget === 'high') {
          userHigh = Math.max(midi, userLow + 5);
          pickTarget = null;
          render();
        }
      }
    });

    container.querySelector('#rl-play-low').addEventListener('click', () => {
      playVocalPianoNote(activeVt.range[0], { duration: 1.1, volume: 0.3 });
    });
    container.querySelector('#rl-play-pass').addEventListener('click', () => {
      playVocalPianoNote(activeVt.passaggio[0], { duration: 0.7, volume: 0.28, delay: 0 });
      playVocalPianoNote(activeVt.passaggio[1], { duration: 1.0, volume: 0.28, delay: 0.55 });
    });
    container.querySelector('#rl-play-high').addEventListener('click', () => {
      playVocalPianoNote(activeVt.head[1], { duration: 1.1, volume: 0.28 });
    });

    container.querySelector('#rl-pick-low').addEventListener('click', () => {
      pickTarget = pickTarget === 'low' ? null : 'low';
      render();
    });
    container.querySelector('#rl-pick-high').addEventListener('click', () => {
      pickTarget = pickTarget === 'high' ? null : 'high';
      render();
    });
  }

  render();

  return {
    setVoiceMode(mode) {
      activeVoiceId = mode === 'male' ? 'baritone' : 'mezzo';
      userLow = mode === 'male' ? 45 : 57;
      userHigh = mode === 'male' ? 67 : 76;
      pickTarget = null;
      render();
    }
  };
}
