/* ==========================================================================
   青禾评 · 应用逻辑
   ========================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const round1 = v => Math.round(v * 10) / 10;
const fmtInt = n => Number(n).toLocaleString('zh-CN');

/* 运行时可变副本 */
let indList = INDICATORS.map(i => ({ ...i }));
let evals = EVALS.map(e => ({ ...e }));
let orders = ORDERS.map(o => ({ ...o }));
const START_TS = Date.now();

const state = {
  client: 'admin',
  loginClient: 'admin',
  page: 'dashboard',
  trendRange: 'm6',
  dashTab: 'all',
  ev: { q: '', cid: '', ch: '', status: '', page: 1, sel: 'EV202612210012', edit: false },
  ind: { sel: 'A1', open: { A: true, B: true, C: true } },
  com: 'gst',
  reportTpl: 'quarter',
  reportOpen: false,
  reportCom: 'hhc',
  setTab: 'model',
  wo: null,
  qa: { msgs: [], sources: [], cases: [], busy: false },
  resident: { mine: ['EV202612210012', 'EV202612190037'], scene: 'trash', text: '', rate: { S1: 4, S2: 4, S3: 4, S4: 3, S5: 3, S6: 4 }, rated: false, seq: 0 },
  worker: { role: 0, filter: '全部' },
};

const PAGE_META = {
  dashboard: { name: '数据驾驶舱', group: '工作台' },
  evals: { name: '评价中心', group: '工作台' },
  workorders: { name: '工单中心', group: '工作台' },
  indicators: { name: '指标配置', group: '工作台' },
  community: { name: '社区画像', group: '分析' },
  analysis: { name: '专题分析', group: '分析' },
  reports: { name: '报告中心', group: '分析' },
  qa: { name: '知识问答', group: '分析' },
  settings: { name: '系统设置', group: '系统' },
  resident: { name: '居民端', group: '居民服务' },
  worker: { name: '社区工作端', group: '社区工作台' },
};

/* ---------- 三客户端配置：管理端 / 居民端 / 社区工作端 ---------- */
const CLIENTS = {
  admin: {
    key: 'admin', name: '管理端', home: 'dashboard', shell: '社区治理评价系统',
    user: { name: '林晓', role: '区级管理员', avatar: 'LY' },
    account: 'admin@jinniucn', pwd: 'qinghe2026',
    sub: '管理端 · 数据驾驶舱 / 评价中心 / 指标与报告',
    btn: '登录管理端', hint: '已填入区级管理员演示账号，可直接登录',
    eyebrow: '管理端 · 区级评价中心',
    title: '让每一条评价<br>都有<em>回音</em>',
    desc: '多模态识别、指标化评价、工单化整改、复评闭环——用一套可信的口径，把社区治理的“体感”和“数据”对齐。',
    points: ['三章十四项客观指标', '满意度六微指数', '评价—整改—复评闭环'],
    lvAi: ['AI 结构化 · 置信度 0.90', '垃圾满溢 · 已映射 A3 生态优化'],
    lvWo: ['工单 WO20261221-0042 已分派', '2 小时时限 · 荷花池市场环卫班组']
  },
  resident: {
    key: 'resident', name: '居民端', home: 'resident', shell: '居民服务平台',
    user: { name: '李慧', role: '荷花池社区居民', avatar: '李' },
    account: '13800006621', pwd: '123456',
    sub: '居民端 · 随手拍 / 满意度评价 / 进度查询',
    btn: '进入居民端', hint: '已填入居民李慧演示账号，可直接登录',
    eyebrow: '居民端 · 居民服务平台',
    title: '你的每一条反馈<br>都在<em>改变</em>社区',
    desc: '随手拍下身边的问题，给社区治理打星评价，跟踪整改进度并在办结后确认——你的每一次参与都会进入评价口径，成为社区改进的依据。',
    points: ['随手拍 + AI 预识别', '六微指数满意度评价', '进度查询与办结确认'],
    lvAi: ['随手拍已提交 · AI 置信度 0.90', '垃圾满溢 → A3 生态优化 · 待立案'],
    lvWo: ['你的上报已办结', '荷花池市场北侧垃圾收集点 · 待你确认']
  },
  worker: {
    key: 'worker', name: '社区工作端', home: 'worker', shell: '社区工作台',
    user: { name: '陈雪', role: '网格员', avatar: '陈' },
    account: 'chenxue@hhc', pwd: '123456',
    sub: '社区工作端 · 接单处置 / 拍照办结 / 网格巡查',
    btn: '进入社区工作端', hint: '已填入网格员陈雪演示账号，可直接登录',
    eyebrow: '社区工作端 · 网格处置工作台',
    title: '让每一条工单<br>都有<em>闭环</em>',
    desc: '面向社区工作者、网格员与物业人员：接单响应、到场处置、拍照办结、提醒复评——一格一格巡到位，把居民反馈落成看得见的整改。',
    points: ['待办工单与时限提醒', '拍照办结与复评提醒', '今日网格巡查打卡'],
    lvAi: ['AI 预识别 · 置信度 0.90', '垃圾满溢 → A3 生态优化 · 建议 2 小时清运'],
    lvWo: ['工单 WO20261221-0042 已分派', '紧急 · 2 小时时限 · 环卫班组待接单']
  }
};
const CLIENT_PAGES = {
  admin: ['dashboard', 'evals', 'workorders', 'indicators', 'community', 'analysis', 'reports', 'qa', 'settings', 'bigscreen'],
  resident: ['resident'],
  worker: ['worker']
};
function clientOfPage(page) { return page === 'resident' ? 'resident' : page === 'worker' ? 'worker' : 'admin'; }
function currentUser() {
  const c = CLIENTS[state.client] || CLIENTS.admin;
  if (state.client === 'worker') {
    const r = WORKER_ROLES[state.worker.role] || WORKER_ROLES[0];
    return { name: r.name, role: r.role, avatar: r.name.slice(0, 1) };
  }
  return c.user;
}
function syncClientUser() {
  const u = currentUser();
  const av = $('#userBtn .avatar'); if (av) av.textContent = u.avatar;
  const un = $('#userBtn .u-name'); if (un) un.textContent = u.name;
  const ur = $('#userBtn .u-role'); if (ur) ur.textContent = u.role;
}
function updateClientFoot() {
  const sf = $('#sideFoot'); if (!sf) return;
  if (state.client === 'resident') {
    sf.innerHTML = `<b><i></i>2026Q4 满意度评价进行中</b><span>荷花池社区 · 居民服务端<br>已上报 ${state.resident.mine.length} 条 · 数据与后台同步</span>`;
  } else if (state.client === 'worker') {
    const role = wRole();
    const done = role.patrol.filter(p => p.ok).length;
    sf.innerHTML = `<b><i></i>今日${role.patrolWord} ${done}/${role.patrol.length} ${role.itemWord}</b><span>${esc(role.name)} · ${esc(role.role)}<br>工单处置与后台实时同步</span>`;
  } else {
    sf.innerHTML = `<b><i></i>2026Q4 演示快照</b><span>6 个社区 · 14 项客观指标<br>评分由系统种子生成，非真实排名</span>`;
  }
}
function applyClient(key) {
  const c = CLIENTS[key] || CLIENTS.admin;
  state.client = c.key;
  const app = $('#app'); if (app) app.dataset.client = c.key;
  const bs = $('#brandSub'); if (bs) bs.textContent = c.shell;
  syncClientUser();
  updateClientFoot();
  /* 侧栏当前高亮跟随当前页面 */
  $$('#sideNav .nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === state.page));
  const side = $('#sidebar'); if (side) side.classList.remove('open');
}

/* ---------- 通用 ---------- */
function toast(msg, opt = {}) {
  const wrap = $('#toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (opt.warn ? ' warn' : '');
  el.innerHTML = `${ic(opt.warn ? 'alert' : 'check', 'ic-16')}<span>${msg}</span>${opt.action ? `<button type="button">${esc(opt.action.label)}</button>` : ''}`;
  if (opt.action) el.querySelector('button').addEventListener('click', () => { opt.action.onClick && opt.action.onClick(); el.remove(); });
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(() => el.remove(), 260); }, opt.duration || 2800);
}
function statusTag(s) {
  const map = { '待响应': 'tag-coral', '办理中': 'tag-sky', '待复评': 'tag-amber', '已办结': 'tag-green', '待立案': 'tag-amber', '已转工单': 'tag-sky', '已采纳': 'tag-green', '待复核': 'tag-amber' };
  return `<span class="tag ${map[s] || 'tag-gray'} tag-dot">${s}</span>`;
}
function polTag(p) {
  if (p >= 2) return '<span class="tag tag-teal">强烈正向</span>';
  if (p === 1) return '<span class="tag tag-teal">正向</span>';
  if (p === -1) return '<span class="tag tag-amber">负向</span>';
  return '<span class="tag tag-coral">强烈负向</span>';
}
function riskTag(r) {
  return `<span class="tag ${r === '高' ? 'tag-coral' : r === '中' ? 'tag-amber' : 'tag-gray'}">${r}风险</span>`;
}
function gradeTag(g) {
  const c = g === '优秀' ? 'tag-teal' : g === '良好' ? 'tag-sky' : g === '合格' ? 'tag-amber' : 'tag-coral';
  return `<span class="tag ${c}">${g}</span>`;
}
function chTag(ch) {
  const c = ch === 'A' ? 'tag-teal' : ch === 'B' ? 'tag-sky' : 'tag-violet';
  return `<span class="tag ${c}">${CH_MAP[ch].name}</span>`;
}
function nowStr() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function pendingCount() { return orders.filter(o => o.status !== '已办结').length; }
function updateBadge() {
  const n = pendingCount();
  const b = $('#navBadge');
  if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
  const bs = $('#bsTodo'); if (bs) bs.innerHTML = `${n}<small>单</small>`;
}

/* ---------- 路由 ---------- */
function navigate(page, opt = {}) {
  if (page === 'bigscreen') { openBigScreen(); return; }
  if (!PAGE_META[page]) page = 'dashboard';
  const allow = CLIENT_PAGES[state.client] || CLIENT_PAGES.admin;
  if (!allow.includes(page)) {
    const owner = clientOfPage(page);
    toast(`当前为${CLIENTS[state.client].name}，该页面属于${CLIENTS[owner].name}，请切换客户端登录`, { warn: true });
    openLogin(owner);
    return;
  }
  state.page = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  $$('#sideNav .nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === page));
  const meta = PAGE_META[page];
  $('#crumbCur').textContent = meta.name;
  const crumbGroup = $('.crumb span'); if (crumbGroup) crumbGroup.textContent = meta.group;
  if (!opt.noHash && location.hash !== '#/' + page) history.replaceState(null, '', '#/' + page);
  const content = $('#content');
  if (!opt.keepScroll) content.scrollTop = 0;
  if (page === 'dashboard') renderDashboard();
  if (page === 'evals') renderEvals();
  if (page === 'workorders') { state.wo = null; $('#woKanbanView').style.display = ''; $('#woDetailView').style.display = 'none'; renderKanban(); }
  if (page === 'indicators') renderIndPage();
  if (page === 'community') renderCommunity();
  if (page === 'analysis') renderAnalysis();
  if (page === 'reports') renderReports();
  if (page === 'qa') { if (!state.qa.msgs.length) initQA(); }
  if (page === 'settings') renderSettings(state.setTab);
  if (page === 'resident') renderResident();
  if (page === 'worker') renderWorker();
}

/* ==========================================================================
   数据驾驶舱
   ========================================================================== */
function renderDashboard() {
  renderInsight();
  renderTrend(state.trendRange);
  renderDumbbell();
  renderDashDonut();
  renderHeatmap();
  renderRank();
  renderDashEvals();
  $$('.kpi-spark').forEach(svg => {
    if (svg.dataset.done) return;
    const vals = svg.dataset.spark.split(',').map(Number);
    sparkline(svg, vals, svg.dataset.color || '#0E9E8C');
    svg.dataset.done = '1';
  });
}

function renderInsight() {
  const lowest = INDICATORS.map(i => ({ name: i.name, code: i.code, mean: indMean(i.code) })).sort((a, b) => a.mean - b.mean)[0];
  const top = COMMUNITIES[0], last = COMMUNITIES[COMMUNITIES.length - 1];
  $('#dashInsight').innerHTML = `<span class="ib-ic">${ic('sparkles', 'ic-16')}</span>
    <div><b>3 条重点提示</b>&nbsp;·&nbsp;指标层面「${lowest.name}」区均 ${lowest.mean.toFixed(1)} 分最低；${top.short}社区 客观第 1（${top.obj}）但满意度仅第 6（${top.sat}）；${last.short}社区 综合 ${last.comp} 分居末位，基本公共服务仅 65 分。</div>
    <button class="btn-text" data-com-go="hhc">查看社区画像${ic('arrow-right', 'ic-14')}</button>`;
}

const TREND_CFG = {
  m6: { yMin: 75, yMax: 82, ticks: [76, 78, 80, 82] },
  w12: { yMin: 75, yMax: 82, ticks: [76, 78, 80, 82] },
};
function renderTrend(range) {
  const d = TREND[range], cfg = TREND_CFG[range];
  $('#dashTrendBig').innerHTML = `${d.comp[d.comp.length - 1].toFixed(1)}<small>分</small>`;
  $('#dashTrend').innerHTML = lineChart({
    w: 470, h: 212, pad: { l: 30, r: 46, t: 12, b: 26 }, yMin: cfg.yMin, yMax: cfg.yMax, ticks: cfg.ticks,
    labels: d.labels, xEvery: range === 'w12' ? 2 : 0, suffix: '',
    series: [
      { data: d.comp, color: '#0E9E8C', area: true, width: 2.8 },
      { data: d.obj, color: '#3B82F6', width: 1.8, opacity: .85 },
      { data: d.sat, color: '#EFA13B', width: 1.8, opacity: .9, dash: '5 4' },
    ],
  });
  bindTrendTip(d, cfg);
}
function bindTrendTip(d, cfg) {
  const wrap = $('#dashTrend'); const svg = wrap.querySelector('svg'); if (!svg) return;
  const W = 470, H = 212, pad = { l: 30, r: 46, t: 12, b: 26 };
  const n = d.labels.length, iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const tip = $('#gTip');
  const guide = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  guide.setAttribute('class', 'guide-line'); guide.setAttribute('y1', pad.t); guide.setAttribute('y2', pad.t + ih); guide.style.opacity = '0';
  svg.appendChild(guide);
  const dots = ['#0E9E8C', '#3B82F6', '#EFA13B'].map(c => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    el.setAttribute('r', '4.5'); el.setAttribute('fill', '#fff'); el.setAttribute('stroke', c); el.setAttribute('stroke-width', '2.4'); el.style.opacity = '0';
    svg.appendChild(el); return el;
  });
  wrap.onmousemove = e => {
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W;
    let idx = Math.round((x - pad.l) / iw * (n - 1));
    idx = Math.max(0, Math.min(n - 1, idx));
    const gx = pad.l + iw * idx / (n - 1);
    guide.setAttribute('x1', gx); guide.setAttribute('x2', gx); guide.style.opacity = '1';
    const vals = [d.comp[idx], d.obj[idx], d.sat[idx]];
    vals.forEach((v, i) => {
      const y = pad.t + ih * (1 - (v - cfg.yMin) / (cfg.yMax - cfg.yMin));
      dots[i].setAttribute('cx', gx); dots[i].setAttribute('cy', y); dots[i].style.opacity = '1';
    });
    tip.innerHTML = `<div style="opacity:.75;margin-bottom:2px">${d.labels[idx]}</div>综合 <b>${vals[0].toFixed(1)}</b> · 客观 <b>${vals[1].toFixed(1)}</b> · 满意度 <b>${vals[2].toFixed(1)}</b>`;
    tip.classList.add('on');
    const tw = tip.offsetWidth;
    tip.style.left = Math.min(window.innerWidth - tw - 10, e.clientX + 14) + 'px';
    tip.style.top = (e.clientY - tip.offsetHeight - 10) + 'px';
  };
  wrap.onmouseleave = () => { tip.classList.remove('on'); guide.style.opacity = '0'; dots.forEach(x => x.style.opacity = '0'); };
}

function renderDumbbell() {
  const lo = 60, hi = 96, pos = v => ((v - lo) / (hi - lo) * 100).toFixed(1) + '%';
  let html = '<div class="dumbbell">';
  COMMUNITIES.forEach(c => {
    const l = Math.min(c.obj, c.sat), r = Math.max(c.obj, c.sat), gap = round1(c.sat - c.obj);
    html += `<div class="db-row" data-com-go="${c.id}" title="${c.name}：客观 ${c.obj} / 满意度 ${c.sat}">
      <span class="db-name">${c.short}</span>
      <div class="db-track"><div class="db-rail"></div><div class="db-span" style="left:${pos(l)};width:${((r - l) / (hi - lo) * 100).toFixed(1)}%"></div>
        <span class="db-dot obj" style="left:${pos(c.obj)}"></span><span class="db-dot sat" style="left:${pos(c.sat)}"></span></div>
      <span class="db-gap ${gap < 0 ? 'neg' : 'pos'}">${gap > 0 ? '+' : ''}${gap.toFixed(1)}</span>
    </div>`;
  });
  html += `</div><div class="db-scale"><span></span><div><span>60</span><span>75</span><span>90</span></div><span></span></div>
    <div class="db-legend"><span><i style="background:#0E9E8C"></i>客观评价</span><span><i style="background:#3B82F6"></i>满意度</span><span style="margin-left:auto;color:var(--t3)">右侧为「满意度 − 客观」</span></div>`;
  $('#dashDumbbell').innerHTML = html;
}

function renderDashDonut() {
  const items = CHAPTERS.map(ch => ({ name: ch.name, color: ch.color, weight: ch.weight, value: CH_AVG[ch.key] * ch.weight / 100 }));
  $('#dashDonut').innerHTML = donutChart(items, { size: 150, thick: 19, centerVal: AVG.obj.toFixed(1), centerSub: '客观均分', centerSize: 27 });
  $('#dashDonutLegend').innerHTML = items.map(it => `<div class="dl-row"><i style="background:${it.color}"></i>${it.name}<b>${CH_AVG[CHAPTERS.find(c => c.name === it.name).key].toFixed(1)}</b><em>${it.weight}%</em></div>`).join('');
}

function heatColor(v) {
  const t = Math.max(0, Math.min(1, (v - 62) / (96 - 62)));
  const stops = [[0, [251, 224, 211]], [.32, [255, 241, 214]], [.56, [214, 243, 235]], [.8, [86, 201, 183]], [1, [11, 138, 124]]];
  let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [t0, c0] = stops[i], [t1, c1] = stops[i + 1], k = (t - t0) / (t1 - t0 || 1);
  const c = c0.map((x, j) => Math.round(x + (c1[j] - x) * k));
  return { bg: `rgb(${c.join(',')})`, fg: t >= 0.73 ? '#FFFFFF' : (t < 0.34 ? '#9E4B27' : '#0B655B') };
}
function renderHeatmap() {
  const box = $('#heatmap');
  let html = `<div class="hm-row"><div></div>${COMMUNITIES.map(c => `<div class="hm-head">${c.short}<small>${c.comp.toFixed(1)}</small></div>`).join('')}</div>`;
  CHAPTERS.forEach(ch => {
    html += `<div class="hm-row"><div class="hm-band" style="grid-column:1 / -1"><i style="background:${ch.color}"></i>${ch.name}章<em>${ch.weight} 分 · 章均 ${CH_AVG[ch.key].toFixed(1)}</em></div></div>`;
    indList.filter(it => it.ch === ch.key).forEach(it => {
      html += `<div class="hm-row"><div class="hm-label"><code>${it.code}</code><span title="${it.name}">${it.name}</span><em>${it.weight}</em></div>`;
      COMMUNITIES.forEach(c => {
        const v = c.ind[it.code], col = heatColor(v);
        html += `<div class="hm-cell" style="background:${col.bg};color:${col.fg}" data-hm-c="${c.id}" data-hm-i="${it.code}">${v}</div>`;
      });
      html += `</div>`;
    });
  });
  box.innerHTML = html;
  const tip = $('#gTip');
  box.onmousemove = e => {
    const cell = e.target.closest('.hm-cell'); if (!cell) { tip.classList.remove('on'); return; }
    const c = COM_MAP[cell.dataset.hmC], it = IND_MAP[cell.dataset.hmI], v = c.ind[it.code], gap = round1(v - indMean(it.code));
    tip.innerHTML = `<div style="opacity:.75;margin-bottom:2px">${c.name} · ${it.code} ${it.name}</div>得分 <b>${v}</b> 分 · 权重 ${it.weight} 分 · 较区均 <b>${gap > 0 ? '+' : ''}${gap.toFixed(1)}</b><br><span style="opacity:.7">点击查看该社区画像</span>`;
    tip.classList.add('on');
    const tw = tip.offsetWidth;
    tip.style.left = Math.min(window.innerWidth - tw - 12, e.clientX + 14) + 'px';
    tip.style.top = (e.clientY - tip.offsetHeight - 12) + 'px';
  };
  box.onmouseleave = () => tip.classList.remove('on');
}

function renderRank() {
  let html = '<div class="rank-list">';
  COMMUNITIES.forEach(c => {
    const cls = c.grade === '合格' ? 'qual' : '';
    const w = Math.max(6, Math.min(100, (c.comp - 66) / (90 - 66) * 100));
    html += `<div class="rank-row ${cls}" data-com-go="${c.id}" title="查看 ${c.name} 画像">
      <span class="rank-no">${c.rank}</span><span class="rank-name">${c.short}</span>
      <div class="rank-bar"><i style="width:${w}%"></i></div><span class="rank-score">${c.comp.toFixed(1)}</span></div>`;
  });
  html += `</div><div class="rank-divider"><span>三章平均分</span><span>权重 / 得分</span></div><div class="ch-avg">`;
  CHAPTERS.forEach(ch => {
    html += `<div class="ch-avg-row"><span>${ch.name}</span><div class="bar"><i style="width:${(CH_AVG[ch.key] - 60) / 40 * 100}%;background:${ch.color}"></i></div><b>${CH_AVG[ch.key].toFixed(1)}</b></div>`;
  });
  html += `</div><div class="db-legend" style="margin-top:14px;padding-top:11px"><span><i style="background:#0E9E8C"></i>优秀 ≥85</span><span><i style="background:#3B82F6"></i>良好 75—85</span><span><i style="background:#EFA13B"></i>合格 60—75</span></div>`;
  $('#dashRank').innerHTML = html;
}

