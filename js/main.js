/**
 * 声乐进阶完全指南（Vocal Mastery）SPA 主控制器
 * 负责全局男/女声部切换联动、LV.0–LV.6 路线图渲染、子页签、双轨表格、高清灯箱、移动菜单与滚动监听
 */

import { VOCAL_LEVELS } from './data/levels.js';
import { PRACTICE_LAWS, CORE_TECHNIQUES, VOCAL_HEALTH, GEAR_GUIDE } from './data/fundamentals.js';
import { POP_PILLARS, POP_LADDER, CLASSICAL_PILLARS, CLASSICAL_LADDER } from './data/tracks.js';
import { VOCAL_VIDEOS } from './data/resources.js';

import { initWarmupLab } from './components/warmupLab.js';
import { initRangeLab } from './components/rangeLab.js';
import { initBreathLab } from './components/breathLab.js';
import { initVowelMicLab } from './components/vowelMicLab.js';
import { initVideoHub } from './components/videoHub.js';
import { initVocalDiagnoser } from './components/vocalDiagnoser.js';

const videoById = Object.fromEntries(VOCAL_VIDEOS.map((v) => [v.id, v]));

// Global neutral state
let activeLevelId = 'lv0';
let globalVoiceMode = 'male'; // 'male' | 'female'

let warmupCtrl = null;
let rangeCtrl = null;

function renderLevelStrip() {
  const strip = document.getElementById('level-strip');
  if (!strip) return;
  strip.innerHTML = VOCAL_LEVELS.map(
    (lv) => `
    <button type="button" class="level-tab ${lv.id === activeLevelId ? 'is-active' : ''}" data-level-id="${lv.id}" aria-pressed="${lv.id === activeLevelId}">
      <span class="level-tab__code">${lv.code}</span>
      <span class="level-tab__name">${lv.shortName}</span>
      <span class="level-tab__sub">${lv.sub}</span>
    </button>
  `
  ).join('');
}

function renderLevelDetail() {
  const host = document.getElementById('level-detail');
  if (!host) return;
  const lv = VOCAL_LEVELS.find((x) => x.id === activeLevelId) || VOCAL_LEVELS[0];
  const refRange = globalVoiceMode === 'male' ? lv.maleRef : lv.femaleRef;
  const refTagClass = globalVoiceMode === 'male' ? 'tag--terracotta' : 'tag--teal';
  const linkedVideos = (lv.videoIds || []).map((id) => videoById[id]).filter(Boolean);

  host.innerHTML = `
    <article class="level-card">
      <div class="level-card__top">
        <div>
          <div class="level-card__meta">
            <span class="tag tag--terracotta">${lv.code} · ${lv.shortName}</span>
            <span class="tag">${lv.timeframe}</span>
            <span class="tag ${refTagClass}">${refRange}</span>
          </div>
          <h3 class="level-card__title">${lv.title}</h3>
          <p class="level-card__summary">${lv.summary}</p>
        </div>
      </div>

      <div class="level-grid-2">
        <div class="level-box">
          <h4>典型现状画像</h4>
          <ul>${lv.profile.map((item) => `<li>${item}</li>`).join('')}</ul>
        </div>
        <div class="level-box">
          <h4>本阶段核心训练目标</h4>
          <ul>${lv.focus.map((item) => `<li>${item}</li>`).join('')}</ul>
        </div>
      </div>

      <div class="level-grid-2">
        <div class="level-box level-box--warn">
          <h4>⚠️ 常见误区与伤嗓避坑</h4>
          <ul>${lv.pitfalls.map((item) => `<li>${item}</li>`).join('')}</ul>
        </div>
        <div class="level-box level-box--pass">
          <h4>✓ 升级硬性检验标准</h4>
          <p>${lv.upgradeCriteria}</p>
          <p style="margin-top:10px;padding-top:10px;border-top:1px dashed #a8cfb8;"><strong>推荐每日练声配比：</strong>${lv.weeklyPlan}</p>
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h4 style="margin:0;font-size:0.96rem;">本阶段配套精选教学视频</h4>
          <a href="#videos" style="font-size:0.84rem;font-weight:600;">查看全部 ${VOCAL_VIDEOS.length} 节完整视频库 ↓</a>
        </div>
        <div class="level-videos-grid">
          ${linkedVideos
            .map(
              (v) => `
            <a class="mini-video-card" href="${v.url}" target="_blank" rel="noopener noreferrer">
              <span class="mini-video-card__title">${v.title} ↗</span>
              <span class="mini-video-card__meta">${v.platform} · ${v.creator} · ${v.category}</span>
            </a>
          `
            )
            .join('')}
        </div>
      </div>
    </article>
  `;
}

