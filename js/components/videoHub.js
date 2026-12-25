/**
 * 精选 37 节核验声乐教学视频库（B站 + YouTube）与 6 大免费声乐工具导航
 * 支持分类/阶段/平台多维筛选、关键词搜索及本地学习进度打卡
 */

import { VOCAL_VIDEOS, FREE_TOOLS } from '../data/resources.js';

const STORAGE_KEY = 'vocal_mastery_watched_v1';

const CATEGORIES = ['全部', '呼吸与开嗓', '每日跟练', '声区与共鸣', '混声与高音', '流行与美声'];
const LEVEL_FILTERS = ['全部阶段', 'LV.0–2 入门', 'LV.2–4 进阶', 'LV.4–6 高阶'];
const PLATFORMS = ['全平台', 'B站', 'YouTube'];

export function initVideoHub(container) {
  let activeCat = '全部';
  let activeLevel = '全部阶段';
  let activePlatform = '全平台';
  let query = '';

  let watched = {};
  try {
    watched = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    watched = {};
  }

  container.innerHTML = `
    <div style="margin-bottom:32px;">
      <p class="section-eyebrow" style="margin-bottom:8px;">FREE PITCH, RANGE &amp; PRACTICE TOOLS</p>
      <h3 style="margin:0 0 14px 0;font-size:1.25rem;">必备免费测音准、伴奏分离与视唱练耳神器</h3>
      <div class="card-grid-3">
        ${FREE_TOOLS.map(
          (t) => `
          <article class="info-card">
            <div class="info-card__head">
              <h3>${t.name}</h3>
              <span class="tag tag--ochre">${t.tag}</span>
            </div>
            <p>${t.desc}</p>
            <div class="info-card__foot">
              <a class="btn btn--ghost btn--sm" href="${t.url}" target="_blank" rel="noopener noreferrer">前往访问 ↗</a>
            </div>
          </article>
        `
        ).join('')}
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-group" id="vvh-cats">
        ${CATEGORIES.map(
          (c) => `<button type="button" class="filter-pill ${c === activeCat ? 'is-active' : ''}" data-cat="${c}">${c}</button>`
        ).join('')}
      </div>
      <input type="search" class="search-input" id="vvh-search" placeholder="搜索课程、技巧或老师（混声/气息/颤音）" aria-label="搜索声乐教学视频" />
    </div>

    <div class="filter-bar" style="padding:12px 18px;margin-top:-10px;">
      <div class="filter-group" id="vvh-levels">
        <span style="font-size:0.82rem;color:var(--ink-muted);margin-right:4px;">阶段：</span>
        ${LEVEL_FILTERS.map(
          (l) => `<button type="button" class="filter-pill ${l === activeLevel ? 'is-active' : ''}" data-level="${l}">${l}</button>`
        ).join('')}
      </div>
      <div class="filter-group" id="vvh-platforms">
        <span style="font-size:0.82rem;color:var(--ink-muted);margin-right:4px;">平台：</span>
        ${PLATFORMS.map(
          (p) => `<button type="button" class="filter-pill ${p === activePlatform ? 'is-active' : ''}" data-platform="${p}">${p}</button>`
        ).join('')}
      </div>
    </div>

    <div class="video-stats-bar">
      <div id="vvh-count"></div>
      <div>
        <span>学习打卡进度：<strong id="vvh-done-text">0 / ${VOCAL_VIDEOS.length}</strong></span>
        <span class="progress-track"><span class="progress-fill" id="vvh-done-fill" style="width:0%"></span></span>
      </div>
    </div>

    <div class="video-grid" id="vvh-grid"></div>
  `;

  const gridEl = container.querySelector('#vvh-grid');
  const countEl = container.querySelector('#vvh-count');
  const doneTextEl = container.querySelector('#vvh-done-text');
  const doneFillEl = container.querySelector('#vvh-done-fill');

  function updateStats(filteredLen) {
    const doneCount = VOCAL_VIDEOS.filter((v) => watched[v.id]).length;
    const pct = Math.round((doneCount / VOCAL_VIDEOS.length) * 100);
    countEl.textContent = `当前筛选共 ${filteredLen} 节精选教程（总库 ${VOCAL_VIDEOS.length} 节）`;
    doneTextEl.textContent = `${doneCount} / ${VOCAL_VIDEOS.length}（${pct}%）`;
    doneFillEl.style.width = `${pct}%`;
  }

  function render() {
    const q = query.trim().toLowerCase();
    const list = VOCAL_VIDEOS.filter((v) => {
      if (activeCat !== '全部' && v.category !== activeCat) return false;
      if (activeLevel !== '全部阶段' && v.level !== activeLevel) return false;
      if (activePlatform !== '全平台' && v.platform !== activePlatform) return false;
      if (q) {
        const hay = `${v.title} ${v.creator} ${v.category} ${v.takeaway} ${v.level}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    updateStats(list.length);

    if (!list.length) {
      gridEl.innerHTML = `<div class="info-card" style="grid-column:1/-1;text-align:center;padding:32px;"><p style="margin:0;">没有匹配的视频课程，试试清空关键词或切换筛选标签。</p></div>`;
      return;
    }

    gridEl.innerHTML = list
      .map((v) => {
        const isDone = Boolean(watched[v.id]);
        const platTag = v.platform === 'B站' ? 'tag--terracotta' : 'tag--teal';
        return `
          <article class="video-card ${isDone ? 'is-watched' : ''}">
            <div class="video-card__badges">
              <span class="tag ${platTag}">${v.platform}</span>
              <span class="tag">${v.category}</span>
              <span class="tag tag--ochre">${v.level}</span>
            </div>
            <h4 class="video-card__title">${v.title}</h4>
            <div class="video-card__creator">讲师 / 频道：${v.creator}</div>
            <p class="video-card__desc">${v.takeaway}</p>
            <div class="video-card__foot">
              <a class="btn btn--ghost btn--sm" href="${v.url}" target="_blank" rel="noopener noreferrer">观看课程 ↗</a>
              <button type="button" class="pill-btn ${isDone ? 'is-active' : ''}" data-watch="${v.id}">
                ${isDone ? '✓ 已学' : '标记已学'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  container.querySelector('#vvh-cats').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    activeCat = btn.dataset.cat;
    container.querySelectorAll('#vvh-cats .filter-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
    render();
  });

  container.querySelector('#vvh-levels').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-level]');
    if (!btn) return;
    activeLevel = btn.dataset.level;
    container.querySelectorAll('#vvh-levels .filter-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
    render();
  });

  container.querySelector('#vvh-platforms').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-platform]');
    if (!btn) return;
    activePlatform = btn.dataset.platform;
    container.querySelectorAll('#vvh-platforms .filter-pill').forEach((b) => b.classList.toggle('is-active', b === btn));
    render();
  });

  container.querySelector('#vvh-search').addEventListener('input', (e) => {
    query = e.target.value;
    render();
  });

  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-watch]');
    if (!btn) return;
    const id = btn.dataset.watch;
    watched[id] = !watched[id];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(watched));
    } catch {
      // ignore storage quota errors
    }
    render();
  });

  render();
}