function renderDashEvals() {
  const tab = state.dashTab;
  let list = evals.slice();
  if (tab === 'neg') list = list.filter(e => e.pol < 0);
  if (tab === 'review') list = list.filter(e => e.status === '待复核');
  list = list.slice(0, 6);
  if (!list.length) { $('#dashEvals').innerHTML = `<div class="empty">${ic('doc')}暂无符合条件的评价</div>`; return; }
  $('#dashEvals').innerHTML = list.map(e => {
    const c = COM_MAP[e.cid], it = IND_MAP[e.ind];
    const canConvert = e.status === '待立案';
    return `<div class="eval-row" data-eval-open="${e.id}">
      <span class="thumb">${sceneThumb(e.art)}</span>
      <div style="min-width:0">
        <div class="eval-title">${esc(e.loc)}</div>
        <div class="eval-tags">${polTag(e.pol)}<span class="tag tag-gray">${it.code} ${it.name}</span>${statusTag(e.status)}</div>
        <div class="eval-meta"><span>${c.short}社区</span><i class="dot"></i><span>${e.channel}</span><i class="dot"></i><span>置信度 ${e.conf.toFixed(2)}</span><i class="dot"></i><span class="num">${e.id.slice(-6)}</span></div>
      </div>
      <div class="eval-side">
        <span class="eval-time">${e.time.slice(5, 16)}</span>
        ${canConvert ? `<button class="btn btn-sm btn-soft" data-convert="${e.id}">${ic('plus')}转工单</button>` : `<button class="btn btn-sm btn-outline" data-eval-open="${e.id}">查看</button>`}
      </div>
    </div>`;
  }).join('');
}

/* ==========================================================================
   评价中心
   ========================================================================== */
