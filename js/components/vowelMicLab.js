/**
 * 流行高音母音修饰（Vowel Modification）交互诊断仪 + 麦克风距离与近讲效应动态模拟器
 */

import { playVocalPianoNote } from '../audioEngine.js';

const VOWELS = [
  {
    id: 'a',
    symbol: 'a（啊 / 爱）',
    midi: 65,
    problem: '高音极易横向咧嘴扯大，导致喉结瞬间上蹿、声音发白发扁刺耳。',
    modifyTo: '向 <code>uh / o</code>（微圆纵向“哦”）过渡',
    mouth: '下巴自然垂直松落约两指宽，嘴角轻微向中间聚拢，绝不咧嘴笑扯。',
    example: '如唱“爱（ài）”高音时，心里想成偏立体的“奥-衣”，声音瞬间饱满减压！'
  },
  {
    id: 'e',
    symbol: 'e / ei（黑 / 谁）',
    midi: 67,
    problem: '口腔过于扁窄、舌背僵硬紧绷，高音像被夹住一样单薄尖锐。',
    modifyTo: '向 <code>eh / ɛ</code>（英语 bed 的宽松短音）放松',
    mouth: '舌尖轻抵下齿，口腔后部像含了一小口温空气般微抬软腭打开。',
    example: '如唱“谁（shéi）”高音副歌，别咬死紧绷的“诶”，微松下巴立刻宽厚！'
  },
  {
    id: 'i',
    symbol: 'i（你 / 离）',
    midi: 69,
    problem: '所有元音里舌位最高、咽腔最窄，是初学者高音“卡壳破音头号元凶”！',
    modifyTo: '向 <code>ih / ü</code>（英语 sit 或微圆“鱼”）微调',
    mouth: '嘴唇极其轻微地向前微嘟收圆，给前口腔留出共鸣通道，避免死咧牙龈。',
    example: '如唱“你（nǐ）”上高音，微带一点 <code>ü</code> 的圆润空间，清晰不失字还无比省力！'
  },
  {
    id: 'o',
    symbol: 'o（我 / 走）',
    midi: 64,
    problem: '容易把嘴撅太紧或压低舌根，导致声音闷在后咽壁发“嗡嗡含糊声”。',
    modifyTo: '保持明亮靠前焦点，微向 <code>aw</code> 纵向打开',
    mouth: '保持上齿微露的微笑内腔，焦点放在硬腭前上方，让暗沉的 o 带上高音光泽。',
    example: '如唱“我（wǒ）”高潮长音，别缩舌根！想象声音从眉心往前送出。'
  },
  {
    id: 'u',
    symbol: 'u（哭 / 路）',
    midi: 66,
    problem: '唇形过小闭死容易憋气，或者声音直接滑掉成毫无穿透力的虚假声。',
    modifyTo: '高音微向 <code>oo → oh</code>（放宽内腔、保留唇圆）',
    mouth: '外唇柔和微圆不僵硬，口腔内部比平时说话稍微立起来，保持声带闭合芯子。',
    example: '如唱“不哭（kū）”，用轻巧的 <code>u</code> 引入头声后再微展内腔，瞬间清澈抓耳。'
  }
];

