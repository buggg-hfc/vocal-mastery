/**
 * 交互式钢琴伴奏练声机（Web Audio API 实时发声）
 * 支持 5 套经典练声曲、男声/女声全局声部同步、自动半音阶移调升降、BPM 调速与实时音区配色琴键高亮
 */

import { playVocalPianoNote, playVocalChord, midiToName, midiToSolfege, midiToFreq } from '../audioEngine.js';

const EXERCISES = [
  {
    id: 'lip-trill',
    name: '① 唇颤音 / 气泡音开嗓',
    syllable: 'Brrr / 轻柔打嘟',
    patternLabel: '1 – 3 – 5 – 3 – 1',
    intervals: [0, 4, 7, 4, 0],
    bpmDefault: 96,
    maleRange: { start: 48, maxRoot: 57 },   // C3 -> A3 (top E4)
    femaleRange: { start: 55, maxRoot: 64 }, // G3 -> E4 (top B4)
    goal: '声带热身、打通均匀气流、零喉部压力唤醒声道弹性。',
    tip: '嘴角用双指轻托脸颊，全程保持腰腹轻柔托气；打嘟断掉说明气流不匀或喉咙突然收紧。'
  },
  {
    id: 'mask-hum',
    name: '② 哼鸣找面罩共鸣',
    syllable: 'Mm / Ng（闭口微微笑）',
    patternLabel: '1 – 2 – 3 – 2 – 1',
    intervals: [0, 2, 4, 2, 0],
    bpmDefault: 92,
    maleRange: { start: 48, maxRoot: 60 },   // C3 -> C4 (top E4)
    femaleRange: { start: 55, maxRoot: 67 }, // G3 -> G4 (top B4)
    goal: '把声音焦点集中到眉心、鼻梁与上颚硬腭，消除“声音吞在喉咙里”。',
    tip: '上下牙齿微微分开一条缝，舌尖轻抵下齿背，感受嘴唇与鼻翼两侧的轻微酥麻振动。'
  },
  {
    id: 'closure-ma',
    name: '③ 声带平衡闭合五母音',
    syllable: 'Ma – Me – Mi – Mo – Mu',
    patternLabel: '1 – 3 – 5 – 8 – 5 – 3 – 1',
    intervals: [0, 4, 7, 12, 7, 4, 0],
    bpmDefault: 94,
    maleRange: { start: 47, maxRoot: 56 },   // B2 -> G#3 (top G#4)
    femaleRange: { start: 53, maxRoot: 63 }, // F3 -> D#4 (top D#5)
    goal: '训练声带干净闭合不漏气、五个元音音色统一不裂声。',
    tip: '每换一个母音时保持口腔内部空间一致，不要在唱到 i / e 时突然横向咧嘴压扁声音。'
  },
  {
    id: 'sls-mix',
    name: '④ 1.5 八度混声跨换声区',
    syllable: 'Nay / Mum / Gug',
    patternLabel: '1 – 3 – 5 – 8 – 10 – 8 – 5 – 3 – 1',
    intervals: [0, 4, 7, 12, 16, 12, 7, 4, 0],
    bpmDefault: 108,
    maleRange: { start: 45, maxRoot: 54 },   // A2 -> F#3 (top A#4!)
    femaleRange: { start: 52, maxRoot: 61 }, // E3 -> C#4 (top F5!)
    goal: '经典 SLS 跨桥练习：让声带在换声区平滑“拉长变薄”，彻底打通混声通道。',
    tip: '用 <code>Nay</code> 防漏气假声、用 <code>Mum / Gug</code> 防提喉挤卡；最高音切忌猛加音量，越轻巧越容易混住！'
  },
  {
    id: 'pop-riff',
    name: '⑤ 流行五声音阶转音敏捷度',
    syllable: 'Ha / La（颗粒清晰）',
    patternLabel: '1 – 2 – 3 – 5 – 6 – 5 – 3 – 2 – 1',
    intervals: [0, 2, 4, 7, 9, 7, 4, 2, 0],
    bpmDefault: 112,
    maleRange: { start: 48, maxRoot: 58 },   // C3 -> A#3 (top G4)
    femaleRange: { start: 55, maxRoot: 65 }, // G3 -> F4 (top D5)
    goal: '强化声带快速换音灵活度，告别 R&B/流行转音含糊“糊成一团”。',
    tip: '先放慢 BPM 把每个音像珍珠一样唱清颗粒，下巴彻底放松不动，靠细微气流点动切换音高。'
  }
];

const WHITE_MODS = new Set([0, 2, 4, 5, 7, 9, 11]);