function initEvalControls() {
  const comSel = $('#evCom');
  if (!comSel.dataset.done) {
    comSel.innerHTML = '<option value="">全部社区</option>' + COMMUNITIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    $('#evDim').innerHTML = '<option value="">全部章节</option>' + CHAPTERS.map(ch => `<option value="${ch.key}">${ch.name} · ${ch.weight} 分</option>`).join('');
    $('#evStatus').innerHTML = '<option value="">全部状态</option>' + ['待立案', '待复核', '已转工单', '已采纳'].map(s => `<option value="${s}">${s}</option>`).join('');
    comSel.dataset.done = '1';
  }
}
function filteredEvals() {
  const f = state.ev;
  const q = f.q.trim().toLowerCase();
  return evals.filter(e => {
    const c = COM_MAP[e.cid], it = IND_MAP[e.ind];
    if (f.cid && e.cid !== f.cid) return false;
    if (f.ch && it.ch !== f.ch) return false;
    if (f.status && e.status !== f.status) return false;
    if (q) {
      const hay = `${e.id} ${e.text} ${e.loc} ${it.name} ${it.code} ${c.name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
function renderEvals() {
  initEvalControls();
  renderEvalList();
  const sel = state.ev.sel && evals.some(e => e.id === state.ev.sel) ? state.ev.sel : null;
  if (!sel) state.ev.sel = null;
  renderEvalDetail();
}
const EV_PAGE_SIZE = 6;
function renderEvalList() {
  const list = filteredEvals();
  const pages = Math.max(1, Math.ceil(list.length / EV_PAGE_SIZE));
  if (state.ev.page > pages) state.ev.page = pages;
  const cur = list.slice((state.ev.page - 1) * EV_PAGE_SIZE, state.ev.page * EV_PAGE_SIZE);
  const box = $('#evalList');
  if (!cur.length) {
    box.innerHTML = `<div class="empty">${ic('search')}没有符合条件的评价<br>试试调整筛选条件或重置</div>`;
  } else {
    box.innerHTML = cur.map(e => {
      const c = COM_MAP[e.cid], it = IND_MAP[e.ind];
      return `<div class="eval-row ${e.id === state.ev.sel ? 'sel' : ''}" data-eval-row="${e.id}">
        <span class="thumb">${sceneThumb(e.art)}</span>
        <div style="min-width:0">
          <div class="eval-title">${esc(e.loc)}</div>
          <div class="eval-tags">${polTag(e.pol)}<span class="tag tag-gray">${it.code} ${it.name}</span>${statusTag(e.status)}</div>
          <div class="eval-meta"><span>${c.short}社区</span><i class="dot"></i><span>${e.channel}</span><i class="dot"></i><span>置信度 ${e.conf.toFixed(2)}</span></div>
        </div>
        <div class="eval-side"><span class="eval-time">${e.time.slice(5, 16)}</span><span class="eval-time" style="opacity:.7">${e.id.slice(-6)}</span></div>
      </div>`;
    }).join('');
  }
  $('#evalCount').textContent = `共 ${list.length} 条 · 第 ${state.ev.page} / ${pages} 页`;
  let pager = `<button class="pg-btn" data-ev-page="${state.ev.page - 1}" ${state.ev.page <= 1 ? 'disabled' : ''}>${ic('chevron-left')}</button>`;
  for (let i = 1; i <= pages; i++) pager += `<button class="pg-btn ${i === state.ev.page ? 'on' : ''}" data-ev-page="${i}">${i}</button>`;
  pager += `<button class="pg-btn" data-ev-page="${state.ev.page + 1}" ${state.ev.page >= pages ? 'disabled' : ''}>${ic('chevron-right')}</button>`;
  $('#evalPager').innerHTML = pager;
}
function selectEval(id) {
  state.ev.sel = id; state.ev.edit = false;
  renderEvalList(); renderEvalDetail();
}
function renderEvalDetail() {
  const box = $('#evalDetail');
  const e = state.ev.sel ? evals.find(x => x.id === state.ev.sel) : null;
  if (!e) {
    box.innerHTML = `<div class="detail-empty"><div class="de-ic">${ic('msg', 'ic-24')}</div><b>选择一条评价查看详情</b><p>左侧列表展示多模态证据缩略图，点击后在这里查看原始内容、AI 结构化结果与处置建议。</p></div>`;
    return;
  }
  const c = COM_MAP[e.cid], it = indList.find(i => i.code === e.ind);
  let actions = '';
  if (state.ev.edit) {
    actions = `<button class="btn btn-primary" data-act="save-eval">${ic('check')}保存修正</button><button class="btn btn-outline" data-act="cancel-edit">取消</button>`;
  } else if (e.status === '待立案') {
    actions = `<button class="btn btn-primary" data-act="convert">${ic('clip')}一键立案</button><button class="btn btn-outline" data-act="edit-eval">${ic('edit')}人工修正</button>`;
  } else if (e.status === '待复核') {
    actions = `<button class="btn btn-primary" data-act="adopt">${ic('check')}确认采纳</button><button class="btn btn-outline" data-act="edit-eval">${ic('edit')}人工修正</button>`;
  } else if (e.status === '已转工单') {
    actions = `<button class="btn btn-primary" data-act="view-order">${ic('clip')}查看工单 ${e.order || ''}</button><button class="btn btn-outline" disabled>${ic('check')}已转工单</button>`;
  } else {
    actions = `<button class="btn btn-primary" disabled>${ic('check')}已采纳</button><button class="btn btn-outline" data-act="edit-eval">${ic('edit')}人工修正</button>`;
  }
  const editPanel = state.ev.edit ? `<div class="edit-panel">
      <div class="edit-grid">
        <div><label>映射指标</label><select class="select" id="editInd">${indList.map(i => `<option value="${i.code}" ${i.code === e.ind ? 'selected' : ''}>${i.code} ${i.name}</option>`).join('')}</select></div>
        <div><label>情感极性</label><select class="select" id="editPol">${[[-2, '强烈负向'], [-1, '负向'], [1, '正向'], [2, '强烈正向']].map(p => `<option value="${p[0]}" ${p[0] === e.pol ? 'selected' : ''}>${p[1]}</option>`).join('')}</select></div>
      </div>
      <div class="hint" style="font-size:11.5px;color:var(--t3)">人工修正后，该评价的指标映射与情感极性将按修正值写入（演示）。</div>
    </div>` : '';
  box.innerHTML = `
    <div class="detail-head">
      <div style="min-width:0">
        <div class="dh-id">${e.id} · ${e.channel}</div>
        <h3>${esc(e.loc)}</h3>
        <div class="flex gap-6 wrap mt-8">${statusTag(e.status)}${riskTag(e.risk)}${polTag(e.pol)}</div>
      </div>
      <button class="icon-btn" data-act="close-eval" title="关闭">${ic('x', 'ic-16')}</button>
    </div>
    <div class="detail-scroll">
      <div class="evi">${sceneArt(e.art, false)}
        <span class="evi-tag">${ic('camera')}居民上传 · 1 张</span><span class="evi-cap">示意图 · 非真实取证</span>
      </div>
      <div class="quote"><p>${esc(e.text)}</p><div class="quote-meta"><span>${e.time}</span><i class="dot"></i><span>${c.name}</span><i class="dot"></i><span>匿名居民</span></div></div>
      <div class="sec-label"><span>AI 结构化结果</span><span class="badge-ai">Qwen2.5-VL · ${META.version} · 1.8s</span></div>
      <div class="struct">
        <div class="s-row"><span class="k">场景识别</span><span class="v">${e.scene}</span></div>
        <div class="s-row"><span class="k">指标映射</span><span class="v">${it.code} ${it.name} ${chTag(it.ch)}</span></div>
        <div class="s-row"><span class="k">映射置信度</span><span class="v"><span class="conf-bar"><i style="width:${Math.round(e.conf * 100)}%"></i></span><span class="num">${e.conf.toFixed(2)}</span></span></div>
        <div class="s-row"><span class="k">风险等级</span><span class="v">${riskTag(e.risk)}${e.risk === '高' ? '<span class="muted" style="font-weight:400;font-size:11.5px">2 小时内响应</span>' : ''}</span></div>
        <div class="s-row"><span class="k">情感极性</span><span class="v">${polTag(e.pol)}</span></div>
      </div>
      <div class="ai-suggest mt-12">${ic('sparkles', 'ic-16')}<div><b>处置建议：</b>${esc(e.suggest)}</div></div>
      <div class="sec-label">评价信息</div>
      <div class="meta-grid">
        <div><span>所属社区</span><b>${c.name}</b></div>
        <div><span>所属街道</span><b>${c.street}</b></div>
        <div><span>评价对象</span><b>${esc(e.loc)}</b></div>
        <div><span>采集渠道</span><b>${e.channel}</b></div>
        <div><span>采集时间</span><b class="num">${e.time}</b></div>
        <div><span>关联工单</span><b>${e.order ? `<button class="btn-text" data-order="${e.order}">${e.order}</button>` : '暂无'}</b></div>
      </div>
      ${editPanel}
    </div>
    <div class="detail-actions">${actions}</div>`;
}
function saveEvalEdit() {
  const e = evals.find(x => x.id === state.ev.sel); if (!e) return;
  const ind = $('#editInd').value, pol = Number($('#editPol').value);
  e.ind = ind; e.pol = pol;
  const it = IND_MAP[ind];
  e.ai = `人工修正：指标映射为「${it.name}」（${it.code}），情感极性为 ${pol >= 1 ? '正向' : '负向'}。`;
  state.ev.edit = false;
  renderEvalList(); renderEvalDetail();
  toast('已保存人工修正');
}
function nextOrderId() {
  const day = '20261221';
  let max = 42;
  orders.forEach(o => { const m = o.id.match(/^WO\d{8}-(\d+)$/); if (m) max = Math.max(max, Number(m[1])); });
  return `WO${day}-${String(max + 1).padStart(4, '0')}`;
}
function convertEval(evId) {
  const e = evals.find(x => x.id === evId); if (!e) return;
  if (e.order && ORDER_MAP[e.order]) { e.order = e.order; navigate('workorders'); openWorkOrder(e.order); return; }
  const c = COM_MAP[e.cid];
  const id = nextOrderId();
  const urgent = e.risk === '高' ? '紧急' : e.risk === '中' ? '一般' : '低';
  const secs = urgent === '紧急' ? 7200 : urgent === '一般' ? 86400 : 259200;
  const owner = { gst: '林澜', al: '王磊', yj: '周宁', xq: '李敏', hg: '赵强', hhc: '陈雪' }[e.cid] || '网格员';
  const o = {
    id, cid: e.cid, loc: e.loc, ind: e.ind, urgent, status: '待响应', remaining: secs,
    created: nowStr(), deadline: '按时限自动计算', unit: `${c.name}居委会 · 责任网格`,
    owner, grid: `${c.short}社区网格 0${(e.ind.charCodeAt(1) % 4) + 1}`, source: e.id,
    scoreBefore: c.ind[e.ind], scoreAfter: Math.min(100, c.ind[e.ind] + 5), art: e.art,
    rawText: e.text, aiScene: e.scene, aiConf: e.conf, aiSuggest: e.suggest, reply: '',
  };
  orders.unshift(o);
  ORDER_MAP[id] = o;
  e.status = '已转工单'; e.order = id;
  updateBadge();
  if (state.page === 'dashboard') { renderDashEvals(); }
  if (state.page === 'evals') { renderEvalList(); renderEvalDetail(); }
  if (document.querySelector('#page-workorders .kanban') && $('#woKanbanView').style.display !== 'none') renderKanban();
  toast(`已生成工单 ${id}，自动分派给 ${owner}`, { action: { label: '查看工单', onClick: () => { if (state.page !== 'workorders') navigate('workorders'); openWorkOrder(id); } } });
}

/* ==========================================================================
   工单中心
   ========================================================================== */
function fmtCd(sec) {
  if (sec <= 0) return '已超时';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function liveRemaining(o) { return o.remaining - Math.floor((Date.now() - START_TS) / 1000); }
function renderKanban() {
  const colors = { '待响应': '#EF6A4C', '办理中': '#3B82F6', '待复评': '#EFA13B', '已办结': '#17A673' };
  const html = ORDER_STATUS.map(st => {
    const list = orders.filter(o => o.status === st).sort((a, b) => {
      const u = { '紧急': 0, '一般': 1, '低': 2 };
      if (st === '待响应' || st === '办理中') { if (u[a.urgent] !== u[b.urgent]) return u[a.urgent] - u[b.urgent]; return a.remaining - b.remaining; }
      return 0;
    });
    const cards = list.length ? list.map(o => kanbanCard(o)).join('') : `<div class="kb-empty">暂无${st}工单</div>`;
    return `<div class="kb-col" data-st="${st}"><div class="kb-head"><i style="background:${colors[st]}"></i>${st}<span class="cnt">${list.length}</span></div><div class="kb-cards">${cards}</div></div>`;
  }).join('');
  $('#kanban').innerHTML = html;
  tickCountdowns();
}
function kanbanCard(o) {
  const c = COM_MAP[o.cid], it = indList.find(i => i.code === o.ind) || IND_MAP[o.ind];
  const rem = liveRemaining(o);
  let timeHtml = '';
  if (o.status === '待响应' || o.status === '办理中') {
    timeHtml = `<span class="kb-time ${rem <= 0 ? 'over' : rem < 7200 ? 'warn' : ''}" data-cd="${o.id}">${ic('clock')}${fmtCd(rem)}</span>`;
  } else if (o.status === '待复评') {
    timeHtml = `<span class="kb-time warn">${ic('clock')}复评剩 ${o.confirmDays} 天</span>`;
  } else {
    timeHtml = `<span class="kb-time" style="color:var(--green)">${ic('check')}已办结 · 已复评</span>`;
  }
  const prog = o.status === '办理中' ? `<div class="kb-prog"><i style="width:${Math.max(12, Math.min(92, 100 - rem / (o.remaining || 1) * 100))}%"></i></div>` : '';
  return `<div class="kb-card ${o.urgent === '紧急' && o.status !== '已办结' ? 'urgent' : ''}" data-order="${o.id}">
    <div class="kb-top"><span class="kb-code">${o.id}</span>${o.urgent === '紧急' && o.status !== '已办结' ? '<span class="tag tag-coral">紧急</span>' : ''}<span class="tag tag-gray" style="margin-left:auto">${it.code} ${it.name}</span></div>
    <h4>${esc(o.loc)}</h4>
    <div class="kb-loc">${ic('pin')}${c.short}社区 · ${o.grid}</div>
    <div class="kb-tags">${statusTag(o.status)}<span class="tag tag-gray">${o.source.startsWith('EV') ? '居民随手拍' : o.source}</span></div>
    ${prog}
    <div class="kb-foot">${timeHtml}<span>${o.owner} · ${o.urgent}</span></div>
  </div>`;
}
function tickCountdowns() {
  $$('[data-cd]').forEach(el => {
    const o = orders.find(x => x.id === el.dataset.cd); if (!o) return;
    const rem = liveRemaining(o);
    el.classList.toggle('over', rem <= 0);
    el.classList.toggle('warn', rem > 0 && rem < 7200);
    el.innerHTML = `${ic('clock')}${fmtCd(rem)}`;
  });
}
function openWorkOrder(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  state.wo = id;
  $('#woKanbanView').style.display = 'none';
  const view = $('#woDetailView'); view.style.display = '';
  renderWorkOrderDetail(o);
  $('#content').scrollTop = 0;
}
function flowOf(o) {
  const steps = [];
  steps.push({ t: o.created, title: '评价上报 / 工单生成', desc: `来源：${o.source.startsWith('EV') ? '居民评价 ' + o.source : o.source}；AI 识别为「${o.aiScene}」，置信度 ${o.aiConf.toFixed(2)}。`, who: '系统自动', st: 'done' });
  steps.push({ t: o.created, title: '自动分派责任单位', desc: `按社区与指标规则分派至 ${o.unit}（${o.owner}）。`, who: '青禾评分派引擎', st: 'done' });
  if (o.accepted) {
    steps.push({ t: o.accepted, title: '责任单位接单', desc: `${o.owner} 已接单，进入现场处置。`, who: o.owner, st: 'done' });
  } else {
    steps.push({ t: '—', title: '等待责任单位接单', desc: '工单已推送，超时将自动升级提醒。', who: o.unit, st: o.status === '待响应' ? 'current' : 'done' });
  }
  if (o.closed) {
    steps.push({ t: o.closed, title: '现场处置完成', desc: o.reply || '已完成处置并上传整改后照片。', who: o.owner, st: 'done' });
    steps.push({ t: o.closed, title: '办结并回复居民', desc: '整改后照片已与居民原图完成 AI 比对，等待居民确认。', who: '系统自动', st: 'done' });
    steps.push({ t: o.reviewed || '—', title: o.reviewed ? '居民复评通过' : `等待居民复评（剩 ${o.confirmDays} 天）`, desc: o.reviewed ? '居民确认整改到位，指标分已回写。' : '居民可在 7 天内确认或退回；到期未操作自动办结。', who: o.reviewed ? '居民' : '匿名居民', st: o.reviewed ? 'done' : (o.status === '待复评' ? 'current' : 'pending') });
  } else if (o.status === '办理中') {
    steps.push({ t: '—', title: '现场处置中', desc: o.reply || '责任单位正在现场处置，尚未提交整改后照片。', who: o.owner, st: 'current' });
    steps.push({ t: '—', title: '办结回复与居民复评', desc: '需上传整改后照片，通过 AI 比对后由居民确认。', who: '—', st: 'pending' });
  } else {
    steps.push({ t: '—', title: '现场处置', desc: '接单后需在时限内完成处置并回传照片。', who: '—', st: 'pending' });
    steps.push({ t: '—', title: '办结回复与居民复评', desc: 'AI 比对通过后进入 7 天居民复评期。', who: '—', st: 'pending' });
  }
  return steps;
}
function renderWorkOrderDetail(o) {
  const c = COM_MAP[o.cid], it = indList.find(i => i.code === o.ind) || IND_MAP[o.ind];
  const done = ['待复评', '已办结'].includes(o.status);
  const tl = flowOf(o).map(s => `<div class="tl-item ${s.st}"><div class="tl-dot">${ic(s.st === 'done' ? 'check' : s.st === 'current' ? 'refresh' : 'clock')}</div>
      <div><div class="tl-t">${s.title}<time>${s.t}</time></div><div class="tl-d">${esc(s.desc)}</div><div class="tl-who">${s.who}</div></div></div>`).join('');
  let acts = '';
  if (o.status === '待响应') acts = `<button class="btn btn-primary" data-wo-act="accept">${ic('check')}接单并开始处置</button><button class="btn btn-outline" data-wo-act="urge">${ic('bell')}催办</button>`;
  else if (o.status === '办理中') acts = `<button class="btn btn-primary" data-wo-act="close">${ic('upload')}办结并提交复评</button><button class="btn btn-outline" data-wo-act="urge">${ic('bell')}催办</button>`;
  else if (o.status === '待复评') acts = `<button class="btn btn-primary" data-wo-act="confirm">${ic('check')}模拟居民确认</button><button class="btn btn-outline" data-wo-act="urge" disabled>${ic('clock')}等待复评（剩 ${o.confirmDays} 天）</button>`;
  else acts = `<button class="btn btn-primary" disabled>${ic('check')}已办结</button><button class="btn btn-outline" data-wo-back>${ic('chevron-left')}返回看板</button>`;
  const after = done ? `<div class="art">${sceneArt(o.art, true)}</div>` : `<div class="empty" style="padding:26px 12px">${ic('camera')}整改后照片待责任单位上传</div>`;
  const rem = liveRemaining(o);
  $('#woDetailView').innerHTML = `
    <div class="wo-head">
      <button class="back" data-wo-back title="返回看板">${ic('chevron-left')}</button>
      <div style="min-width:0"><div class="code">工单编号 ${o.id} · 来源 ${o.source.startsWith('EV') ? o.source : o.source}</div><h2>${esc(o.loc)}</h2></div>
      <div class="flex gap-8 wrap" style="margin-left:auto">${statusTag(o.status)}${o.urgent === '紧急' ? '<span class="tag tag-coral">紧急</span>' : ''}</div>
    </div>
    <div class="wo-grid">
      <div class="card">
        <div class="card-h"><div><div class="card-title">工单信息与处置时间轴</div></div></div>
        <div class="card-b">
          <div class="wo-info">
            <div><span>所属社区</span><b>${c.name} · ${c.street}</b></div>
            <div><span>关联指标</span><b>${it.code} ${it.name} ${chTag(it.ch)}</b></div>
            <div><span>责任单位</span><b>${o.unit}</b></div>
            <div><span>处置人 / 网格</span><b>${o.owner} · ${o.grid}</b></div>
            <div><span>要求时限</span><b>${o.deadline}${(o.status === '待响应' || o.status === '办理中') ? `（剩 <span class="num" data-cd="${o.id}">${fmtCd(rem)}</span>）` : ''}</b></div>
            <div><span>紧急程度</span><b>${o.urgent}</b></div>
          </div>
          <div class="sec-label">居民原始描述</div>
          <div class="quote"><p>${esc(o.rawText)}</p></div>
          <div class="sec-label">AI 识别结论</div>
          <div class="ai-suggest">${ic('sparkles', 'ic-16')}<div><b>${o.aiScene}</b> · 置信度 ${o.aiConf.toFixed(2)}<br>建议：${esc(o.aiSuggest)}</div></div>
          ${o.reply ? `<div class="sec-label">处置回复</div><div class="ai-suggest" style="background:#F4FAF9;border-color:var(--line)">${ic('edit', 'ic-16')}<div>${esc(o.reply)}</div></div>` : ''}
          <div class="sec-label" style="margin-top:18px">处置时间轴</div>
          <div class="tl">${tl}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><div><div class="card-title">处置前后对比</div><div class="card-sub">办结照片由 AI 与居民原图比对</div></div></div>
        <div class="card-b">
          <div class="cmp-grid">
            <div class="cmp-box"><div class="lb">处置前 · 居民上传</div><div class="art">${sceneArt(o.art, false)}</div></div>
            <div class="cmp-box"><div class="lb">处置后 · 现场回传</div>${after}</div>
          </div>
          <div class="cmp-concl">${done ? `${ic('sparkles', 'ic-14')} <b>AI 比对结论：</b>整改后照片与描述场景一致，问题点位已消除，判定整改到位；指标「${it.name}」拟由 <b>${o.scoreBefore}</b> 分回写至 <b>${o.scoreAfter}</b> 分。` : `${ic('info', 'ic-14')} <b>待比对：</b>责任单位提交整改后照片后，系统将自动与居民原图比对并给出结论（演示：接单并办结后生成）。`}</div>
          ${done ? `<div class="score-chip">${ic('check')}指标回写 <span class="num">${o.scoreBefore} → ${o.scoreAfter}</span><span style="font-weight:400;color:var(--t2)">${it.code} ${it.name}</span></div>` : ''}
          <div class="wo-actions">${acts}</div>
        </div>
      </div>
    </div>`;
}
function woAction(act) {
  const o = orders.find(x => x.id === state.wo); if (!o) return;
  if (act === 'accept') {
    o.status = '办理中'; o.accepted = nowStr();
    toast('已接单，工单进入办理中');
  } else if (act === 'close') {
    o.status = '待复评'; o.closed = nowStr(); o.confirmDays = 7; o.totalDays = 7; o.remaining = 0;
    if (!o.reply) o.reply = '已完成现场处置，整改后照片已上传，问题点位已清理到位。';
    toast('已办结并提交复评，AI 比对通过');
  } else if (act === 'confirm') {
    o.status = '已办结'; o.reviewed = nowStr(); o.confirmDays = 0;
    toast('居民已确认，工单办结、指标分已回写');
  } else if (act === 'urge') {
    toast(`已向 ${o.owner} 发送催办提醒`);
    return;
  }
  updateBadge();
  renderWorkOrderDetail(o);
  renderKanban();
}

/* ==========================================================================
   指标配置
   ========================================================================== */
function chapterWeight(key) { return indList.filter(i => i.ch === key).reduce((a, i) => a + i.weight, 0); }
function renderIndPage() { renderIndTree(); renderIndEdit(); renderIndWeight(); }
function renderIndTree() {
  let html = '';
  CHAPTERS.forEach(ch => {
    const items = indList.filter(i => i.ch === ch.key);
    const open = state.ind.open[ch.key];
    html += `<div class="tree-ch ${open ? 'open' : ''}" data-ind-ch="${ch.key}">
      <div class="tree-ch-h"><i style="background:${ch.color}"></i>${ch.full}<span class="w">${chapterWeight(ch.key)} 分</span>${ic('chevron-right')}</div>
      <div class="tree-items">${items.map(it => {
        const mean = indMean(it.code);
        return `<div class="tree-item ${state.ind.sel === it.code ? 'sel' : ''}" data-ind-item="${it.code}"><code>${it.code}</code>${it.name}<span class="w">${it.weight} 分</span><span class="score-dot" style="color:${mean < 79 ? 'var(--coral-d)' : 'var(--teal-d)'}" title="区均">${mean.toFixed(1)}</span></div>`;
      }).join('')}</div>
    </div>`;
  });
  $('#indTree').innerHTML = html;
}
function renderIndEdit() {
  const it = indList.find(i => i.code === state.ind.sel) || indList[0];
  $('#indEditTitle').textContent = `指标编辑 · ${it.code} ${it.name}`;
  $('#indEdit').innerHTML = `<div class="ind-form">
    <div class="field"><label>指标名称</label><input class="input" id="indName" value="${esc(it.name)}"></div>
    <div class="field"><label>指标码</label><input class="input" value="${it.code}" disabled style="background:#F5FAF9;color:var(--t3)"></div>
    <div class="field"><label>所属章节</label><select class="select" id="indCh" disabled>${CHAPTERS.map(ch => `<option value="${ch.key}" ${ch.key === it.ch ? 'selected' : ''}>${ch.name}（${ch.weight} 分）</option>`).join('')}</select></div>
    <div class="field"><label>条例条款</label><input class="input" id="indClause" value="${esc(it.clause)}"></div>
    <div class="field full"><label>权重（分）</label>
      <div class="weight-input-row"><input class="input" id="indWeightInput" type="number" min="0" max="30" step="0.5" value="${it.weight}"><input class="range" id="indWeightRange" type="range" min="0" max="20" step="0.5" value="${it.weight}"><div class="hint">单指标权重 0—20 分；调整后三章权重与总计会在下方实时汇总。</div></div>
    </div>
    <div class="field"><label>数据来源</label><input class="input" id="indSrc" value="${esc(it.src)}"></div>
    <div class="field"><label>评价极性</label><select class="select" id="indPolarity"><option>正向指标（得分越高越好）</option><option>负向指标（扣分项）</option></select></div>
    <div class="field full"><label>观测点</label><textarea class="textarea" id="indObs" rows="3">${esc(it.obs)}</textarea></div>
    <div class="field full"><label>评价口径说明</label><textarea class="textarea" id="indRule" rows="2">依据《成都市社区发展治理促进条例》${it.clause}；按观测点逐项核验，原始值按采集模板填报后折算为百分制得分。</textarea></div>
  </div>
  <div class="ind-actions"><button class="btn btn-primary" data-ind-save>${ic('check')}保存修改</button><button class="btn btn-outline" data-ind-reset>${ic('refresh')}重置</button></div>`;
  syncWeightField();
}
function syncWeightField() {
  const num = $('#indWeightInput'), rng = $('#indWeightRange');
  if (!num || !rng) return;
  const live = () => previewWeight(Number(num.value));
  num.oninput = () => { rng.value = num.value; rng.style.setProperty('--pct', Math.min(100, num.value / 20 * 100) + '%'); live(); };
  rng.oninput = () => { num.value = rng.value; rng.style.setProperty('--pct', rng.value / 20 * 100 + '%'); live(); };
  rng.style.setProperty('--pct', Math.min(100, rng.value / 20 * 100) + '%');
}
/* 调整权重时实时预览三章权重与合计（不写入 indList，保存后才生效） */
function previewWeight(val) {
  const it = indList.find(i => i.code === state.ind.sel); if (!it) return;
  const w = isFinite(val) ? val : it.weight;
  const tmp = indList.map(x => x.code === it.code ? { ...x, weight: w } : x);
  renderIndWeight(tmp, true);
}
function renderIndWeight(list, preview) {
  list = list || indList;
  const cw = key => list.filter(i => i.ch === key).reduce((a, i) => a + i.weight, 0);
  const total = CHAPTERS.reduce((a, ch) => a + cw(ch.key), 0);
  const maxW = 40;
  let html = `<div class="ws-chapters">${CHAPTERS.map(ch => {
    const w = cw(ch.key), items = list.filter(i => i.ch === ch.key);
    return `<div class="ws-ch"><h4><i style="background:${ch.color}"></i>${ch.full}<b>${+w.toFixed(1)}<small style="font-size:11px;font-weight:500;color:var(--t3);margin-left:2px">分</small></b></h4>
      <div class="bar"><i style="width:${Math.min(100, w / maxW * 100)}%;background:${ch.color}"></i></div>
      <p>${items.map(i => `${i.name} ${i.weight}`).join(' · ')}</p></div>`;
  }).join('')}</div>
  <div class="ws-bar">${CHAPTERS.map(ch => `<i style="width:${total ? cw(ch.key) / total * 100 : 0}%;background:${ch.color}"></i>`).join('')}</div>
  <div class="ws-total"><span>权重合计 · 发展 ${+cw('A').toFixed(1)} + 治理 ${+cw('B').toFixed(1)} + 服务 ${+cw('C').toFixed(1)} = <b>${+total.toFixed(1)} 分</b>${total !== 100 ? '（应为 100 分，请调整）' : '（校验通过）'}${preview ? ' · 预览中，保存后生效' : ''}</span><span>当前版本 ${META.version} · 14 项指标</span></div>`;
  $('#indWeight').innerHTML = html;
}
function saveIndicator() {
  const it = indList.find(i => i.code === state.ind.sel); if (!it) return;
  const w = Number($('#indWeightInput').value);
  if (!isFinite(w) || w < 0 || w > 20) { toast('权重须在 0—20 分之间', { warn: true }); return; }
  it.name = $('#indName').value.trim() || it.name;
  it.clause = $('#indClause').value.trim() || it.clause;
  it.src = $('#indSrc').value.trim() || it.src;
  it.obs = $('#indObs').value.trim() || it.obs;
  it.weight = w;
  renderIndPage();
  const total = CHAPTERS.reduce((a, ch) => a + chapterWeight(ch.key), 0);
  toast(total === 100 ? '指标配置已保存，权重校验通过' : `已保存，但权重合计为 ${total} 分，请调整为 100 分`, { warn: total !== 100 });
}

/* ==========================================================================
   社区画像
   ========================================================================== */
const ADVICE_MAP = {
  A1: '对接老旧院落改造与适老化改造项目，优先解决无障碍坡道、楼道堆物等居民高频诉求，并公示改造工期。',
  A2: '梳理社区商业网点缺口，优先补齐便民业态；引导商户参与社区消费场景营造。',
  A3: '加密保洁清运频次，建立绿地养护与垃圾分类巡查台账，对垃圾满溢、黄土裸露点位挂图销号。',
  A4: '挖掘社区历史文化与非遗资源，常态化开展公共文化活动，更新陈旧的展示墙与宣传阵地。',
  B1: '提高议事协商频次，扩大居民议事参与面，规范居民公约与居务公开，把议事结果落到具体项目。',
  B2: '完善人民调解组织覆盖，前移矛盾纠纷排查关口，提高化解率并做好回访记录。',
  B3: '丰富新时代文明实践活动，建立邻里评议与诚信激励机制，对商户纠纷等反复问题建立长效公约。',
  B4: '拓宽社会组织、驻区单位与社区基金参与渠道，推动资源开放与项目化运作。',
  B5: '补齐智慧安防与服务场景覆盖盲区，完善设备台账并接入街道城运平台。',
  B6: '加强消防通道、地下车库等重点点位排查，建立网格事件闭环处置与定期复查机制。',
  C1: '对照十五分钟生活圈补齐养老托幼、助餐等服务时段与供给，公示服务清单与预约方式。',
  C2: '增加便民网点与家政维修、再生资源回收可达性，推动便民服务清单线上化。',
  C3: '培育社区美空间与特色街区，打造常态化社群活动项目，形成可持续运营机制。',
  C4: '壮大志愿服务队伍，提高人均服务时长，保障志愿服务站常态化运行。',
};
function initComSelect() {
  const sel = $('#comSelect');
  if (!sel.dataset.done) { sel.innerHTML = COMMUNITIES.map(c => `<option value="${c.id}">${c.name} · ${c.comp.toFixed(1)} 分</option>`).join(''); sel.dataset.done = '1'; }
  sel.value = state.com;
}
function renderCommunity() {
  initComSelect();
  const c = COM_MAP[state.com] || COMMUNITIES[0];
  const ch = c.ch, satVals = SAT_INDICES.map(s => c.satV[s.code]), avgVals = SAT_INDICES.map(s => SAT_AVG[s.code]);
  const weak = weakInds(c, 3), strong = strongInds(c, 2);
  const lowSat = SAT_INDICES.map(s => ({ name: s.name, short: s.short, v: c.satV[s.code], avg: SAT_AVG[s.code] })).sort((a, b) => (a.v - a.avg) - (b.v - b.avg))[0];
  const sorted = indList.map(it => ({ ...it, score: c.ind[it.code], mean: +indMean(it.code).toFixed(1) })).sort((a, b) => a.score - b.score);
  let bars = '<div class="bars">';
  sorted.forEach(it => {
    const low = it.score <= it.mean - 2, high = it.score >= it.mean + 2;
    const col = low ? 'linear-gradient(90deg,#F6A58E,#EF6A4C)' : high ? 'linear-gradient(90deg,#5AD4C3,#0E9E8C)' : 'linear-gradient(90deg,#9CC8F9,#5B9BF8)';
    bars += `<div class="bar-row ${low ? 'low' : high ? 'high' : ''}"><span class="bn"><code>${it.code}</code>${it.name}</span>
      <div class="bar-track"><i style="width:${it.score}%;background:${col}"></i><span class="mean" style="left:${it.mean}%" title="区均 ${it.mean}"></span></div><b>${it.score}</b></div>`;
  });
  bars += '</div>';
  const facts = c.facts.map(f => `<div class="fact"><div class="fact-top"><span>${f.date}</span><span>·</span><span>${f.src}</span><span class="tag tag-gray" style="margin-left:auto">${f.tag}</span></div><h4>${f.title}</h4><p>${f.summary}</p></div>`).join('');

  $('#comBody').innerHTML = `
    <div class="card com-hero">
      <div class="card-b">
        <div>
          <div class="ch-id"><h2>${c.name}</h2>${gradeTag(c.grade)}<span class="tag tag-sky">${c.type}</span></div>
          <div class="ch-meta"><span>${c.street}</span><i class="dot"></i><span>${c.form}</span><i class="dot"></i><span>演示户数 ${fmtInt(c.households)} 户</span><i class="dot"></i><span>建成年份 ${c.year}</span></div>
          <div class="ch-score">
            <div class="big">${c.comp.toFixed(1)}<small>综合得分</small></div>
            <div class="side"><span class="delta ${DELTA[c.id] >= 0 ? 'up' : 'bad'}">${ic(DELTA[c.id] >= 0 ? 'arrow-up' : 'arrow-down')}${Math.abs(DELTA[c.id]).toFixed(1)}</span><span style="font-size:11.5px;color:var(--t3)">较上季度（演示）</span></div>
          </div>
          <div class="ch-stats">
            <div class="ch-stat"><span>客观评价</span><b>${c.obj.toFixed(1)}<em>分</em></b></div>
            <div class="ch-stat"><span>满意度</span><b>${c.sat.toFixed(1)}<em>分</em></b></div>
            <div class="ch-stat"><span>综合排名</span><b>${c.rank}<em>/ 6</em></b></div>
          </div>
        </div>
        <div class="radar-card">
          <div class="rt">满意度六微指数 · 本社区 vs 区均</div>
          ${radarChart({ axes: SAT_INDICES.map(s => s.short), series: [{ values: satVals, color: '#0E9E8C', fillOpacity: .18 }, { values: avgVals, color: '#EFA13B', dash: '5 4', fill: false }], scores: satVals.map(v => v), min: 55, max: 100 })}
          <div class="radar-legend"><span><i style="background:#0E9E8C"></i>${c.short}社区</span><span><span class="ln"></span>区均</span></div>
        </div>
      </div>
    </div>
    <div class="grid-12 mt-20">
      <div class="col-7">
        <div class="card com-bars-card">
          <div class="card-h"><div><div class="card-title">十四项客观指标</div><div class="card-sub">按得分升序 · 橙色竖线为区均 · 加权合计 ${c.obj.toFixed(1)} 分</div></div><div class="card-tools"><button class="btn btn-sm btn-outline" data-com-switch="prev">${ic('chevron-left')}</button><button class="btn btn-sm btn-outline" data-com-switch="next">${ic('chevron-right')}</button></div></div>
          <div class="card-b">${bars}
            <div class="bars-foot">
              <span class="lg"><i style="background:linear-gradient(90deg,#F6A58E,#EF6A4C)"></i>低于区均 ≥2 分</span>
              <span class="lg"><i style="background:linear-gradient(90deg,#9CC8F9,#5B9BF8)"></i>接近区均</span>
              <span class="lg"><i style="background:linear-gradient(90deg,#5AD4C3,#0E9E8C)"></i>高于区均 ≥2 分</span>
              <span class="sum">加权合计 <b>${c.obj.toFixed(1)}</b> · 区均 ${AVG.obj.toFixed(1)} · ${c.obj >= AVG.obj ? '高于' : '低于'}区均 <b>${Math.abs(c.obj - AVG.obj).toFixed(1)}</b></span>
            </div>
          </div>
        </div>
      </div>
      <div class="col-5" style="display:flex;flex-direction:column;gap:20px">
        <div class="card">
          <div class="card-h"><div><div class="card-title">Top3 短板与整改建议</div><div class="card-sub">按相对区均偏差排序</div></div></div>
          <div class="card-b">
            ${weak.map((w, i) => `<div class="issue"><span class="no">${i + 1}</span><div class="issue-body"><h4>${w.code} ${w.name}<span class="tag tag-gray">权重 ${w.weight} 分</span></h4><p>得分 ${w.score}，区均 ${w.mean}，偏差 ${w.gap > 0 ? '+' : ''}${w.gap}</p></div><span class="issue-score">${w.score}</span></div>`).join('')}
            <div class="advice mt-12">${ic('sparkles', 'ic-16')}<div><b>整改建议：</b>${ADVICE_MAP[weak[0].code]} 同时关注满意度最低的「${lowSat.name}」（${lowSat.v} 分，区均 ${lowSat.avg}）。</div></div>
            <div class="advice">${ic('star', 'ic-16')}<div><b>可保持优势：</b>${strong.map(s => `${s.name}（${s.score}，高于区均 ${s.gap}）`).join('、')}。</div></div>
          </div>
        </div>
        <div class="card">
          <div class="card-h"><div><div class="card-title">社区档案与公开事实</div><div class="card-sub">历史公开报道摘录 · 仅支撑画像，不折算为本季度得分</div></div></div>
          <div class="card-b">
            ${facts}
            <div class="notice mt-12">${ic('info', 'ic-16')}<div>${c.pub && c.pub.indexOf('未找到') < 0 ? `公开户数口径：${c.pub}。` : '公开户数口径：本次未找到可靠公开数值；系统内户数与建成年份为演示填充值，正式使用前需核实。'}</div></div>
          </div>
        </div>
      </div>
    </div>`;
}

/* ==========================================================================
   专题分析
   ========================================================================== */
function renderAnalysis() {
  /* 1 综合得分结构 */
  const groups = [
    { name: '商品房类', ids: ['gst', 'al'], color: '#0E9E8C' },
    { name: '涉农转型类', ids: ['yj'], color: '#3B82F6' },
    { name: '老旧院落类', ids: ['xq', 'hg', 'hhc'], color: '#8B5CF6' },
  ].map(g => {
    const cs = g.ids.map(id => COM_MAP[id]);
    return { ...g, obj: cs.reduce((a, c) => a + c.obj, 0) / cs.length, sat: cs.reduce((a, c) => a + c.sat, 0) / cs.length, comp: cs.reduce((a, c) => a + c.comp, 0) / cs.length, count: cs.length };
  });

  const chart1 = COMMUNITIES.map(c => {
    const h = v => ((v - 55) / (95 - 55) * 100).toFixed(1);
    return `<div class="vgroup"><div class="vset">
      <div class="vbar" style="height:${h(c.obj)}%;background:linear-gradient(180deg,#2CC4B2,#0E9E8C)" title="${c.name} 客观 ${c.obj}"></div>
      <div class="vbar" style="height:${h(c.sat)}%;background:linear-gradient(180deg,#6FA8FB,#3B82F6)" title="${c.name} 满意度 ${c.sat}"></div>
      <div class="vbar" style="height:${h(c.comp)}%;background:linear-gradient(180deg,#B49BF8,#8B5CF6)" title="${c.name} 综合 ${c.comp}"><span>${c.comp.toFixed(1)}</span></div>
    </div><b>${c.short}</b></div>`;
  }).join('');

  /* 2 分类型对比 */
  const h2 = v => ((v - 55) / (95 - 55) * 100).toFixed(1);
  const chart2 = groups.map(g => `<div class="vgroup"><div class="vset" style="gap:7px">
      <div class="vbar" style="height:${h2(g.obj)}%;width:22px;background:linear-gradient(180deg,#2CC4B2,#0E9E8C)" title="客观 ${g.obj.toFixed(1)}"><span>${g.obj.toFixed(1)}</span></div>
      <div class="vbar" style="height:${h2(g.sat)}%;width:22px;background:linear-gradient(180deg,#6FA8FB,#3B82F6)" title="满意度 ${g.sat.toFixed(1)}"><span>${g.sat.toFixed(1)}</span></div>
      <div class="vbar" style="height:${h2(g.comp)}%;width:22px;background:linear-gradient(180deg,#B49BF8,#8B5CF6)" title="综合 ${g.comp.toFixed(1)}"><span>${g.comp.toFixed(1)}</span></div>
    </div><b>${g.name}（${g.count} 个）</b></div>`).join('');

  /* 3 指标短板排行 */
  const means = indList.map(it => ({ code: it.code, name: it.name, mean: indMean(it.code), ch: it.ch })).sort((a, b) => a.mean - b.mean);
  const maxM = Math.max(...means.map(m => m.mean)), minM = Math.min(...means.map(m => m.mean));
  const chart3 = '<div class="contrib">' + means.map((m, i) => {
    const low = m.mean <= 79.6;
    const w = 30 + (m.mean - minM) / (maxM - minM || 1) * 70;
    return `<div class="contrib-row ${low ? 'low' : ''}"><span class="bn"><code>${m.code}</code>${m.name}</span><div class="bar-track" style="height:8px"><i style="width:${w}%;background:${low ? 'linear-gradient(90deg,#F7A98F,#EF6A4C)' : 'linear-gradient(90deg,#5AD4C3,#0E9E8C)'}"></i></div><b>${m.mean.toFixed(1)}</b></div>`;
  }).join('') + '</div>';

  /* 4 四象限散点 */
  const sx = v => 52 + (v - 66) / (94 - 66) * 392, sy = v => 232 - (v - 70) / (84 - 70) * 190;
  let scatter = `<svg viewBox="0 0 470 280" style="width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">
    <rect x="52" y="42" width="392" height="190" fill="#F8FCFB" rx="6"/>
    <line x1="${sx(AVG.obj)}" y1="42" x2="${sx(AVG.obj)}" y2="232" stroke="#C9DCD8" stroke-dasharray="4 4"/>
    <line x1="52" y1="${sy(AVG.sat)}" x2="444" y2="${sy(AVG.sat)}" stroke="#C9DCD8" stroke-dasharray="4 4"/>
    <text x="60" y="60" font-size="10.5" fill="#8FA3AA">硬件强 · 体感弱</text>
    <text x="436" y="60" font-size="10.5" fill="#8FA3AA" text-anchor="end">硬件强 · 体感强</text>
    <text x="60" y="224" font-size="10.5" fill="#8FA3AA">双弱</text>
    <text x="436" y="224" font-size="10.5" fill="#8FA3AA" text-anchor="end">硬件弱 · 体感强</text>`;
  const gcol = { gst: '#0E9E8C', al: '#0E9E8C', yj: '#3B82F6', xq: '#8B5CF6', hg: '#8B5CF6', hhc: '#8B5CF6' };
  COMMUNITIES.forEach(c => {
    const x = sx(c.obj), y = sy(c.sat);
    scatter += `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="${gcol[c.id]}" opacity=".12"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${gcol[c.id]}" stroke="#fff" stroke-width="2"/>
      <text x="${(x + 10).toFixed(1)}" y="${(y - 8).toFixed(1)}" font-size="12" font-weight="600" fill="#13292E">${c.short}</text>
      <text x="${(x + 10).toFixed(1)}" y="${(y + 7).toFixed(1)}" font-size="10" fill="#8FA3AA" font-family="Bahnschrift, sans-serif">${c.obj} / ${c.sat}</text></g>`;
  });
  scatter += `<text x="248" y="266" text-anchor="middle" font-size="11" fill="#8FA3AA">客观评价得分 →</text>
    <text x="16" y="140" text-anchor="middle" font-size="11" fill="#8FA3AA" transform="rotate(-90 16 140)">满意度得分 →</text>
    <text x="${sx(AVG.obj) + 4}" y="38" font-size="10" fill="#B4C4C9">区均客观 ${AVG.obj}</text>
    <text x="448" y="${sy(AVG.sat) - 5}" font-size="10" fill="#B4C4C9" text-anchor="end">区均满意度 ${AVG.sat}</text></svg>`;

  $('#anaGrid').innerHTML = `
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">综合得分结构对比</div><div class="card-sub">各社区客观、满意度与综合得分（虚线基准：60 / 75 / 90）</div></div></div>
      <div class="card-b"><div class="vbars">${chart1}</div><div class="vlegend"><span><i style="background:#0E9E8C"></i>客观评价</span><span><i style="background:#3B82F6"></i>满意度</span><span><i style="background:#8B5CF6"></i>综合得分</span><span style="margin-left:auto;color:var(--t3)">柱顶数字为综合得分</span></div></div></div>
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">分类型对比</div><div class="card-sub">按系统排名组归类 · 组内简单平均</div></div></div>
      <div class="card-b"><div class="vbars">${chart2}</div>
      <div class="vlegend"><span><i style="background:#0E9E8C"></i>客观</span><span><i style="background:#3B82F6"></i>满意度</span><span><i style="background:#8B5CF6"></i>综合</span></div>
      <div class="ai-suggest mt-12">${ic('sparkles', 'ic-16')}<div>老旧院落类（新桥、工人村、荷花池）客观均分 ${groups[2].obj.toFixed(1)}，满意度却达 ${groups[2].sat.toFixed(1)}；商品房类客观 ${groups[0].obj.toFixed(1)} 领先，满意度 ${groups[0].sat.toFixed(1)} 反而垫底，呈现明显的「硬件—体感」倒挂。</div></div></div></div>
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">十四项指标短板排行</div><div class="card-sub">区均得分升序 · 橙色为低于综合区均的指标</div></div></div>
      <div class="card-b">${chart3}</div></div>
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">客观—满意度四象限</div><div class="card-sub">横轴客观得分，纵轴满意度得分 · 点内数字为 客观/满意度</div></div></div>
      <div class="card-b">${scatter}
      <div class="quad-note mt-8"><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#0E9E8C;margin-right:5px"></i>商品房类</span><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#3B82F6;margin-right:5px"></i>涉农转型类</span><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#8B5CF6;margin-right:5px"></i>老旧院落类</span><span style="margin-left:auto">四象限以区均为界</span></div></div></div>`;
}

/* ==========================================================================
   报告中心
   ========================================================================== */
function reportData() {
  const lowest = indList.map(it => ({ code: it.code, name: it.name, mean: indMean(it.code) })).sort((a, b) => a.mean - b.mean);
  const highest = [...lowest].reverse()[0];
  const sats = SAT_INDICES.map(s => ({ name: s.name, short: s.short, mean: SAT_AVG[s.code], min: COMMUNITIES.map(c => ({ c, v: c.satV[s.code] })).sort((a, b) => a.v - b.v)[0], max: COMMUNITIES.map(c => ({ c, v: c.satV[s.code] })).sort((a, b) => b.v - a.v)[0] })).sort((a, b) => a.mean - b.mean);
  return { lowest, highest, sats };
}
function buildReport(tpl) {
  const d = reportData();
  const meta = `编制：青禾评社区治理评价系统 · 数据批次：2026Q4 演示快照 · 生成时间：2026-12-21 10:05 · 数据状态：演示数据，非真实排名`;
  if (tpl === 'profile') {
    const c = COM_MAP[state.reportCom] || COM_MAP.hhc;
    const weak = weakInds(c, 3), strong = strongInds(c, 2);
    const ch = c.ch;
    const satSorted = SAT_INDICES.map(s => ({ ...s, v: c.satV[s.code], avg: SAT_AVG[s.code] })).sort((a, b) => a.v - b.v);
    return { title: `${c.name}画像专报（2026 年第四季度）`, meta, html: `
      <h2>一、总体表现</h2>
      <p>${c.name}位于${c.street}，为「${c.type}」创建社区（${c.form}）。本季度综合得分 <strong>${c.comp.toFixed(1)}</strong> 分，等级「${c.grade}」，在 6 个社区中排名第 ${c.rank}；其中客观评价 ${c.obj.toFixed(1)} 分、满意度 ${c.sat.toFixed(1)} 分，满意度较客观${c.sat >= c.obj ? '高' : '低'} ${Math.abs(c.sat - c.obj).toFixed(1)} 分。</p>
      <div class="pill-grid"><div class="pill-stat"><span>综合得分</span><b>${c.comp.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>客观评价</span><b>${c.obj.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>满意度</span><b>${c.sat.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>综合排名</span><b>${c.rank}<em>/ 6</em></b></div></div>
      <h2>二、三章表现</h2>
      <p>发展 ${ch.A.toFixed(1)} 分、治理 ${ch.B.toFixed(1)} 分、服务 ${ch.C.toFixed(1)} 分。相对区均（发展 ${CH_AVG.A.toFixed(1)}、治理 ${CH_AVG.B.toFixed(1)}、服务 ${CH_AVG.C.toFixed(1)}），${CHAPTERS.map(x => `${x.name}${ch[x.key] >= CH_AVG[x.key] ? '高' : '低'} ${Math.abs(ch[x.key] - CH_AVG[x.key]).toFixed(1)} 分`).join('，')}。</p>
      <h2>三、Top3 短板指标</h2>
      ${weak.map((w, i) => `<div class="report-issue"><h4><code>0${i + 1}</code>${w.code} ${w.name}<span class="tag tag-gray">权重 ${w.weight} 分</span></h4><p>得分 ${w.score}，区均 ${w.mean}，偏差 ${w.gap > 0 ? '+' : ''}${w.gap} 分。${ADVICE_MAP[w.code]}</p></div>`).join('')}
      <p>优势指标：${strong.map(s => `${s.name}（${s.score}，高于区均 ${s.gap}）`).join('、')}，建议固化为可复制的社区经验。</p>
      <h2>四、满意度画像</h2>
      <p>六微指数中，最高为「${satSorted[satSorted.length - 1].name}」${satSorted[satSorted.length - 1].v} 分，最低为「${satSorted[0].name}」${satSorted[0].v} 分（区均 ${satSorted[0].avg}）。${satSorted[0].v < satSorted[0].avg ? '建议将' + satSorted[0].name + '作为下季度满意度提升的切入点。' : '整体满意度高于区均，重点转向保持与均衡。'}</p>
      <h2>五、公开事实与档案</h2>
      ${c.facts.map(f => `<div class="report-issue" style="border-left-color:var(--teal)"><h4>${f.title}<code style="background:var(--teal-l);color:var(--teal-d)">${f.date}</code></h4><p>${f.summary}（来源：${f.src}，为历史公开报道摘录，不折算为本季度得分。）</p></div>`).join('')}
      <h2>六、数据说明</h2>
      <p>本报告评分来自 2026Q4 演示快照，由系统种子程序生成；户数、建成年份为演示填充值。正式使用前需按采集模板完成原始值填报与人工核验。</p>` };
  }
  if (tpl === 'weak') {
    const rows = d.lowest.slice(0, 6).map((m, i) => {
      const it = IND_MAP[m.code];
      const worst = COMMUNITIES.map(c => ({ c, v: c.ind[m.code] })).sort((a, b) => a.v - b.v)[0];
      const best = COMMUNITIES.map(c => ({ c, v: c.ind[m.code] })).sort((a, b) => b.v - a.v)[0];
      return `<div class="report-issue"><h4><code>0${i + 1}</code>${m.code} ${m.name}<span class="tag tag-gray">权重 ${it.weight} 分 · 区均 ${m.mean.toFixed(1)}</span></h4><p>最低 ${worst.c.name} ${worst.v} 分，最高 ${best.c.name} ${best.v} 分，极差 ${best.v - worst.v} 分。${ADVICE_MAP[m.code]}</p></div>`;
    }).join('');
    return { title: `十四项客观指标短板分析（2026 年第四季度）`, meta, html: `
      <h2>一、总体判断</h2>
      <p>14 项指标区均介于 ${d.lowest[0].mean.toFixed(1)}—${d.highest.mean.toFixed(1)} 分之间，整体差距不大但短板集中：<strong>${d.lowest[0].name}</strong>（${d.lowest[0].mean.toFixed(1)}）、<strong>${d.lowest[1].name}</strong>（${d.lowest[1].mean.toFixed(1)}）、<strong>${d.lowest[2].name}</strong>（${d.lowest[2].mean.toFixed(1)}）位列倒数前三，且权重合计 ${[0, 1, 2].reduce((a, i) => a + IND_MAP[d.lowest[i].code].weight, 0)} 分，对综合分影响直接。</p>
      <div class="pill-grid"><div class="pill-stat"><span>最低指标</span><b>${d.lowest[0].mean.toFixed(1)}<em>${d.lowest[0].name}</em></b></div><div class="pill-stat"><span>最高指标</span><b>${d.highest.mean.toFixed(1)}<em>${d.highest.name}</em></b></div><div class="pill-stat"><span>低于 80 分指标</span><b>${d.lowest.filter(x => x.mean < 80).length}<em>项</em></b></div><div class="pill-stat"><span>极差</span><b>${(d.highest.mean - d.lowest[0].mean).toFixed(1)}<em>分</em></b></div></div>
      <h2>二、短板指标明细</h2>
      ${rows}
      <h2>三、结构性发现</h2>
      <p>「${d.lowest[0].name}」与「${d.lowest[1].name}」均属发展章，且区均分低于其他章节，说明老旧院落改造、无障碍与适老化、便民服务可达性是当前最突出的共性短板；而「${d.highest.name}」区均 ${d.highest.mean.toFixed(1)} 分，是各社区表现最均衡的指标。</p>
      <h2>四、采集与核验建议</h2>
      <p>上述结论基于演示评分快照，仅用于验证分析逻辑。正式评价前，应按《客观数据采集模板》补齐 6 社区 × 14 项共 84 行原始值、分母与采集日期，并对低于 80 分的指标开展现场核验。</p>` };
  }
  /* 季度综合评价报告 */
  const worstC1 = COMMUNITIES.map(c => ({ c, v: c.ind.C1 })).sort((a, b) => a.v - b.v)[0];
  const satLine = d.sats.map(s => `${s.short} ${s.mean.toFixed(1)}`).join('、');
  return { title: `金牛区社区治理评价报告（2026 年第四季度）`, meta, html: `
    <h2>一、总体得分与排名</h2>
    <p>本季度 6 个社区综合得分区均 <strong>${AVG.comp.toFixed(1)}</strong> 分，其中客观评价均分 <strong>${AVG.obj.toFixed(1)}</strong> 分、满意度均分 <strong>${AVG.sat.toFixed(1)}</strong> 分，满意度较客观低 ${(AVG.obj - AVG.sat).toFixed(1)} 分，「硬件强于体感」的特征仍然明显。分档看，优秀 1 个、良好 4 个、合格 1 个，暂无「待提升」社区。</p>
    <div class="pill-grid"><div class="pill-stat"><span>综合均分</span><b>${AVG.comp.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>客观均分</span><b>${AVG.obj.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>满意度均分</span><b>${AVG.sat.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>待处理工单</span><b>${pendingCount()}<em>单</em></b></div></div>
    <p>总榜依次为：${COMMUNITIES.map(c => `${c.name.replace('社区', '')} ${c.comp.toFixed(1)}（${c.grade}）`).join('、')}。<strong>高笋塘社区</strong>以 85.7 分居首，客观分 90.2 为六社区最高，但满意度 75.1 仅列第 6，属于典型的「硬件强、体感弱」；<strong>${COMMUNITIES[COMMUNITIES.length - 1].name}</strong>综合 73.4 分居末位，是唯一「合格」档。</p>
    <h2>二、三章与十四项指标表现</h2>
    <p>三章区均分别为：发展 <strong>${CH_AVG.A.toFixed(1)}</strong>、治理 <strong>${CH_AVG.B.toFixed(1)}</strong>、服务 <strong>${CH_AVG.C.toFixed(1)}</strong>，发展章相对偏弱。14 项指标中，「${d.highest.name}」区均最高（${d.highest.mean.toFixed(1)}），「${d.lowest[0].name}」最低（${d.lowest[0].mean.toFixed(1)}），其次为「${d.lowest[1].name}」（${d.lowest[1].mean.toFixed(1)}）和「${d.lowest[2].name}」（${d.lowest[2].mean.toFixed(1)}）。权重最高的「基本公共服务」（12 分）区均 ${indMean('C1').toFixed(1)} 分，其中${worstC1.c.name}仅 ${worstC1.v} 分，为全部社区×指标中的最低值。</p>
    <h2>三、满意度六微指数</h2>
    <p>六微指数区均依次为：${satLine}。其中「健康微指数」${d.sats[0].mean.toFixed(1)} 分最低，「舒适」「便利」紧随其后；社区间差异显著——跃进社区健康微指数仅 62 分、便利微指数 93 分，荷花池社区安全微指数 93 分但亲和仅 68 分，高笋塘社区活力 64 分、舒适 69 分。满意度短板更多体现为结构性不均衡，而非整体偏低。</p>
    <h2>四、三条主要问题及证据</h2>
    <div class="report-issue"><h4><code>01</code>${worstC1.c.name}：基本公共服务 ${worstC1.v} 分，服务供给时段不足</h4><p>日间照料中心助餐仅中午开放 1 小时，AI 识别证据 EV202612190037 置信度 0.78，已转工单 WO20261219-0033 并完成晚餐时段增设；同时市场北侧垃圾满溢（EV202612210012，置信度 0.90）反映 A3 生态优化仅 69 分。</p></div>
    <div class="report-issue"><h4><code>02</code>工人村社区：形态改善 70 分，楼道堆物占用消防通道</h4><p>3 号院 2 单元楼道纸箱、旧家具堆放，AI 识别置信度 0.86，已生成紧急工单 WO20261221-0039；B5 智治 72 分，安防摄像头仅覆盖主出入口，后侧存在盲区。</p></div>
    <div class="report-issue"><h4><code>03</code>新桥社区：文态塑造与综治均为 69 分</h4><p>文明实践站周末开放时段不足，居民预约困难（已办结并复评，拟回写 +2 分）；综治方面地下车库消防通道占用反复发生。新桥满意度 80.1 分居第 2，体感优于硬件，但客观短板需要项目化补齐。</p></div>
    <h2>五、整改建议与下季度重点</h2>
    <ol class="report-ol">
      <li><strong>抓权重最高的短板：</strong>围绕「基本公共服务」12 分与「形态改善」10 分，建立老旧院落改造、无障碍与适老化、助餐时段延长三张项目清单，明确责任单位与完成时限。</li>
      <li><strong>补「硬件强、体感弱」的落差：</strong>高笋塘、奥林重点提升健康、便利、活力等满意度低位项，把客观达标转化为居民可感知的服务场景。</li>
      <li><strong>把评价闭环跑通：</strong>待响应工单 ${orders.filter(o => o.status === '待响应').length} 单（其中紧急 ${orders.filter(o => o.status === '待响应' && o.urgent === '紧急').length} 单）须按 2 小时 / 24 小时时限接单；待复评工单 ${orders.filter(o => o.status === '待复评').length} 单按时回访，整改后照片与居民原图完成 AI 比对后再回写指标分。</li>
      <li><strong>先核数据再排名：</strong>按采集模板补齐 84 行客观原始值与 36 行满意度问卷汇总，完成人工核验后再对外发布正式评价结果。</li>
    </ol>
    <h2>六、数据说明</h2>
    <p>本报告使用的评分来自《青禾评_社区治理评价数据整理.xlsx》2026Q4 演示快照，由系统种子程序生成；户数、建成年份为未核实的演示填充值；「公开事实」为历史公开报道摘录。相关数据<strong>不得作为真实社区排名或论文实证结论</strong>。</p>` };
}
function renderReports() {
  $('#reportTpl').innerHTML = REPORT_TEMPLATES.map(t => `<div class="tpl-item ${state.reportTpl === t.id ? 'on' : ''}" data-tpl="${t.id}"><span class="tpl-ic">${ic(t.id === 'quarter' ? 'file' : t.id === 'profile' ? 'building' : 'chart')}</span><div><b>${t.name}</b><span>${t.desc}</span></div></div>`).join('');
  $('#reportHist').innerHTML = REPORT_HIST.map((h, i) => `<div class="hist-item ${i === 0 ? 'on' : ''}" data-hist="${h.id}"><b><i style="background:${i === 0 ? 'var(--teal)' : 'var(--t4)'}"></i>${h.name}</b><span>${h.time} · ${h.note}</span></div>`).join('');
  if (state.reportTpl === 'profile') {
    if (!$('#reportComPick')) {
      const wrap = document.createElement('div');
      wrap.id = 'reportComRow';
      wrap.style.cssText = 'padding:11px 16px;border-bottom:1px solid var(--line-2);display:flex;align-items:center;gap:9px;font-size:12.5px;color:var(--t2)';
      wrap.innerHTML = '专报对象：<select class="select" id="reportComPick" style="width:150px;height:32px;font-size:12.5px">' + COMMUNITIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('') + '</select><span class="muted" style="font-size:11.5px">切换后自动重新生成</span>';
      $('.report-toolbar').after(wrap);
      $('#reportComPick').value = state.reportCom;
      $('#reportComPick').onchange = e => { state.reportCom = e.target.value; renderReports(); };
    } else { $('#reportComPick').value = state.reportCom; }
  } else { const row = $('#reportComRow'); if (row) row.remove(); }
  const r = buildReport(state.reportTpl);
  $('#reportPaper').innerHTML = `<h1>${r.title}</h1><div class="paper-meta">${r.meta}</div>${r.html}`;
  applyReportOpen();
}
function applyReportOpen() {
  const paper = $('#reportPaper'), wrap = $('#reportPaperWrap');
  paper.classList.toggle('is-collapsed', !state.reportOpen);
  wrap.classList.toggle('collapsed', !state.reportOpen);
  const label = state.reportOpen ? '收起报告' : '展开完整报告';
  const icon = state.reportOpen ? 'collapse' : 'expand';
  [['#btnToggleReportTop', '#btnToggleReport']].forEach(([a, b]) => {
    const bt = $(a), bb = $(b);
    if (bt) bt.innerHTML = `${ic(icon, 'ic-14')}<span>${label}</span>`;
    if (bb) bb.innerHTML = `${ic(icon)}<span>${label}</span>`;
  });
}
function toggleReport() { state.reportOpen = !state.reportOpen; applyReportOpen(); if (!state.reportOpen) { const wrap = $('#reportPaperWrap'); wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }

/* ==========================================================================
   知识问答
   ========================================================================== */
function initQA() {
  state.qa.msgs = [{ role: 'ai', html: `你好，我是<strong>青禾评评价知识助手</strong>。已加载 2026Q4 演示快照、三章十四项客观指标、满意度六微指数与采集模板。<br>可以问我：综合分怎么算、指标权重如何分配、六微指数有哪些、当前数据能否用于真实排名。` }];
  state.qa.sources = KB[0].sources; state.qa.cases = KB[0].cases;
  renderQA();
  $('#qaChips').innerHTML = KB_SUGGESTIONS.map(q => `<button class="qa-chip" data-qa-ask="${esc(q)}">${q}</button>`).join('');
  $('#qaForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#qaInput').value.trim(); if (!v) return;
    $('#qaInput').value = ''; askQA(v);
  });
  $('#qaInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#qaForm').requestSubmit(); } });
}
function renderQA() {
  const chat = $('#qaChat');
  let html = state.qa.msgs.map(m => `<div class="qa-msg ${m.role}"><span class="qa-ava">${m.role === 'ai' ? ic('sparkles', 'ic-14') : '我'}</span><div class="qa-bubble">${m.html || ''}</div></div>`).join('');
  if (state.qa.busy) html += `<div class="qa-msg ai"><span class="qa-ava">${ic('sparkles', 'ic-14')}</span><div class="qa-bubble"><span class="qa-typing"><i></i><i></i><i></i></span></div></div>`;
  chat.innerHTML = html;
  chat.scrollTop = chat.scrollHeight;
  renderQASide();
}
function renderQASide() {
  $('#qaSources').innerHTML = state.qa.sources.length ? state.qa.sources.map(s => `<div class="qa-src" data-sid="${s.id}"><div><span class="no">${s.no}</span><b>${s.title}</b></div><div class="meta"><span>${s.meta}</span><span class="tag tag-teal" style="height:18px;font-size:10px">${s.rel}</span></div><p>${s.text}</p></div>`).join('') : '<div class="empty" style="padding:20px 8px">暂无引用来源</div>';
  $('#qaCases').innerHTML = state.qa.cases.length ? state.qa.cases.map(c => `<div class="qa-case"><i></i><span>${c}</span></div>`).join('') : '<div class="empty" style="padding:14px 8px">暂无相关案例</div>';
}
function askQA(text) {
  if (state.qa.busy) return;
  state.qa.msgs.push({ role: 'user', html: esc(text) });
  state.qa.busy = true; renderQA();
  setTimeout(() => {
    const t = text.toLowerCase();
    const kb = KB.find(k => k.keys.some(key => t.includes(key.toLowerCase())));
    if (kb) {
      state.qa.msgs.push({ role: 'ai', html: kb.answer });
      state.qa.sources = kb.sources; state.qa.cases = kb.cases;
    } else {
      state.qa.msgs.push({ role: 'ai', html: `这个问题我暂时没有在已加载的知识范围内找到确切依据。你可以试着问我：<br>· 综合得分是怎么计算的？<br>· 客观指标权重怎么分配？<br>· 六微指数包含哪些维度？<br>· 当前数据能用于真实排名吗？` });
      state.qa.sources = KB[0].sources; state.qa.cases = KB[0].cases;
    }
    state.qa.busy = false; renderQA();
  }, 620);
}