function renderStaticSections() {
  // Section 2 Tab 5: Practice Laws & 12 Core Techniques
  const lawsHost = document.getElementById('practice-laws-grid');
  if (lawsHost) {
    lawsHost.innerHTML = PRACTICE_LAWS.map(
      (law) => `
      <article class="info-card">
        <span class="tag tag--terracotta" style="align-self:flex-start;">${law.tag}</span>
        <h3>${law.title}</h3>
        <p>${law.desc}</p>
      </article>
    `
    ).join('');
  }

  const techHost = document.getElementById('core-techniques-grid');
  if (techHost) {
    techHost.innerHTML = CORE_TECHNIQUES.map(
      (t) => `
      <article class="info-card">
        <div class="info-card__head">
          <h3>${t.name}</h3>
          <span class="tag tag--teal">${t.level}</span>
        </div>
        <div style="font-size:0.78rem;color:var(--ink-muted);font-family:var(--font-mono);">发力 / 共鸣位：${t.zone}</div>
        <p>${t.desc}</p>
        <div class="info-card__tip">${t.tip}</div>
      </article>
    `
    ).join('');
  }

  // Section 3: Pop Pillars & Pop 6-Stage Ladder
  const popPillarsHost = document.getElementById('pop-pillars-grid');
  if (popPillarsHost) {
    popPillarsHost.innerHTML = POP_PILLARS.map(
      (p) => `
      <article class="info-card">
        <span class="tag tag--terracotta" style="align-self:flex-start;">${p.tag}</span>
        <h3>${p.title}</h3>
        <p>${p.desc}</p>
      </article>
    `
    ).join('');
  }

  const popTableBody = document.getElementById('pop-ladder-body');
  if (popTableBody) {
    popTableBody.innerHTML = POP_LADDER.map(
      (row) => `
      <tr>
        <td data-label="水平阶段"><strong>${row.stage}</strong></td>
        <td data-label="主打风格"><span class="tag tag--ochre">${row.style}</span></td>
        <td data-label="男声推荐曲目">${row.maleSongs}</td>
        <td data-label="女声推荐曲目">${row.femaleSongs}</td>
        <td data-label="攻克要点">${row.focus}</td>
      </tr>
    `
    ).join('');
  }

  // Section 4: Classical & Musical Theatre Pillars & Ladder
  const clPillarsHost = document.getElementById('classical-pillars-grid');
  if (clPillarsHost) {
    clPillarsHost.innerHTML = CLASSICAL_PILLARS.map(
      (p) => `
      <article class="info-card">
        <span class="tag tag--teal" style="align-self:flex-start;">${p.tag}</span>
        <h3>${p.title}</h3>
        <p>${p.desc}</p>
      </article>
    `
    ).join('');
  }

  const clTableBody = document.getElementById('classical-ladder-body');
  if (clTableBody) {
    clTableBody.innerHTML = CLASSICAL_LADDER.map(
      (row) => `
      <tr>
        <td data-label="水平阶段"><strong>${row.stage}</strong></td>
        <td data-label="经典练声教材">${row.etudes}</td>
        <td data-label="艺术歌曲 / 咏叹调 / 音乐剧曲目">${row.repertoire}</td>
        <td data-label="声乐技术核心">${row.focus}</td>
      </tr>
    `
    ).join('');
  }

  // Section 5: Vocal Health & Gear Buying Table
  const healthHost = document.getElementById('vocal-health-grid');
  if (healthHost) {
    healthHost.innerHTML = VOCAL_HEALTH.map(
      (h) => `
      <article class="info-card">
        <div class="info-card__head">
          <h3>${h.part}</h3>
          <span class="tag tag--danger">${h.risk}</span>
        </div>
        <p><strong>诱因：</strong>${h.cause}</p>
        <div class="info-card__tip"><strong>急救与预防：</strong>${h.fix}</div>
      </article>
    `
    ).join('');
  }

  const gearBody = document.getElementById('gear-guide-body');
  if (gearBody) {
    gearBody.innerHTML = GEAR_GUIDE.map(
      (g) => `
      <tr>
        <td data-label="阶段与预算"><strong>${g.tier}</strong></td>
        <td data-label="推荐组合"><span class="tag tag--terracotta">${g.type}</span></td>
        <td data-label="核心选购参数">${g.specs}</td>
        <td data-label="口碑参考型号">${g.examples}</td>
        <td data-label="避坑建议">${g.advice}</td>
      </tr>
    `
    ).join('');
  }
}