function getRegisterZone(midi, voiceMode) {
  if (voiceMode === 'male') {
    if (midi < 62) return { key: 'chest', label: '胸声区 (Chest)', color: '#b8432a', soft: '#f3cfc6' };
    if (midi <= 67) return { key: 'mix', label: '换声混声桥 (Passaggio / Mix)', color: '#b87d22', soft: '#f2d9a2' };
    return { key: 'head', label: '头声区 (Head)', color: '#1e5c6b', soft: '#b6d8e0' };
  }
  if (midi < 69) return { key: 'chest', label: '胸声区 (Chest)', color: '#b8432a', soft: '#f3cfc6' };
  if (midi <= 74) return { key: 'mix', label: '换声混声桥 (Passaggio / Mix)', color: '#b87d22', soft: '#f2d9a2' };
  return { key: 'head', label: '头声区 (Head)', color: '#1e5c6b', soft: '#b6d8e0' };
}

export function initWarmupLab(container, initialVoice = 'male') {
  let voiceMode = initialVoice;
  let activeEx = EXERCISES[0];
  let currentRoot = activeEx.maleRange.start;
  let bpm = activeEx.bpmDefault;
  let activeNoteMidi = null;
  let isPlaying = false;
  let timers = [];

  function getRange() {
    return voiceMode === 'male' ? activeEx.maleRange : activeEx.femaleRange;
  }

  function getPianoBounds() {
    // 29 keys: Male A2(45)..C#5(73), Female E3(52)..G#5(80)
    return voiceMode === 'male' ? { start: 45, end: 73 } : { start: 52, end: 80 };
  }

  function stopPlayback() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
    isPlaying = false;
    activeNoteMidi = null;
    updateUI();
  }

  function renderPianoSvg() {
    const { start, end } = getPianoBounds();
    const whiteKeys = [];
    const blackKeys = [];
    let wIndex = 0;

    for (let m = start; m <= end; m++) {
      if (WHITE_MODS.has(m % 12)) {
        whiteKeys.push({ midi: m, idx: wIndex });
        wIndex++;
      } else {
        blackKeys.push({ midi: m, prevWhiteIdx: wIndex - 1 });
      }
    }

    const whiteW = 34;
    const whiteH = 128;
    const blackW = 21;
    const blackH = 78;
    const totalW = whiteKeys.length * whiteW;
    const patternSet = new Set(activeEx.intervals.map((iv) => currentRoot + iv));

    const whiteSvg = whiteKeys
      .map((k) => {
        const x = k.idx * whiteW;
        const zone = getRegisterZone(k.midi, voiceMode);
        const isNow = activeNoteMidi === k.midi;
        const inPat = patternSet.has(k.midi);
        const fill = isNow ? zone.color : inPat ? zone.soft : '#ffffff';
        const textFill = isNow ? '#ffffff' : k.midi % 12 === 0 ? '#1c1917' : '#786f66';
        return `
          <g class="wu-key" data-midi="${k.midi}" style="cursor:pointer;">
            <rect x="${x}" y="22" width="${whiteW - 1}" height="${whiteH}" rx="3" fill="${fill}" stroke="#cfc4b2" stroke-width="1" />
            <text x="${x + whiteW / 2}" y="${22 + whiteH - 10}" text-anchor="middle" font-size="9.5" font-weight="${k.midi % 12 === 0 || isNow ? '700' : '500'}" fill="${textFill}" font-family="JetBrains Mono, monospace">${midiToName(k.midi)}</text>
          </g>
        `;
      })
      .join('');

    const blackSvg = blackKeys
      .map((k) => {
        if (k.prevWhiteIdx < 0) return '';
        const x = (k.prevWhiteIdx + 1) * whiteW - blackW / 2;
        const zone = getRegisterZone(k.midi, voiceMode);
        const isNow = activeNoteMidi === k.midi;
        const inPat = patternSet.has(k.midi);
        const fill = isNow ? zone.color : inPat ? '#5c4d43' : '#231f1d';
        return `
          <g class="wu-key" data-midi="${k.midi}" style="cursor:pointer;">
            <rect x="${x}" y="22" width="${blackW}" height="${blackH}" rx="3" fill="${fill}" stroke="#1c1917" stroke-width="1" />
            ${isNow ? `<circle cx="${x + blackW / 2}" cy="${22 + blackH - 12}" r="4" fill="#ffffff" />` : ''}
          </g>
        `;
      })
      .join('');

    // Register color indicator bar above keys
    const barSegments = whiteKeys
      .map((k) => {
        const x = k.idx * whiteW;
        const zone = getRegisterZone(k.midi, voiceMode);
        return `<rect x="${x}" y="8" width="${whiteW}" height="8" fill="${zone.color}" opacity="0.82" />`;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${totalW} ${whiteH + 30}" role="img" aria-label="声乐练声发声钢琴键盘">
        ${barSegments}
        ${whiteSvg}
        ${blackSvg}
      </svg>
    `;
  }

  function buildShell() {
    container.innerHTML = `
      <div class="lab-card">
        <div class="lab-header">
          <div>
            <span class="tag tag--terracotta">Web Audio 实时钢琴带练</span>
            <h3 style="margin:6px 0 4px 0;font-size:1.22rem;">交互式声乐练声机（支持男 / 女声部自动定调）</h3>
            <p style="margin:0;font-size:0.88rem;color:var(--ink-secondary);">选择经典练声曲即可播放钢琴伴奏跟唱，点击琴键也可随时校准任意单音音准。</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="tag tag--terracotta">■ 胸声区</span>
            <span class="tag tag--ochre">■ 换声混声区</span>
            <span class="tag tag--teal">■ 头声区</span>
          </div>
        </div>

        <div class="lab-controls-row" id="wu-ex-list">
          ${EXERCISES.map(
            (ex) => `<button type="button" class="pill-btn ${ex.id === activeEx.id ? 'is-active' : ''}" data-ex="${ex.id}">${ex.name}</button>`
          ).join('')}
        </div>

        <div class="lab-split">
          <div>
            <div class="piano-scroll-wrap" id="wu-piano-wrap"></div>

            <div class="live-readout">
              <div class="readout-chip">
                <span class="readout-chip__label">当前声部与起调</span>
                <span class="readout-chip__val" id="wu-key-val">—</span>
              </div>
              <div class="readout-chip">
                <span class="readout-chip__label">当前发声音高</span>
                <span class="readout-chip__val" id="wu-note-val">—</span>
              </div>
              <div class="readout-chip">
                <span class="readout-chip__label">所处声区提示</span>
                <span class="readout-chip__val" id="wu-zone-val" style="font-size:0.92rem;">点击播放或点键试音</span>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px;">
              <button type="button" class="btn btn--primary btn--sm" id="wu-play-auto">▶ 自动升调跟练</button>
              <button type="button" class="btn btn--teal btn--sm" id="wu-play-one">▶ 试唱当前调</button>
              <button type="button" class="btn btn--ghost btn--sm" id="wu-stop">■ 停止</button>
              <button type="button" class="btn btn--ghost btn--sm" id="wu-down">− 半音</button>
              <button type="button" class="btn btn--ghost btn--sm" id="wu-up">+ 半音</button>
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;color:var(--ink-secondary);margin-left:auto;">
                速度 <strong id="wu-bpm-val" style="font-family:var(--font-mono);">${bpm}</strong> BPM
                <input type="range" id="wu-bpm" min="72" max="132" step="4" value="${bpm}" style="width:96px;accent-color:var(--terracotta);" aria-label="练声速度" />
              </label>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="info-card" style="background:var(--bg-canvas);">
              <div class="info-card__head">
                <h4 id="wu-info-title" style="margin:0;"></h4>
                <span class="tag tag--ochre" id="wu-info-pattern"></span>
              </div>
              <p style="font-size:0.86rem;"><strong>推荐音节：</strong><span id="wu-info-syllable"></span></p>
              <p style="font-size:0.86rem;"><strong>训练目标：</strong><span id="wu-info-goal"></span></p>
              <div class="info-card__tip" id="wu-info-tip"></div>
            </div>
            <div class="info-card">
              <h4 style="margin:0;">如何正确使用练声机？</h4>
              <p style="font-size:0.85rem;">每次练唱前先顺着 <strong>① → ② → ③</strong> 热身 5–8 分钟；唱到接近<span style="color:var(--ochre);font-weight:700;">黄色换声区</span>时主动收小一点音量、保持微笑抬软腭，绝不硬顶憋红脸。随时可点击顶栏切换 <strong>男声 / 女声</strong> 音域。</p>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#wu-ex-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ex]');
      if (!btn) return;
      stopPlayback();
      activeEx = EXERCISES.find((x) => x.id === btn.dataset.ex) || EXERCISES[0];
      currentRoot = getRange().start;
      bpm = activeEx.bpmDefault;
      container.querySelector('#wu-bpm').value = String(bpm);
      container.querySelector('#wu-bpm-val').textContent = String(bpm);
      container.querySelectorAll('#wu-ex-list .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      updateUI();
    });

    container.querySelector('#wu-piano-wrap').addEventListener('click', (e) => {
      const key = e.target.closest('.wu-key');
      if (!key) return;
      const midi = Number(key.dataset.midi);
      playVocalPianoNote(midi, { duration: 1.0, volume: 0.3 });
      activeNoteMidi = midi;
      updateUI();
      const tid = setTimeout(() => {
        if (!isPlaying && activeNoteMidi === midi) {
          activeNoteMidi = null;
          updateUI();
        }
      }, 650);
      timers.push(tid);
    });

    container.querySelector('#wu-play-one').addEventListener('click', () => {
      stopPlayback();
      playPatternAtRoot(currentRoot, () => {
        isPlaying = false;
        activeNoteMidi = null;
        updateUI();
      });
    });

    container.querySelector('#wu-play-auto').addEventListener('click', () => {
      stopPlayback();
      const { start, maxRoot } = getRange();
      const roots = [];
      for (let r = start; r <= maxRoot; r++) roots.push(r);
      for (let r = maxRoot - 1; r >= start; r--) roots.push(r);

      isPlaying = true;
      let stepIdx = 0;
      const runNext = () => {
        if (!isPlaying || stepIdx >= roots.length) {
          isPlaying = false;
          activeNoteMidi = null;
          updateUI();
          return;
        }
        currentRoot = roots[stepIdx];
        stepIdx++;
        playPatternAtRoot(currentRoot, () => {
          const pauseTid = setTimeout(runNext, 420);
          timers.push(pauseTid);
        });
      };
      runNext();
    });

    container.querySelector('#wu-stop').addEventListener('click', stopPlayback);

    container.querySelector('#wu-down').addEventListener('click', () => {
      stopPlayback();
      const minBound = getPianoBounds().start;
      currentRoot = Math.max(minBound, currentRoot - 1);
      playVocalChord([currentRoot, currentRoot + 4, currentRoot + 7], { duration: 0.7 });
      updateUI();
    });

    container.querySelector('#wu-up').addEventListener('click', () => {
      stopPlayback();
      const maxIv = Math.max(...activeEx.intervals);
      const maxBound = getPianoBounds().end - maxIv;
      currentRoot = Math.min(maxBound, currentRoot + 1);
      playVocalChord([currentRoot, currentRoot + 4, currentRoot + 7], { duration: 0.7 });
      updateUI();
    });

    container.querySelector('#wu-bpm').addEventListener('input', (e) => {
      bpm = Number(e.target.value);
      container.querySelector('#wu-bpm-val').textContent = String(bpm);
    });
  }

  function playPatternAtRoot(root, onDone) {
    isPlaying = true;
    const beatMs = (60 / bpm) * 1000 * 0.55;
    // Brief triad chord to establish key
    playVocalChord([root, root + 4, root + 7], { duration: 0.55, volume: 0.2 });

    activeEx.intervals.forEach((iv, i) => {
      const m = root + iv;
      const isLast = i === activeEx.intervals.length - 1;
      const tid = setTimeout(() => {
        activeNoteMidi = m;
        playVocalPianoNote(m, { duration: isLast ? 0.9 : 0.45, volume: 0.3 });
        updateUI();
      }, 480 + i * beatMs);
      timers.push(tid);
    });

    const endTid = setTimeout(() => {
      if (onDone) onDone();
    }, 480 + activeEx.intervals.length * beatMs + 340);
    timers.push(endTid);
  }

  function updateUI() {
    const pianoWrap = container.querySelector('#wu-piano-wrap');
    if (!pianoWrap) return;
    pianoWrap.innerHTML = renderPianoSvg();

    const voiceLabel = voiceMode === 'male' ? '男声模式' : '女声模式';
    const topMidi = currentRoot + Math.max(...activeEx.intervals);
    container.querySelector('#wu-key-val').textContent = `${voiceLabel} · ${midiToName(currentRoot)}–${midiToName(topMidi)}`;

    if (activeNoteMidi !== null) {
      const zone = getRegisterZone(activeNoteMidi, voiceMode);
      container.querySelector('#wu-note-val').textContent = `${midiToName(activeNoteMidi)} · ${midiToSolfege(activeNoteMidi)} (${midiToFreq(activeNoteMidi).toFixed(0)} Hz)`;
      const zoneEl = container.querySelector('#wu-zone-val');
      zoneEl.textContent = zone.label;
      zoneEl.style.color = zone.color;
    } else {
      container.querySelector('#wu-note-val').textContent = `${midiToName(currentRoot)} 起调待命`;
      const zoneEl = container.querySelector('#wu-zone-val');
      zoneEl.textContent = isPlaying ? '建立调性和弦…' : '点击播放或点键试音';
      zoneEl.style.color = 'var(--ink-secondary)';
    }

    container.querySelector('#wu-info-title').textContent = activeEx.name;
    container.querySelector('#wu-info-pattern').textContent = activeEx.patternLabel;
    container.querySelector('#wu-info-syllable').textContent = activeEx.syllable;
    container.querySelector('#wu-info-goal').textContent = activeEx.goal;
    container.querySelector('#wu-info-tip').innerHTML = activeEx.tip;
  }

  buildShell();
  currentRoot = getRange().start;
  updateUI();

  return {
    setVoiceMode(mode) {
      if (mode === voiceMode) return;
      stopPlayback();
      voiceMode = mode;
      currentRoot = getRange().start;
      updateUI();
    }
  };
}