/* ==========================================================================
   系统设置
   ========================================================================== */
function renderSettings(tab) {
  state.setTab = tab;
  $$('#setMenu .set-item').forEach(x => x.classList.toggle('active', x.dataset.set === tab));
  const panel = $('#setPanel');
  if (tab === 'model') {
    panel.innerHTML = `<div class="set-title">模型配置</div><div class="set-desc">多模态识别与文本结构化所用的模型及置信度策略（演示配置，不会真实调用）。</div>
      <div class="set-form">
        <div class="field"><label>视觉理解模型</label><select class="select"><option>Qwen2.5-VL-7B（默认）</option><option>Qwen2.5-VL-72B</option><option>本地部署 · 社区边缘节点</option></select></div>
        <div class="field"><label>文本结构化模型</label><select class="select"><option>Qwen2.5-14B-Instruct（默认）</option><option>DeepSeek-V3</option><option>本地部署</option></select></div>
        <div class="field"><label>置信度阈值</label><div class="weight-input-row"><input class="input" id="setConfInput" value="0.75" style="font-family:var(--font-num)"><input type="range" class="range" id="setConfRange" min="0.5" max="0.95" step="0.01" value="0.75"><div class="hint">低于阈值的评价自动进入「待复核」。</div></div></div>
        <div class="field"><label>单张图片最长处理时间</label><select class="select"><option>8 秒（默认）</option><option>15 秒</option><option>30 秒</option></select></div>
        <div class="field full"><label>API 地址</label><input class="input" value="https://api.qinghe-eval.local/v1/multimodal" spellcheck="false"></div>
        <div class="field full">
          <div class="switch-row"><div><b>低置信度自动转人工复核</b><span>置信度低于阈值时，不自动立案，进入评价中心「待复核」</span></div><span class="switch on" data-switch></span></div>
          <div class="switch-row"><div><b>负向评价自动生成工单草稿</b><span>高风险负向评价自动生成待响应工单，人工可撤回或改派</span></div><span class="switch on" data-switch></span></div>
          <div class="switch-row"><div><b>语音转写后允许居民编辑</b><span>居民端语音评价先转写为文本，由居民确认后再提交</span></div><span class="switch on" data-switch></span></div>
          <div class="switch-row"><div><b>启用真实地图底图</b><span>当前为演示环境，地图统一以示意图呈现，不加载在线地图服务</span></div><span class="switch" data-switch></span></div>
        </div>
      </div>
      <div class="set-actions"><button class="btn btn-primary" data-set-save>${ic('check')}保存配置</button><button class="btn btn-outline" data-set-save>恢复默认</button></div>`;
    const ci = $('#setConfInput'), cr = $('#setConfRange');
    const sync = () => { const p = (cr.value - 0.5) / 0.45 * 100; cr.style.setProperty('--pct', p + '%'); };
    cr.oninput = () => { ci.value = Number(cr.value).toFixed(2); sync(); };
    ci.onchange = () => { const v = Math.max(0.5, Math.min(0.95, Number(ci.value) || 0.75)); ci.value = v.toFixed(2); cr.value = v; sync(); };
    sync();
  } else if (tab === 'org') {
    panel.innerHTML = `<div class="set-title">组织与权限</div><div class="set-desc">区级管理员可见全部 6 个社区；社区账号仅可见本社区数据。</div>
      <div class="notice teal" style="margin-bottom:14px">${ic('info', 'ic-16')}<div>组织范围：<b>成都市金牛区</b> · 5 个街道 · 6 个「创特色」社区。当前登录账号：林晓（区级管理员）。</div></div>
      <table class="tbl"><thead><tr><th>社区</th><th>所属街道</th><th>创建类型</th><th>系统排名组</th><th>账号角色</th><th>状态</th></tr></thead><tbody>
      ${COMMUNITIES.map((c, i) => `<tr><td><b>${c.name}</b></td><td>${c.street}</td><td><span class="tag tag-sky">${c.type}</span></td><td>${c.group}</td><td>${i === 0 ? '社区管理员' : '评价员'}</td><td><span class="tag tag-green tag-dot">启用</span></td></tr>`).join('')}
      </tbody></table>
      <div class="set-actions"><button class="btn btn-primary" data-set-save>${ic('check')}保存权限</button></div>`;
  } else if (tab === 'threshold') {
    const counts = { '优秀': COMMUNITIES.filter(c => c.grade === '优秀').length, '良好': COMMUNITIES.filter(c => c.grade === '良好').length, '合格': COMMUNITIES.filter(c => c.grade === '合格').length, '待提升': 0 };
    panel.innerHTML = `<div class="set-title">等级与阈值</div><div class="set-desc">综合得分分档阈值与工单响应时限，修改仅作用于本次演示会话。</div>
      <div class="grade-boxes">
        <div class="grade-box"><div class="gb-t"><i style="background:#0E9E8C"></i>优秀</div><div class="gb-range">综合得分 ≥</div><input class="input" value="85"><div class="cnt">当前 ${counts['优秀']} 个社区</div></div>
        <div class="grade-box"><div class="gb-t"><i style="background:#3B82F6"></i>良好</div><div class="gb-range">综合得分 ≥</div><input class="input" value="75"><div class="cnt">当前 ${counts['良好']} 个社区</div></div>
        <div class="grade-box"><div class="gb-t"><i style="background:#EFA13B"></i>合格</div><div class="gb-range">综合得分 ≥</div><input class="input" value="60"><div class="cnt">当前 ${counts['合格']} 个社区</div></div>
        <div class="grade-box"><div class="gb-t"><i style="background:#EF6A4C"></i>待提升</div><div class="gb-range">综合得分 &lt;</div><input class="input" value="60" disabled style="background:#F5FAF9"><div class="cnt">当前 ${counts['待提升']} 个社区</div></div>
      </div>
      <div class="sec-label" style="margin-top:20px">工单时限规则</div>
      <div class="rule-item"><b>紧急工单</b><span class="muted">高风险 · 涉及消防通道、安全隐患等</span><div class="flex gap-6"><input class="input" value="2"><span class="muted">小时</span></div></div>
      <div class="rule-item"><b>一般工单</b><span class="muted">中风险 · 常规环境卫生、设施损坏</span><div class="flex gap-6"><input class="input" value="24"><span class="muted">小时</span></div></div>
      <div class="rule-item"><b>低风险工单</b><span class="muted">咨询建议、低风险负向评价</span><div class="flex gap-6"><input class="input" value="72"><span class="muted">小时</span></div></div>
      <div class="rule-item"><b>居民复评期</b><span class="muted">办结后居民确认或退回，到期自动办结</span><div class="flex gap-6"><input class="input" value="7"><span class="muted">天</span></div></div>
      <div class="set-actions"><button class="btn btn-primary" data-set-save>${ic('check')}保存阈值</button></div>`;
  } else if (tab === 'logs') {
    const logs = [
      ['2026-12-21 10:05', '系统', '生成评价快照', '2026Q4 演示批次（6 社区）', '成功'],
      ['2026-12-21 09:58', '林晓', '修改等级阈值', '优秀 ≥ 85 / 良好 ≥ 75', '成功'],
      ['2026-12-21 09:41', '系统', '自动分派工单', 'WO20261221-0042 → 荷花池市场环卫班组', '成功'],
      ['2026-12-21 09:22', '系统', '评价转工单', 'EV202612210010 → WO20261221-0040', '成功'],
      ['2026-12-21 08:58', '林晓', '导出评价数据', '2026Q4 评价记录（13 条）', '成功'],
      ['2026-12-20 18:10', '系统', 'AI 识别低置信度', 'EV202612210008 置信度 0.71，转待复核', '提醒'],
    ];
    panel.innerHTML = `<div class="set-title">日志审计</div><div class="set-desc">关键操作留痕，支持按操作人、对象追溯（演示数据）。</div>
      <table class="tbl"><thead><tr><th style="width:150px">时间</th><th style="width:80px">操作人</th><th style="width:130px">动作</th><th>对象</th><th style="width:70px">结果</th></tr></thead><tbody>
      ${logs.map(l => `<tr><td class="num" style="color:var(--t2)">${l[0]}</td><td>${l[1]}</td><td>${l[2]}</td><td>${l[3]}</td><td><span class="tag ${l[4] === '成功' ? 'tag-green' : 'tag-amber'}">${l[4]}</span></td></tr>`).join('')}
      </tbody></table>`;
  } else {
    panel.innerHTML = `<div class="set-title">数据质量</div><div class="set-desc">评分来源与采集进度一览。当前所有评分均为演示值，禁止用于真实排名。</div>
      <div class="dq-grid">
        <div class="dq-card"><span>客观采集模板</span><b>84<em>行待采集</em></b><p>6 社区 × 14 项 · 状态均为「待采集」，需填原始值、分母与来源</p></div>
        <div class="dq-card"><span>满意度采集模板</span><b>36<em>行待采集</em></b><p>6 社区 × 6 项 · 正式评分需同周期统一问卷与有效样本数</p></div>
        <div class="dq-card"><span>证据样例</span><b>12<em>条演示</em></b><p>覆盖 6 社区 · 图片/视频/文本 · 均为程序生成，不是真实取证</p></div>
        <div class="dq-card"><span>公开事实摘录</span><b>11<em>条</em></b><p>历史公开报道 · 仅支撑画像与采集设计，不能换算为本季度得分</p></div>
      </div>
      <div class="notice" style="margin-top:14px">${ic('alert', 'ic-16')}<div><b>真实性提示：</b>当前评分快照由本地系统以确定性种子程序生成，基础户数、建成年份亦为未核实演示值。工作簿明确要求：正式使用前须完成原始值采集与人工核验，且不得将演示分数作为真实社区排名或论文实证结论。</div></div>
      <div class="sec-title" style="font-size:13.5px;font-weight:650;margin:18px 0 8px">数据来源清单</div>
      <table class="tbl"><thead><tr><th>数据项</th><th>来源</th><th>状态</th><th>用途</th></tr></thead><tbody>
        <tr><td>14 项客观评分 × 6 社区</td><td>演示客观评分表</td><td><span class="tag tag-amber">演示</span></td><td>排名、热力矩阵、专题分析</td></tr>
        <tr><td>六微指数 × 6 社区</td><td>演示满意度评分表</td><td><span class="tag tag-amber">演示</span></td><td>满意度画像、雷达图</td></tr>
        <tr><td>指标权重与观测点</td><td>客观指标 14 项 / 六微指数表</td><td><span class="tag tag-teal">口径</span></td><td>指标配置、权重汇总</td></tr>
        <tr><td>社区档案与公开事实</td><td>社区档案 / 公开事实</td><td><span class="tag tag-sky">历史公开</span></td><td>社区画像、专报</td></tr>
      </tbody></table>
      <div class="set-actions"><button class="btn btn-primary" data-set-save>${ic('download')}导出数据质量报告</button></div>`;
  }
}