function initSubtabs() {
  const tabBar = document.getElementById('fundamentals-subtabs');
  if (!tabBar) return;
  tabBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-subtab]');
    if (!btn) return;
    const targetId = btn.dataset.subtab;
    tabBar.querySelectorAll('.subtab-btn').forEach((b) => {
      const act = b === btn;
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-selected', String(act));
    });
    document.querySelectorAll('#fundamentals .subpanel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === targetId);
    });
  });
}

function initGlobalVoiceToggle() {
  const wrap = document.getElementById('global-voice-toggle');
  if (!wrap) return;
  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-voice]');
    if (!btn) return;
    const nextMode = btn.dataset.voice;
    if (nextMode === globalVoiceMode) return;
    globalVoiceMode = nextMode;

    wrap.querySelectorAll('.voice-toggle__btn').forEach((b) => {
      const act = b.dataset.voice === globalVoiceMode;
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', String(act));
    });

    renderLevelDetail();
    if (warmupCtrl) warmupCtrl.setVoiceMode(globalVoiceMode);
    if (rangeCtrl) rangeCtrl.setVoiceMode(globalVoiceMode);
  });
}

function initLightbox() {
  const modal = document.getElementById('lightbox-modal');
  const imgEl = document.getElementById('lightbox-img');
  const capEl = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');
  if (!modal || !imgEl) return;

  function open(src, caption) {
    imgEl.src = src;
    imgEl.alt = caption || '高清发声解剖图解';
    if (capEl) capEl.textContent = caption || '';
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-zoom-src]');
    if (!trigger) return;
    open(trigger.dataset.zoomSrc, trigger.dataset.zoomCaption);
  });

  if (closeBtn) closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
  });
}

function initMobileDrawer() {
  const btn = document.getElementById('nav-toggle-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (!btn || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
  };

  btn.addEventListener('click', () => {
    setOpen(!drawer.classList.contains('is-open'));
  });

  drawer.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
}

function initScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('.nav-links .nav-link'));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if (!sections.length || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
      });
    },
    { rootMargin: '-25% 0px -65% 0px' }
  );

  sections.forEach((sec) => observer.observe(sec));
}

document.addEventListener('DOMContentLoaded', () => {
  renderLevelStrip();
  renderLevelDetail();
  renderStaticSections();

  const strip = document.getElementById('level-strip');
  if (strip) {
    strip.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-level-id]');
      if (!tab) return;
      activeLevelId = tab.dataset.levelId;
      renderLevelStrip();
      renderLevelDetail();
    });
  }

  const warmupEl = document.getElementById('warmup-lab-root');
  if (warmupEl) warmupCtrl = initWarmupLab(warmupEl, globalVoiceMode);

  const rangeEl = document.getElementById('range-lab-root');
  if (rangeEl) rangeCtrl = initRangeLab(rangeEl, globalVoiceMode);

  const breathEl = document.getElementById('breath-lab-root');
  if (breathEl) initBreathLab(breathEl);

  const vowelMicEl = document.getElementById('vowel-mic-lab-root');
  if (vowelMicEl) initVowelMicLab(vowelMicEl);

  const videoEl = document.getElementById('video-hub-root');
  if (videoEl) initVideoHub(videoEl);

  const diagEl = document.getElementById('diagnoser-root');
  if (diagEl) initVocalDiagnoser(diagEl);

  initSubtabs();
  initGlobalVoiceToggle();
  initLightbox();
  initMobileDrawer();
  initScrollSpy();
});