export function initVowelMicLab(container) {
  let activeVowel = VOWELS[0];
  let micCm = 12;

  function getMicZone(cm) {
    if (cm <= 6) {
      return {
        label: '近距离亲密贴麦（3–6 cm）',
        tag: 'tag--terracotta',
        color: '#b8432a',
        useCase: '极轻柔的主歌私语、气声（Subtone）与低音磁性叙事',
        effect: '触发显著“近讲效应”（低频温暖厚重），极小音量也能录进电影级呼吸细节；但严禁在此距离唱强混爆发高音，否则极易爆麦破音！'
      };
    }
    if (cm <= 15) {
      return {
        label: '黄金平衡录音距（7–15 cm）',
        tag: 'tag--sage',
        color: '#2d6a4f',
        useCase: '绝大多数正常中音叙事、平衡混声与常规流行主副歌',
        effect: '频率响应最自然均衡，直达声清晰且不易收到过多房间杂音。记得在嘴和话筒中间放置防喷罩，并让麦头略偏 15° 避开直吹气流。'
      };
    }
    return {
      label: '高声压拉麦缓冲距（16–25 cm）',
      tag: 'tag--teal',
      color: '#1e5c6b',
      useCase: '高潮副歌强混（Belting）、摇滚撕裂音与美声大动态高音',
      effect: '高音音量飙升时自然微退半步或顺势拉远手持麦，为大声压留出空气缓冲，防止录音削波失真（Clipping），让声音听起来更有空间感！'
    };
  }

  function renderMicSvg(cm) {
    const zone = getMicZone(cm);
    // Map 3..25 cm to x position of mic (175..330)
    const micX = Math.round(168 + ((cm - 3) / 22) * 165);
    const popX = Math.max(145, micX - 36);
    const waveR1 = Math.max(22, (micX - 108) * 0.4);
    const waveR2 = Math.max(40, (micX - 108) * 0.72);

    return `
      <svg viewBox="0 0 400 175" role="img" aria-label="麦克风距离与声压动态关系示意图">
        <rect x="0" y="0" width="400" height="175" rx="8" fill="#faf7f2" />
        <!-- Distance ruler -->
        <line x1="108" y1="146" x2="${micX}" y2="146" stroke="${zone.color}" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="108" cy="146" r="3.5" fill="${zone.color}" />
        <circle cx="${micX}" cy="146" r="3.5" fill="${zone.color}" />
        <text x="${(108 + micX) / 2}" y="164" text-anchor="middle" font-size="11.5" font-weight="700" fill="${zone.color}" font-family="JetBrains Mono, monospace">距离 ≈ ${cm} cm</text>

        <!-- Stylized singer side profile -->
        <g fill="#f2ece2" stroke="#1c1917" stroke-width="2">
          <path d="M 48 130 C 48 102 44 60 66 44 C 86 30 105 44 106 66 L 114 78 L 106 84 L 107 96 C 107 104 99 108 92 108 L 88 130" />
        </g>
        <circle cx="94" cy="64" r="2.6" fill="#1c1917" />
        <text x="68" y="164" text-anchor="middle" font-size="10.5" fill="#786f66" font-family="Noto Sans SC, sans-serif">歌者嘴部</text>

        <!-- Sound waves -->
        <path d="M ${108 + waveR1 * 0.45} ${88 - waveR1 * 0.45} A ${waveR1} ${waveR1} 0 0 1 ${108 + waveR1 * 0.45} ${88 + waveR1 * 0.45}" fill="none" stroke="${zone.color}" stroke-width="2.2" opacity="0.7" />
        <path d="M ${108 + waveR2 * 0.45} ${88 - waveR2 * 0.45} A ${waveR2} ${waveR2} 0 0 1 ${108 + waveR2 * 0.45} ${88 + waveR2 * 0.45}" fill="none" stroke="${zone.color}" stroke-width="1.8" opacity="0.45" />

        <!-- Pop filter -->
        <line x1="${popX}" y1="62" x2="${popX}" y2="112" stroke="#4d453e" stroke-width="3.5" stroke-linecap="round" />
        <text x="${popX}" y="53" text-anchor="middle" font-size="9.5" fill="#786f66" font-family="Noto Sans SC, sans-serif">防喷罩</text>

        <!-- Studio Condenser Mic -->
        <rect x="${micX - 10}" y="56" width="20" height="44" rx="10" fill="#1c1917" />
        <rect x="${micX - 10}" y="56" width="20" height="20" rx="10" fill="#b87d22" />
        <line x1="${micX}" y1="100" x2="${micX}" y2="132" stroke="#4d453e" stroke-width="3" />
        <text x="${micX}" y="46" text-anchor="middle" font-size="10" font-weight="700" fill="#1c1917" font-family="Noto Sans SC, sans-serif">麦克风</text>
      </svg>
    `;
  }

  function render() {
    const zone = getMicZone(micCm);
    container.innerHTML = `
      <div class="lab-split lab-split--even">
        <!-- Left: Vowel Modification Explorer -->
        <div class="lab-card">
          <span class="tag tag--terracotta">高音防挤卡核心密码</span>
          <h3 style="margin:6px 0 6px 0;font-size:1.18rem;">交互式高音母音修饰诊断仪</h3>
          <p style="font-size:0.86rem;color:var(--ink-secondary);margin:0 0 12px 0;">
            同样的高音，唱“啊/你/谁”为什么有的字轻松、有的字瞬间卡破？点击下方 5 大核心元音，掌握职业歌手的微调口诀：
          </p>

          <div class="lab-controls-row" id="vm-vowels">
            ${VOWELS.map(
              (v) => `<button type="button" class="pill-btn ${v.id === activeVowel.id ? 'is-active' : ''}" data-vw="${v.id}">${v.symbol}</button>`
            ).join('')}
          </div>

          <div class="info-card" style="background:var(--bg-canvas);">
            <div class="info-card__head">
              <h4 style="margin:0;">母音 ${activeVowel.symbol}</h4>
              <button type="button" class="btn btn--ghost btn--sm" id="vm-hear-btn">🔊 听换声区示范音</button>
            </div>
            <p style="font-size:0.86rem;"><strong style="color:var(--danger);">常见痛点：</strong>${activeVowel.problem}</p>
            <p style="font-size:0.86rem;"><strong style="color:var(--sage);">高音修饰方向：</strong>${activeVowel.modifyTo}</p>
            <p style="font-size:0.86rem;"><strong>口型与舌位：</strong>${activeVowel.mouth}</p>
            <div class="info-card__tip">${activeVowel.example}</div>
          </div>
        </div>

        <!-- Right: Mic Technique Visualizer -->
        <div class="lab-card">
          <span class="tag ${zone.tag}">${zone.label}</span>
          <h3 style="margin:6px 0 6px 0;font-size:1.18rem;">流行麦克风距离与声压动态演示</h3>
          <p style="font-size:0.86rem;color:var(--ink-secondary);margin:0 0 12px 0;">
            拖动下方滑块模拟从主歌贴麦到副歌爆发拉麦，直观理解“用距离掌控动态”而不靠嗓子蛮力硬拼：
          </p>

          <div class="stage-box" style="margin-bottom:12px;">
            ${renderMicSvg(micCm)}
          </div>

          <div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--ink-muted);margin-bottom:4px;">
              <span>3 cm 贴麦气声</span>
              <span>12 cm 黄金平衡</span>
              <span>25 cm 爆发拉麦</span>
            </div>
            <input type="range" class="quiz-slider" id="vm-mic-slider" min="3" max="25" step="1" value="${micCm}" aria-label="麦克风距离调节" />
          </div>

          <div class="info-card" style="background:var(--bg-canvas);">
            <p style="font-size:0.86rem;"><strong>最佳适用段落：</strong>${zone.useCase}</p>
            <p style="font-size:0.85rem;color:var(--ink-secondary);">${zone.effect}</p>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#vm-vowels').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vw]');
      if (!btn) return;
      activeVowel = VOWELS.find((x) => x.id === btn.dataset.vw) || VOWELS[0];
      render();
    });

    container.querySelector('#vm-hear-btn').addEventListener('click', () => {
      playVocalPianoNote(activeVowel.midi, { duration: 1.0, volume: 0.3 });
    });

    container.querySelector('#vm-mic-slider').addEventListener('input', (e) => {
      micCm = Number(e.target.value);
      render();
    });
  }

  render();
}