/* ==========================================================================
   指挥大屏 · 知识图谱
   ========================================================================== */
const bs = { focus: 'hhc', idx: 0, rotateTimer: null, clockTimer: null };
function fitBigScreen() {
  const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  $('#bsStage').style.transform = `translate(-50%,-50%) scale(${s})`;
}
function openBigScreen() {
  if (state.client !== 'admin') {
    toast(`当前为${CLIENTS[state.client].name}，指挥大屏仅管理端可用，请切换客户端登录`, { warn: true });
    openLogin('admin');
    return;
  }
  const ov = $('#bigscreen');
  ov.classList.add('open');
  fitBigScreen();
  renderBigScreen();
  clearInterval(bs.rotateTimer);
  bs.rotateTimer = setInterval(() => {
    bs.idx = (bs.idx + 1) % BS_FOCUS.length;
    bs.focus = BS_FOCUS[bs.idx];
    applyBsFocus();
  }, 15000);
  clearInterval(bs.clockTimer);
  updateBsClock();
  bs.clockTimer = setInterval(updateBsClock, 1000);
}
function closeBigScreen() {
  $('#bigscreen').classList.remove('open');
  clearInterval(bs.rotateTimer); clearInterval(bs.clockTimer);
  $$('#sideNav .nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === state.page));
}
function updateBsClock() {
  const d = new Date(); const p = n => String(n).padStart(2, '0');
  $('#bsClock').textContent = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function renderBigScreen() {
  /* 趋势 */
  const t = TREND.m6;
  $('#bsTrend').innerHTML = lineChart({
    w: 394, h: 188, pad: { l: 28, r: 16, t: 10, b: 24 }, yMin: 75, yMax: 82, ticks: [76, 78, 80, 82], labels: t.labels, dark: true, endLabels: false,
    series: [
      { data: t.comp, color: '#4CE0CB', area: true, width: 2.8 },
      { data: t.obj, color: '#7CC8F8', width: 1.7, dash: '5 4', opacity: .85 },
      { data: t.sat, color: '#F6C453', width: 1.7, dash: '2 5', opacity: .9 },
    ],
  });
  /* 排名 */
  $('#bsRank').innerHTML = COMMUNITIES.map(c => {
    const gd = c.grade === '优秀' ? 'gd-excellent' : c.grade === '良好' ? 'gd-good' : 'gd-pass';
    return `<div class="bs-rank-row ${c.rank === 1 ? 'top' : ''} ${c.grade === '合格' ? 'low' : ''}" data-bs-focus="${c.id}">
      <span class="no">${String(c.rank).padStart(2, '0')}</span><span class="nm">${c.name}</span>
      <div class="bar"><i style="width:${Math.max(8, (c.comp - 66) / (90 - 66) * 100)}%"></i></div>
      <span class="sc">${c.comp.toFixed(1)}</span><span class="gd ${gd}">${c.grade.slice(0, 1)}</span></div>`;
  }).join('');
  /* 图谱 */
  $('#bsGraph').innerHTML = bsGraphSvg();
  /* 图谱提示与右侧面板 */
  applyBsFocus();
  /* 重点洞察 */
  const c1min = COMMUNITIES.map(c => ({ c, v: c.ind.C1 })).sort((a, b) => a.v - b.v)[0];
  const alerts = [
    { warn: false, t: `${c1min.c.name} · 基本公共服务仅 ${c1min.v} 分`, d: `低于区均 <em>${(indMean('C1') - c1min.v).toFixed(1)}</em> 分，A3 生态优化 ${c1min.c.ind.A3} 分，垃圾满溢证据待处置` },
    { warn: true, t: '高笋塘社区：客观第 1、满意度第 6', d: `客观 <em>90.2</em> vs 满意度 <em>75.1</em>，活力微指数仅 64 分` },
    { warn: false, t: '跃进社区 · 健康微指数 62 分', d: `全区最低，低于区均 <em>${(SAT_AVG.S2 - 62).toFixed(1)}</em> 分；便利微指数 93 分为最高` },
    { warn: true, t: '新桥社区 · 文态塑造 69 分', d: `低于区均 <em>${(indMean('A4') - 69).toFixed(1)}</em> 分，综治同为 69 分` },
  ];
  $('#bsAlerts').innerHTML = alerts.map(a => `<div class="bs-alert ${a.warn ? 'warn' : ''}"><span class="ai">${ic(a.warn ? 'clock' : 'alert')}</span><div><b>${a.t}</b><span>${a.d}</span></div></div>`).join('');
  updateBadge();
}
const BS_SHORT = { A1: ['形态', '改善'], A2: ['业态', '提升'], A3: ['生态', '优化'], A4: ['文态', '塑造'], B1: ['自治'], B2: ['法治'], B3: ['德治'], B4: ['共治'], B5: ['智治'], B6: ['综治'], C1: ['公共', '服务'], C2: ['便民', '服务'], C3: ['特色', '服务'], C4: ['志愿', '服务'] };
function bsRelations() {
  const rel = {};
  COMMUNITIES.forEach(c => {
    const dev = INDICATORS.map(it => ({ code: it.code, d: c.ind[it.code] - indMean(it.code) })).sort((a, b) => a.d - b.d);
    rel[c.id] = { weak: dev.slice(0, 3).map(x => x.code), strong: dev.slice(-2).map(x => x.code) };
  });
  return rel;
}
function bsGraphSvg() {
  const W = 900, H = 620, cx = 450, cy = 306;
  const rel = bsRelations();
  const pos = {};
  /* 社区内环 */
  const grades = { '优秀': '#2DD4BF', '良好': '#38BDF8', '合格': '#F6C453' };
  const inner = COMMUNITIES.map((c, i) => {
    const a = (-90 + i * 60) * Math.PI / 180, R = 140;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), r = 20 + (c.comp - 72) * 0.52;
    pos[c.id] = { x, y, r };
    return { c, x, y, r, color: grades[c.grade] };
  });
  /* 指标外环 */
  const outer = INDICATORS.map((it, i) => {
    const a = (-90 + i * 360 / 14) * Math.PI / 180, R = 256;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    return { it, x, y };
  });
  let s = `<defs>
    <radialGradient id="bsHub" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#1A8C84"/><stop offset=".55" stop-color="#0B4C54"/><stop offset="1" stop-color="#062831"/></radialGradient>
    <radialGradient id="bsCore" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#B9FFF4" stop-opacity=".55"/><stop offset=".45" stop-color="#2DD4BF" stop-opacity=".16"/><stop offset="1" stop-color="#2DD4BF" stop-opacity="0"/></radialGradient>
    <filter id="bsGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  /* 装饰环 */
  s += `<g fill="none" stroke="#62C8BE" opacity=".5">
    <circle cx="${cx}" cy="${cy}" r="140" stroke-opacity=".2" stroke-dasharray="2 8"/>
    <circle cx="${cx}" cy="${cy}" r="196" stroke-opacity=".10"/>
    <circle cx="${cx}" cy="${cy}" r="256" stroke-opacity=".16" stroke-dasharray="2 10"/>
  </g>`;
  /* 边 */
  s += `<g id="bsEdges">`;
  COMMUNITIES.forEach(c => {
    const p = pos[c.id]; const r = rel[c.id];
    r.weak.concat(r.strong).forEach((code, k) => {
      const o = outer.find(x => x.it.code === code);
      const type = k < 3 ? 'weak' : 'strong';
      const mx = (p.x + o.x) / 2, my = (p.y + o.y) / 2;
      // 控制点：向中心偏移并略作旋转，避免所有连线穿过中心
      const qx = mx * 0.82 + cx * 0.18 + (o.y - p.y) * 0.06, qy = my * 0.82 + cy * 0.18 - (o.x - p.x) * 0.06;
      const d = `M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${o.x.toFixed(1)} ${o.y.toFixed(1)}`;
      s += `<path class="bs-gedge" data-from="${c.id}" data-to="${code}" data-type="${type}" d="${d}" stroke="#5D8E98" stroke-width="1.1" opacity=".08"/>`;
    });
  });
  s += `</g>`;
  /* 中心节点 */
  s += `<g class="bs-gnode" data-bs-focus="">
    <circle cx="${cx}" cy="${cy}" r="118" fill="url(#bsCore)"/>
    <circle cx="${cx}" cy="${cy}" r="52" fill="url(#bsHub)" stroke="#4FE0CD" stroke-width="1.8" filter="url(#bsGlow)"/>
    <circle cx="${cx}" cy="${cy}" r="61" fill="none" stroke="#4FE0CD" stroke-opacity=".28" stroke-dasharray="3 6"/>
    <text x="${cx}" y="${cy - 8}" text-anchor="middle" font-size="17" font-weight="700" fill="#EEFFFD" letter-spacing="2">金牛区</text>
    <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="11.5" fill="#A9E3DC" letter-spacing="2">社区治理</text>
    <text x="${cx}" y="${cy + 27}" text-anchor="middle" font-size="9.5" fill="#6FB3B0" letter-spacing="1" font-family="Bahnschrift, sans-serif">2026 Q4 · 6 社区</text>
  </g>`;
  /* 外圈指标节点 */
  outer.forEach(o => {
    const ch = CH_MAP[o.it.ch];
    const lines = BS_SHORT[o.it.code];
    const ty = lines.length > 1 ? o.y - 2 : o.y + 3.5;
    const txt = lines.length > 1
      ? `<text x="${o.x}" y="${ty - 1}" text-anchor="middle" font-size="11" fill="#E4F8F5" font-weight="600">${lines[0]}</text><text x="${o.x}" y="${ty + 11}" text-anchor="middle" font-size="11" fill="#E4F8F5" font-weight="600">${lines[1]}</text>`
      : `<text x="${o.x}" y="${ty}" text-anchor="middle" font-size="11.5" fill="#E4F8F5" font-weight="600">${lines[0]}</text>`;
    s += `<g class="bs-gnode" data-bs-ind="${o.it.code}" style="opacity:.6">
      <circle cx="${o.x}" cy="${o.y}" r="25" fill="#0A2A33" stroke="${ch.color}" stroke-width="1.9"/>
      <circle cx="${o.x}" cy="${o.y}" r="25" fill="${ch.color}" fill-opacity=".16"/>
      ${txt}
      <circle cx="${o.x}" cy="${o.y - 29}" r="2.6" fill="${ch.color}"/>
    </g>`;
  });
  /* 社区节点（最上层） */
  inner.forEach(n => {
    const { c, x, y, r, color } = n;
    s += `<g class="bs-gnode" data-bs-focus="${c.id}">
      <circle class="halo" cx="${x}" cy="${y}" r="${r + 13}" fill="${color}" opacity=".06"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="#08262E" stroke="${color}" stroke-width="2.3"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity=".16"/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" font-family="Bahnschrift, sans-serif" font-size="15" font-weight="700" fill="#F2FFFD">${c.comp.toFixed(1)}</text>
      <text x="${x}" y="${y < cy - 40 ? (y - r - 9) : (y + r + 16)}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#DDF4F1" letter-spacing=".5">${c.name}</text>
    </g>`;
  });
  return s;
}
function applyBsFocus() {
  const f = bs.focus, c = COM_MAP[f];
  const rel = bsRelations()[f];
  const related = new Set(rel.weak.concat(rel.strong));
  $$('#bsGraph .bs-gedge').forEach(e => {
    if (e.dataset.from === f) {
      const weak = e.dataset.type === 'weak';
      e.setAttribute('stroke', weak ? '#F0684A' : '#2DD4BF');
      e.setAttribute('stroke-width', weak ? '1.9' : '2.1');
      e.setAttribute('opacity', weak ? '0.82' : '0.9');
    } else { e.setAttribute('stroke', '#5D8E98'); e.setAttribute('stroke-width', '1'); e.setAttribute('opacity', '0.07'); }
  });
  $$('#bsGraph .bs-gnode').forEach(g => {
    if (g.dataset.bsFocus !== undefined && g.dataset.bsFocus !== '') {
      const on = g.dataset.bsFocus === f;
      g.style.opacity = on ? '1' : '0.72';
      const halo = g.querySelector('.halo'); if (halo) halo.setAttribute('opacity', on ? '0.3' : '0.04');
    } else if (g.dataset.bsInd) {
      g.style.opacity = related.has(g.dataset.bsInd) ? '1' : '0.64';
    } else if (g.dataset.bsFocus === '') {
      g.style.opacity = '0.95';
    }
  });
  $$('#bsRank .bs-rank-row').forEach(r => r.classList.toggle('on', r.dataset.bsFocus === f));
  /* 聚焦社区摘要（显示在右侧六微面板顶部，避免遮挡图谱节点） */
  const weak = weakInds(c, 3);
  $('#bsFocusInfo').innerHTML = `<div class="fi-top"><b class="fi-score">${c.comp.toFixed(1)}</b>
      <div class="fi-id"><b>${c.name}</b><span>${c.type} · ${c.street}</span></div>
      <span class="fi-rank">第 ${c.rank} 名 · ${c.grade}</span></div>
    <div class="fi-row">客观 <b>${c.obj.toFixed(1)}</b><i>·</i>满意度 <b>${c.sat.toFixed(1)}</b><i>·</i>差距 <b>${(c.sat - c.obj).toFixed(1)}</b></div>
    <div class="fi-tags"><em>相对短板</em>${weak.map(w => `<span>${w.code} ${w.name} ${w.score}</span>`).join('')}</div>`;
  /* 六微指数 */
  $('#bsMicroWho').textContent = `${c.short}社区 vs 区均`;
  $('#bsMicro').innerHTML = SAT_INDICES.map(s => {
    const v = c.satV[s.code], avg = SAT_AVG[s.code], diff = round1(v - avg);
    const fw = Math.max(4, Math.min(100, (v - 55) / 45 * 100)), aw = Math.max(4, Math.min(100, (avg - 55) / 45 * 100));
    return `<div class="bs-micro-row"><span class="mn"><b>${s.short}</b>${s.code}</span>
      <div class="bs-micro-track"><span class="rail"></span><span class="fill" style="width:${fw}%"></span><span class="avg" style="left:${aw}%"></span></div>
      <span class="mv">${v.toFixed(1)}<small style="color:${diff < 0 ? '#F79B84' : '#4ADEB8'}">${diff > 0 ? '+' : ''}${diff.toFixed(1)}</small></span></div>`;
  }).join('') + `<div class="bs-micro-legend"><span><i style="background:#4CE0CB"></i>本社区</span><span><span class="ln"></span>区均</span><span style="margin-left:auto">区均 ${Math.min(...Object.values(SAT_AVG)).toFixed(1)}—${Math.max(...Object.values(SAT_AVG)).toFixed(1)} 分</span></div>`;
}
function bsSetFocus(id) {
  if (!COM_MAP[id] || bs.focus === id) return;
  bs.focus = id;
  bs.idx = Math.max(0, BS_FOCUS.indexOf(id));
  applyBsFocus();
  clearInterval(bs.rotateTimer);
  bs.rotateTimer = setInterval(() => { bs.idx = (bs.idx + 1) % BS_FOCUS.length; bs.focus = BS_FOCUS[bs.idx]; applyBsFocus(); }, 15000);
}

/* ==========================================================================
   登录页
   ========================================================================== */
let captcha = '7K2M';
function refreshCaptcha() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  captcha = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  $('#captchaBox').textContent = captcha;
}
function drawQr() {
  const n = 21, cell = 6, pad = 8, size = n * cell + pad * 2;
  let seed = 20261221;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  let r = `<rect width="${size}" height="${size}" fill="#fff"/>`;
  const finder = (x, y) => {
    r += `<rect x="${pad + x * cell}" y="${pad + y * cell}" width="${cell * 7}" height="${cell * 7}" fill="#0B3B3E"/><rect x="${pad + (x + 1) * cell}" y="${pad + (y + 1) * cell}" width="${cell * 5}" height="${cell * 5}" fill="#fff"/><rect x="${pad + (x + 2) * cell}" y="${pad + (y + 2) * cell}" width="${cell * 3}" height="${cell * 3}" fill="#0B3B3E"/>`;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    if (inFinder) continue;
    if (rnd() > 0.52) r += `<rect x="${pad + x * cell}" y="${pad + y * cell}" width="${cell}" height="${cell}" fill="#0B3B3E" rx="1"/>`;
  }
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  r += `<rect x="${size / 2 - 13}" y="${size / 2 - 13}" width="26" height="26" rx="7" fill="#0E9E8C"/><path d="M${size / 2} ${size / 2 - 6}c0-4 3-6 6-6 0 4-2.5 6-6 6Zm0 0c0-3-2-5-5-5 0 3 2 5 5 5Zm0 2v6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  $('#qrBox').innerHTML = `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">${r}</svg>`;
}
function openLogin(clientKey) {
  const key = CLIENTS[clientKey] ? clientKey : (state.client || 'admin');
  state.loginClient = key;
  syncLoginClient();
  /* 每次打开登录页都回到账号登录标签 */
  const pt = $('#loginTabs button[data-ltab="pwd"]'), qt = $('#loginTabs button[data-ltab="qr"]');
  if (pt) pt.classList.add('on');
  if (qt) qt.classList.remove('on');
  $('#loginPwdPane').style.display = '';
  $('#loginQrPane').style.display = 'none';
  refreshCaptcha(); drawQr();
  $('#loginScreen').classList.add('open');
}
function closeLogin() { $('#loginScreen').classList.remove('open'); }

/* 登录页：三客户端选择与左侧文案联动 */
function syncLoginClient() {
  const key = CLIENTS[state.loginClient] ? state.loginClient : 'admin';
  state.loginClient = key;
  const c = CLIENTS[key];
  $$('#lgClients .lg-client').forEach(b => {
    const on = b.dataset.client === key;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const set = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
  const setHTML = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
  set('#loginSub', c.sub);
  set('#loginEyebrow', c.eyebrow);
  setHTML('#loginH1', c.title);
  set('#loginP', c.desc);
  setHTML('#loginPoints', c.points.map(t => `<span><svg class="ic"><use href="#i-check"></use></svg>${t}</span>`).join(''));
  set('#lvAiTitle', c.lvAi[0]); set('#lvAiSub', c.lvAi[1]);
  set('#lvWoTitle', c.lvWo[0]); set('#lvWoSub', c.lvWo[1]);
  const acc = $('#loginAccount'); if (acc) acc.value = c.account;
  const pwd = $('#loginPwd'); if (pwd) pwd.value = c.pwd;
  const cap = $('#loginCaptcha'); if (cap) cap.value = '';
  const btn = $('#loginBtn'); if (btn) btn.textContent = c.btn;
  const qb = $('#loginQrBtn'); if (qb) qb.textContent = `模拟扫码登录 · ${c.name}`;
  set('#loginHint', c.hint);
}

function doLogin(key) {
  const c = CLIENTS[key] || CLIENTS.admin;
  applyClient(c.key);
  closeLogin();
  navigate(c.home);
  const u = currentUser();
  toast(`已登录${c.name}：${u.name}（${u.role}）`);
}

function initLogin() {
  $('#lgClients').addEventListener('click', e => {
    const b = e.target.closest('.lg-client'); if (!b) return;
    state.loginClient = b.dataset.client;
    syncLoginClient();
  });
  $('#loginTabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-ltab]'); if (!b) return;
    $$('#loginTabs button').forEach(x => x.classList.toggle('on', x === b));
    const qr = b.dataset.ltab === 'qr';
    $('#loginPwdPane').style.display = qr ? 'none' : '';
    $('#loginQrPane').style.display = qr ? '' : 'none';
  });
  $('#captchaBox').addEventListener('click', refreshCaptcha);
  $('#loginClose').addEventListener('click', closeLogin);
  $('#loginBtn').addEventListener('click', () => {
    const acc = $('#loginAccount').value.trim(), pwd = $('#loginPwd').value.trim(), code = $('#loginCaptcha').value.trim();
    if (!acc || !pwd) { toast('请输入账号和密码', { warn: true }); return; }
    if (code && code.toUpperCase() !== captcha) { toast('验证码不正确，请重新输入', { warn: true }); refreshCaptcha(); return; }
    doLogin(state.loginClient);
  });
  const qbtn = $('#loginQrBtn');
  if (qbtn) qbtn.addEventListener('click', () => doLogin(state.loginClient));
  $('#loginForgot').addEventListener('click', () => {
    const c = CLIENTS[state.loginClient] || CLIENTS.admin;
    toast(c.key === 'admin' ? '请联系区级管理员重置密码（演示环境）' : `演示环境：${c.name}账号已自动填入，可直接登录`, { warn: true });
  });
}

/* ==========================================================================
   全局事件
   ========================================================================== */
/* ==========================================================================
   多端客户端（Web 版）：居民端 / 社区工作端
   ========================================================================== */
const RS_SCENES = [
  { key: 'trash', name: '垃圾满溢', art: 'trash', ind: 'A3', loc: '荷花池市场北侧垃圾收集点', scene: '环境卫生', aiScene: '暴露垃圾 / 垃圾桶满溢', conf: 0.90,
    ai: '检出暴露垃圾与垃圾桶满溢，判定「生态优化 · 环境卫生」不达标', suggest: '建议 2 小时内完成清运并冲洗地面，同步核查保洁清运频次。',
    sample: '市场北侧垃圾收集点的垃圾桶已经装满外溢，地上散落菜叶和包装袋，气味很重。' },
  { key: 'corridor', name: '楼道堆物', art: 'corridor', ind: 'A1', loc: '荷花池社区 5 号院 2 单元楼道', scene: '安全隐患', aiScene: '楼道堆物占用疏散通道', conf: 0.86,
    ai: '检出楼道堆物占用疏散通道，判定「形态改善 · 院落整治」不达标', suggest: '建议 2 小时内上门告知并组织清理，清理后拍照回传比对。',
    sample: '楼道里堆了不少纸箱和旧家具，老人上下楼很不方便，也不安全。' },
  { key: 'car', name: '消防通道被占', art: 'car', ind: 'B6', loc: '荷花池社区 3 号院消防通道', scene: '停车秩序', aiScene: '车辆占用消防通道', conf: 0.84,
    ai: '检出车辆占用消防通道，判定「综治 · 消防安全」不达标', suggest: '建议 2 小时内联系车主挪车，增设禁停标识并纳入网格巡查。',
    sample: '消防通道上停了两辆私家车，万一出事消防车根本进不来。' },
  { key: 'facility', name: '设施破损', art: 'facility', ind: 'C2', loc: '荷花池社区便民服务点', scene: '设施损坏', aiScene: '公共设施破损', conf: 0.82,
    ai: '检出公共设施破损，判定「便民生活服务 · 设施维护」不达标', suggest: '建议 24 小时内现场核查并安排维修，完成后拍照回传。',
    sample: '便民服务点的座椅坏了，健身器材也有松动，老人小孩用着不安全。' },
];
function wRole() { return WORKER_ROLES[state.worker.role] || WORKER_ROLES[0]; }
function pendingWorkerEvals() { return evals.filter(e => e.cid === 'hhc' && e.status === '待复核'); }

/* 三个岗位各自的人员、职责、工单归属与工作清单（互不复用） */
const WORKER_ROLES = [
  {
    key: 'grid', name: '陈雪', role: '网格员', team: '荷花池社区 · 商圈网格 01', color: 'linear-gradient(135deg,#0B6FA8,#38BDF8)',
    unit: '荷花池社区居委会 · 商圈共治小组', duty: '巡格巡查 · 隐患排查 · 工单核实处置 · 网格事件上报',
    orderNav: '我的工单', orderTitle: '我的网格工单', orderSub: '责任网格：商圈网格 01、荷花池网格 01—02',
    patrolNav: '网格巡查', patrolTitle: '今日网格巡查', patrolSub: '荷花池社区 · 商圈网格 01', patrolWord: '巡查', itemWord: '个点位', doneLabel: '已打卡', btnLabel: '打卡', patrolToast: '巡格打卡成功',
    kpis: [
      { tone: 'coral', ic: 'alert', label: '待响应', src: '待响应', hint: '网格新分派，2 小时内到场' },
      { tone: 'sky', ic: 'tool', label: '办理中', src: '办理中', hint: '现场处置并拍照办结' },
      { tone: 'amber', ic: 'clock', label: '待复评', src: '待复评', hint: '等待居民确认办结' },
      { tone: 'teal', ic: 'pin', label: '今日巡查', src: 'patrol', hintDone: '今日巡格已完成', hintLeft: '还有 {n} 个点位待打卡' },
    ],
    patrol: [
      { name: '荷花池市场东门', tag: '消防通道', ok: true },
      { name: '荷花池社区 5 号院 2 单元', tag: '老旧楼道', ok: true },
      { name: '荷花池商圈 2 楼公共通道', tag: '商户消防', ok: true },
      { name: '日间照料中心', tag: '独居老人', ok: false },
      { name: '市场北侧垃圾收集点', tag: '环境卫生', ok: false },
    ],
    notes: [
      { tone: 'coral', t: '新工单已分派到网格', d: 'WO20261221-0044 荷花池社区 5 号院 2 单元楼道堆物，请 2 小时内到场核实。', time: '刚刚' },
      { tone: 'amber', t: '居民复评待确认', d: 'WO20261220-0046 飞线充电已办结，等待 5 号院居民确认。', time: '2 小时前' },
      { tone: 'sky', t: '巡查点位未打卡', d: '日间照料中心、市场北侧垃圾收集点今日尚未巡查打卡。', time: '今天 09:00' },
    ],
    tips: [
      { tone: 'coral', ic: 'clock', t: '网格工单 2 小时内到场', d: '接到分派后先到场核实，再按流程接单处置' },
      { tone: 'sky', ic: 'camera', t: '办结须上传整改后照片', d: 'AI 前后比对通过后才提交居民复评' },
      { tone: 'teal', ic: 'pin', t: '巡查点位每日至少巡查 2 次', d: '重点点位：消防通道、老旧楼道、垃圾收集点' },
    ],
  },
  {
    key: 'community', name: '张敏', role: '社区工作者', team: '荷花池社区居委会 · 服务站', color: 'linear-gradient(135deg,#0B8377,#2CC6B4)',
    unit: '荷花池社区居委会 · 服务站', duty: '评价核实 · 居民走访 · 议事调解 · 满意度样本',
    orderNav: '条线工单', orderTitle: '我的条线工单', orderSub: '条线：养老助餐、商户调解、院落自治',
    patrolNav: '走访清单', patrolTitle: '今日走访清单', patrolSub: '荷花池社区居委会 · 服务站', patrolWord: '走访', itemWord: '项', doneLabel: '已记录', btnLabel: '记录', patrolToast: '走访记录已保存',
    evals: true,
    kpis: [
      { tone: 'amber', ic: 'shield', label: '待核实评价', src: 'pendingEvals', hint: 'AI 低置信度转人工复核' },
      { tone: 'coral', ic: 'alert', label: '待响应工单', src: '待响应', hint: '24 小时内联系居民处置' },
      { tone: 'sky', ic: 'tool', label: '办理中', src: '办理中', hint: '走访调解并留存记录' },
      { tone: 'teal', ic: 'users', label: '今日走访', src: 'patrol', hintDone: '今日走访全部完成', hintLeft: '还有 {n} 项走访待完成' },
    ],
    patrol: [
      { name: '日间照料中心独居老人走访', tag: '独居老人 · 助餐回访', ok: true },
      { name: '荷花池商圈 2 楼商户回访', tag: '商户调解 · 7 日回访', ok: true },
      { name: '5 号院院落议事会筹备', tag: '居民议事 · 周四 14:00', ok: false },
      { name: '2026Q4 满意度样本电话回访', tag: '满意度样本 · 12 户', ok: false },
    ],
    notes: [
      { tone: 'coral', t: '待响应工单：助浴预约不便', d: 'WO20261221-0047 日间照料中心助浴无法当日预约，请 24 小时内联系运营方。', time: '刚刚' },
      { tone: 'amber', t: '居民复评待确认', d: 'WO20261219-0033 养老助餐已办结，等待居民李慧确认。', time: '2 小时前' },
      { tone: 'sky', t: '低置信度评价待核实', d: 'EV202612210008 商户纠纷（置信度 0.71）转人工复核，核实后转工单。', time: '今天 08:40' },
    ],
    tips: [
      { tone: 'amber', ic: 'shield', t: '低置信度评价 24 小时内核实', d: '核实成立即转工单，不成立需写明理由后归档' },
      { tone: 'sky', ic: 'users', t: '走访与调解须留存记录', d: '走访不少于 2 名居民在场，调解签订书面承诺' },
      { tone: 'teal', ic: 'check', t: '居民 7 天未确认自动办结', d: '复评通过后指标分回写社区季度得分' },
    ],
  },
  {
    key: 'property', name: '张海', role: '物业人员', team: '荷花池市场管理方 · 环卫班组', color: 'linear-gradient(135deg,#C2621B,#F0A22E)',
    unit: '荷花池市场管理方 · 环卫班组', duty: '环卫保洁 · 设施维修 · 消防通道管护 · 市场秩序',
    orderNav: '物业工单', orderTitle: '我的物业工单', orderSub: '处置单位：荷花池市场管理方 · 环卫班组 / 物业维修组',
    patrolNav: '物业巡检', patrolTitle: '今日物业巡检', patrolSub: '荷花池市场管理方 · 环卫班组', patrolWord: '巡检', itemWord: '个点位', doneLabel: '已打卡', btnLabel: '打卡', patrolToast: '物业巡检打卡成功',
    kpis: [
      { tone: 'coral', ic: 'alert', label: '待接单', src: '待响应', hint: '尽快接单，避免超时' },
      { tone: 'sky', ic: 'tool', label: '处置中', src: '办理中', hint: '到场维修并拍照办结' },
      { tone: 'amber', ic: 'check', label: '已办结', src: '已办结', hint: '居民确认后完成回写' },
      { tone: 'teal', ic: 'pin', label: '今日巡检', src: 'patrol', hintDone: '今日物业巡检已完成', hintLeft: '还有 {n} 个点位待巡检' },
    ],
    patrol: [
      { name: '市场北侧垃圾收集点清运', tag: '环卫保洁 · 满溢点位', ok: false },
      { name: '商圈 1 楼消防通道畅通', tag: '消防安全 · 每日两次', ok: true },
      { name: '市场东门地砖维修围挡', tag: '设施维修 · 施工点位', ok: false },
      { name: '商圈 2 楼公共卫生间保洁', tag: '公厕管护 · 每 2 小时', ok: true },
      { name: '市场垃圾房冲洗除臭', tag: '环境卫生 · 每日收市后', ok: false },
    ],
    notes: [
      { tone: 'coral', t: '紧急工单即将超时', d: 'WO20261221-0042 市场北侧垃圾收集点满溢，距超时不足 2 小时，请立即接单。', time: '刚刚' },
      { tone: 'amber', t: '新工单待接单', d: 'WO20261221-0043 商圈 1 楼消防通道被货物占用，请 6 小时内清理并反馈。', time: '1 小时前' },
      { tone: 'sky', t: '巡检点位未打卡', d: '市场北侧垃圾收集点、市场垃圾房今日尚未巡检打卡。', time: '今天 09:00' },
    ],
    tips: [
      { tone: 'coral', ic: 'clock', t: '紧急工单 2 小时内响应', d: '超时前 2 小时自动提醒，接单后进入处置中' },
      { tone: 'sky', ic: 'camera', t: '办结须上传整改后照片', d: 'AI 前后比对通过后提交居民复评' },
      { tone: 'amber', ic: 'fire', t: '消防通道与环卫点位每日巡检', d: '发现占用、满溢立即处置并同步网格员' },
    ],
  },
];
const GRADE_COLOR = { '优秀': '#0E9E8C', '良好': '#3B82F6', '合格': '#EFA13B' };

/* ---------- 居民端 ---------- */
function rsPreset() { return RS_SCENES.find(s => s.key === state.resident.scene) || RS_SCENES[0]; }

function renderResident() {
  const el = $('#residentRoot'); if (!el) return;
  const r = state.resident, preset = rsPreset(), c = COM_MAP.hhc;
  const avg = Math.round(SAT_INDICES.reduce((a, s) => a + (r.rate[s.code] || 3), 0) / SAT_INDICES.length * 20);
  const micro = SAT_INDICES.map(s => {
    const v = c.satV[s.code], a = SAT_AVG[s.code];
    return `<div class="rw-micro-row"><span>${s.short}</span><div class="track"><i style="width:${v}%"></i><em style="left:${a}%"></em></div><b>${v}</b></div>`;
  }).join('');
  const sumWeight = SAT_INDICES.reduce((x, s) => x + s.weight, 0);
  const mine = r.mine.map(id => {
    const ev = evals.find(e => e.id === id); if (!ev) return '';
    const order = ev.order ? orders.find(o => o.id === ev.order) : null;
    const st = order ? order.status : ev.status;
    let act = '';
    if (order && order.status === '待复评') act = `<button type="button" class="btn btn-primary btn-sm" data-r-confirm="${order.id}">${ic('check')}确认办结</button>`;
    else if (order && order.status === '已办结') act = `<span class="rw-state done">${ic('check')}已办结</span>`;
    else if (!order) act = `<span class="rw-state">待社区核实</span>`;
    else act = `<span class="rw-state going">处置中</span>`;
    return `<div class="rw-mrow">
      <span class="thumb">${sceneThumb(ev.art)}</span>
      <div class="rw-mrow-main"><b>${esc(ev.loc)}</b><span>${ev.time.slice(5)} · ${ev.ind} ${(IND_MAP[ev.ind] || {}).name || ''} · ${ev.channel}</span></div>
      <div class="rw-mrow-mid"><code>${order ? order.id : ev.id}</code>${statusTag(st)}</div>
      <div class="rw-mrow-act">${act}</div>
    </div>`;
  }).join('');
  const rankRows = COM_ORDER.map(id => {
    const x = COM_MAP[id], on = id === 'hhc';
    return `<div class="rw-rank-row ${on ? 'on' : ''}"><span class="no">${x.rank}</span><b>${x.short}</b>
      <div class="track"><i style="width:${x.comp}%;background:${GRADE_COLOR[x.grade] || '#0E9E8C'}"></i></div><span class="sc">${x.comp.toFixed(1)}</span></div>`;
  }).join('');
  const fact = (c.facts || [])[0];
  const rateRows = SAT_INDICES.map(s => `<div class="rw-rate-row"><span>${s.name}<i>${s.desc || ''}</i></span>
    <div class="rw-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= (r.rate[s.code] || 3) ? 'on' : ''}" data-r-star="${s.code}:${n}" title="${n} 星">★</button>`).join('')}</div></div>`).join('');

  el.innerHTML = `
  <div class="rw-hero">
    <div class="rw-hero-l">
      <span class="rw-eyebrow"><i></i>2026 年第四季度 · 满意度评价进行中</span>
      <h2>李慧，上午好<span>荷花池社区 · 居民服务页面</span></h2>
      <p>社区是我家，评价靠大家。给本季度社区治理打星、随手拍身边的问题、跟踪整改进度——每一条反馈都会进入评价中心，由社区工作者跟进处置，办结后请您确认。</p>
      <div class="rw-hero-acts">
        <button type="button" class="btn btn-white btn-sm" data-r-scroll="rsRateCard">${ic('star')}填写满意度评价</button>
        <button type="button" class="btn btn-ghost-w btn-sm" data-r-scroll="rsReportCard">${ic('camera')}随手拍上报</button>
      </div>
    </div>
    <div class="rw-score">
      <div class="rw-score-lab">荷花池社区 · 本季度综合得分</div>
      <div class="rw-score-val"><b>${c.comp.toFixed(1)}</b><small>分</small><em>${c.grade} · 全区第 ${c.rank}</em></div>
      <div class="rw-score-sub">
        <div><b>${c.obj.toFixed(1)}</b><span>客观得分（70%）</span></div>
        <div><b>${c.sat.toFixed(1)}</b><span>满意度（30%）</span></div>
        <div><b>${r.mine.length}</b><span>我的上报</span></div>
      </div>
    </div>
  </div>

  <div class="grid-12" style="margin-top:18px">
    <div class="col-7">
      <div class="card rw-card" id="rsReportCard">
        <div class="card-h">
          <div><div class="card-title">随手拍上报</div><div class="card-sub">拍照 + 文字描述，AI 自动识别场景并映射到 14 项客观指标</div></div>
          <span class="tag tag-teal">居民端 · 输入端</span>
        </div>
        <div class="card-b rw-report">
          <div class="rw-photo">
            <div class="rw-photo-img">${sceneArt(preset.art, false)}</div>
            <div class="rw-photo-bar"><span>现场照片 · 1 张</span><button type="button" class="rw-re" data-r-nextscene>${ic('refresh')}重拍</button></div>
            <div class="rw-photo-tags"><span>${ic('pin')}${preset.loc}</span><span>${ic('clock')}刚刚上传</span></div>
          </div>
          <div class="rw-form">
            <div class="rw-scenes">${RS_SCENES.map(s => `<button type="button" class="${s.key === r.scene ? 'on' : ''}" data-r-scene="${s.key}">${s.name}</button>`).join('')}</div>
            <textarea id="rsText" maxlength="200" placeholder="说说具体情况（时间、位置、影响）…">${esc(r.text || preset.sample)}</textarea>
            <div class="rw-ai"><span class="adot">${ic('sparkles')}</span>
              <div><b>AI 预识别 · 置信度 ${preset.conf.toFixed(2)}</b>
                <span>${preset.aiScene} → ${preset.ind} ${(IND_MAP[preset.ind] || {}).name || ''} · 负向 · 建议：${preset.suggest}</span></div></div>
            <div class="rw-form-foot">
              <span class="hint">提交后生成一条「待立案」评价，进入后台评价中心由社区工作者核实转工单</span>
              <button type="button" class="btn btn-primary" data-r-btn="report">${ic('send')}提交上报</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="col-5">
      <div class="card rw-card" id="rsRateCard">
        <div class="card-h">
          <div><div class="card-title">满意度评价 · 六微指数</div><div class="card-sub">为荷花池社区本季度治理感受打星 · 匿名提交、不展示个人信息</div></div>
          ${r.rated ? '<span class="tag tag-green tag-dot">已提交</span>' : '<span class="tag tag-amber tag-dot">待评价</span>'}
        </div>
        <div class="card-b rw-rate-b">
          <div class="rw-rate">${rateRows}</div>
          <div class="rw-rate-sum">
            <div><span>折算为百分制满意度</span><b>${avg}<small>分</small></b></div>
            <button type="button" class="btn btn-primary btn-sm" data-r-btn="rate">${r.rated ? ic('refresh') + '重新提交' : ic('send') + '提交评价'}</button>
          </div>
          <p class="rw-tip">六微指数权重：${SAT_INDICES.map(s => s.short + ' ' + s.weight).join(' · ')}（合计 ${sumWeight} 分）。提交后计入 2026Q4 满意度样本（演示），不替代正式入户问卷。</p>
        </div>
      </div>
    </div>
  </div>

  <div class="grid-12" style="margin-top:18px">
    <div class="col-7">
      <div class="card rw-card" id="rsMine">
        <div class="card-h">
          <div><div class="card-title">我的上报</div><div class="card-sub">共 ${r.mine.length} 条 · 与后台评价中心、工单中心实时同步</div></div>
          ${r.mine.length ? '<span class="tag tag-teal">闭环跟踪</span>' : ''}
        </div>
        <div class="card-b rw-mine">
          ${mine || '<div class="rw-empty">还没有上报记录，点击上方“随手拍上报”试试</div>'}
          <div class="rw-flow">
            <div class="rw-flow-steps"><span class="on"><i>1</i>随手拍上报</span><em></em><span><i>2</i>核实立案</span><em></em><span><i>3</i>分派处置</span><em></em><span><i>4</i>拍照办结</span><em></em><span><i>5</i>居民确认</span><em></em><span><i>6</i>指标回写</span></div>
            <b>评价—整改—复评闭环 · 每一步状态与后台同步</b>
          </div>
        </div>
      </div>
    </div>
    <div class="col-5">
      <div class="card rw-card" id="rsRank">
        <div class="card-h"><div><div class="card-title">社区公开榜</div><div class="card-sub">2026Q4 综合得分 · 全区 6 个“创特色”社区</div></div><span class="tag tag-teal">公开透明</span></div>
        <div class="card-b rw-ranks">${rankRows}</div>
      </div>
    </div>
  </div>

  <div class="grid-12" style="margin-top:18px">
    <div class="col-12">
      <div class="card rw-card rw-result" id="rsResult">
        <div class="card-h"><div><div class="card-title">评价结果公开</div><div class="card-sub">季度综合评价报告与社区公开事实 · 居民可查阅、可监督</div></div>
          <button type="button" class="btn btn-primary btn-sm" data-r-report="1">${ic('doc')}查看 2026Q4 公开摘要</button></div>
        <div class="card-b rw-result-b">
          <div class="rw-rep-brief">
            <span class="rw-rep-tag">${ic('file')}季度综合评价报告 · 2026Q4</span>
            <b>金牛区社区治理评价 · 2026 年第四季度报告</b>
            <p>覆盖全区 6 个“创特色”社区，含综合得分、客观指标与满意度构成及社区排名；居民可在线查看公开摘要，完整报告与指标明细由管理端发布。</p>
            <div class="rw-rep-meta"><span>${ic('layers')}6 个社区</span><span>${ic('target')}14 项指标</span><span>${ic('star')}六微指数</span><span>${ic('check')}评价—整改—复评闭环</span></div>
          </div>
          ${fact ? `<div class="rw-fact rw-fact-card"><span class="src">${fact.date} · ${fact.src}</span><b>${fact.title}</b><p>${fact.summary}</p><em>${fact.tag}</em></div>` : ''}
        </div>
      </div>
    </div>
  </div>`;
  if (state.client === 'resident') updateClientFoot();
}

function residentSubmit(kind) {
  const r = state.resident;
  if (kind === 'rate') {
    r.rated = true; renderResident();
    toast('满意度评价已提交，已匿名计入 2026Q4 满意度样本（演示）');
    return;
  }
  const preset = rsPreset();
  const ta = $('#rsText');
  const text = ((ta && ta.value) || r.text || '').trim() || preset.sample;
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const ymd = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const id = `EV${ymd}${String(13 + r.seq++).padStart(4, '0')}`;
  const ev = {
    id, cid: 'hhc', loc: preset.loc, ind: preset.ind, pol: -2, conf: preset.conf, risk: '高', scene: preset.scene, art: preset.art,
    channel: '随手拍', time: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`,
    status: '待立案', text, ai: preset.ai, suggest: preset.suggest,
  };
  evals.unshift(ev);
  r.mine.unshift(id); r.text = '';
  renderResident();
  if ($('#page-evals.active')) renderEvals();
  if ($('#page-dashboard.active')) { renderDashEvals(); updateBadge(); }
  updateBadge();
  toast(`上报成功：已生成 ${id}，进入评价中心「待立案」队列`);
}

/* ---------- 社区工作端 ---------- */
function syncWorkerNav() {
  const role = wRole();
  const a = document.querySelector('#sideNav .nav-block[data-nav="worker"] [data-page="worker"] span'); if (a) a.textContent = role.orderNav;
  const b = document.querySelector('#sideNav [data-wjump="wwPatrol"] span'); if (b) b.textContent = role.patrolNav;
}

function renderWorker() {
  const el = $('#workerRoot'); if (!el) return;
  const w = state.worker, role = wRole();
  const rank = { '待响应': 0, '办理中': 1, '待复评': 2, '已办结': 3 };
  /* 只取当前岗位名下的工单：网格员 / 社区工作者 / 物业人员各自一摊事 */
  const all = orders.filter(o => o.owner === role.name && o.cid === 'hhc').sort((a, b) => rank[a.status] - rank[b.status] || a.id.localeCompare(b.id));
  const cnt = st => all.filter(o => o.status === st).length;
  const filters = ['全部', '待响应', '办理中', '待复评', '已办结'];
  const fcnt = f => f === '全部' ? all.length : cnt(f);
  const list = w.filter === '全部' ? all : all.filter(o => o.status === w.filter);
  const pts = role.patrol, donePatrol = pts.filter(p => p.ok).length, leftPatrol = pts.length - donePatrol;
  const evList = pendingWorkerEvals();
  const statVal = src => src === 'patrol' ? `${donePatrol}<small>/${pts.length}</small>` : src === 'pendingEvals' ? evList.length : cnt(src);
  const statHint = k => k.src === 'patrol'
    ? (leftPatrol ? k.hintLeft.replace('{n}', leftPatrol) : k.hintDone)
    : (k.src === 'pendingEvals' && !evList.length ? '待核实评价已全部处理' : k.hint);
  const stats = role.kpis.map(k => `<div class="ww-stat"><span class="si ${k.tone}">${ic(k.ic)}</span><div><b>${statVal(k.src)}</b><span>${k.label}</span><i>${statHint(k)}</i></div></div>`).join('');
  const rows = list.map(o => {
    const it = IND_MAP[o.ind] || { code: o.ind, name: '' };
    const rem = liveRemaining(o);
    const isOpen = o.status === '待响应' || o.status === '办理中';
    const cd = isOpen
      ? `<span class="ww-cd ${rem <= 0 ? 'over' : rem < 7200 ? 'warn' : ''}" data-cd="${o.id}">${ic('clock')}${fmtCd(rem)}</span>`
      : o.status === '待复评'
        ? `<span class="ww-cd warn">${ic('clock')}复评剩 ${o.confirmDays} 天</span>`
        : `<span class="ww-cd ok">${ic('check')}已办结</span>`;
    let btn = '';
    if (o.status === '待响应') btn = `<button type="button" class="btn btn-primary btn-sm" data-w-act="accept" data-w-id="${o.id}">立即接单</button>`;
    else if (o.status === '办理中') btn = `<button type="button" class="btn btn-primary btn-sm" data-w-act="close" data-w-id="${o.id}">拍照办结</button>`;
    else if (o.status === '待复评') btn = `<button type="button" class="btn btn-outline btn-sm" data-w-act="urge" data-w-id="${o.id}">提醒复评</button>`;
    return `<div class="ww-row ${o.urgent === '紧急' && o.status !== '已办结' ? 'urgent' : ''}">
      <div class="ww-row-main">
        <div class="ww-row-top"><code>${o.id}</code>${o.urgent === '紧急' && o.status !== '已办结' ? '<span class="tag tag-coral">紧急</span>' : ''}<span class="tag tag-gray">${it.code} ${it.name}</span>${o.source.startsWith('EV') ? '<span class="tag tag-sky">居民随手拍</span>' : ''}</div>
        <b>${esc(o.loc)}</b>
        <span class="ww-row-sub">${ic('pin')}${(COM_MAP[o.cid] || {}).short || ''}社区 · ${o.grid} · 责任人 ${o.owner}</span>
      </div>
      <div class="ww-row-cd">${cd}</div>
      <div class="ww-row-st">${statusTag(o.status)}</div>
      <div class="ww-row-act">${btn}<button type="button" class="btn btn-ghost btn-sm" data-w-view="${o.id}">查看详情</button></div>
    </div>`;
  }).join('');
  const patrol = pts.map((p, i) => `<div class="ww-pt ${p.ok ? 'on' : ''}">
      <span class="dot">${p.ok ? ic('check') : i + 1}</span>
      <div class="ww-pt-main"><b>${esc(p.name)}</b><span>${esc(p.tag)}</span></div>
      ${p.ok ? `<em class="ok">${role.doneLabel}</em>` : `<button type="button" class="btn btn-soft btn-sm" data-w-patrol="${i}">${role.btnLabel}</button>`}
    </div>`).join('');
  const notes = role.notes.map(n => `<div class="ww-note"><i class="${n.tone}"></i><div><b>${esc(n.t)}</b><span>${esc(n.d)}</span><em>${n.time}</em></div></div>`).join('');
  const tips = role.tips.map(t => `<div class="ww-tip"><span class="ti ${t.tone}">${ic(t.ic)}</span><div><b>${esc(t.t)}</b><span>${esc(t.d)}</span></div></div>`).join('');
  const evRows = evList.map(e => {
    const it = IND_MAP[e.ind] || { code: e.ind, name: '' };
    const aiLine = e.ai.replace(/[，；]?建议人工复核$/, '') + '。' + e.suggest;
    return `<div class="ww-ev">
      <div class="ww-ev-top">
        <div class="ww-row-top"><code>${e.id}</code><span class="tag tag-amber">待复核</span><span class="tag tag-gray">${it.code} ${esc(it.name)}</span><span class="tag tag-sky">${esc(e.channel)}</span><span class="tag tag-coral">置信度 ${e.conf.toFixed(2)}</span></div>
        <div class="ww-ev-act">
          <button type="button" class="btn btn-outline btn-sm" data-w-eval="${e.id}">${ic('eye')}查看原文</button>
          <button type="button" class="btn btn-primary btn-sm" data-w-verify="${e.id}">${ic('check')}核实并转工单</button>
        </div>
      </div>
      <div class="ww-ev-main">
        <b>${esc(e.loc)}</b>
        <p>${esc(e.text)}</p>
      </div>
      <div class="ww-ev-ai">${ic('sparkles')}<span>${esc(aiLine)}</span></div>
    </div>`;
  }).join('');
  const evalCard = role.evals ? `
      <div class="card ww-card" id="wwEvalCard">
        <div class="card-h">
          <div><div class="card-title">待核实的居民评价</div><div class="card-sub">AI 低置信度转人工复核 · 核实后转工单，由我跟进处置</div></div>
          <span class="tag ${evList.length ? 'tag-amber' : 'tag-green'}">${evList.length ? evList.length + ' 条待核实' : '已全部核实'}</span>
        </div>
        <div class="card-b ww-evals">${evRows || '<div class="rw-empty">待核实的评价已全部处理，新的低置信度评价会在这里提醒你</div>'}</div>
      </div>` : '';

  el.innerHTML = `
  <div class="ww-hero">
    <span class="ww-ava" style="background:${role.color}">${role.name.slice(0, 1)}</span>
    <div class="ww-id"><b>${role.name}<em>${role.role}</em></b><span>${role.team}</span><i class="ww-duty">${role.duty}</i></div>
    <div class="ww-roles">${WORKER_ROLES.map((x, i) => `<button type="button" class="${i === w.role ? 'on' : ''}" data-w-role="${i}">${x.role}</button>`).join('')}</div>
    <span class="ww-msg" data-w-toast="${role.notes.length} 条提醒：${esc(role.notes[0].t)}">${ic('bell')}${role.notes.length} 条提醒<i></i></span>
  </div>

  <div class="ww-stats">${stats}</div>

  <div class="ww-cols" style="margin-top:18px">
    <div class="ww-col">
      <div class="card ww-card ww-grow" id="wwOrders">
        <div class="card-h">
          <div><div class="card-title">${role.orderTitle}</div><div class="card-sub">${role.orderSub} · 共 ${all.length} 单 · 操作与后台工单中心实时同步</div></div>
          <div class="seg ww-filters">${filters.map(f => `<button type="button" data-w-filter="${f}" class="${w.filter === f ? 'on' : ''}">${f} ${fcnt(f)}</button>`).join('')}</div>
        </div>
        <div class="card-b ww-rows">
          <div class="ww-rows-list">${rows || '<div class="rw-empty">当前筛选下暂无工单，换个状态看看</div>'}</div>
          <div class="ww-flow">
            <div class="ww-flow-steps"><span><i>1</i>接单响应</span><em></em><span><i>2</i>到场处置</span><em></em><span><i>3</i>拍照办结</span><em></em><span><i>4</i>居民复评</span><em></em><span><i>5</i>指标回写</span></div>
            <b>闭环处置流程 · 每一步同步至后台工单中心与评价中心</b>
          </div>
        </div>
      </div>
      ${evalCard}
    </div>
    <div class="ww-col">
      <div class="card ww-card ww-grow" id="wwPatrol">
        <div class="card-h"><div><div class="card-title">${role.patrolTitle}</div><div class="card-sub">${role.patrolSub}</div></div><b class="ww-prog-num">${donePatrol} / ${pts.length}</b></div>
        <div class="card-b">
          <div class="ww-prog"><i style="width:${donePatrol / pts.length * 100}%"></i></div>
          <div class="ww-pts">${patrol}</div>
        </div>
      </div>
      <div class="card ww-card ww-grow" id="wwTips">
        <div class="card-h"><div><div class="card-title">处置规范与提示</div><div class="card-sub">${role.role}岗位口径 · 演示</div></div></div>
        <div class="card-b ww-tips">${tips}</div>
      </div>
    </div>
  </div>

  <div class="card ww-card" id="wwNotes" style="margin-top:16px">
    <div class="card-h"><div><div class="card-title">消息提醒</div><div class="card-sub">${role.role} · ${role.name} 的工单、评价与系统通知</div></div><button type="button" class="btn btn-ghost btn-sm" data-w-toast="已全部标为已读（演示）">全部已读</button></div>
    <div class="card-b ww-notes ww-notes-row">${notes}</div>
  </div>  </div>`;
  if (state.client === 'worker') { updateClientFoot(); syncClientUser(); syncWorkerNav(); }
}

/* ---------- 客户端弹窗：居民端公开摘要 / 工作端工单详情 ---------- */
function openPubModal(html) {
  const box = $('#pubModalBody'); if (!box) return;
  box.innerHTML = html;
  $('#pubModal').classList.add('open');
}
function closePubModal() { const m = $('#pubModal'); if (m) m.classList.remove('open'); }

function openPubReport() {
  const avg = k => round1(COM_ORDER.reduce((a, id) => a + COM_MAP[id][k], 0) / COM_ORDER.length);
  const rows = COM_ORDER.map(id => {
    const c = COM_MAP[id];
    return `<tr>
      <td><span class="pm-no">${c.rank}</span>${esc(c.name)}</td>
      <td class="num"><b>${c.comp.toFixed(1)}</b></td>
      <td>${gradeTag(c.grade)}</td>
      <td class="num">${c.obj.toFixed(1)}</td>
      <td class="num">${c.sat.toFixed(1)}</td>
    </tr>`;
  }).join('');
  openPubModal(`
    <div class="pm-head">
      <span class="pm-eyebrow">评价结果公开 · 居民端</span>
      <h3>金牛区社区治理评价 · 2026 年第四季度公开摘要</h3>
      <p>覆盖全区 6 个“创特色”社区 · 综合得分 = 0.7 × 客观指标 + 0.3 × 满意度（演示数据，非真实排名）</p>
    </div>
    <div class="pm-stats">
      <div><span>区均综合得分</span><b>${avg('comp').toFixed(1)}<small>分</small></b></div>
      <div><span>客观评价均分</span><b>${avg('obj').toFixed(1)}<small>分</small></b></div>
      <div><span>满意度均分</span><b>${avg('sat').toFixed(1)}<small>分</small></b></div>
      <div><span>参评社区</span><b>${COM_ORDER.length}<small>个</small></b></div>
    </div>
    <table class="pm-table">
      <thead><tr><th>社区</th><th class="num">综合得分</th><th>等级</th><th class="num">客观（70%）</th><th class="num">满意度（30%）</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="pm-note">公开摘要仅展示综合得分、等级及客观 / 满意度构成，供居民查阅与监督；三章十四项指标明细、短板诊断与整改建议在管理端季度报告中查看。</div>
    <div class="pm-foot"><button type="button" class="btn btn-primary btn-sm" data-pm-close="1">我知道了</button></div>
  `);
}

function openWorkerDetail(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  const it = IND_MAP[o.ind] || { code: o.ind, name: '' };
  const rem = liveRemaining(o);
  const deadline = o.status === '待响应' || o.status === '办理中'
    ? `<span class="ww-cd ${rem <= 0 ? 'over' : rem < 7200 ? 'warn' : ''}">${ic('clock')}剩余 ${fmtCd(rem)}</span>` : '';
  openPubModal(`
    <div class="pm-head">
      <span class="pm-eyebrow">工单详情 · 社区工作端</span>
      <h3>${o.id}</h3>
      <p>${esc(o.loc)}</p>
      <div class="pm-tags">${statusTag(o.status)}${o.urgent === '紧急' && o.status !== '已办结' ? '<span class="tag tag-coral">紧急</span>' : ''}<span class="tag tag-gray">${it.code} ${esc(it.name)}</span>${o.source.startsWith('EV') ? '<span class="tag tag-sky">居民随手拍</span>' : ''}${deadline}</div>
    </div>
    <div class="pm-grid">
      <div><span>所属社区 / 网格</span><b>${(COM_MAP[o.cid] || {}).name || ''} · ${esc(o.grid)}</b></div>
      <div><span>责任人 / 处置单位</span><b>${esc(o.owner)} · ${esc(o.unit)}</b></div>
      <div><span>受理时间</span><b>${o.created}</b></div>
      <div><span>处置时限</span><b>${o.deadline}</b></div>
    </div>
    <div class="pm-block"><b>${ic('msg')}居民描述</b><p>${esc(o.rawText || '（无原始描述）')}</p></div>
    <div class="pm-block ai"><b>${ic('sparkles')}AI 预识别 · 置信度 ${(o.aiConf || 0).toFixed(2)}</b><p>${esc(o.aiScene || '')}${o.aiSuggest ? ' · 建议：' + esc(o.aiSuggest) : ''}</p></div>
    ${o.reply ? `<div class="pm-block"><b>${ic('tool')}处置反馈${o.closed ? ` · 办结于 ${o.closed}` : ''}</b><p>${esc(o.reply)}</p></div>` : ''}
    <div class="pm-score"><span>指标得分回写</span><span>整改前 <b>${o.scoreBefore}</b></span><span class="arw">${ic('arrow-right')}</span><span>整改后 <b>${o.scoreAfter}</b></span><span>${o.status === '待复评' ? `· 复评剩 ${o.confirmDays} 天` : o.status === '已办结' ? '· 已完成居民确认' : '· 办结并经居民确认后生效'}</span></div>
    <div class="pm-foot"><button type="button" class="btn btn-primary btn-sm" data-pm-close="1">关闭</button></div>
  `);
}

/* 社区工作者：查看低置信度评价原文 / 核实后转为本人名下的工单 */
function openWorkerEval(evId) {
  const e = evals.find(x => x.id === evId); if (!e) return;
  const it = IND_MAP[e.ind] || { code: e.ind, name: '' }, c = COM_MAP[e.cid] || {};
  const aiLine = e.ai.replace(/[，；]?建议人工复核$/, '') + '。' + e.suggest;
  openPubModal(`
    <div class="pm-head">
      <span class="pm-eyebrow">评价原文 · 社区工作端</span>
      <h3>${e.id}</h3>
      <p>${esc(e.loc)}</p>
      <div class="pm-tags">${statusTag(e.status)}<span class="tag tag-gray">${it.code} ${esc(it.name)}</span><span class="tag tag-sky">${esc(e.channel)}</span><span class="tag tag-coral">置信度 ${e.conf.toFixed(2)}</span></div>
    </div>
    <div class="pm-grid">
      <div><span>所属社区</span><b>${esc(c.name || '')}</b></div>
      <div><span>提交时间</span><b>${e.time}</b></div>
      <div><span>风险等级</span><b>${esc(e.risk)}</b></div>
      <div><span>AI 场景判定</span><b>${esc(e.scene || '')}</b></div>
    </div>
    <div class="pm-block"><b>${ic('msg')}居民原文</b><p>${esc(e.text)}</p></div>
    <div class="pm-block ai"><b>${ic('sparkles')}AI 预识别 · 置信度 ${e.conf.toFixed(2)}</b><p>${esc(aiLine)}</p></div>
    <div class="pm-score"><span>核实口径</span><span>现场/电话核实后：<b>成立</b>→转工单处置；<b>不成立</b>→写明理由归档</span></div>
    <div class="pm-foot">${e.status === '待复核' ? `<button type="button" class="btn btn-primary btn-sm" data-w-verify="${e.id}">${ic('check')}核实并转工单</button>` : ''}<button type="button" class="btn btn-outline btn-sm" data-pm-close="1">关闭</button></div>
  `);
}

function workerConvertEval(evId) {
  const e = evals.find(x => x.id === evId); if (!e) return;
  const role = wRole();
  if (e.order && orders.find(o => o.id === e.order)) { toast(`该评价已转工单 ${e.order}`); return; }
  const c = COM_MAP[e.cid] || {}, base = (c.ind || {})[e.ind] || 74;
  const id = nextOrderId();
  const urgent = e.risk === '高' ? '紧急' : e.risk === '中' ? '一般' : '低';
  const secs = urgent === '紧急' ? 7200 : urgent === '一般' ? 86400 : 259200;
  const o = {
    id, cid: e.cid, loc: e.loc, ind: e.ind, urgent, status: '待响应', remaining: secs,
    created: nowStr(), deadline: '按时限自动计算', unit: role.unit, owner: role.name,
    grid: /商圈|市场/.test(e.loc) ? '商圈网格 01' : '荷花池网格 02', source: e.id,
    scoreBefore: base, scoreAfter: Math.min(100, base + 4), art: e.art,
    rawText: e.text, aiScene: e.scene, aiConf: e.conf, aiSuggest: e.suggest, reply: '',
  };
  orders.unshift(o); ORDER_MAP[id] = o;
  e.status = '已转工单'; e.order = id;
  updateBadge();
  if (state.page === 'worker') renderWorker();
  toast(`核实通过：已生成工单 ${id}，分派给 ${role.name}（${role.role}）`, { action: { label: '查看详情', onClick: () => openWorkerDetail(id) } });
}

function handleClientClick(e, t, hit) {
  /* 居民端 */
  const rsc = hit('[data-r-scene]'); if (rsc) { state.resident.scene = rsc.dataset.rScene; state.resident.text = ''; renderResident(); return true; }
  const rnx = hit('[data-r-nextscene]'); if (rnx) { const i = RS_SCENES.findIndex(s => s.key === state.resident.scene); state.resident.scene = RS_SCENES[(i + 1) % RS_SCENES.length].key; state.resident.text = ''; renderResident(); return true; }
  const rst = hit('[data-r-star]'); if (rst) { const [code, n] = rst.dataset.rStar.split(':'); state.resident.rate[code] = +n; renderResident(); return true; }
  const rbtn = hit('[data-r-btn]'); if (rbtn) { residentSubmit(rbtn.dataset.rBtn); return true; }
  const rcf = hit('[data-r-confirm]');
  if (rcf) {
    const o = orders.find(x => x.id === rcf.dataset.rConfirm);
    if (o) { state.wo = o.id; woAction('confirm'); state.wo = null; renderResident(); }
    return true;
  }
  const rgo = hit('[data-r-go]'); if (rgo) { navigate(rgo.dataset.rGo); return true; }
  const rrep = hit('[data-r-report]'); if (rrep) { openPubReport(); return true; }
  const rsl = hit('[data-r-scroll]');
  if (rsl) {
    const m = $('#' + rsl.dataset.rScroll);
    if (m && m.scrollIntoView) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }
  /* 社区工作端 */
  const wr = hit('[data-w-role]');
  if (wr) {
    const next = +wr.dataset.wRole;
    if (next !== state.worker.role) { state.worker.role = next; state.worker.filter = '全部'; }
    const x = wRole();
    renderWorker();
    toast(`已切换为 ${x.role} · ${x.name}`);
    return true;
  }
  const wf = hit('[data-w-filter]'); if (wf) { state.worker.filter = wf.dataset.wFilter; renderWorker(); return true; }
  const wa = hit('[data-w-act]');
  if (wa) {
    const o = orders.find(x => x.id === wa.dataset.wId);
    if (o) {
      state.wo = o.id; woAction(wa.dataset.wAct); state.wo = null;
      renderWorker();
      if ($('#page-workorders.active')) renderKanban();
    }
    return true;
  }
  const wv = hit('[data-w-view]');
  if (wv) { openWorkerDetail(wv.dataset.wView); return true; }
  const wp = hit('[data-w-patrol]');
  if (wp) {
    const role = wRole(), p = role.patrol[+wp.dataset.wPatrol]; if (!p) return true;
    if (!p.ok) {
      p.ok = true; renderWorker();
      const left = role.patrol.filter(x => !x.ok).length;
      toast(left ? `${role.patrolToast}：${p.name}，还剩 ${left} ${role.itemWord}` : `${role.patrolToast}：${p.name}，今日 ${role.patrol.length} ${role.itemWord}已全部完成`);
    }
    return true;
  }
  /* 社区工作者：查看评价原文 / 核实并转工单 */
  const wev = hit('[data-w-eval]'); if (wev) { openWorkerEval(wev.dataset.wEval); return true; }
  const wvf = hit('[data-w-verify]'); if (wvf) { closePubModal(); workerConvertEval(wvf.dataset.wVerify); return true; }
  const wtt = hit('[data-w-toast]'); if (wtt) { toast(wtt.dataset.wToast); return true; }
  return false;
}

function bindEvents() {
  /* 客户端文本输入同步 */
  $('#content').addEventListener('input', e => {
    if (e.target && e.target.id === 'rsText') state.resident.text = e.target.value;
  });
  /* 侧栏 */
  $('#sideNav').addEventListener('click', e => {
    const item = e.target.closest('.nav-item'); if (!item) return;
    if (item.dataset.page === 'bigscreen') { openBigScreen(); return; }
    if (window.innerWidth <= 820) $('#sidebar').classList.remove('open');
    const rj = item.dataset.rjump, wj = item.dataset.wjump;
    if (rj || wj) {
      const home = rj ? 'resident' : 'worker', target = rj || wj;
      const needNav = state.page !== home;
      if (needNav) navigate(home);
      $$('#sideNav .nav-item').forEach(n => n.classList.toggle('active', n === item));
      setTimeout(() => {
        const m = document.getElementById(target);
        if (m && m.scrollIntoView) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, needNav ? 90 : 0);
      return;
    }
    navigate(item.dataset.page);
  });
  $('#collapseBtn').addEventListener('click', () => {
    if (window.innerWidth <= 820) { $('#sidebar').classList.toggle('open'); return; }
    $('#sidebar').classList.toggle('collapsed');
  });
  /* 用户菜单 */
  $('#userBtn').addEventListener('click', e => {
    if (e.target.closest('[data-user-act]')) return;
    $('#userMenu').classList.toggle('open');
  });
  $('#userMenu').addEventListener('click', e => {
    const b = e.target.closest('[data-user-act]'); if (!b) return;
    $('#userMenu').classList.remove('open');
    const a = b.dataset.userAct;
    const u = currentUser();
    if (a === 'profile') toast(`${u.name} · ${u.role} · 成都市金牛区`);
    if (a === 'screen') {
      if (state.client !== 'admin') { toast('指挥大屏仅管理端可用，请切换客户端登录', { warn: true }); openLogin('admin'); return; }
      openBigScreen();
    }
    if (a === 'login') openLogin(state.client);
  });
  document.addEventListener('click', e => { if (!e.target.closest('#userBtn')) $('#userMenu').classList.remove('open'); });
  $('#topBell').addEventListener('click', () => {
    if (state.client === 'resident') { toast('暂无新消息：您上报的问题有进展时，会在这里提醒您确认'); return; }
    if (state.client === 'worker') {
      const me = wRole();
      const n = orders.filter(o => o.owner === me.name && o.status === '待响应').length;
      const ev = me.evals ? pendingWorkerEvals().length : 0;
      const parts = [];
      if (n) parts.push(`${n} 条待响应工单`);
      if (ev) parts.push(`${ev} 条待核实评价`);
      if (parts.length) toast(`${me.name}，你名下有 ${parts.join('、')}，请尽快处理`, { warn: true });
      else toast(`${me.name}，当前没有待响应的工单或待核实评价`);
      return;
    }
    toast(`2 条紧急工单待响应：WO20261221-0042、WO20261221-0040`, { warn: true, action: { label: '查看工单', onClick: () => navigate('workorders') } });
  });
  /* 客户端弹窗关闭 */
  $('#pubModal').addEventListener('click', e => {
    const wvf = e.target.closest('[data-w-verify]');
    if (wvf && state.client === 'worker') { closePubModal(); workerConvertEval(wvf.dataset.wVerify); return; }
    if (e.target.closest('[data-pm-close]') || e.target.id === 'pubModal') closePubModal();
  });

  /* 顶栏搜索 */
  const gs = $('#globalSearch');
  const doSearch = () => {
    const q = gs.value.trim(); if (!q) return;
    const c = COMMUNITIES.find(x => x.name.includes(q) || x.short.includes(q) || x.type.includes(q));
    if (c) { state.com = c.id; navigate('community'); toast(`已定位到 ${c.name} 画像`); gs.value = ''; return; }
    const it = indList.find(x => x.name.includes(q) || x.code.toLowerCase() === q.toLowerCase());
    if (it) { state.ind.sel = it.code; state.ind.open[it.ch] = true; navigate('indicators'); toast(`已定位到指标 ${it.code} ${it.name}`); gs.value = ''; return; }
    const o = orders.find(x => x.id.includes(q.toUpperCase()));
    if (o) { navigate('workorders'); openWorkOrder(o.id); gs.value = ''; return; }
    state.ev.q = q; state.ev.page = 1; navigate('evals'); toast(`已在评价中心搜索「${q}」`); gs.value = '';
  };
  gs.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { if (state.client === 'admin') { e.preventDefault(); gs.focus(); gs.select(); } }
    if (e.key === 'Escape') {
      if ($('#bigscreen').classList.contains('open')) closeBigScreen();
      else if ($('#pubModal').classList.contains('open')) closePubModal();
      else if ($('#loginScreen').classList.contains('open')) closeLogin();
      $('#userMenu').classList.remove('open');
    }
  });

  /* 内容区事件委托 */
  $('#content').addEventListener('click', e => {
    const t = e.target;
    const hit = sel => t.closest(sel);
    if (state.page === 'resident' || state.page === 'worker') { if (handleClientClick(e, t, hit)) return; }
    /* 通用跳转 */
    const go = hit('[data-goto]'); if (go && go.tagName !== 'SELECT') { navigate(go.dataset.goto); return; }
    const com = hit('[data-com-go]'); if (com) { state.com = com.dataset.comGo; navigate('community'); return; }
    /* 驾驶舱 */
    const segR = hit('#trendSeg button'); if (segR) { state.trendRange = segR.dataset.range; $$('#trendSeg button').forEach(b => b.classList.toggle('on', b === segR)); renderTrend(state.trendRange); return; }
    const segT = hit('#dashEvalTabs button'); if (segT) { state.dashTab = segT.dataset.tab; $$('#dashEvalTabs button').forEach(b => b.classList.toggle('on', b === segT)); renderDashEvals(); return; }
    const hm = hit('.hm-cell'); if (hm) { state.com = hm.dataset.hmC; navigate('community'); return; }
    /* 转工单 / 打开评价 */
    const cv = hit('[data-convert]'); if (cv) { e.stopPropagation(); convertEval(cv.dataset.convert); return; }
    const eo = hit('[data-eval-open]'); if (eo) { state.ev.q = ''; state.ev.cid = ''; state.ev.ch = ''; state.ev.status = ''; state.ev.page = 1; initEvalControls(); $('#evSearch').value = ''; $('#evCom').value = ''; $('#evDim').value = ''; $('#evStatus').value = ''; navigate('evals'); if (evals.some(x => x.id === eo.dataset.evalOpen)) selectEval(eo.dataset.evalOpen); return; }
    const er = hit('[data-eval-row]'); if (er) { selectEval(er.dataset.evalRow); return; }
    const ep = hit('[data-ev-page]'); if (ep) { if (ep.disabled) return; state.ev.page = Number(ep.dataset.evPage); renderEvalList(); return; }
    /* 评价详情操作 */
    const act = hit('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'convert') { convertEval(state.ev.sel); return; }
      if (a === 'adopt') { const ev = evals.find(x => x.id === state.ev.sel); if (ev) { ev.status = '已采纳'; renderEvalList(); renderEvalDetail(); toast('已确认采纳该评价'); } return; }
      if (a === 'edit-eval') { state.ev.edit = true; renderEvalDetail(); return; }
      if (a === 'cancel-edit') { state.ev.edit = false; renderEvalDetail(); return; }
      if (a === 'save-eval') { saveEvalEdit(); return; }
      if (a === 'close-eval') { state.ev.sel = null; state.ev.edit = false; renderEvalList(); renderEvalDetail(); return; }
      if (a === 'view-order') { const ev = evals.find(x => x.id === state.ev.sel); if (ev && ev.order) { navigate('workorders'); openWorkOrder(ev.order); } return; }
    }
    /* 工单 */
    const od = hit('[data-order]'); if (od) { if (state.page !== 'workorders') navigate('workorders'); openWorkOrder(od.dataset.order); return; }
    if (hit('[data-wo-back]')) { state.wo = null; $('#woKanbanView').style.display = ''; $('#woDetailView').style.display = 'none'; renderKanban(); return; }
    const wa = hit('[data-wo-act]'); if (wa) { woAction(wa.dataset.woAct); return; }
    /* 指标 */
    const ich = hit('[data-ind-ch]');
    if (ich && !hit('[data-ind-item]')) { const k = ich.dataset.indCh; state.ind.open[k] = !state.ind.open[k]; renderIndTree(); return; }
    const iit = hit('[data-ind-item]'); if (iit) { state.ind.sel = iit.dataset.indItem; state.ind.open[IND_MAP[state.ind.sel].ch] = true; renderIndTree(); renderIndEdit(); return; }
    if (hit('[data-ind-save]')) { saveIndicator(); return; }
    if (hit('[data-ind-reset]')) { renderIndEdit(); toast('已还原为当前保存值'); return; }
    /* 社区切换 */
    const csw = hit('[data-com-switch]'); if (csw) { const i = COM_ORDER.indexOf(state.com); state.com = COM_ORDER[(i + (csw.dataset.comSwitch === 'next' ? 1 : COM_ORDER.length - 1)) % COM_ORDER.length]; renderCommunity(); return; }
    /* 报告 */
    const tp = hit('[data-tpl]'); if (tp) { state.reportTpl = tp.dataset.tpl; state.reportOpen = false; renderReports(); return; }
    const hi = hit('[data-hist]'); if (hi) { $$('#reportHist .hist-item').forEach(x => x.classList.toggle('on', x === hi)); toast('已加载历史版本（演示，仅切换展示状态）'); return; }
    /* 设置 */
    const si = hit('#setMenu .set-item'); if (si) { renderSettings(si.dataset.set); return; }
    if (hit('[data-switch]')) { hit('[data-switch]').classList.toggle('on'); return; }
    if (hit('[data-set-save]')) { toast('设置已保存（演示环境）'); return; }
    /* 问答 */
    const chip = hit('[data-qa-ask]'); if (chip) { askQA(chip.dataset.qaAsk); return; }
    const cite = hit('.cite-ref'); if (cite) { const sid = cite.dataset.src; $$('#qaSources .qa-src').forEach(x => x.classList.remove('flash')); const src = $(`#qaSources .qa-src[data-sid="${sid}"]`); if (src) { src.classList.add('flash'); src.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); setTimeout(() => src.classList.remove('flash'), 1600); } return; }
    /* 驾驶舱按钮 */
    if (hit('#dashExportBtn') || hit('#evExportBtn') || hit('#woExportBtn') || hit('#anaExportBtn') || hit('#comExportBtn')) { toast('已导出演示数据（CSV 演示）'); return; }
    if (hit('#dashReportBtn')) { state.reportTpl = 'quarter'; state.reportOpen = false; navigate('reports'); return; }
    if (hit('#comReportBtn')) { state.reportTpl = 'profile'; state.reportCom = state.com; state.reportOpen = false; navigate('reports'); return; }
    if (hit('#indVersionBtn')) { toast('指标版本：v2026.4（当前）· v2026.3（2026-09）· v2026.2（2026-06）'); return; }
    if (hit('#indPublishBtn')) { const total = CHAPTERS.reduce((a, ch) => a + chapterWeight(ch.key), 0); if (total !== 100) { toast(`权重合计 ${total} 分，须调整为 100 分后才能发布`, { warn: true }); return; } toast('已发布指标新版本 v2026.5（演示）'); return; }
    if (hit('#evReset')) { state.ev.q = ''; state.ev.cid = ''; state.ev.ch = ''; state.ev.status = ''; state.ev.page = 1; $('#evSearch').value = ''; $('#evCom').value = ''; $('#evDim').value = ''; $('#evStatus').value = ''; renderEvalList(); return; }
    if (hit('#btnToggleReport') || hit('#btnToggleReportTop')) { toggleReport(); return; }
    if (hit('#btnRegenReport')) {
      const b = $('#btnRegenReport'); b.disabled = true; b.innerHTML = `${ic('refresh')}生成中…`;
      setTimeout(() => { b.disabled = false; b.innerHTML = `${ic('refresh')}AI 重新生成`; const r = buildReport(state.reportTpl); $('#reportPaper').innerHTML = `<h1>${r.title}</h1><div class="paper-meta">${r.meta}</div>${r.html}`; applyReportOpen(); toast('已根据最新数据重新生成报告（演示）'); }, 900);
      return;
    }
    if (hit('#btnExportPdf')) { toast('已调起打印，可选择「另存为 PDF」'); setTimeout(() => window.print(), 350); return; }
  });
  /* 筛选控件 */
  $('#evSearch').addEventListener('input', e => { state.ev.q = e.target.value; state.ev.page = 1; renderEvalList(); });
  $('#evCom').addEventListener('change', e => { state.ev.cid = e.target.value; state.ev.page = 1; renderEvalList(); });
  $('#evDim').addEventListener('change', e => { state.ev.ch = e.target.value; state.ev.page = 1; renderEvalList(); });
  $('#evStatus').addEventListener('change', e => { state.ev.status = e.target.value; state.ev.page = 1; renderEvalList(); });
  $('#comSelect').addEventListener('change', e => { state.com = e.target.value; renderCommunity(); });
  /* 报告滚动收起时回到顶部 */
  /* 输入同步（设置面板的 range 已在渲染时绑定） */
  /* 大屏 */
  $('#bsBack').addEventListener('click', closeBigScreen);
  $('#bsGraph').addEventListener('click', e => {
    const g = e.target.closest('[data-bs-focus]');
    if (g && g.dataset.bsFocus) bsSetFocus(g.dataset.bsFocus);
    const ind = e.target.closest('[data-bs-ind]');
    if (ind) { const st = ind.style; st.opacity = st.opacity === '1' ? '' : '1'; }
  });
  $('#bsRank').addEventListener('click', e => { const r = e.target.closest('[data-bs-focus]'); if (r) bsSetFocus(r.dataset.bsFocus); });
  $('#bsGraph').addEventListener('mousemove', e => {
    const g = e.target.closest('[data-bs-focus]');
    if (g && g.dataset.bsFocus) bsSetFocus(g.dataset.bsFocus);
  });
  window.addEventListener('resize', () => { if ($('#bigscreen').classList.contains('open')) fitBigScreen(); });
  /* hash */
  window.addEventListener('hashchange', () => { const p = (location.hash || '#/dashboard').replace('#/', ''); if (p !== state.page && p !== 'bigscreen') navigate(p, { noHash: true }); });
}

/* ---------- 启动 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  initLogin();
  /* 初始加载：先按 hash 推断客户端并渲染对应外壳，再弹出登录页选择客户端 */
  const initPage = (location.hash || '').replace('#/', '');
  const initClient = (initPage === 'resident' || initPage === 'worker') ? initPage : 'admin';
  applyClient(initClient);
  const target = (initPage && PAGE_META[initPage] && CLIENT_PAGES[initClient].includes(initPage)) ? initPage : CLIENTS[initClient].home;
  navigate(target, { noHash: true });
  updateBadge();
  openLogin(initClient);
  setInterval(tickCountdowns, 1000);
  /* 数字滚动 */
  $$('[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count), dec = Number(el.dataset.dec || 0);
    const t0 = performance.now(), dur = 700;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
});
