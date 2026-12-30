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
  session: null,
  accounts: null,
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
  close: null,
  qa: { msgs: [], sources: [], cases: [], busy: false },
  act: { form: false, editId: null, cat: '志愿服务', cover: '/media/activities/act-volunteer.jpg' },
  resident: { uid: null, cid: 'hhc', name: '', scene: '', text: '', loc: '', photos: [], uploading: false, rec: null, recBusy: false, rate: {}, rated: false, seq: 0 },
  worker: { role: 0, filter: '全部', cid: '' },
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
  resident: { name: '社区首页', group: '社区端' },
  cadmin: { name: '社区管理', group: '社区端 · 社区管理员' },
  worker: { name: '全区工单', group: '工作人员端' },
};

/* ---------- 三客户端配置（CLIENTS 由 boot.js 从后端 /api/bootstrap 加载） ---------- */
const CLIENT_PAGES = {
  admin: ['dashboard', 'evals', 'workorders', 'indicators', 'community', 'analysis', 'reports', 'qa', 'settings', 'bigscreen'],
  resident: ['resident', 'cadmin'],
  worker: ['worker']
};
function clientOfPage(page) { return (page === 'resident' || page === 'cadmin') ? 'resident' : page === 'worker' ? 'worker' : 'admin'; }
/* 社区端中的社区管理员（按登录账号判定，拥有居民全部功能 + 本社区管理功能） */
function isCadmin() { return state.client === 'resident' && !!(state.session && state.session.user && state.session.user.cadmin); }
function currentUser() {
  const c = CLIENTS[state.client] || CLIENTS.admin;
  /* 登录后以数据库账号身份为准（居民 / 管理员） */
  if (state.session && state.session.user && state.session.client === state.client) {
    const u = state.session.user;
    return { name: u.name, role: u.role, avatar: u.avatar || (u.name || '').slice(0, 1), uid: u.uid, cid: u.cid };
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
    const c = COM_MAP[state.resident.cid] || COM_MAP.hhc;
    sf.innerHTML = `<b><i></i>${esc(c.short)}社区 · ${isCadmin() ? '社区管理员' : '社区端'}</b><span>本社区综评 ${c.comp.toFixed(1)} 分 · 全区第 ${c.rank}<br>${esc(state.resident.name || '居民')} · 已上报 ${myEvals().length} 条 · 数据与后台同步</span>`;
  } else if (state.client === 'worker') {
    const open = orders.filter(o => o.status !== '已办结').length, care = orders.filter(o => o.careNote && o.status !== '已办结').length;
    sf.innerHTML = `<b><i></i>工作人员端 · 全区受理</b><span>${esc(currentUser().name)} · ${esc(currentUser().role)}<br>6 个社区未办结 ${open} 单 · 关爱优先 ${care} 单</span>`;
  } else {
    sf.innerHTML = `<b><i></i>区级总评 · 实时汇总</b><span>6 个社区端 · 综合分随业务实时更新<br>客观 55% · 满意度 20%<br>处置 15% · 活动 10%</span>`;
  }
}
function applyClient(key) {
  const c = CLIENTS[key] || CLIENTS.admin;
  state.client = c.key;
  const app = $('#app'); if (app) { app.dataset.client = c.key; app.dataset.cadmin = isCadmin() ? '1' : ''; }
  const bs = $('#brandSub');
  if (bs) {
    if (c.key === 'resident') { const cm = COM_MAP[state.resident.cid] || COM_MAP.hhc; bs.textContent = `${cm.short}社区 · 社区端`; }
    else if (c.key === 'worker') bs.textContent = '工作人员端 · 全区统一受理';
    else bs.textContent = '区级总评 · 青禾评';
  }
  syncClientUser();
  updateClientFoot();
  /* 侧栏当前高亮跟随当前页面 */
  $$('#sideNav .nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === state.page));
  const side = $('#sidebar'); if (side) side.classList.remove('open');
}

/* ---------- 实时综评刷新：任何影响总分/排名的写操作后调用 ---------- */
function refreshScores() {
  try {
    const board = apiSync('GET', '/api/community-scores');
    applyCommunityScores(board);
    renderLoginPreview();
    return board;
  } catch (e) {
    return null; /* 刷新失败不打断主流程，下次加载页面时仍会拿到最新口径 */
  }
}

/* ---------- 真实 CSV 导出（前端按当前数据库数据生成文件下载） ---------- */
function _csvCell(v) {
  const t = v == null ? '' : String(v);
  return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}
function downloadCsv(filename, header, rows) {
  const csv = '\ufeff' + [header, ...rows].map(r => r.map(_csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 900);
}
function _tsName() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
function exportCsv(kind) {
  const stamp = _tsName();
  if (kind === 'dash') {
    const header = ['排名', '社区', '客观本底', '居民满意度', '处置响应', '活动参与', '综合得分', '等级', '满意度实时样本', '工单数', '已办结', '活动场次', '报名人次', '评价条数'];
    const rows = COMMUNITIES.map(c => {
      const p = (c.live && c.live.parts) || {}, ct = (c.live && c.live.counts) || {};
      return [c.rank, c.name, c.obj.toFixed(1), c.sat.toFixed(1), p.handle ? p.handle.score.toFixed(1) : '', p.act ? p.act.score.toFixed(1) : '', c.comp.toFixed(1), c.grade,
        ct.ratings || 0, ct.orders || 0, ct.ordersDone || 0, ct.activities || 0, ct.signups || 0, ct.evals || 0];
    });
    downloadCsv(`青禾评-区级实时综评-${stamp}.csv`, header, rows);
    toast(`已导出《青禾评-区级实时综评-${stamp}.csv》`);
    return;
  }
  if (kind === 'evals') {
    const header = ['评价编号', '社区', '地点', '指标', '情感极性', '置信度', '风险', '场景', '渠道', '上报时间', '状态', '关联工单', '上报人', '正文'];
    const rows = EVALS.map(e => [e.id, e.cid, e.loc, e.ind, e.pol, e.conf, e.risk, e.scene, e.channel, e.time, e.status, e.order || '', e.reporter || '', e.text]);
    downloadCsv(`青禾评-评价记录-${stamp}.csv`, header, rows);
    toast(`已导出《青禾评-评价记录-${stamp}.csv》（${rows.length} 条）`);
    return;
  }
  if (kind === 'orders') {
    const header = ['工单编号', '社区', '地点', '指标', '紧急程度', '状态', '责任人', '处置单位', '责任网格', '创建时间', '办结时间', '复评确认时间', '整改前得分', '整改后得分', '来源评价', '处置回复'];
    const rows = ORDERS.map(o => [o.id, o.cid, o.loc, o.ind, o.urgent, o.status, o.owner, o.unit, o.grid, o.created, o.closed || '', o.reviewed || '', o.scoreBefore, o.scoreAfter, o.source || '', o.reply || '']);
    downloadCsv(`青禾评-工单记录-${stamp}.csv`, header, rows);
    toast(`已导出《青禾评-工单记录-${stamp}.csv》（${rows.length} 条）`);
    return;
  }
  if (kind === 'analysis') {
    const header = ['指标编码', '指标名称', '章节', '权重', '区均', ...COMMUNITIES.map(c => c.short + '社区')];
    const rows = INDICATORS.map(it => [it.code, it.name, (CH_MAP[it.ch] && CH_MAP[it.ch].name) || it.ch, it.weight, indMean(it.code).toFixed(1), ...COMMUNITIES.map(c => c.ind[it.code])]);
    downloadCsv(`青禾评-指标对比数据-${stamp}.csv`, header, rows);
    toast(`已导出《青禾评-指标对比数据-${stamp}.csv》`);
    return;
  }
  if (kind === 'community') {
    const c = COM_MAP[state.com] || COMMUNITIES[0];
    const header = ['指标编码', '指标名称', '章节', '权重', '本社区得分', '区均', '偏差'];
    const rows = INDICATORS.map(it => {
      const v = c.ind[it.code], m = +indMean(it.code).toFixed(1);
      return [it.code, it.name, (CH_MAP[it.ch] && CH_MAP[it.ch].name) || it.ch, it.weight, v, m.toFixed(1), (v - m).toFixed(1)];
    });
    downloadCsv(`青禾评-${c.name}-指标明细-${stamp}.csv`, header, rows);
    toast(`已导出《青禾评-${c.name}-指标明细-${stamp}.csv》`);
    return;
  }
  if (kind === 'quality') {
    let accounts = 0;
    try { const a = apiSync('GET', '/api/auth/accounts'); accounts = (a && a.total) || 0; } catch (e) { accounts = 0; }
    const objs = COMMUNITIES.reduce((a, c) => a + Object.keys(c.ind || {}).length, 0);
    const signups = ACTIVITIES.reduce((a, x) => a + (+(x.signupCount || 0)), 0);
    const header = ['数据项', 'MySQL 表', '当前记录数', '状态', '说明'];
    const rows = [
      ['社区档案', 'qh_community', COMMUNITIES.length, '预置（可读）', '户数、建成年份待社区核实'],
      ['客观指标定义', 'qh_indicator', INDICATORS.length, '实时（可配置）', '权重修改后客观本底实时重算'],
      ['客观指标得分', 'qh_community_indicator', objs, '2026Q4 快照', '正式使用前须补 84 行原始值并核验'],
      ['评价记录', 'qh_evaluation', EVALS.length, '实时', '居民上报 / 人工修正 / 转工单均落库'],
      ['工单记录', 'qh_work_order', ORDERS.length, '实时', '接单 / 办结 / 确认 / 复评提醒均落库'],
      ['社区活动', 'qh_activity', ACTIVITIES.length, '实时', '仅社区工作者可发布、编辑、上下架'],
      ['活动报名', 'qh_activity_signup', signups, '实时', '居民本人报名 / 取消'],
      ['满意度评分', 'qh_satisfaction_rating', RATINGS.length, '实时', '同人同社区覆盖更新'],
      ['复评提醒', 'qh_review_reminder', REMINDERS.length, '实时', '提醒复评写入、居民确认后置已确认'],
      ['账号', 'qh_account', accounts, '实时', '内置 5 个 + 居民自助注册'],
      ['知识库', 'qh_kb_article', KB.length, '预置', '口径类两题答案由后端按实时数据拼接'],
      ['操作审计', 'qh_audit_log', '见日志审计页', '实时', '登录 / 注册 / 业务写操作 / 设置保存逐条记录'],
    ];
    downloadCsv(`青禾评-数据质量清单-${stamp}.csv`, header, rows);
    toast(`已导出《青禾评-数据质量清单-${stamp}.csv》`);
    return;
  }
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
  if (page === 'qa') { if (!state.qa.inited) { state.qa.inited = true; initQA(); } else if (!state.qa.msgs.length) initQA(); }
  if (page === 'settings') renderSettings(state.setTab);
  if (page === 'resident') renderResident();
  if (page === 'worker') renderWorker();
  if (page === 'cadmin') renderCadmin();
  aiSync();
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
  /* KPI 迷你曲线：取 bootstrap.trend 的近 6 月序列（最后一个点为当前实时区均），不再使用写死数字 */
  const m6 = (TREND && TREND.m6) || {};
  const sparkSeries = [m6.comp, m6.obj, m6.sat];
  $$('.kpi-spark').forEach((svg, idx) => {
    const arr = sparkSeries[idx];
    if (!arr || !arr.length) { svg.style.display = 'none'; return; }
    svg.dataset.spark = arr.join(',');
    if (svg.dataset.done) return;
    sparkline(svg, arr.map(Number), svg.dataset.color || '#0E9E8C');
    svg.dataset.done = '1';
  });
  syncDashKpis();
}

/* 驾驶舱顶部 KPI 跟随实时综评刷新 */
function syncDashKpis() {
  const set = (id, val, dec = 1) => { const el = $('#' + id); if (!el) return; el.dataset.count = val; el.textContent = Number(val).toFixed(dec); };
  set('kpiComp', AVG.comp); set('kpiObj', AVG.obj); set('kpiSat', AVG.sat); set('kpiTodo', pendingCount(), 0);
  const f = $('#kpiCompFoot'); if (f) f.textContent = '实时口径 · 客观 55% + 满意度 20% + 处置 15% + 活动 10%';
  const o = $('#kpiObjFoot'); if (o) o.textContent = `16 项指标加权 · ${COMMUNITIES[0].short} ${COMMUNITIES[0].obj.toFixed(1)} 领先`;
  const s = $('#kpiSatFoot'); if (s) s.textContent = `${RATINGS.length ? `季度调查 + 本期新评价 ${RATINGS.length} 份` : '季度入户调查口径 · 本期暂无新评价'} · 较客观${AVG.sat >= AVG.obj ? '高' : '低'} ${Math.abs(AVG.sat - AVG.obj).toFixed(1)} 分`;
  const t = $('#kpiTodoFoot'); if (t) t.textContent = `待响应 ${orders.filter(o => o.status === '待响应').length} 单 · 其中紧急 ${orders.filter(o => o.status === '待响应' && o.urgent === '紧急').length} 单`;
}

function renderInsight() {
  const lowest = INDICATORS.map(i => ({ name: i.name, code: i.code, mean: indMean(i.code) })).sort((a, b) => a.mean - b.mean)[0];
  const top = COMMUNITIES[0], last = COMMUNITIES[COMMUNITIES.length - 1];
  const satRank = [...COMMUNITIES].sort((a, b) => b.sat - a.sat);
  const topSatRank = satRank.findIndex(c => c.id === top.id) + 1;
  const c1 = COMMUNITIES.map(c => ({ c, v: c.ind.C1 })).sort((a, b) => a.v - b.v)[0];
  $('#dashInsight').innerHTML = `<span class="ib-ic">${ic('info', 'ic-16')}</span>
    <div><b>本期提示</b>&nbsp;·&nbsp;「${lowest.name}」区均 ${lowest.mean.toFixed(1)} 分，为 16 项中最低；${top.short}综合第 1（${top.comp.toFixed(1)}），但满意度 ${top.sat.toFixed(1)} 排第 ${topSatRank}；${last.short}综合 ${last.comp.toFixed(1)} 分居末位；基本公共服务最低的是${c1.c.short}（${c1.v} 分）。</div>
    <button class="btn-text" data-com-go="${last.id}">查看社区画像${ic('arrow-right', 'ic-14')}</button>`;
}

const TREND_CFG = {
  m6: { yMin: 75, yMax: 82, ticks: [76, 78, 80, 82] },
  w12: { yMin: 75, yMax: 82, ticks: [76, 78, 80, 82] },
};
function renderTrend(range) {
  const d = TREND[range];
  const all = [...d.comp, ...d.obj, ...d.sat].map(Number);
  const lo = Math.floor(Math.min(...all) / 2) * 2, hi = Math.ceil(Math.max(...all) / 2) * 2 + (Math.max(...all) % 2 === 0 ? 2 : 0);
  const ticks = []; for (let v = lo + 2; v <= hi; v += 2) ticks.push(v);
  const cfg = { yMin: lo, yMax: hi, ticks: ticks.length > 5 ? ticks.filter((_, i) => i % 2 === ticks.length % 2) : ticks };
  $('#dashTrendBig').innerHTML = `${d.comp[d.comp.length - 1].toFixed(1)}<small>分</small>`;
  const tv = d.comp, tLast = tv[tv.length - 1], tPrev = tv.length > 1 ? tv[tv.length - 2] : tLast;
  const td = tLast - tPrev;
  const tde = $('#dashTrendDelta');
  if (tde) tde.innerHTML = `<span class="delta ${td >= 0 ? 'up' : 'bad'}">${ic(td >= 0 ? 'arrow-up' : 'arrow-down')}${Math.abs(td).toFixed(1)}</span>较${range === 'm6' ? '上月' : '上周'} ${tPrev.toFixed(1)}`;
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
  html += `</div><div class="rank-divider"><span>本期诉求</span><span>上报 / 在办 / 办结</span></div><div class="rank-req">`;
  COMMUNITIES.forEach(c => {
    const ev = evals.filter(e => e.cid === c.id).length;
    const os = orders.filter(o => o.cid === c.id);
    const open = os.filter(o => o.status !== '已办结').length, done = os.length - open;
    html += `<div class="rank-req-row"><span>${c.short}</span><b>${ev}</b><b class="${open ? 'warn' : ''}">${open}</b><b>${done}</b></div>`;
  });
  html += `</div><div class="db-legend" style="margin-top:auto;padding-top:11px"><span><i style="background:#0E9E8C"></i>优秀 ≥85</span><span><i style="background:#3B82F6"></i>良好 75—85</span><span><i style="background:#EFA13B"></i>合格 60—75</span></div>`;
  $('#dashRank').innerHTML = html;
}

function renderDashEvals() {
  const tab = state.dashTab;
  let list = evals.slice();
  if (tab === 'neg') list = list.filter(e => e.pol < 0);
  if (tab === 'review') list = list.filter(e => e.status === '待复核');
  const foot = document.querySelector('#dashEvals + .card-foot span'); if (foot) foot.textContent = `仅展示最新 6 条 · 共 ${evals.length} 条评价记录`;
  list = list.slice(0, 6);
  if (!list.length) { $('#dashEvals').innerHTML = `<div class="empty">${ic('doc')}暂无符合条件的评价</div>`; return; }
  $('#dashEvals').innerHTML = list.map(e => {
    const c = COM_MAP[e.cid], it = IND_MAP[e.ind];
    const canConvert = e.status === '待立案';
    return `<div class="eval-row" data-eval-open="${e.id}">
      ${rsThumbOf(e)}
      <div style="min-width:0">
        <div class="eval-title">${esc(e.loc)}</div>
        <div class="eval-tags">${polTag(e.pol)}<span class="tag tag-gray">${it.code} ${it.name}</span>${statusTag(e.status)}${moodChips(e.mood)}</div>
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
        ${rsThumbOf(e)}
        <div style="min-width:0">
          <div class="eval-title">${esc(e.loc)}</div>
          <div class="eval-tags">${polTag(e.pol)}<span class="tag tag-gray">${it.code} ${it.name}</span>${statusTag(e.status)}${moodChips(e.mood)}</div>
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
    box.innerHTML = `<div class="detail-empty"><div class="de-ic">${ic('msg', 'ic-24')}</div><b>选择一条评价查看详情</b><p>左侧列表展示多模态证据缩略图，点击后在这里查看原始内容、识别结果与处置建议。</p></div>`;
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
      <div class="hint" style="font-size:11.5px;color:var(--t3)">人工修正后，该评价的指标映射与情感极性将按修正值写入数据库（qh_evaluation），并记入操作审计日志。</div>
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
      <div class="evi">${(e.photos && e.photos.length)
        ? `<img class="evi-img" src="${esc(e.photos[0])}" alt="居民现场照片" data-photo-view="${esc(e.photos[0])}">`
        : sceneArt(e.art, false)}
        <span class="evi-tag">${ic('camera')}居民上传 · ${(e.photos && e.photos.length) ? e.photos.length + ' 张' : '未附照片'}</span><span class="evi-cap">${(e.photos && e.photos.length) ? '现场实拍 · 点击查看大图' : '文字/语音上报 · 按问题类型配图'}</span>
      </div>
      ${(e.photos && e.photos.length > 1) ? `<div class="evi-thumbs">${e.photos.slice(1).map(u => `<img src="${esc(u)}" alt="现场照片" data-photo-view="${esc(u)}">`).join('')}</div>` : ''}
      <div class="quote"><p>${esc(e.text)}</p><div class="quote-meta"><span>${e.time}</span><i class="dot"></i><span>${c.name}</span><i class="dot"></i><span>${e.reporter ? esc(e.reporter) + '（社区端注册用户）' : '匿名居民'}</span></div></div>
      <div class="sec-label"><span>识别结果</span><span class="badge-ai">${esc(e.aiEngine || '历史录入')}</span></div>
      <div class="struct">
        <div class="s-row"><span class="k">问题类型</span><span class="v">${e.scene}</span></div>${e.ai ? `<div class="s-row"><span class="k">判读</span><span class="v" style="font-weight:400">${esc(e.ai)}</span></div>` : ''}
        <div class="s-row"><span class="k">指标映射</span><span class="v">${it.code} ${it.name} ${chTag(it.ch)}</span></div>
        <div class="s-row"><span class="k">映射置信度</span><span class="v"><span class="conf-bar"><i style="width:${Math.round(e.conf * 100)}%"></i></span><span class="num">${e.conf.toFixed(2)}</span></span></div>
        <div class="s-row"><span class="k">风险等级</span><span class="v">${riskTag(e.risk)}${e.risk === '高' ? '<span class="muted" style="font-weight:400;font-size:11.5px">2 小时内响应</span>' : ''}</span></div>
        <div class="s-row"><span class="k">情感极性</span><span class="v">${polTag(e.pol)}</span></div>
      </div>
      ${moodBlock(e.mood)}
      <div class="ai-suggest mt-12">${ic('tool', 'ic-16')}<div><b>处置建议：</b>${esc(e.suggest)}</div></div>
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
  /* 人工修正写入后端，AI 说明由服务端按指标名称重新生成 */
  apiSend('PUT', '/api/evals/' + encodeURIComponent(e.id), { ind, pol }).then(saved => {
    Object.assign(e, saved);
    state.ev.edit = false;
    renderEvalList(); renderEvalDetail();
    toast('已保存人工修正');
  }).catch(err => toast('保存失败：' + err.message, { warn: true }));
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
  /* 后端生成工单（编号、责任人、时限、指标回写值均由服务端计算） */
  apiSend('POST', '/api/evals/' + encodeURIComponent(e.id) + '/convert', {}).then(res => {
    Object.assign(e, res.eval);
    if (!orders.some(x => x.id === res.order.id)) { orders.unshift(res.order); }
    ORDER_MAP[res.order.id] = res.order;
    refreshScores();
    updateBadge();
    if (state.page === 'dashboard') { renderDashEvals(); }
    if (state.page === 'evals') { renderEvalList(); renderEvalDetail(); }
    if (document.querySelector('#page-workorders .kanban') && $('#woKanbanView').style.display !== 'none') renderKanban();
    toast(`已生成工单 ${res.order.id}，自动分派给 ${res.order.owner}`, { action: { label: '查看工单', onClick: () => { if (state.page !== 'workorders') navigate('workorders'); openWorkOrder(res.order.id); } } });
  }).catch(err => toast('转工单失败：' + err.message, { warn: true }));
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
    <div class="kb-top"><span class="kb-code">${o.id}</span>${o.urgent === '紧急' && o.status !== '已办结' ? '<span class="tag tag-coral">紧急</span>' : ''}</div>
    <h4>${esc(o.loc)}</h4>
    <div class="kb-loc">${ic('pin')}${c.short}社区 · ${o.grid}</div>
    <div class="kb-tags">${statusTag(o.status)}<span class="tag tag-gray">${it.code} ${it.name}</span><span class="tag tag-gray">${o.source.startsWith('EV') ? '居民随手拍' : o.source}</span>${o.careNote ? `<span class="tag mood-care" title="${esc(o.careNote)}">${ic('users')}关爱优先</span>` : ''}</div>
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
  steps.push({ t: o.created, title: '评价上报 / 工单生成', desc: `来源：${o.source.startsWith('EV') ? '居民评价 ' + o.source : o.source}；识别为「${o.aiScene}」，置信度 ${o.aiConf.toFixed(2)}。`, who: '系统自动', st: 'done' });
  steps.push({ t: o.created, title: '自动分派责任单位', desc: `按社区与指标规则分派至 ${o.unit}（${o.owner}）。`, who: '青禾评分派引擎', st: 'done' });
  if (o.accepted) {
    steps.push({ t: o.accepted, title: '责任单位接单', desc: `${o.owner} 已接单，进入现场处置。`, who: o.owner, st: 'done' });
  } else {
    steps.push({ t: '—', title: '等待责任单位接单', desc: '工单已推送，超时将自动升级提醒。', who: o.unit, st: o.status === '待响应' ? 'current' : 'done' });
  }
  if (o.closed) {
    steps.push({ t: o.closed, title: '现场处置完成', desc: o.reply || '已完成处置并上传整改后照片。', who: o.owner, st: 'done' });
    steps.push({ t: o.closed, title: '办结并回复居民', desc: '整改后照片已提交比对，等待居民复评确认。', who: '系统自动', st: 'done' });
    steps.push({ t: o.reviewed || '—', title: o.reviewed ? '居民复评通过' : `等待居民复评（剩 ${o.confirmDays} 天）`, desc: o.reviewed ? '居民确认整改到位，指标分已回写。' : '居民可在 7 天内确认或退回；到期未操作自动办结。', who: o.reviewed ? '居民' : '匿名居民', st: o.reviewed ? 'done' : (o.status === '待复评' ? 'current' : 'pending') });
  } else if (o.status === '办理中') {
    steps.push({ t: '—', title: '现场处置中', desc: o.reply || '责任单位正在现场处置，尚未提交整改后照片。', who: o.owner, st: 'current' });
    steps.push({ t: '—', title: '办结回复与居民复评', desc: '需上传整改后照片，办结后由居民复评确认。', who: '—', st: 'pending' });
  } else {
    steps.push({ t: '—', title: '现场处置', desc: '接单后需在时限内完成处置并回传照片。', who: '—', st: 'pending' });
    steps.push({ t: '—', title: '办结回复与居民复评', desc: '上传整改照片办结后进入 7 天居民复评期。', who: '—', st: 'pending' });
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
  else if (o.status === '待复评') acts = `<button class="btn btn-primary" data-wo-act="confirm">${ic('check')}电话回访确认</button><button class="btn btn-outline" data-wo-act="urge" disabled>${ic('clock')}等待复评（剩 ${o.confirmDays} 天）</button>`;
  else acts = `<button class="btn btn-primary" disabled>${ic('check')}已办结</button><button class="btn btn-outline" data-wo-back>${ic('chevron-left')}返回看板</button>`;
  const afterImgs = o.afterPhotos || [];
  const after = done
    ? (afterImgs.length
        ? `<div class="art"><img class="cmp-img" src="${esc(afterImgs[0])}" alt="整改后现场照片" data-photo-view="${esc(afterImgs[0])}">${afterImgs.length > 1 ? `<span class="cmp-count">${ic('camera')}共 ${afterImgs.length} 张</span>` : ''}</div>`
        : `<div class="art">${sceneArt(o.art, true)}</div>`)
    : `<div class="empty" style="padding:26px 12px">${ic('camera')}整改后照片待责任单位上传</div>`;
  const rem = liveRemaining(o);
  $('#woDetailView').innerHTML = `
    <div class="wo-head">
      <button class="back" data-wo-back title="返回看板">${ic('chevron-left')}</button>
      <div style="min-width:0"><div class="code">工单编号 ${o.id} · 来源 ${o.source.startsWith('EV') ? o.source : o.source}</div><h2>${esc(o.loc)}</h2></div>
      <div class="flex gap-8 wrap" style="margin-left:auto">${statusTag(o.status)}${o.urgent === '紧急' ? '<span class="tag tag-coral">紧急</span>' : ''}${o.careNote ? `<span class="tag mood-care">${ic('users')}关爱优先</span>` : ''}</div>
    </div>
    ${o.careNote ? `<div class="mood-banner">${ic('users', 'ic-16')}<div><b>${esc(o.careNote)}</b><span>依据《成都市“十四五”城乡社区发展治理规划》34 条“一老一小”和特殊群体服务、（二十）社会心理危机干预；建议处置时同步开展探视或心理疏导，并纳入特殊群体巡访台账。</span></div></div>` : ''}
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
          <div class="sec-label">识别结论</div>
          <div class="ai-suggest">${ic('tool', 'ic-16')}<div><b>${o.aiScene}</b> · 置信度 ${o.aiConf.toFixed(2)}<br>建议：${esc(o.aiSuggest)}</div></div>
          ${o.reply ? `<div class="sec-label">处置回复</div><div class="ai-suggest" style="background:#F4FAF9;border-color:var(--line)">${ic('edit', 'ic-16')}<div>${esc(o.reply)}</div></div>` : ''}
          <div class="sec-label" style="margin-top:18px">处置时间轴</div>
          <div class="tl">${tl}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><div><div class="card-title">处置前后对比</div><div class="card-sub">办结照片与居民原图比对</div></div></div>
        <div class="card-b">
          <div class="cmp-grid">
            <div class="cmp-box"><div class="lb">处置前 · 居民上传</div><div class="art">${(o.photos && o.photos.length) ? `<img class="cmp-img" src="${esc(o.photos[0])}" alt="居民上传的现场照片" data-photo-view="${esc(o.photos[0])}">` : sceneArt(o.art, false)}</div></div>
            <div class="cmp-box"><div class="lb">处置后 · 现场回传</div>${after}</div>
          </div>
          <div class="cmp-concl">${!done ? `${ic('info', 'ic-14')} <b>待比对：</b>责任单位上传整改后照片办结时，系统用视觉模型与居民原图比对。`
            : o.afterCheck ? `${ic(o.afterCheckPassed === false ? 'alert' : o.afterCheckPassed ? 'check' : 'info', 'ic-14')} <b>照片比对${o.afterCheckPassed === true ? '通过' : o.afterCheckPassed === false ? '未通过' : '需人工复核'}（${esc(o.afterCheckEngine || '')}）：</b>${esc(o.afterCheck)}${o.afterCheckPassed === false ? '' : ` 居民复评通过后，「${it.name}」由 <b>${o.scoreBefore}</b> 分回写至 <b>${o.scoreAfter}</b> 分。`}`
            : `${ic('info', 'ic-14')} <b>历史工单：</b>办结时未做照片比对，以居民复评结果为准；「${it.name}」由 <b>${o.scoreBefore}</b> 分回写至 <b>${o.scoreAfter}</b> 分。`}</div>
          ${done ? `<div class="score-chip">${ic('check')}指标回写 <span class="num">${o.scoreBefore} → ${o.scoreAfter}</span><span style="font-weight:400;color:var(--t2)">${it.code} ${it.name}</span></div>` : ''}
          <div class="wo-actions">${acts}</div>
        </div>
      </div>
    </div>`;
}
function refreshReminders() {
  return apiSend('GET', '/api/reminders').then(list => {
    REMINDERS.length = 0;
    (list || []).forEach(r => REMINDERS.push(r));
    return REMINDERS;
  }).catch(() => REMINDERS);
}

function woAction(act, payload) {
  const o = orders.find(x => x.id === state.wo); if (!o) return;
  if (act === 'urge') {
    const isReview = o.status === '待复评';
    if (isReview) {
      /* 待复评「提醒复评」：后端落库为社区端可见的复评提醒，居民登录后即可看到并确认办结 */
      const role = state.client === 'worker' ? wRole() : null;
      apiSend('POST', '/api/orders/' + encodeURIComponent(o.id) + '/action', {
        action: 'urge', by: role ? role.name : '', role: role ? role.role : ''
      }).then(() => refreshReminders().then(() => {
        if ($('#page-resident.active')) renderResident();
        const pend = REMINDERS.some(r => r.orderId === o.id && r.status === '待确认');
        toast(pend
          ? `已向社区端发送复评提醒：${o.cid === 'hhc' ? '荷花池社区居民（李慧）' : '提交评价的居民'}登录后即可看到 ${o.id} 的复评待办（复评期剩 ${o.confirmDays} 天）`
          : `复评提醒已保存（复评期剩 ${o.confirmDays} 天）`);
      })).catch(err => toast('提醒发送失败：' + err.message, { warn: true }));
      return;
    }
    apiSend('POST', '/api/orders/' + encodeURIComponent(o.id) + '/action', { action: 'urge' }).catch(() => { });
    toast(`已向 ${o.owner} 发送催办提醒`);
    return;
  }
  if (act === 'accept') {
    o.status = '办理中'; o.accepted = nowStr();
    toast('已接单，工单进入办理中');
  } else if (act === 'close') {
    const photos = (payload && payload.photos) || [];
    if (!photos.length) { openCloseFlow(o.id); return; }
    const reply = ((payload && payload.reply) || '').trim();
    o.status = '待复评'; o.closed = nowStr(); o.confirmDays = 7; o.totalDays = 7; o.remaining = 0;
    o.afterPhotos = photos;
    if (reply) o.reply = reply;
    else if (!o.reply) o.reply = '已完成现场处置，整改后照片已上传，问题点位已清理到位。';
    toast(`已上传 ${photos.length} 张整改后照片，正在与居民原图比对…`);
  } else if (act === 'confirm') {
    o.status = '已办结'; o.reviewed = nowStr(); o.confirmDays = 0;
    toast('居民已确认，工单办结、指标分已回写');
  }
  updateBadge();
  renderWorkOrderDetail(o);
  renderKanban();
  /* 状态变更同步后端工单中心，返回后以后端记录为准 */
  const body = { action: act };
  if (act === 'close') { body.photos = o.afterPhotos || []; body.reply = o.reply || ''; }
  return apiSend('POST', '/api/orders/' + encodeURIComponent(o.id) + '/action', body).then(saved => {
    Object.assign(o, saved);
    if (act === 'close' && saved && saved.afterCheck) toast(`照片比对${saved.afterCheckPassed === true ? '通过' : saved.afterCheckPassed === false ? '未通过' : '需人工复核'}：${saved.afterCheck}`, { warn: saved.afterCheckPassed === false });
    refreshScores();
    updateBadge();
    renderWorkOrderDetail(o);
    renderKanban();
    if (state.client === 'worker' && state.page === 'worker') renderWorker();
    return saved;
  }).catch(err => { toast('工单状态同步失败：' + err.message, { warn: true }); return null; });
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
        return `<div class="tree-item ${state.ind.sel === it.code ? 'sel' : ''}" data-ind-item="${it.code}"><code>${it.code}</code><span class="nm">${it.name}</span><span class="w">${it.weight} 分</span><span class="score-dot" style="color:${mean < 79 ? 'var(--coral-d)' : 'var(--teal-d)'}" title="区均">${mean.toFixed(1)}</span></div>`;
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
  <div class="ind-actions"><button class="btn btn-primary" data-ind-save>${ic('check')}保存修改</button><button class="btn btn-outline" data-ind-reset>${ic('refresh')}重置</button><button class="btn btn-outline" data-refs-open>${ic('file')}查看依据文件</button></div>
  <div class="ind-refs" id="indRefs"><div class="ind-refs-h">政策依据</div><p class="ind-refs-empty">正在加载依据原文…</p></div>`;
  syncWeightField();
  renderIndRefs(it.code);
}

/* ---------- 指标依据文件：原文收录在 static/docs/，对照关系在 docs/refs.json ---------- */
let REFS = null;
function loadRefs() {
  if (REFS) return Promise.resolve(REFS);
  return fetch('docs/refs.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => (REFS = j));
}
function refDoc(id) { return (REFS && REFS.docs.find(d => d.id === id)) || null; }
function refCiteHtml(c) {
  const d = refDoc(c.doc); if (!d) return '';
  return `<div class="ref-cite"><div class="ref-cite-h"><span class="ref-no">${d.no}</span><b>《${esc(d.title)}》</b><span class="tag tag-gray">${esc(c.loc)}</span><a class="ref-open" href="${d.file}" target="_blank" rel="noopener">打开原文</a></div><p>${esc(c.text).replace(/\n/g, '<br>')}</p></div>`;
}
function renderIndRefs(code) {
  const box = $('#indRefs'); if (!box) return;
  loadRefs().then(() => {
    if (!$('#indRefs') || state.ind.sel && state.ind.sel !== code && indList.some(i => i.code === state.ind.sel)) return;
    const cites = (REFS.cites && REFS.cites[code]) || [];
    $('#indRefs').innerHTML = `<div class="ind-refs-h">政策依据 · ${cites.length} 处原文<span>点“打开原文”查看完整文件</span></div>` +
      (cites.length ? cites.map(refCiteHtml).join('') : '<p class="ind-refs-empty">该指标暂无收录的依据原文。</p>');
  }).catch(err => { const b = $('#indRefs'); if (b) b.innerHTML = `<p class="ind-refs-empty">依据文件加载失败：${esc(err.message)}</p>`; });
}
function openRefsModal() {
  loadRefs().then(() => {
    const docs = REFS.docs.map(d => `<tr><td><span class="pm-no">${d.no}</span><b style="font-family:var(--font);font-size:13px">《${esc(d.title)}》</b><div class="ref-sub">${esc(d.issuer)} · ${esc(d.date)} · ${esc(d.type)}</div><div class="ref-sub">用于：${esc(d.role)}</div></td><td style="white-space:nowrap;text-align:right"><a class="btn btn-outline btn-sm" href="${d.file}" target="_blank" rel="noopener">打开 PDF</a>${d.url ? `<div><a class="ref-src" href="${d.url}" target="_blank" rel="noopener">官方来源</a></div>` : ''}</td></tr>`).join('');
    const rows = indList.map(it => {
      const cs = (REFS.cites[it.code] || []);
      return `<tr><td><code>${it.code}</code> ${esc(it.name)}</td><td>${cs.map(c => { const d = refDoc(c.doc); return d ? `${d.no} ${esc(c.loc)}` : ''; }).join('；')}</td></tr>`;
    }).join('') + `<tr><td><code>S1–S6</code> 满意度六微指数</td><td>${(REFS.cites.SAT || []).map(c => { const d = refDoc(c.doc); return d ? `${d.no} ${esc(c.loc)}` : ''; }).join('；')}</td></tr>`;
    openPubModal(`<div class="pm-head"><span class="pm-eyebrow">${ic('file')}指标体系 ${esc(REFS.version)} · 依据文件</span><h3>评价指标引用的政策文件</h3><p>全部指标均来自成都市现行公开文件，原文 PDF 已随系统打包，可离线查看。各社区得分为本系统 2026Q4 评价结果，非官方测评结论。</p></div>
      <table class="pm-table" style="margin-top:14px"><thead><tr><th>文件</th><th class="num">查看</th></tr></thead><tbody>${docs}</tbody></table>
      <div class="ref-sec">指标 × 依据条款对照</div>
      <table class="pm-table"><thead><tr><th style="width:42%">指标</th><th>依据（文件编号 + 条款）</th></tr></thead><tbody>${rows}</tbody></table>`);
  }).catch(err => toast('依据文件加载失败：' + err.message, { warn: true }));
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
  <div class="ws-total"><span>权重合计 · 发展 ${+cw('A').toFixed(1)} + 治理 ${+cw('B').toFixed(1)} + 服务 ${+cw('C').toFixed(1)} = <b>${+total.toFixed(1)} 分</b>${total !== 100 ? '（应为 100 分，请调整）' : '（校验通过）'}${preview ? ' · 预览中，保存后生效' : ''}</span><span>当前版本 ${META.version} · 16 项指标</span></div>`;
  $('#indWeight').innerHTML = html;
}
function saveIndicator() {
  const it = indList.find(i => i.code === state.ind.sel); if (!it) return;
  const w = Number($('#indWeightInput').value);
  if (!isFinite(w) || w < 0 || w > 20) { toast('权重须在 0—20 分之间', { warn: true }); return; }
  const payload = {
    name: $('#indName').value.trim() || it.name,
    clause: $('#indClause').value.trim() || it.clause,
    src: $('#indSrc').value.trim() || it.src,
    obs: $('#indObs').value.trim() || it.obs,
    weight: w
  };
  /* 保存到后端指标表 qh_indicator */
  apiSend('PUT', '/api/indicators/' + encodeURIComponent(it.code), payload).then(saved => {
    Object.assign(it, saved);
    renderIndPage();
    const total = CHAPTERS.reduce((a, ch) => a + chapterWeight(ch.key), 0);
    toast(total === 100 ? '指标配置已保存，权重校验通过' : `已保存，但权重合计为 ${total} 分，请调整为 100 分`, { warn: total !== 100 });
  }).catch(err => toast('保存失败：' + err.message, { warn: true }));
}

/* ==========================================================================
   社区画像
   ========================================================================== */
/* ADVICE_MAP 由 boot.js 从后端配置加载 */
function initComSelect() {
  const sel = $('#comSelect'); if (!sel) return;
  sel.innerHTML = COMMUNITIES.map(c => `<option value="${c.id}">第 ${c.rank} 名 · ${c.name} · ${c.comp.toFixed(1)} 分</option>`).join('');
  sel.value = state.com;
}
function renderCommunity() {
  initComSelect();
  const c = COM_MAP[state.com] || COMMUNITIES[0];
  const lvp = (c.live && c.live.parts) || null;
  const handleScore = lvp ? lvp.handle.score : 85, actScore = lvp ? lvp.act.score : 60;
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
          <div class="ch-meta"><span>${c.street}</span><i class="dot"></i><span>${c.form}</span><i class="dot"></i><span>约 ${fmtInt(c.households)} 户</span><i class="dot"></i><span>建成年份 ${c.year}</span></div>
          <div class="ch-score">
            <div class="big">${c.comp.toFixed(1)}<small>综合得分</small></div>
            <div class="side"><span class="delta ${DELTA[c.id] >= 0 ? 'up' : 'bad'}">${ic(DELTA[c.id] >= 0 ? 'arrow-up' : 'arrow-down')}${Math.abs(DELTA[c.id]).toFixed(1)}</span><span style="font-size:11.5px;color:var(--t3)">较上季度</span></div>
          </div>
          <div class="ch-stats">
            <div class="ch-stat"><span>客观本底</span><b>${c.obj.toFixed(1)}<em>分</em></b></div>
            <div class="ch-stat"><span>满意度</span><b>${c.sat.toFixed(1)}<em>分</em></b></div>
            <div class="ch-stat"><span>处置响应</span><b>${handleScore.toFixed(1)}<em>分</em></b></div>
            <div class="ch-stat"><span>活动参与</span><b>${actScore.toFixed(1)}<em>分</em></b></div>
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
          <div class="card-h"><div><div class="card-title">十六项客观指标</div><div class="card-sub">按得分升序 · 橙色竖线为区均 · 加权合计 ${c.obj.toFixed(1)} 分</div></div><div class="card-tools"><button class="btn btn-sm btn-outline" data-com-switch="prev">${ic('chevron-left')}</button><button class="btn btn-sm btn-outline" data-com-switch="next">${ic('chevron-right')}</button></div></div>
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
            <div class="advice mt-12">${ic('target', 'ic-16')}<div><b>整改建议：</b>${ADVICE_MAP[weak[0].code]} 同时关注满意度最低的「${lowSat.name}」（${lowSat.v} 分，区均 ${lowSat.avg}）。</div></div>
            <div class="advice">${ic('star', 'ic-16')}<div><b>可保持优势：</b>${strong.map(s => `${s.name}（${s.score}，高于区均 ${s.gap}）`).join('、')}。</div></div>
          </div>
        </div>
        <div class="card">
          <div class="card-h"><div><div class="card-title">社区档案与公开事实</div><div class="card-sub">历史公开报道摘录 · 仅支撑画像，不折算为本季度得分</div></div></div>
          <div class="card-b">
            ${facts}
            <div class="notice mt-12">${ic('info', 'ic-16')}<div>${c.pub && c.pub.indexOf('未找到') < 0 ? `公开户数口径：${c.pub}。` : '户数与建成年份为社区填报口径，暂未找到可对照的公开数据。'}</div></div>
          </div>
        </div>
      </div>
    </div>
    <div class="card mt-20 mood-card" id="comMood"></div>
    <div class="card mt-20" id="comRectify"><div class="card-b"><div class="empty">正在加载整改任务…</div></div></div>`;
  renderComMood(c.id);
  renderDistrictRectify(c.id);
}

/* ==========================================================================
   情绪与关爱识别（后端 EmotionAnalyzer：大模型优先，失败回退关键词规则）
   ========================================================================== */
const MOOD_COLOR = { '满意': '#17A673', '平和': '#5B9BF8', '不满': '#EFA13B', '焦虑': '#F08A3C', '愤怒': '#EF6A4C', '求助': '#D9467A', '无助': '#8B5CF6' };
let EMOTION_BOARD = BOOT.emotionBoard || null;
function moodTag(m) {
  if (!m || !m.emotion) return '';
  const col = MOOD_COLOR[m.emotion] || '#5B9BF8';
  return `<span class="tag mood-tag" style="color:${col};background:${col}1A">${m.emotion}${m.negative ? ' ' + m.level : ''}</span>`;
}
function moodChips(m) {
  if (!m) return '';
  return (m.negative && m.level >= 60 ? moodTag(m) : '') + ((m.careTags || []).length ? `<span class="tag mood-care">${ic('users')}${m.careTags.join('、')}</span>` : '');
}
function moodBlock(m) {
  if (!m || !m.emotion) return '';
  const col = MOOD_COLOR[m.emotion] || '#5B9BF8';
  return `<div class="sec-label"><span>情绪与关爱识别</span><span class="badge-ai">${esc(m.engine || '规则引擎')}</span></div>
    <div class="struct mood-struct">
      <div class="s-row"><span class="k">居民情绪</span><span class="v">${moodTag(m)}</span></div>
      <div class="s-row"><span class="k">情绪强度</span><span class="v"><span class="conf-bar"><i style="width:${m.level}%;background:${col}"></i></span><span class="num">${m.level}</span></span></div>
      <div class="s-row"><span class="k">关爱对象</span><span class="v">${(m.careTags || []).length ? m.careTags.map(t => `<span class="tag mood-care">${ic('users')}${t}</span>`).join('') : '<span class="muted" style="font-weight:400">未涉及</span>'}</span></div>
      <div class="s-row"><span class="k">识别线索</span><span class="v" style="font-weight:400">${(m.cues || []).length ? m.cues.map(c => `<code class="mood-cue">${esc(c)}</code>`).join('') : '—'}</span></div>
    </div>
    ${m.needCare ? `<div class="mood-banner mt-12">${ic('users', 'ic-16')}<div><b>关爱优先：转工单时紧急度自动上调一级</b><span>涉及重点关爱对象或居民处于求助 / 无助状态，建议同步上门探视、链接社工或心理服务。</span></div></div>` : ''}`;
}
/* 居民端：输入时实时预识别情绪（防抖 900ms，大模型约 3 秒返回） */
let __moodTimer = 0, __moodSeq = 0;
function rsMoodLater() { clearTimeout(__moodTimer); __moodTimer = setTimeout(rsMoodNow, 900); }
function rsMoodNow() {
  const box = $('#rsMood'), ta = $('#rsText'); if (!box || !ta) return;
  const text = ta.value.trim(); if (!text) { box.innerHTML = ''; return; }
  const seq = ++__moodSeq;
  if (!box.innerHTML.trim()) box.innerHTML = `<span class="adot">${ic('target')}</span><div><b>情绪识别中…</b><span>正在分析情绪与关爱对象</span></div>`;
  apiSend('POST', '/api/emotion/analyze', { text }).then(m => {
    if (seq !== __moodSeq || !$('#rsMood')) return;
    $('#rsMood').innerHTML = `<span class="adot" style="background:${(MOOD_COLOR[m.emotion] || '#5B9BF8')}1F;color:${MOOD_COLOR[m.emotion] || '#5B9BF8'}">${ic('users')}</span>
      <div><b>情绪识别 · ${m.emotion}${m.negative ? ' · 强度 ' + m.level : ''}${(m.careTags || []).length ? ' · 关爱对象：' + m.careTags.join('、') : ''}</b>
      <span>${m.needCare ? '已识别到需要优先关爱，提交后工作人员将优先处理并安排探视。' : '仅用于帮助社区更快理解你的诉求，不影响上报内容。'}${(m.cues || []).length ? ' 线索：' + m.cues.join('、') : ''}<i style="font-style:normal;opacity:.7"> · ${esc(m.engine || '')}</i></span></div>`;
  }).catch(() => {});
}
/* 居民端：场景识别与指标映射（后端调用大模型，有照片时走视觉模型；失败回退关键词规则） */
let __recTimer = 0, __recSeq = 0;
function rsRecHtml() {
  const r = state.resident, x = r.rec;
  if (!x) return `<span class="adot">${ic('target')}</span><div><b>问题识别</b><span>填写描述或上传照片后自动识别问题类型和对应指标</span></div>`;
  if (x.loading) return `<span class="adot">${ic('target')}</span><div><b>识别中…</b><span>${(r.photos || []).length ? '正在结合照片和描述判断' : '正在根据描述判断'}</span></div>`;
  return `<span class="adot">${ic('target')}</span><div><b>${esc(x.scene)} → ${x.ind} ${esc(x.indName || '')} · 风险${x.risk} · 把握 ${Math.round(x.conf * 100)}%</b>
    <span>${esc(x.ai || '')}${x.suggest ? ' 建议：' + esc(x.suggest) : ''}<i style="font-style:normal;opacity:.65"> · ${esc(x.engine || '')}</i></span></div>`;
}
function rsRecLater(delay) { clearTimeout(__recTimer); __recTimer = setTimeout(rsRecNow, delay == null ? 1200 : delay); }
function rsRecNow() {
  const r = state.resident, ta = $('#rsText');
  const text = ((ta && ta.value) || r.text || '').trim();
  if (text.length < 4 && !(r.photos || []).length) { r.rec = null; const b = $('#rsRec'); if (b) b.innerHTML = rsRecHtml(); return; }
  const seq = ++__recSeq;
  r.rec = { loading: true }; const b0 = $('#rsRec'); if (b0) b0.innerHTML = rsRecHtml();
  apiSend('POST', '/api/ai/recognize', { text, loc: r.loc || '', hint: r.scene || '', photos: (r.photos || []).map(p => p.url) }).then(x => {
    if (seq !== __recSeq) return;
    r.rec = x; const b = $('#rsRec'); if (b) b.innerHTML = rsRecHtml();
  }).catch(() => { if (seq === __recSeq) { r.rec = null; const b = $('#rsRec'); if (b) b.innerHTML = rsRecHtml(); } });
}
/* 社区画像：居民情绪指数 */
function renderComMood(cid) {
  const draw = () => {
    const box = $('#comMood'); if (!box || !EMOTION_BOARD) return;
    const b = EMOTION_BOARD, it = (b.items || []).find(x => x.cid === cid); if (!it) { box.innerHTML = ''; return; }
    const total = it.samples || 0;
    const dist = (b.emotions || Object.keys(it.dist)).map(em => ({ em, n: it.dist[em] || 0 })).filter(x => x.n > 0);
    const rank = (b.items || []).filter(x => x.index != null).sort((x, y) => y.index - x.index).findIndex(x => x.cid === cid) + 1;
    box.innerHTML = `<div class="card-h"><div><div class="card-title">居民情绪指数</div><div class="card-sub">由居民上报的文字 / 语音识别情绪后折算 · 仅作辅助观察，不计入综合分</div></div><div class="card-tools"><span class="badge-ai">${esc(b.engine || '')}</span></div></div>
      <div class="card-b mood-grid">
        <div class="mood-kpis">
          <div><span>情绪指数</span><b>${it.index == null ? '—' : it.index.toFixed(1)}<em>/100</em></b><small>区均 ${b.districtIndex == null ? '—' : b.districtIndex.toFixed(1)} · 第 ${rank || '—'} 名</small></div>
          <div><span>负面情绪占比</span><b>${it.negRate.toFixed(1)}<em>%</em></b><small>${total} 条上报样本</small></div>
          <div><span>关爱对象线索</span><b>${it.careCount}<em>条</em></b><small>独居老人 / 留守儿童 / 残疾人等</small></div>
        </div>
        <div>
          <div class="mood-bar">${dist.map(x => `<i style="width:${x.n / total * 100}%;background:${MOOD_COLOR[x.em]}" title="${x.em} ${x.n} 条"></i>`).join('')}</div>
          <div class="mood-legend">${dist.map(x => `<span><i style="background:${MOOD_COLOR[x.em]}"></i>${x.em} ${x.n}</span>`).join('') || '<span>暂无上报样本</span>'}</div>
          <div class="mood-cases">${(it.cases || []).length ? it.cases.map(cs => `<div class="mood-case" data-eval-jump="${cs.id}"><span class="tag mood-care">${ic('users')}${cs.careTags.join('、')}</span><b>${esc(cs.loc)}</b><span>${cs.emotion} ${cs.level} · ${cs.status}${cs.order ? ' · ' + cs.order : ''}</span></div>`).join('') : '<div class="mood-empty">本社区暂无涉及特殊群体的上报</div>'}</div>
        </div>
      </div>
      <div class="mood-foot">${ic('info', 'ic-16')}<span>${esc(b.method || '')}。依据《成都市“十四五”城乡社区发展治理规划》（二十）强化社会心理危机干预。</span></div>`;
  };
  draw();
  apiSend('GET', '/api/emotion/board').then(res => { EMOTION_BOARD = res; if (state.com === cid) draw(); }).catch(() => {});
}

/* ==========================================================================
   社区端 · 社区管理（社区管理员，仅本社区）
   ========================================================================== */
let NOTICES = BOOT.notices || [];
function residentNoticesHtml(cid) {
  const mgr = isCadmin(), ui = state.cm || (state.cm = {});
  const list = NOTICES.filter(n => n.cid === cid).slice(0, mgr ? 20 : 3);
  if (!list.length && !mgr) return '';
  const tone = { '通知': 'tag-sky', '提醒': 'tag-amber', '公示': 'tag-teal' };
  const form = mgr && ui.noticeForm ? `<div class="cm-form cm-grid" style="grid-template-columns:1fr 2fr">
      ${cmField('类型', `<select id="cmNTag"><option>通知</option><option>提醒</option><option>公示</option></select>`)}
      ${cmField('标题', `<input id="cmNTitle" maxlength="60" placeholder="公告标题">`)}
      ${cmField('内容', `<textarea id="cmNContent" maxlength="600" placeholder="公告内容，本社区居民在社区端首页可见"></textarea>`)}
      <div class="cm-acts" style="grid-column:1/-1"><button type="button" class="btn btn-primary btn-sm" data-cm="notice-save">${ic('send')}发布公告</button></div>
    </div>` : '';
  return `<div class="card rw-card rw-notices" id="rsNotices">
    <div class="card-h"><div><div class="card-title">社区公告</div><div class="card-sub">由本社区管理员发布${mgr ? ' · 你可以在这里直接发布或撤回' : ''}</div></div>${mgr ? `<button type="button" class="btn btn-primary btn-sm" data-cm="notice-toggle">${ic(ui.noticeForm ? 'x' : 'plus')}${ui.noticeForm ? '收起' : '发布公告'}</button>` : ''}</div>
    <div class="card-b">${form}${list.map(n => `<div class="rw-notice"><span class="tag ${tone[n.tag] || 'tag-gray'}">${esc(n.tag)}</span><div><b>${esc(n.title)}</b><p>${esc(n.content)}</p><em>${esc(n.author || '')} · ${esc((n.createdAt || '').slice(5))}</em></div>${mgr ? `<button type="button" class="btn btn-ghost btn-sm" data-cm="notice-del" data-id="${n.id}">撤回</button>` : ''}</div>`).join('') || '<div class="rw-empty">暂未发布公告</div>'}</div>
  </div>`;
}
function loadCadmin(force) {
  if (state.cadminData && !force) return Promise.resolve(state.cadminData);
  return apiSend('GET', '/api/cadmin/overview').then(d => (state.cadminData = d));
}
function cmField(label, html) { return `<label class="cm-field"><span>${label}</span>${html}</label>`; }
function renderCadmin() {
  const el = $('#cadminRoot'); if (!el) return;
  if (!isCadmin()) { el.innerHTML = `<div class="empty">${ic('shield')}仅社区管理员账号可使用社区管理功能</div>`; return; }
  if (!state.cadminData) { el.innerHTML = `<div class="empty">${ic('refresh')}正在加载本社区管理数据…</div>`; loadCadmin(true).then(renderCadmin).catch(err => { el.innerHTML = `<div class="empty">${ic('alert')}加载失败：${esc(err.message)}</div>`; }); return; }
  const d = state.cadminData, cid = d.cid, c = COM_MAP[cid] || COMMUNITIES[0];
  const weak = weakInds(c, 3);
  const ui = state.cm || (state.cm = {});
  /* 1 治理看板 */
  const sorted = INDICATORS.map(it => ({ ...it, score: c.ind[it.code], mean: +indMean(it.code).toFixed(1) })).sort((a, b) => a.score - b.score);
  const bars = sorted.map(it => {
    const low = it.score <= it.mean - 2, high = it.score >= it.mean + 2;
    const col = low ? 'linear-gradient(90deg,#F6A58E,#EF6A4C)' : high ? 'linear-gradient(90deg,#5AD4C3,#0E9E8C)' : 'linear-gradient(90deg,#9CC8F9,#5B9BF8)';
    return `<div class="bar-row ${low ? 'low' : high ? 'high' : ''}"><span class="bn"><code>${it.code}</code>${it.name}</span><div class="bar-track"><i style="width:${it.score}%;background:${col}"></i><span class="mean" style="left:${it.mean}%" title="区均 ${it.mean}"></span></div><b>${it.score}</b></div>`;
  }).join('');
  const board = `<div class="cm-board">
    <div class="card cm-score">
      <div class="card-h"><div><div class="card-title">本社区 Top3 短板与整改建议</div><div class="card-sub">${esc(c.short)}社区 · 综合 ${c.comp.toFixed(1)} 分 · 全区第 ${c.rank} / 6</div></div></div>
      <div class="card-b">
        <div class="cm-weak">${weak.map((w, i) => `<div class="issue"><span class="no">${i + 1}</span><div class="issue-body"><h4>${w.code} ${w.name}<span class="tag tag-gray">权重 ${w.weight} 分</span></h4><p>得分 ${w.score}，${w.gap < 0 ? `低于区均 ${Math.abs(w.gap)} 分` : `高于区均 ${w.gap} 分，但在本社区 16 项中相对靠后`}。${esc(ADVICE_MAP[w.code] || '')}</p></div></div>`).join('')}</div>
        <div class="cm-parts">${[['客观本底', c.obj, '55%'], ['居民满意度', c.sat, '20%'], ['处置响应', c.live && c.live.parts.handle ? c.live.parts.handle.score : null, '15%'], ['活动参与', c.live && c.live.parts.act ? c.live.parts.act.score : null, '10%']].map(([n, v, w]) => `<div><span>${n}<em>${w}</em></span><b>${v == null ? '—' : Number(v).toFixed(1)}</b><i><u style="width:${v == null ? 0 : Math.max(4, Math.min(100, v))}%"></u></i></div>`).join('')}</div>
        <div class="notice mt-12 cm-score-note">${ic('shield', 'ic-16')}<div>社区是被评价方：只能查看得分，不能修改。客观数据请在「数据填报」提交，由区级总评端审核后折算。</div></div>
      </div>
    </div>
    <div class="card"><div class="card-h"><div><div class="card-title">16 项客观指标 · 本社区 vs 区均</div><div class="card-sub">按得分升序 · 橙色竖线为区均</div></div></div><div class="card-b"><div class="bars bars-fill">${bars}</div></div></div>
  </div>`;
  /* 2 整改任务 */
  const stTag = { '待反馈': 'tag-amber', '已反馈': 'tag-sky', '已确认': 'tag-green', '退回': 'tag-coral' };
  const tasks = d.tasks.map(t => `<div class="cm-task">
      <div class="cm-task-h"><span class="tag ${stTag[t.status] || 'tag-gray'}">${esc(t.status)}</span>${t.ind ? `<span class="tag tag-gray">${esc(t.ind)} ${esc(t.indName)}</span>` : ''}<b>${esc(t.title)}</b><em>${t.status === '已确认' ? '已完成' : (t.daysLeft >= 0 ? `剩 ${t.daysLeft} 天 · ` : `已逾期 ${-t.daysLeft} 天 · `) + '截止 ' + esc(t.deadline)}</em></div>
      <p>${esc(t.content)}</p>
      <div class="cm-meta">区级总评端 ${esc(t.createdBy || '')} 下发于 ${esc(t.createdAt || '')}</div>
      ${t.feedback ? `<div class="cm-fb">${ic('check')}<div><b>本社区反馈 · ${esc(t.feedbackBy || '')} ${esc((t.feedbackAt || '').slice(5))}</b><span>${esc(t.feedback)}</span>${t.reviewNote ? `<i>总评端意见：${esc(t.reviewNote)}</i>` : ''}</div></div>` : ''}
      ${t.status !== '已确认' ? (ui.fbTask === t.id
        ? `<div class="cm-form"><textarea id="cmFb" maxlength="800" placeholder="写明整改措施、完成情况和佐证材料…">${esc(t.feedback || '')}</textarea><div class="cm-acts"><button type="button" class="btn btn-ghost btn-sm" data-cm="fb-cancel">取消</button><button type="button" class="btn btn-primary btn-sm" data-cm="fb-save" data-id="${t.id}">${ic('send')}提交反馈</button></div></div>`
        : `<div class="cm-acts"><button type="button" class="btn btn-outline btn-sm" data-cm="fb-open" data-id="${t.id}">${ic('edit')}${t.feedback ? '修改反馈' : '提交整改反馈'}</button></div>`) : ''}
    </div>`);
  /* 3 诉求跟踪（本社区上报与工单，处置由工作人员端负责） */
  const myEv = evals.filter(e => e.cid === cid);
  const reqRows = myEv.map(e => {
    const o = e.order ? orders.find(x => x.id === e.order) : null;
    const st = o ? o.status : e.status;
    const canUrge = o && o.status !== '已办结';
    return `<div class="cm-req"><div class="cm-req-main"><b>${esc(e.loc)}</b><span>${esc(e.time.slice(5))} · ${esc(e.reporter || '居民')} · ${esc((IND_MAP[e.ind] || {}).name || e.ind)}</span></div>
      <div class="cm-req-tags">${statusTag(st)}${moodChips(e.mood)}${o && o.careNote ? `<span class="tag mood-care">${ic('users')}关爱优先</span>` : ''}</div>
      <div class="cm-req-who">${o ? `${esc(o.id)} · 责任人 ${esc(o.owner || '')}` : '等待工作人员端核实'}</div>
      <div>${canUrge ? `<button type="button" class="btn btn-outline btn-sm" data-cm="urge" data-id="${o.id}">${ic('bell')}催办</button>` : ''}</div></div>`;
  });
  /* 4 关爱台账 */
  const careRows = d.care.map(r => `<tr>
      <td><b>${esc(r.name)}</b>${r.level === '重点' ? ' <span class="tag tag-coral">重点</span>' : ''}<div class="cm-sub">${esc(r.address || '')}</div></td>
      <td><span class="tag mood-care">${ic('users')}${esc(r.group)}</span><div class="cm-sub">${esc(r.source || '')}</div></td>
      <td>${esc(r.note || '')}</td>
      <td>${r.lastVisit ? `${esc(r.lastVisit.slice(5))}<div class="cm-sub">${esc(r.lastVisitNote || '')}</div>` : '<span class="muted">未巡访</span>'}</td>
      <td>${!r.lastVisit ? '<span class="tag tag-amber">待首访</span>' : r.overdue ? `<span class="tag tag-coral">超 ${r.visitCycle} 天未访</span>` : `<span class="tag tag-green">按周期</span>`}<div class="cm-sub">累计 ${r.visitCount} 次</div></td>
      <td>${ui.visit === r.id
        ? `<div class="cm-inline"><input id="cmVisit" maxlength="300" placeholder="巡访情况"><button type="button" class="btn btn-primary btn-sm" data-cm="visit-save" data-id="${r.id}">保存</button></div>`
        : `<button type="button" class="btn btn-outline btn-sm" data-cm="visit-open" data-id="${r.id}">${ic('check')}记录巡访</button>`}</td>
    </tr>`);
  const leads = d.careLeads.map(l => `<div class="cm-lead"><span class="tag mood-care">${ic('users')}${esc(l.careTags.join('、') || l.emotion)}</span><div><b>${esc(l.loc)}</b><span>${esc(l.text)}</span><em>${esc(l.time.slice(5))} · 情绪「${esc(l.emotion)}」${l.level} · ${l.order ? esc(l.order) : '待核实'}</em></div><button type="button" class="btn btn-primary btn-sm" data-cm="lead" data-id="${esc(l.evalId)}" data-group="${esc(l.careTags[0] || '困境家庭')}" data-loc="${esc(l.loc)}">${ic('plus')}建档</button></div>`).join('');
  const careForm = ui.careForm ? `<div class="cm-form cm-grid">
      ${cmField('称呼（脱敏）', `<input id="cmCareName" maxlength="40" placeholder="如 王婆婆" value="${esc(ui.careName || '')}">`)}
      ${cmField('类别', `<select id="cmCareGroup">${['独居老人', '留守儿童', '残疾人', '困境家庭', '孕婴家庭'].map(g => `<option ${g === ui.careGroup ? 'selected' : ''}>${g}</option>`).join('')}</select>`)}
      ${cmField('住址', `<input id="cmCareAddr" maxlength="120" value="${esc(ui.careAddr || '')}">`)}
      ${cmField('关爱等级', `<select id="cmCareLevel"><option>重点</option><option>一般</option></select>`)}
      ${cmField('巡访周期（天）', `<input id="cmCareCycle" type="number" min="1" max="90" value="7">`)}
      ${cmField('情况说明', `<input id="cmCareNote" maxlength="300" placeholder="身体、家庭、需求">`)}
      <div class="cm-acts" style="grid-column:1/-1"><button type="button" class="btn btn-ghost btn-sm" data-cm="care-cancel">取消</button><button type="button" class="btn btn-primary btn-sm" data-cm="care-save">${ic('check')}保存建档</button></div>
    </div>` : '';
  /* 6 数据填报 */
  const repByInd = {};
  d.reports.forEach(r => { if (!repByInd[r.ind]) repByInd[r.ind] = r; });
  const rstTag = { '待审核': 'tag-amber', '已采纳': 'tag-green', '退回': 'tag-coral' };
  const repRows = INDICATORS.map(it => {
    const r = repByInd[it.code];
    const editing = ui.rep === it.code;
    return `<tr><td><code>${it.code}</code> ${esc(it.name)}<div class="cm-sub">${esc(it.obs || '')}</div></td>
      <td class="num">${c.ind[it.code]}</td>
      <td>${r ? `<span class="tag ${rstTag[r.status] || 'tag-gray'}">${esc(r.status)}</span><div class="cm-sub">${esc(r.rawValue)}${r.adoptedScore != null ? ` · 核定 ${r.adoptedScore}` : ''}${r.reviewNote ? ' · ' + esc(r.reviewNote) : ''}</div>` : '<span class="muted">未填报</span>'}</td>
      <td>${editing
        ? `<div class="cm-inline col"><input id="cmRepRaw" maxlength="200" placeholder="原始数据，如 18/20 个小区完成"><input id="cmRepSelf" type="number" min="0" max="100" placeholder="自评分（参考）"><input id="cmRepEv" maxlength="300" placeholder="佐证材料"><div><button type="button" class="btn btn-ghost btn-sm" data-cm="rep-cancel">取消</button><button type="button" class="btn btn-primary btn-sm" data-cm="rep-save" data-id="${it.code}">提交审核</button></div></div>`
        : (r && r.status === '待审核' ? '<span class="muted">等待区级审核</span>' : `<button type="button" class="btn btn-outline btn-sm" data-cm="rep-open" data-id="${it.code}">${ic('edit')}填报</button>`)}</td></tr>`;
  });
  /* 7 居民管理 */
  const resRows = d.residents.map(r => `<tr><td><b>${esc(r.name)}</b>${r.admin ? ' <span class="tag tag-teal">管理员</span>' : ''}<div class="cm-sub">${esc(r.phone)}</div></td>
      <td>${esc(r.createdAt || '')}</td><td>${esc(r.lastLoginAt || '—')}</td><td class="num">${r.reports}</td><td>${r.rated ? '已评价' : '—'}</td>
      <td>${r.admin ? '' : r.verified ? `<span class="tag tag-green">已核验</span> <button type="button" class="btn-text" data-cm="verify" data-id="${r.id}" data-v="0">撤销</button>` : `<button type="button" class="btn btn-primary btn-sm" data-cm="verify" data-id="${r.id}" data-v="1">核验入驻</button>`}</td></tr>`);

  const pendTasks = d.tasks.filter(t => t.status === '待反馈' || t.status === '退回').length;
  const tab = ui.tab || 'tasks';
  const PER = tab === 'report' ? 8 : 6;
  const pgOf = n => Math.min(Math.max(1, ui.pg || 1), Math.max(1, Math.ceil(n / PER)));
  const pageOf = arr => { const p = pgOf(arr.length); return arr.slice((p - 1) * PER, p * PER); };
  const pager = n => {
    const pages = Math.max(1, Math.ceil(n / PER)), p = pgOf(n);
    if (pages <= 1) return `<div class="ww-pager"><span>共 ${n} 条</span></div>`;
    let btn = ''; for (let k = 1; k <= pages; k++) btn += `<button type="button" data-cm-pg="${k}" class="${k === p ? 'on' : ''}">${k}</button>`;
    return `<div class="ww-pager"><span>共 ${n} 条 · 第 ${p} / ${pages} 页</span><div><button type="button" data-cm-pg="${p - 1}" ${p <= 1 ? 'disabled' : ''}>${ic('chevron-left')}</button>${btn}<button type="button" data-cm-pg="${p + 1}" ${p >= pages ? 'disabled' : ''}>${ic('chevron-right')}</button></div></div>`;
  };
  const openReq = myEv.filter(e => { const o = e.order ? orders.find(x => x.id === e.order) : null; return !o || o.status !== '已办结'; }).length;
  const CM_TABS = [
    { k: 'tasks', n: '整改任务', ic: 'flag', c: pendTasks, warn: pendTasks > 0, sub: '区级总评端按短板下发，社区提交整改反馈，总评端确认后结案' },
    { k: 'orders', n: '诉求跟踪', ic: 'clip', c: openReq, sub: '本社区居民上报与工单进度，处置由工作人员负责，社区可催办' },
    { k: 'care', n: '关爱台账', ic: 'users', c: d.care.length, sub: '独居老人、留守儿童、残疾人等，按周期巡访（条例第二十七条）' },
    { k: 'report', n: '数据填报', ic: 'edit', c: 0, sub: '按采集模板填报 16 项指标原始数据，区级审核采纳后才写入得分' },
    { k: 'residents', n: '居民管理', ic: 'user', c: d.residents.length, sub: '本社区注册居民，核验入驻身份，手机号已脱敏' },
  ];
  let tabBody = '';
  if (tab === 'tasks') tabBody = `<div class="cm-tasks">${pageOf(tasks).join('') || '<div class="rw-empty">区级总评端暂未下发整改任务</div>'}</div>${pager(tasks.length)}`;
  else if (tab === 'orders') tabBody = `<div class="cm-reqs">${pageOf(reqRows).join('') || '<div class="rw-empty">本社区暂无居民上报</div>'}</div>${pager(reqRows.length)}`;
  else if (tab === 'care') tabBody = `${leads ? `<div class="cm-leads"><div class="cm-leads-h">${ic('users')}从居民上报中识别出的关爱线索（${d.careLeads.length} 条待建档）</div>${leads}</div>` : ''}${careForm}
      <table class="tbl cm-tbl"><thead><tr><th>对象</th><th>类别</th><th>情况</th><th>最近巡访</th><th>巡访状态</th><th></th></tr></thead><tbody>${pageOf(careRows).join('') || '<tr><td colspan="6" class="muted">暂无关爱对象</td></tr>'}</tbody></table>${pager(careRows.length)}`;
  else if (tab === 'report') tabBody = `<table class="tbl cm-tbl"><thead><tr><th style="width:36%">指标与观测点</th><th class="num">当前得分</th><th>最近填报</th><th>操作</th></tr></thead><tbody>${pageOf(repRows).join('')}</tbody></table>${pager(repRows.length)}`;
  else tabBody = `<table class="tbl cm-tbl"><thead><tr><th>居民</th><th>注册时间</th><th>最近登录</th><th class="num">上报</th><th>满意度</th><th>入驻核验</th></tr></thead><tbody>${pageOf(resRows).join('')}</tbody></table>${pager(resRows.length)}`;
  const overdueCare = d.care.filter(r => r.overdue).length;
  el.innerHTML = `
  <div class="cm-kpis">
    <div><span>${ic('flag')}待反馈整改任务</span><b>${pendTasks}</b></div>
    <div><span>${ic('clip')}本社区未办结诉求</span><b>${openReq}</b></div>
    <div><span>${ic('users')}关爱对象 / 待巡访</span><b>${d.care.length}<small> / ${overdueCare}</small></b></div>
    <div><span>${ic('alert')}待建档关爱线索</span><b>${d.careLeads.length}</b></div>
  </div>
  ${board}
  <div class="card mt-20 cm-work" id="cmWork">
    <div class="ww-tabs">${CM_TABS.map(t => `<button type="button" data-cm-tab="${t.k}" class="${tab === t.k ? 'on' : ''}">${ic(t.ic)}${t.n}${t.c ? `<em class="${t.warn ? 'warn' : ''}">${t.c}</em>` : ''}</button>`).join('')}</div>
    <div class="ww-subbar"><span class="ww-subnote">${CM_TABS.find(t => t.k === tab).sub}</span>${tab === 'care' ? `<button type="button" class="btn btn-primary btn-sm" data-cm="care-open">${ic('plus')}手动建档</button>` : ''}</div>
    <div class="card-b">${tabBody}</div>
  </div>`;
  updateClientFoot();
}
function cadminClick(t, hit) {
  const ct = hit('[data-cm-tab]'); if (ct) { const u = state.cm || (state.cm = {}); u.tab = ct.dataset.cmTab; u.pg = 1; renderCadmin(); return true; }
  const cp = hit('[data-cm-pg]'); if (cp) { if (cp.disabled) return true; const u = state.cm || (state.cm = {}); u.pg = +cp.dataset.cmPg; renderCadmin(); const w = $('#cmWork'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true; }
  const b = hit('[data-cm]'); if (!b) return false;
  const act = b.dataset.cm, id = b.dataset.id, ui = state.cm || (state.cm = {});
  const val = sel => (($(sel) || {}).value || '').trim();
  const done = (msg, d) => loadCadmin(true).then(() => { if (state.page === 'resident') renderResident(); else renderCadmin(); if (msg) toast(msg); });
  const fail = err => toast('操作失败：' + err.message, { warn: true });
  if (act === 'fb-open') { ui.fbTask = +id; renderCadmin(); }
  else if (act === 'fb-cancel') { ui.fbTask = null; renderCadmin(); }
  else if (act === 'fb-save') apiSend('POST', `/api/cadmin/tasks/${id}/feedback`, { feedback: val('#cmFb') }).then(() => { ui.fbTask = null; return done('整改反馈已提交，等待区级总评端确认'); }).catch(fail);
  else if (act === 'urge') apiSend('POST', `/api/cadmin/orders/${encodeURIComponent(id)}/urge`, {}).then(r => toast(`已催办 ${r.id}，已通知责任人 ${r.owner}`)).catch(fail);
  else if (act === 'care-open') { ui.careForm = true; ui.careName = ''; ui.careGroup = '独居老人'; ui.careAddr = ''; ui.careEval = null; renderCadmin(); }
  else if (act === 'lead') { ui.careForm = true; ui.careName = ''; ui.careGroup = b.dataset.group; ui.careAddr = b.dataset.loc; ui.careEval = id; renderCadmin(); const f = $('#cmCareName'); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); } }
  else if (act === 'care-cancel') { ui.careForm = false; renderCadmin(); }
  else if (act === 'care-save') apiSend('POST', '/api/cadmin/care', { name: val('#cmCareName'), group: val('#cmCareGroup'), address: val('#cmCareAddr'), level: val('#cmCareLevel'), visitCycle: val('#cmCareCycle'), note: val('#cmCareNote'), evalId: ui.careEval || '' }).then(() => { ui.careForm = false; return done('已建档，纳入定期巡访'); }).catch(fail);
  else if (act === 'visit-open') { ui.visit = +id; renderCadmin(); const f = $('#cmVisit'); if (f) f.focus(); }
  else if (act === 'visit-save') apiSend('POST', `/api/cadmin/care/${id}/visit`, { note: val('#cmVisit') }).then(() => { ui.visit = null; return done('巡访已记录'); }).catch(fail);
  else if (act === 'notice-toggle') { ui.noticeForm = !ui.noticeForm; renderResident(); }
  else if (act === 'notice-save') apiSend('POST', '/api/cadmin/notices', { tag: val('#cmNTag'), title: val('#cmNTitle'), content: val('#cmNContent') }).then(n => { NOTICES.unshift(n); ui.noticeForm = false; return done('公告已发布，本社区居民可见'); }).catch(fail);
  else if (act === 'notice-del') apiSend('DELETE', `/api/cadmin/notices/${id}`).then(() => { NOTICES = NOTICES.filter(x => x.id !== +id); return done('公告已撤回'); }).catch(fail);
  else if (act === 'rep-open') { ui.rep = id; renderCadmin(); }
  else if (act === 'rep-cancel') { ui.rep = null; renderCadmin(); }
  else if (act === 'rep-save') apiSend('POST', '/api/cadmin/reports', { ind: id, rawValue: val('#cmRepRaw'), selfScore: val('#cmRepSelf'), evidence: val('#cmRepEv') }).then(() => { ui.rep = null; return done('已提交区级总评端审核'); }).catch(fail);
  else if (act === 'verify') apiSend('PUT', `/api/cadmin/residents/${id}/verify`, { verified: b.dataset.v === '1' }).then(() => done(b.dataset.v === '1' ? '已核验该居民入驻' : '已撤销核验')).catch(fail);
  else return false;
  return true;
}

/* 区级总评端 · 社区画像：下发整改任务、审核社区填报 */
function renderDistrictRectify(cid) {
  const box = $('#comRectify'); if (!box) return;
  apiSend('GET', '/api/district/rectify').then(d => {
    state.districtRectify = d;
    if (state.com !== cid || !$('#comRectify')) return;
    const c = COM_MAP[cid], weak = weakInds(c, 3), ui = state.dr || (state.dr = {});
    const tasks = d.tasks.filter(t => t.cid === cid);
    const reps = d.reports.filter(r => r.cid === cid);
    const stTag = { '待反馈': 'tag-amber', '已反馈': 'tag-sky', '已确认': 'tag-green', '退回': 'tag-coral' };
    box.innerHTML = `<div class="card-h"><div><div class="card-title">整改任务与社区填报</div><div class="card-sub">向${esc(c.short)}社区下发整改任务 · 确认社区反馈 · 审核客观数据填报（采纳后写入指标得分）</div></div></div>
      <div class="card-b dr-grid">
        <div>
          <div class="dr-h">下发整改任务</div>
          <div class="cm-form cm-grid">
            ${cmField('关联短板', `<select id="drInd">${weak.map(w => `<option value="${w.code}">${w.code} ${w.name}（${w.score}）</option>`).join('')}${INDICATORS.filter(i => !weak.some(w => w.code === i.code)).map(i => `<option value="${i.code}">${i.code} ${i.name}</option>`).join('')}</select>`)}
            ${cmField('截止日期', `<input id="drDeadline" type="date" value="2027-01-31">`)}
            ${cmField('任务标题', `<input id="drTitle" maxlength="80" placeholder="如：日间照料中心助餐时段延长">`)}
            ${cmField('整改要求', `<textarea id="drContent" maxlength="600">${esc(ADVICE_MAP[weak[0].code] || '')}</textarea>`)}
            <div class="cm-acts" style="grid-column:1/-1"><button type="button" class="btn btn-primary btn-sm" data-dr="task" data-cid="${cid}">${ic('send')}下发到${esc(c.short)}社区</button></div>
          </div>
          <div class="dr-h" style="margin-top:14px">已下发（${tasks.length}）</div>
          ${tasks.map(t => `<div class="cm-task"><div class="cm-task-h"><span class="tag ${stTag[t.status] || 'tag-gray'}">${esc(t.status)}</span>${t.ind ? `<span class="tag tag-gray">${esc(t.ind)} ${esc(t.indName)}</span>` : ''}<b>${esc(t.title)}</b><em>截止 ${esc(t.deadline)}</em></div>
            ${t.feedback ? `<div class="cm-fb">${ic('msg')}<div><b>社区反馈 · ${esc(t.feedbackBy || '')}</b><span>${esc(t.feedback)}</span></div></div>` : ''}
            ${t.status === '已反馈' ? `<div class="cm-acts"><button type="button" class="btn btn-ghost btn-sm" data-dr="task-back" data-id="${t.id}">退回</button><button type="button" class="btn btn-primary btn-sm" data-dr="task-ok" data-id="${t.id}">${ic('check')}确认整改完成</button></div>` : ''}</div>`).join('') || '<div class="rw-empty">暂无</div>'}
        </div>
        <div>
          <div class="dr-h">社区填报审核（${reps.filter(r => r.status === '待审核').length} 条待审）</div>
          ${reps.map(r => `<div class="cm-task"><div class="cm-task-h"><span class="tag ${r.status === '待审核' ? 'tag-amber' : r.status === '已采纳' ? 'tag-green' : 'tag-coral'}">${esc(r.status)}</span><span class="tag tag-gray">${esc(r.ind)} ${esc(r.indName)}</span><em>${esc(r.submittedBy || '')} · ${esc((r.submittedAt || '').slice(5))}</em></div>
            <p>${esc(r.rawValue)}</p><div class="cm-meta">佐证：${esc(r.evidence || '—')} · 社区自评 ${r.selfScore == null ? '—' : r.selfScore} · 当前得分 ${c.ind[r.ind]}${r.adoptedScore != null ? ' · 核定 ' + r.adoptedScore : ''}</div>
            ${r.status === '待审核' ? `<div class="cm-inline"><input id="drScore${r.id}" type="number" min="0" max="100" placeholder="区级核定分" value="${r.selfScore == null ? '' : r.selfScore}"><button type="button" class="btn btn-ghost btn-sm" data-dr="rep-back" data-id="${r.id}">退回</button><button type="button" class="btn btn-primary btn-sm" data-dr="rep-ok" data-id="${r.id}">${ic('check')}采纳并计分</button></div>` : ''}</div>`).join('') || '<div class="rw-empty">该社区暂无填报</div>'}
        </div>
      </div>`;
  }).catch(err => { box.innerHTML = `<div class="card-b"><div class="empty">整改任务加载失败：${esc(err.message)}</div></div>`; });
}
function districtClick(t, hit) {
  const b = hit('[data-dr]'); if (!b) return false;
  const act = b.dataset.dr, id = b.dataset.id, val = sel => (($(sel) || {}).value || '').trim();
  const again = msg => { renderDistrictRectify(state.com); toast(msg); };
  const fail = err => toast('操作失败：' + err.message, { warn: true });
  if (act === 'task') apiSend('POST', '/api/district/tasks', { cid: b.dataset.cid, ind: val('#drInd'), title: val('#drTitle'), content: val('#drContent'), deadline: val('#drDeadline') }).then(() => again('整改任务已下发，社区管理员登录社区端即可看到')).catch(fail);
  else if (act === 'task-ok' || act === 'task-back') apiSend('PUT', `/api/district/tasks/${id}/review`, { approve: act === 'task-ok' }).then(() => again(act === 'task-ok' ? '已确认整改完成' : '已退回，社区需重新反馈')).catch(fail);
  else if (act === 'rep-ok' || act === 'rep-back') apiSend('PUT', `/api/district/reports/${id}/review`, { approve: act === 'rep-ok', score: val('#drScore' + id), note: act === 'rep-back' ? '佐证材料不足，请补充后重新填报' : '' }).then(() => { if (act === 'rep-ok') { refreshScores(); renderCommunity(); } again(act === 'rep-ok' ? '已采纳并写入指标得分，客观本底与排名已重算' : '已退回填报'); }).catch(fail);
  else return false;
  return true;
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
      <div class="vbar" style="height:${h(c.comp)}%;background:linear-gradient(180deg,#B49BF8,#8B5CF6)" title="${c.name} 综合 ${c.comp}"></div>
      <span class="vtop" style="bottom:calc(${Math.max(h(c.obj), h(c.sat), h(c.comp))}% + 5px)">${c.comp.toFixed(1)}</span>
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
  let scatter = `<svg viewBox="0 0 500 280" style="width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">
    <rect x="52" y="42" width="392" height="190" fill="#F8FCFB" rx="6"/>
    <line x1="${sx(AVG.obj)}" y1="42" x2="${sx(AVG.obj)}" y2="232" stroke="#C9DCD8" stroke-dasharray="4 4"/>
    <line x1="52" y1="${sy(AVG.sat)}" x2="444" y2="${sy(AVG.sat)}" stroke="#C9DCD8" stroke-dasharray="4 4"/>
    <text x="60" y="60" font-size="10.5" fill="#8FA3AA">硬件弱 · 体感强</text>
    <text x="436" y="60" font-size="10.5" fill="#8FA3AA" text-anchor="end">硬件强 · 体感强</text>
    <text x="60" y="224" font-size="10.5" fill="#8FA3AA">双弱</text>
    <text x="436" y="224" font-size="10.5" fill="#8FA3AA" text-anchor="end">硬件强 · 体感弱</text>`;
  const gcol = { gst: '#0E9E8C', al: '#0E9E8C', yj: '#3B82F6', xq: '#8B5CF6', hg: '#8B5CF6', hhc: '#8B5CF6' };
  const placed = [];
  const hit = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
  COMMUNITIES.slice().sort((a, b) => a.obj - b.obj).forEach(c => {
    const x = sx(c.obj), y = sy(c.sat), w = 62;
    const cands = [[x + 10, y - 8, 'start'], [x - 10, y - 8, 'end'], [x + 10, y + 20, 'start'], [x - 10, y + 20, 'end'], [x + 10, y - 26, 'start']];
    let pick = cands[0];
    for (const cd of cands) {
      const bx = cd[2] === 'start' ? { x1: cd[0], x2: cd[0] + w } : { x1: cd[0] - w, x2: cd[0] };
      const box = { ...bx, y1: cd[1] - 12, y2: cd[1] + 10 };
      if (box.x2 <= 446 && box.x1 >= 52 && !placed.some(p => hit(p, box))) { pick = cd; placed.push(box); break; }
    }
    scatter += `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="${gcol[c.id]}" opacity=".12"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${gcol[c.id]}" stroke="#fff" stroke-width="2"/>
      <text x="${pick[0].toFixed(1)}" y="${pick[1].toFixed(1)}" text-anchor="${pick[2]}" font-size="12" font-weight="600" fill="#13292E">${c.short}</text>
      <text x="${pick[0].toFixed(1)}" y="${(pick[1] + 15).toFixed(1)}" text-anchor="${pick[2]}" font-size="10" fill="#8FA3AA" font-family="Bahnschrift, sans-serif">${c.obj} / ${c.sat}</text></g>`;
  });
  scatter += `<text x="248" y="266" text-anchor="middle" font-size="11" fill="#8FA3AA">客观评价得分 →</text>
    <text x="16" y="140" text-anchor="middle" font-size="11" fill="#8FA3AA" transform="rotate(-90 16 140)">满意度得分 →</text>
    <text x="${sx(AVG.obj) + 4}" y="38" font-size="10" fill="#B4C4C9">区均客观 ${AVG.obj}</text>
    <text x="450" y="${sy(AVG.sat) - 2}" font-size="10" fill="#B4C4C9">区均</text><text x="450" y="${sy(AVG.sat) + 10}" font-size="10" fill="#B4C4C9">满意 ${AVG.sat}</text></svg>`;

  $('#anaGrid').innerHTML = `
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">综合得分结构对比</div><div class="card-sub">各社区客观、满意度与综合得分（虚线基准：60 / 75 / 90）</div></div></div>
      <div class="card-b"><div class="vbars">${chart1}</div><div class="vlegend"><span><i style="background:#0E9E8C"></i>客观评价</span><span><i style="background:#3B82F6"></i>满意度</span><span><i style="background:#8B5CF6"></i>综合得分</span><span style="margin-left:auto;color:var(--t3)">柱顶数字为综合得分</span></div></div></div>
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">分类型对比</div><div class="card-sub">按系统排名组归类 · 组内简单平均</div></div></div>
      <div class="card-b"><div class="vbars">${chart2}</div>
      <div class="vlegend"><span><i style="background:#0E9E8C"></i>客观</span><span><i style="background:#3B82F6"></i>满意度</span><span><i style="background:#8B5CF6"></i>综合</span></div>
      <div class="ai-suggest mt-12">${ic('info', 'ic-16')}<div>老旧院落类（新桥、工人村、荷花池）客观均分 ${groups[2].obj.toFixed(1)}，满意度却达 ${groups[2].sat.toFixed(1)}；商品房类客观 ${groups[0].obj.toFixed(1)} 领先，满意度 ${groups[0].sat.toFixed(1)} 反而垫底，呈现明显的「硬件—体感」倒挂。</div></div></div></div>
    <div class="card ana-card"><div class="card-h"><div><div class="card-title">十六项指标短板排行</div><div class="card-sub">区均得分升序 · 橙色为低于综合区均的指标</div></div></div>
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
  const meta = `编制：青禾评社区治理评价系统 · 数据批次：2026Q4 客观指标快照（2026-12-21）+ 实时业务数据 · 口径：客观本底55% + 居民满意度20% + 处置响应15% + 活动参与10%`;
  if (tpl === 'profile') {
    const c = COM_MAP[state.reportCom] || COM_MAP.hhc;
    const cp = (c.live && c.live.parts) || null;
    const weak = weakInds(c, 3), strong = strongInds(c, 2);
    const ch = c.ch;
    const satSorted = SAT_INDICES.map(s => ({ ...s, v: c.satV[s.code], avg: SAT_AVG[s.code] })).sort((a, b) => a.v - b.v);
    return { title: `${c.name}画像专报（2026 年第四季度）`, meta, html: `
      <h2>一、总体表现</h2>
      <p>${c.name}位于${c.street}，为「${c.type}」创建社区（${c.form}）。综合得分 <strong>${c.comp.toFixed(1)}</strong> 分，等级「${c.grade}」，在 ${COMMUNITIES.length} 个社区中排名第 ${c.rank}；其中客观本底 ${c.obj.toFixed(1)} 分、满意度 ${c.sat.toFixed(1)} 分，满意度较客观${c.sat >= c.obj ? '高' : '低'} ${Math.abs(c.sat - c.obj).toFixed(1)} 分。${cp ? `四维构成：客观本底 ${cp.obj.score.toFixed(1)}×55% + 居民满意度 ${cp.sat.score.toFixed(1)}×20% + 处置响应 ${cp.handle.score.toFixed(1)}×15% + 活动参与 ${cp.act.score.toFixed(1)}×10%。` : ''}</p>
      <div class="pill-grid"><div class="pill-stat"><span>综合得分</span><b>${c.comp.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>客观本底</span><b>${c.obj.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>居民满意度</span><b>${c.sat.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>处置响应</span><b>${(cp ? cp.handle.score : 85).toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>活动参与</span><b>${(cp ? cp.act.score : 60).toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>综合排名</span><b>${c.rank}<em>/ ${COMMUNITIES.length}</em></b></div></div>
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
      <p>本报告综合分口径：客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%。其中满意度、处置响应、活动参与来自 MySQL 实时业务记录，客观本底（16 项指标）取 2026Q4 指标采集快照，社区填报经区级审核后更新。</p>` };
  }
  if (tpl === 'weak') {
    const rows = d.lowest.slice(0, 6).map((m, i) => {
      const it = IND_MAP[m.code];
      const worst = COMMUNITIES.map(c => ({ c, v: c.ind[m.code] })).sort((a, b) => a.v - b.v)[0];
      const best = COMMUNITIES.map(c => ({ c, v: c.ind[m.code] })).sort((a, b) => b.v - a.v)[0];
      return `<div class="report-issue"><h4><code>0${i + 1}</code>${m.code} ${m.name}<span class="tag tag-gray">权重 ${it.weight} 分 · 区均 ${m.mean.toFixed(1)}</span></h4><p>最低 ${worst.c.name} ${worst.v} 分，最高 ${best.c.name} ${best.v} 分，极差 ${best.v - worst.v} 分。${ADVICE_MAP[m.code]}</p></div>`;
    }).join('');
    return { title: `十六项客观指标短板分析（2026 年第四季度）`, meta, html: `
      <h2>一、总体判断</h2>
      <p>16 项指标区均介于 ${d.lowest[0].mean.toFixed(1)}—${d.highest.mean.toFixed(1)} 分之间，整体差距不大但短板集中：<strong>${d.lowest[0].name}</strong>（${d.lowest[0].mean.toFixed(1)}）、<strong>${d.lowest[1].name}</strong>（${d.lowest[1].mean.toFixed(1)}）、<strong>${d.lowest[2].name}</strong>（${d.lowest[2].mean.toFixed(1)}）位列倒数前三，且权重合计 ${[0, 1, 2].reduce((a, i) => a + IND_MAP[d.lowest[i].code].weight, 0)} 分，对综合分影响直接。</p>
      <div class="pill-grid"><div class="pill-stat"><span>最低指标</span><b>${d.lowest[0].mean.toFixed(1)}<em>${d.lowest[0].name}</em></b></div><div class="pill-stat"><span>最高指标</span><b>${d.highest.mean.toFixed(1)}<em>${d.highest.name}</em></b></div><div class="pill-stat"><span>低于 80 分指标</span><b>${d.lowest.filter(x => x.mean < 80).length}<em>项</em></b></div><div class="pill-stat"><span>极差</span><b>${(d.highest.mean - d.lowest[0].mean).toFixed(1)}<em>分</em></b></div></div>
      <h2>二、短板指标明细</h2>
      ${rows}
      <h2>三、结构性发现</h2>
      <p>「${d.lowest[0].name}」与「${d.lowest[1].name}」均属发展章，且区均分低于其他章节，说明老旧院落改造、无障碍与适老化、便民服务可达性是当前最突出的共性短板；而「${d.highest.name}」区均 ${d.highest.mean.toFixed(1)} 分，是各社区表现最均衡的指标。</p>
      <h2>四、采集与核验建议</h2>
      <p>建议对低于 80 分的指标开展现场核验，并按《客观数据采集模板》补齐原始值、分母与采集日期。</p>` };
  }
  /* 季度综合评价报告 */
  const worstC1 = COMMUNITIES.map(c => ({ c, v: c.ind.C1 })).sort((a, b) => a.v - b.v)[0];
  const satLine = d.sats.map(s => `${s.short} ${s.mean.toFixed(1)}`).join('、');
  const gradeCount = g => COMMUNITIES.filter(c => c.grade === g).length;
  const mixAvg = k => round1(COMMUNITIES.reduce((a, c) => a + ((c.live && c.live.parts) ? c.live.parts[k].score : (k === 'handle' ? 85 : 60)), 0) / COMMUNITIES.length);
  const topC = COMMUNITIES[0], lastC = COMMUNITIES[COMMUNITIES.length - 1];
  return { title: `金牛区社区治理评价报告（2026 年第四季度）`, meta, html: `
    <h2>一、总体得分与排名</h2>
    <p>本季度 ${COMMUNITIES.length} 个社区综合得分区均 <strong>${AVG.comp.toFixed(1)}</strong> 分：客观本底均分 ${AVG.obj.toFixed(1)}、居民满意度均分 ${AVG.sat.toFixed(1)}、处置响应均分 ${mixAvg('handle').toFixed(1)}、活动参与均分 ${mixAvg('act').toFixed(1)}。分档看，优秀 ${gradeCount('优秀')} 个、良好 ${gradeCount('良好')} 个、合格 ${gradeCount('合格')} 个、待提升 ${gradeCount('待提升')} 个。</p>
    <div class="pill-grid"><div class="pill-stat"><span>综合均分</span><b>${AVG.comp.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>客观均分</span><b>${AVG.obj.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>满意度均分</span><b>${AVG.sat.toFixed(1)}<em>分</em></b></div><div class="pill-stat"><span>待处理工单</span><b>${pendingCount()}<em>单</em></b></div></div>
    <p>总榜依次为：${COMMUNITIES.map(c => `${c.name.replace('社区', '')} ${c.comp.toFixed(1)}（${c.grade}）`).join('、')}。<strong>${topC.name}</strong>以 ${topC.comp.toFixed(1)} 分居首（客观本底 ${topC.obj.toFixed(1)}、满意度 ${topC.sat.toFixed(1)}）；<strong>${lastC.name}</strong>综合 ${lastC.comp.toFixed(1)} 分居末位，等级「${lastC.grade}」。综合分随满意度提交、工单处置与活动报名实时变化。</p>
    <h2>二、三章与十六项指标表现</h2>
    <p>三章区均分别为：发展 <strong>${CH_AVG.A.toFixed(1)}</strong>、治理 <strong>${CH_AVG.B.toFixed(1)}</strong>、服务 <strong>${CH_AVG.C.toFixed(1)}</strong>，${['A', 'B', 'C'].sort((x, y) => CH_AVG[x] - CH_AVG[y]).map(k => ({ A: '发展', B: '治理', C: '服务' })[k])[0]}章相对偏弱。16 项指标中，「${d.highest.name}」区均最高（${d.highest.mean.toFixed(1)}），「${d.lowest[0].name}」最低（${d.lowest[0].mean.toFixed(1)}），其次为「${d.lowest[1].name}」（${d.lowest[1].mean.toFixed(1)}）和「${d.lowest[2].name}」（${d.lowest[2].mean.toFixed(1)}）。权重最高的「基本公共服务」（${(IND_MAP.C1 || {}).weight} 分）区均 ${indMean('C1').toFixed(1)} 分，其中${worstC1.c.name}仅 ${worstC1.v} 分，为全部社区×指标中的最低值。</p>
    <h2>三、满意度六微指数</h2>
    <p>六微指数区均依次为：${satLine}。${(() => {
      const lo = d.sats[0], hi = d.sats[d.sats.length - 1];
      const idx = SAT_INDICES.map(s => {
        const arr = COMMUNITIES.map(c => ({ c, v: c.satV[s.code] })).sort((a, b) => a.v - b.v);
        return { name: s.name, min: arr[0], max: arr[arr.length - 1], spread: arr[arr.length - 1].v - arr[0].v };
      }).sort((a, b) => b.spread - a.spread)[0];
      return `其中「${lo.name}」区均 ${lo.mean.toFixed(1)} 分最低、「${hi.name}」${hi.mean.toFixed(1)} 分最高；社区间差异最突出的是「${idx.name}」（${idx.min.c.short} ${idx.min.v} 分 — ${idx.max.c.short} ${idx.max.v} 分，极差 ${idx.spread} 分）。`;
    })()}满意度短板更多体现为结构性不均衡，而非整体偏低。</p>
    <h2>四、三条主要问题及证据</h2>
    ${(() => {
      const pairs = [];
      COMMUNITIES.forEach(c => INDICATORS.forEach(it => pairs.push({ c, it, v: c.ind[it.code], gap: c.ind[it.code] - indMean(it.code) })));
      pairs.sort((x, y) => x.gap - y.gap);
      const picked = [], used = new Set();
      for (const p of pairs) { if (used.has(p.c.id)) continue; used.add(p.c.id); picked.push(p); if (picked.length === 3) break; }
      return picked.map((p, i) => {
        const evs = evals.filter(e => e.cid === p.c.id && e.ind === p.it.code).sort((a, b) => (b.time || '').localeCompare(a.time || ''));
        const ev = evs[0], o = ev && ev.order ? orders.find(x => x.id === ev.order) : null;
        const evid = ev ? `本期相关居民上报 ${evs.length} 条，最近一条 ${ev.id}（${esc(ev.loc)}）：“${esc((ev.text || '').slice(0, 40))}${(ev.text || '').length > 40 ? '…' : ''}”${o ? `，已转工单 ${o.id}，当前${o.status}` : `，${ev.status}`}。` : '本期暂无相关居民上报，建议安排现场核验。';
        return `<div class="report-issue"><h4><code>0${i + 1}</code>${p.c.name}：${p.it.name} ${p.v} 分，${p.gap < 0 ? '低于' : '高于'}区均 ${Math.abs(p.gap).toFixed(1)} 分</h4><p>${evid}</p></div>`;
      }).join('');
    })()}
    <h2>五、整改建议与下季度重点</h2>
    <ol class="report-ol">
      <li><strong>抓权重最高的短板：</strong>围绕「基本公共服务」${(IND_MAP.C1 || {}).weight} 分与「形态改善」${(IND_MAP.A1 || {}).weight} 分，建立老旧院落改造、无障碍与适老化、助餐时段延长三张项目清单，明确责任单位与完成时限。</li>
      <li><strong>补「硬件强、体感弱」的落差：</strong>高笋塘、奥林重点提升健康、便利、活力等满意度低位项，把客观达标转化为居民可感知的服务场景。</li>
      <li><strong>把评价闭环跑通：</strong>待响应工单 ${orders.filter(o => o.status === '待响应').length} 单（其中紧急 ${orders.filter(o => o.status === '待响应' && o.urgent === '紧急').length} 单）须按 2 小时 / 24 小时时限接单；待复评工单 ${orders.filter(o => o.status === '待复评').length} 单按时回访，整改后照片比对并经居民复评后再回写指标分。</li>
      <li><strong>先核数据再排名：</strong>各社区通过「数据填报」补齐客观原始值，区级审核后再对外发布正式评价结果。</li>
    </ol>
    <h2>六、数据说明</h2>
    <p>本报告综合分口径：客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%。其中满意度、处置响应、活动参与来自 MySQL 实时业务记录；客观本底（16 项指标）取 2026Q4 指标采集快照，社区填报经区级审核采纳后更新；「公开事实」为公开报道摘录，不折算为本季度得分。</p>` };
}
function renderReports() {
  $('#reportTpl').innerHTML = REPORT_TEMPLATES.map(t => `<div class="tpl-item ${state.reportTpl === t.id ? 'on' : ''}" data-tpl="${t.id}"><span class="tpl-ic">${ic(t.id === 'quarter' ? 'file' : t.id === 'profile' ? 'building' : 'chart')}</span><div><b>${t.name}</b><span>${t.desc}</span></div></div>`).join('');
  $('#reportHist').innerHTML = REPORT_HIST.length
    ? REPORT_HIST.map((h, i) => `<div class="hist-item ${(state.reportHistId ? state.reportHistId === h.id : i === 0) ? 'on' : ''}" data-hist="${esc(h.id)}"><b><i style="background:${i === 0 ? 'var(--teal)' : 'var(--t4)'}"></i>${esc(h.name)}</b><span>${esc(h.time)} · ${esc(h.note || '')}</span></div>`).join('')
    : '<div class="empty" style="padding:14px 8px;color:var(--t3);font-size:12px;line-height:1.7">暂无生成的版本记录。<br>点击右上角「按当前数据重新生成」，系统会把本次报告正文快照写入 qh_app_config.reportHist（保留最近 5 个版本）。</div>';
  if (state.reportTpl === 'profile') {
    if (!$('#reportComPick')) {
      const wrap = document.createElement('div');
      wrap.id = 'reportComRow';
      wrap.style.cssText = 'padding:11px 16px;border-bottom:1px solid var(--line-2);display:flex;align-items:center;gap:9px;font-size:12.5px;color:var(--t2)';
      wrap.innerHTML = '专报对象：<select class="select" id="reportComPick" style="width:150px;height:32px;font-size:12.5px">' + COMMUNITIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('') + '</select><span class="muted" style="font-size:11.5px">切换后自动重新生成</span>';
      $('.report-toolbar').after(wrap);
      $('#reportComPick').value = state.reportCom;
      $('#reportComPick').onchange = e => { state.reportCom = e.target.value; state.reportHistId = null; renderReports(); };
    } else { $('#reportComPick').value = state.reportCom; }
  } else { const row = $('#reportComRow'); if (row) row.remove(); }
  const snap = state.reportHistId ? REPORT_HIST.find(h => h.id === state.reportHistId) : null;
  const r = snap && snap.html ? { title: snap.title || snap.name, meta: snap.meta || '', html: snap.html } : buildReport(state.reportTpl);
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
  const prof = aiProfile();
  state.qa.msgs = [{ role: 'ai', html: esc(prof ? prof.greeting : '你好，我是区级治理参谋。') }];
  state.qa.sources = KB[0].sources; state.qa.cases = KB[0].cases;
  const qe = $('#qaEngine'); if (qe && prof) qe.textContent = '全区实时评分、工单与情绪数据 + 评价知识库 · ' + prof.engine;
  renderQA();
  $('#qaChips').innerHTML = (prof ? prof.suggestions : KB_SUGGESTIONS).map(q => `<button class="qa-chip" data-qa-ask="${esc(q)}">${esc(q)}</button>`).join('');
  if (state.qaBound) return;
  state.qaBound = true;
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
  $('#qaSources').innerHTML = state.qa.sources.length ? state.qa.sources.map(s => `<div class="qa-src" data-sid="${s.id || ''}"><div><span class="no">${s.no}</span><b>${esc(s.title)}</b></div><div class="meta"><span>${esc(s.meta || '')}</span></div></div>`).join('') : '<div class="empty" style="padding:14px 8px">暂无引用</div>';
  $('#qaCases').innerHTML = state.qa.cases.length ? state.qa.cases.map(c => `<div class="qa-case"><i></i><span>${c}</span></div>`).join('') : '<div class="empty" style="padding:14px 8px">暂无相关案例</div>';
}
function askQA(text) {
  if (state.qa.busy) return;
  state.qa.msgs.push({ role: 'user', html: esc(text), text });
  state.qa.busy = true; renderQA();
  const history = state.qa.msgs.filter(m => m.text).slice(-10).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
  apiSend('POST', '/api/ai/chat', { messages: history }).then(res => {
    state.qa.msgs.push({ role: 'ai', html: aiMd(res.answer) + `<div class="ai-meta">${esc(res.engine || '')}</div>`, text: res.answer });
    state.qa.sources = (res.sources || []).map((t, i) => ({ no: i + 1, title: t, meta: i === 0 ? '系统实时数据' : '评价知识库' }));
    const kb = KB.find(k => (res.sources || []).some(t => t.includes(k.q || '@@')));
    state.qa.cases = kb ? kb.cases : [];
  }).catch(err => {
    state.qa.msgs.push({ role: 'ai', html: esc('暂时无法回答：' + err.message) });
  }).finally(() => { state.qa.busy = false; renderQA(); });
}

/* ==========================================================================
   各端 AI 助手（浮窗）：同一大模型，按登录身份切换角色与可见数据
   ========================================================================== */
function aiProfile(force) {
  if (!state.session) return null;
  if (state.ai && state.ai.profile && !force) return state.ai.profile;
  try {
    const p = apiSync('GET', '/api/ai/profile');
    state.ai = state.ai || { msgs: [], busy: false };
    state.ai.profile = p;
    return p;
  } catch (e) { return null; }
}
function aiMd(t) {
  const lines = esc(String(t || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').split('\n');
  let html = '', inList = false;
  for (const raw of lines) {
    const l = raw.trim();
    const m = l.match(/^(?:[-•·*]|\d+[.、)])\s*(.+)$/);
    if (m) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${m[1]}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (/^#{1,4}\s/.test(l)) { html += `<p><b>${l.replace(/^#{1,4}\s/, '')}</b></p>`; continue; }
    if (l) html += `<p>${l}</p>`;
  }
  if (inList) html += '</ul>';
  return html;
}
function aiSync() {
  const fab = $('#aiFab'); if (!fab) return;
  const on = !!state.session && state.page !== 'qa';
  fab.style.display = on ? '' : 'none';
  if (!on) aiOpen(false);
  const p = state.session ? aiProfile() : null;
  if (p) $('#aiFabLabel').textContent = p.name.replace(/^青禾 · /, '');
}
function aiOpen(open) {
  const panel = $('#aiPanel'); if (!panel) return;
  state.ai = state.ai || { msgs: [], busy: false };
  state.ai.open = open;
  panel.classList.toggle('open', !!open);
  panel.setAttribute('aria-hidden', open ? 'false' : 'true');
  $('#aiFab').classList.toggle('on', !!open);
  if (open) { aiRender(); setTimeout(() => { const i = $('#aiInput'); if (i) i.focus(); }, 60); }
}
function aiRender() {
  const p = aiProfile(); if (!p) return;
  const st = state.ai;
  $('#aiName').textContent = p.name;
  $('#aiEngine').textContent = `${p.title} · ${p.engine}`;
  let html = `<div class="ai-msg ai"><div class="ai-bubble">${esc(p.greeting)}</div></div>`;
  html += st.msgs.map(m => `<div class="ai-msg ${m.role}"><div class="ai-bubble">${m.role === 'ai' ? aiMd(m.text) + (m.sources && m.sources.length ? `<div class="ai-src">${ic('book')}${m.sources.map(esc).join(' · ')}</div>` : '') : esc(m.text)}</div></div>`).join('');
  if (st.busy) html += `<div class="ai-msg ai"><div class="ai-bubble"><span class="qa-typing"><i></i><i></i><i></i></span></div></div>`;
  const body = $('#aiBody'); body.innerHTML = html; body.scrollTop = body.scrollHeight;
  $('#aiChips').innerHTML = st.msgs.length ? '' : p.suggestions.map(q => `<button type="button" data-ai-ask="${esc(q)}">${esc(q)}</button>`).join('');
}
function aiAsk(text) {
  const st = state.ai; if (!text || st.busy) return;
  st.msgs.push({ role: 'user', text });
  st.busy = true; aiRender();
  const history = st.msgs.slice(-10).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
  apiSend('POST', '/api/ai/chat', { messages: history })
    .then(res => st.msgs.push({ role: 'ai', text: res.answer, sources: res.sources }))
    .catch(err => st.msgs.push({ role: 'ai', text: '暂时无法回答：' + err.message }))
    .finally(() => { st.busy = false; aiRender(); });
}
function bindAi() {
  const fab = $('#aiFab'); if (!fab) return;
  fab.addEventListener('click', () => aiOpen(!(state.ai && state.ai.open)));
  $('#aiClose').addEventListener('click', () => aiOpen(false));
  $('#aiClear').addEventListener('click', () => { if (state.ai) { state.ai.msgs = []; aiRender(); } });
  $('#aiForm').addEventListener('submit', e => { e.preventDefault(); const i = $('#aiInput'); const v = i.value.trim(); if (!v) return; i.value = ''; aiAsk(v); });
  $('#aiInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#aiForm').requestSubmit(); } });
  $('#aiChips').addEventListener('click', e => { const b = e.target.closest('[data-ai-ask]'); if (b) aiAsk(b.dataset.aiAsk); });
}

/* ==========================================================================
   系统设置
   ========================================================================== */
/* ==========================================================================
   社区活动（社区端图片卡片 + 社区工作台发布/管理本社区活动；区级总评端不单列活动模块）
   ========================================================================== */
const ACT_CATS = ['志愿服务', '议事协商', '文化节庆', '环境整治', '关爱服务', '亲子课堂', '安全演练', '绿色共治', '商圈共治'];
const ACT_COVERS = [
  ['/media/activities/act-volunteer.jpg', '志愿服务'],
  ['/media/activities/act-meeting.jpg', '议事协商'],
  ['/media/activities/act-festival.jpg', '文化节庆'],
  ['/media/activities/act-garden.jpg', '绿色共治'],
  ['/media/activities/act-cleanup.jpg', '环境整治'],
  ['/media/activities/act-elder.jpg', '关爱服务'],
  ['/media/activities/act-children.jpg', '亲子课堂'],
  ['/media/activities/act-fire.jpg', '安全演练'],
  ['/media/activities/act-garbage.jpg', '绿色共治'],
  ['/media/activities/act-market.jpg', '商圈共治']
];

function canPublishActivity() { return isCadmin(); }
/* 活动管理卡片所在页面重绘（已迁入社区端 · 社区管理） */
function renderActHost() { if (state.page === 'resident') renderResident(); else if (state.page === 'cadmin') renderCadmin(); else if (state.page === 'worker') renderWorker(); }

function actCard(a, me, compact, admin) {
  const c = COM_MAP[a.cid] || {};
  const st = a.status || '报名中';
  const cancelled = !!a.cancelled || st === '已下架';
  const upcoming = st === '报名中';
  const live = st === '进行中';
  const signed = !!(me && (a.signupUids || []).includes(me.uid));
  const full = (a.signupCount || 0) >= (a.capacity || 0);
  let btn = '';
  if (admin) {
    /* 社区工作台管理视图：状态标签 + （仅社区管理员可见）编辑 / 下架 / 重新上架 */
    const stTag = cancelled
      ? `<span class="tag tag-gray">${ic('x')}已下架</span>`
      : live
        ? `<span class="tag tag-sky tag-dot">进行中</span>`
        : upcoming
          ? `<span class="tag ${full ? 'tag-amber' : 'tag-green'} tag-dot">${full ? '名额已满' : '报名中'}</span>`
          : `<span class="tag tag-gray">${ic('check')}已举办</span>`;
    const ops = [];
    if (canPublishActivity()) {
      if (cancelled) {
        ops.push(`<button type="button" class="btn btn-outline btn-sm" data-act-online="${a.id}">${ic('refresh')}重新上架</button>`);
      } else if (st !== '已举办') {
        ops.push(`<button type="button" class="btn btn-outline btn-sm" data-act-edit="${a.id}">${ic('edit')}编辑</button>`);
        ops.push(`<button type="button" class="btn btn-ghost btn-sm" data-act-offline="${a.id}">${ic('x')}下架</button>`);
      }
    }
    btn = `${stTag}${ops.length ? `<span class="rw-act-ops">${ops.join('')}</span>` : ''}`;
  } else if (compact) {
    btn = `<span style="font-size:10.5px;color:var(--t3)">${upcoming ? '仅本社区居民可报名' : esc(st)}</span>`;
  } else if (upcoming) {
    btn = signed
      ? `<button type="button" class="btn btn-soft btn-sm" data-act-cancel-sign="${a.id}" title="点击取消报名">${ic('check')}已报名 · 取消报名</button>`
      : `<button type="button" class="btn btn-primary btn-sm" data-act-sign="${a.id}" ${full ? 'disabled' : ''}>${full ? '名额已满' : ic('plus') + '立即报名'}</button>`;
  } else if (live) {
    btn = `<span class="rw-state live">${ic('clock')}${signed ? '已报名 · 进行中' : '进行中'}</span>`;
  } else if (cancelled) {
    btn = `<span class="rw-state done">${ic('x')}已下架</span>`;
  } else {
    btn = `<span class="rw-state done">${ic('check')}已举办</span>`;
  }
  /* 社区管理员在社区端活动列表里直接管理（与居民看到的是同一份列表，不再单独做一个管理页） */
  if (!admin && !compact && canPublishActivity()) {
    const mops = cancelled
      ? [`<button type="button" class="btn btn-outline btn-sm" data-act-online="${a.id}">${ic('refresh')}重新上架</button>`]
      : st !== '已举办' ? [`<button type="button" class="btn btn-ghost btn-sm" data-act-edit="${a.id}" title="编辑">${ic('edit')}</button>`, `<button type="button" class="btn btn-ghost btn-sm" data-act-offline="${a.id}" title="下架">${ic('x')}</button>`] : [];
    if (mops.length) btn += `<span class="rw-act-ops">${mops.join('')}</span>`;
  }
  const signNames = (admin || (!compact && canPublishActivity())) ? (a.signupUids || []).map(uid => accountLabel(uid)).filter(Boolean) : [];
  return `<div class="rw-act-card${cancelled ? ' off' : ''}">
    <div class="rw-act-cover" data-photo-view="${esc(a.cover)}" title="点击查看大图">
      <img src="${esc(a.cover)}" alt="${esc(a.title)}" loading="lazy">
      <div class="rw-act-tags">
        <span class="rw-act-pill cat">${esc(a.category || '社区活动')}</span>
        ${!admin ? `<span class="rw-act-pill ${upcoming ? 'open' : live ? 'live' : 'done'}">${esc(st)}</span>` : ''}
        ${compact ? `<span class="rw-act-pill">${esc(c.short || '')}社区</span>` : ''}
      </div>
      ${signed ? `<span class="rw-act-signup-badge ok">${ic('check')}已报名</span>` : ((a.signupCount || 0) > 0 ? `<span class="rw-act-signup-badge">${ic('users')}${a.signupCount} 人已报名</span>` : '')}
    </div>
    <div class="rw-act-body">
      <div class="rw-act-title">${esc(a.title)}</div>
      <div class="rw-act-sum">${esc(a.summary)}</div>
      <div class="rw-act-meta">
        <span>${ic('calendar')}${esc(a.heldAt)}</span>
        <span>${ic('pin')}${esc(a.location)}</span>
        ${compact ? '' : `<span>${ic('building')}${esc(a.host || '')}</span>`}
      </div>
      ${signNames.length ? `<div class="ac-sign-names">已报名：${signNames.map(n => `<i>${esc(n)}</i>`).join('')}${(a.signupCount > signNames.length) ? `<span>等 ${a.signupCount} 人</span>` : ''}</div>` : ''}
      <div class="rw-act-foot">
        <div class="rw-act-count">已报名 <b>${a.signupCount || 0}</b><i> / ${a.capacity || '不限'} 人</i></div>
        ${btn}
      </div>
    </div>
  </div>`;
}

/* 社区端活动：每个社区端只展示本社区活动（不再展示其他社区活动） */
function residentActivitiesHtml(c) {
  const r = state.resident;
  const mgr = canPublishActivity();
  if (mgr) loadAccounts(false);
  const mineActs = ACTIVITIES
    .filter(a => a.cid === c.id && (mgr || (!a.cancelled && a.status !== '已下架')))
    .sort((a, b) => String(b.heldAt || '').localeCompare(String(a.heldAt || '')));
  const openCount = mineActs.filter(a => a.status === '报名中').length;
  return `<div class="rw-acts" id="rsActivities">
    <div class="rw-acts-head">
      <div><b>${ic('calendar')}社区活动 · 邻里风采</b><span>${esc(c.name)}的活动与报名 · 本社区端仅展示本社区活动（共 ${mineActs.length} 场），报名实时写入数据库</span></div>
      <div style="display:flex;gap:8px;align-items:center"><span class="tag tag-teal tag-dot">${openCount} 场可报名</span>${mgr ? `<button type="button" class="btn btn-primary btn-sm" id="wActNewBtn">${ic(state.act.form ? 'x' : 'plus')}${state.act.form ? '收起表单' : '发布活动'}</button>` : ''}</div>
    </div>
    ${mgr && state.act.form ? `<div style="padding:0 18px">${activityFormHtml()}</div>` : ''}
    <div class="rw-act-block">
      <div class="rw-act-block-h"><b>${esc(c.short)}社区活动（${mineActs.length} 场）</b><span>点击图片可查看大图</span></div>
      ${mineActs.length
        ? `<div class="rw-act-grid">${mineActs.map(a => actCard(a, r, false, false)).join('')}</div>`
        : '<div class="rw-empty-acts">本社区暂未发布活动，社区工作人员发布后会在这里显示，敬请期待</div>'}
    </div>
  </div>`;
}

function signupActivity(id) {
  const r = state.resident;
  if (!r.uid) { toast('请先登录居民账号', { warn: true }); openLogin('resident'); return; }
  const a = ACTIVITIES.find(x => x.id === id);
  const title = a ? a.title : '社区活动';
  apiSend('POST', `/api/activities/${id}/signup`, {}).then(res => {
    if (res && res.activity) {
      const i = ACTIVITIES.findIndex(x => x.id === id);
      if (i >= 0) ACTIVITIES[i] = res.activity;
    }
    refreshScores();
    renderResident();
    const cm = COM_MAP[r.cid];
    toast(res.already ? `您已报名「${title}」，无需重复报名` : `报名成功：${title}，已计入${cm.short}社区活动参与分（本社区综评 ${cm.comp.toFixed(1)} 分）`);
  }).catch(err => toast('报名失败：' + err.message, { warn: true }));
}

/* 居民取消本人报名（活动开始前） */
function cancelSignup(id) {
  const r = state.resident;
  const a = ACTIVITIES.find(x => x.id === id);
  apiSend('DELETE', `/api/activities/${id}/signup`, {}).then(res => {
    if (res && res.activity) {
      const i = ACTIVITIES.findIndex(x => x.id === id);
      if (i >= 0) ACTIVITIES[i] = res.activity;
    }
    refreshScores();
    renderResident();
    const cm = COM_MAP[r.cid];
    toast(`已取消报名：${a ? a.title : '社区活动'}${cm && cm.live ? '（' + cm.short + '社区活动参与分 ' + cm.live.parts.act.score.toFixed(1) + '）' : ''}`);
  }).catch(err => toast('取消报名失败：' + err.message, { warn: true }));
}

function loadAccounts(force) {
  if (state.accounts && !force) return state.accounts;
  try {
    const res = apiSync('GET', '/api/auth/accounts');
    if (res && res.ok) state.accounts = res;
  } catch (e) { /* 账号接口异常时不影响页面其他部分 */ }
  return state.accounts;
}
function accountLabel(uid) {
  const list = (state.accounts && state.accounts.list) || [];
  const a = list.find(x => x.id === uid);
  return a ? a.name : null;
}

function actDefaultTime() {
  const d = new Date(Date.now() + 3 * 86400000);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T09:30`;
}

function activityFormHtml() {
  const cid = workerCid();
  const cm = COM_MAP[cid] || { name: cid, short: cid };
  const ed = state.act.editId ? ACTIVITIES.find(a => a.id === state.act.editId) : null;
  const curCat = ed ? (ed.category || '志愿服务') : state.act.cat;
  const curCover = ed ? (ed.cover || state.act.cover) : state.act.cover;
  const curTime = ed && ed.heldAt ? String(ed.heldAt).replace(' ', 'T') : actDefaultTime();
  const curStored = ed ? (ed.storedStatus || '') : '';
  return `<div class="ac-form" id="actForm">
    <div class="ac-form-h"><b>${ic(ed ? 'edit' : 'plus')}${ed ? '编辑本社区活动' : '发布本社区活动'}</b><span>${ed ? '保存后立即更新 MySQL 的 qh_activity 表' : '发布到 ' + esc(cm.name) + ' · 立即写入 MySQL 的 qh_activity 表'}，${esc(cm.short)}社区端「社区活动」与居民报名实时生效</span></div>
    <div class="ac-form-grid">
      <div class="ac-field"><label>活动标题 *</label><input class="input" id="afTitle" maxlength="60" placeholder="如：周末邻里议事会" value="${esc(ed ? ed.title : '')}"></div>
      <div class="ac-field"><label>活动类别</label><select id="afCat">${ACT_CATS.map(c => `<option ${c === curCat ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="ac-field"><label>活动时间 *</label><input class="input" id="afTime" type="datetime-local" value="${esc(curTime)}"></div>
      <div class="ac-field"><label>活动地点 *</label><input class="input" id="afLoc" maxlength="80" placeholder="如：社区党群服务中心广场" value="${esc(ed ? ed.location : '')}"></div>
      <div class="ac-field"><label>主办单位</label><input class="input" id="afHost" maxlength="60" placeholder="默认：社区居委会" value="${esc(ed ? (ed.host || '') : '')}"></div>
      <div class="ac-field"><label>报名名额</label><input class="input" id="afCap" type="number" min="5" max="500" value="${ed ? (ed.capacity || 30) : 30}"></div>
      <div class="ac-field"><label>状态</label><select id="afStatus">
        <option value="" ${curStored ? '' : 'selected'}>按活动时间自动判断</option>
        <option value="报名中" ${curStored === '报名中' ? 'selected' : ''}>报名中</option>
        <option value="已举办" ${curStored === '已举办' ? 'selected' : ''}>已举办（提前截止报名）</option>
      </select></div>
      <div class="ac-field full"><label>活动简介 *</label><textarea id="afSum" maxlength="300" placeholder="用一两句话说明活动内容、参与方式和亮点…">${esc(ed ? ed.summary : '')}</textarea></div>
      <div class="ac-field full"><label>封面图片（点击选择）</label>
        <div class="ac-covers" id="afCovers">${ACT_COVERS.map(([u, label]) => `<button type="button" class="ac-cover-pick ${curCover === u ? 'on' : ''}" data-act-cover="${u}" title="${label}"><img src="${u}" alt="${label}"></button>`).join('')}</div>
        <div class="ac-hint">图片位于 static/media/activities/，随 jar 一起发布，不依赖外网。</div>
      </div>
    </div>
    <div class="ac-form-actions"><button type="button" class="btn btn-outline" data-act-cancel>取消</button><button type="button" class="btn btn-primary" data-act-submit>${ic('check')}${ed ? '保存修改' : '发布活动'}</button></div>
  </div>`;
}

/* 社区工作台 · 本社区活动（发布 / 编辑 / 上下架 / 本社区活动列表；区级总评端不再单列活动模块） */
function workerActivitiesHtml() {
  const cid = workerCid();
  const cm = COM_MAP[cid] || { name: cid, short: cid };
  const canPub = canPublishActivity();
  loadAccounts(false);
  const all = ACTIVITIES.filter(a => a.cid === cid).sort((a, b) => String(b.heldAt || '').localeCompare(String(a.heldAt || '')));
  const cancelledCount = all.filter(a => a.cancelled || a.status === '已下架').length;
  const active = all.filter(a => !(a.cancelled || a.status === '已下架'));
  const upcoming = active.filter(a => a.status === '报名中').length;
  const live = active.filter(a => a.status === '进行中').length;
  const totalSignup = active.reduce((n, a) => n + (a.signupCount || 0), 0);
  const u = (state.session && state.session.user) || {};
  const gate = canPub ? '' : `<span class="tag tag-amber">${ic('info')}当前账号 ${esc(u.name || '')}（${esc(u.role || '')}）· 仅社区管理员可发布 / 编辑本社区活动</span>`;
  return `<div class="card ww-card" id="wwActivities" style="margin-top:16px">
    <div class="card-h">
      <div><div class="card-title">本社区活动</div><div class="card-sub">${esc(cm.name)} · 仅本社区端可见 · 活动状态按时间自动切换（报名中 → 进行中 → 已举办）· 活动场次与居民报名实时计入社区活动参与分（10%）</div></div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="tag tag-teal">${active.length} 场有效${live ? ` · ${live} 场进行中` : ''} · ${upcoming} 场报名中 · ${totalSignup} 人次报名${cancelledCount ? ` · ${cancelledCount} 场已下架` : ''}</span>
        ${canPub
          ? `<button type="button" class="btn btn-primary btn-sm" id="wActNewBtn">${ic(state.act.form ? 'x' : 'plus')}${state.act.form ? '收起表单' : '发布本社区活动'}</button>`
          : ''}
      </div>
    </div>
    <div class="card-b">
      ${gate ? `<div class="ac-gate">${gate}</div>` : ''}
      ${state.act.form && canPub ? activityFormHtml() : ''}
      <div class="ac-grid">${all.map(a => actCard(a, null, false, true)).join('') || '<div class="rw-empty-acts" style="grid-column:1/-1">本社区暂未发布活动，点击右上角「发布本社区活动」新增，发布后本社区端实时可见</div>'}</div>
    </div>
  </div>`;
}

function publishActivity() {
  if (!canPublishActivity()) { toast('仅社区管理员可发布或编辑本社区活动', { warn: true }); return; }
  const val = id => (($('#' + id) || {}).value || '').trim();
  const cid = workerCid();
  const editId = state.act.editId || null;
  const title = val('afTitle'), category = ($('#afCat') || {}).value || '志愿服务';
  const rawTime = val('afTime').replace('T', ' ');
  const location = val('afLoc'), host = val('afHost'), summary = val('afSum');
  const capacity = Number(val('afCap') || 30);
  const status = ($('#afStatus') || {}).value || '';
  if (title.length < 2) { toast('请填写活动标题（至少 2 个字符）', { warn: true }); return; }
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(rawTime)) { toast('请选择活动时间', { warn: true }); return; }
  if (location.length < 2) { toast('请填写活动地点', { warn: true }); return; }
  if (summary.length < 4) { toast('请填写活动简介（至少 4 个字符）', { warn: true }); return; }
  if (!(capacity >= 5 && capacity <= 500)) { toast('报名名额需在 5—500 人之间', { warn: true }); return; }
  const payload = { cid, title, category, heldAt: rawTime, location, host, capacity, summary, cover: state.act.cover, status };
  const req = editId
    ? apiSend('PUT', '/api/activities/' + editId, payload)
    : apiSend('POST', '/api/activities', payload);
  req.then(a => {
    const i = ACTIVITIES.findIndex(x => x.id === a.id);
    if (i >= 0) ACTIVITIES[i] = a; else ACTIVITIES.unshift(a);
    state.act.form = false; state.act.editId = null;
    refreshScores();
    renderActHost();
    const cm = COM_MAP[cid];
    const scoreTip = cm && cm.live ? '；' + cm.short + '社区活动参与分 ' + cm.live.parts.act.score.toFixed(1) : '';
    toast(editId
      ? `活动已更新：${a.title}（${a.status}）${scoreTip}`
      : `活动已发布：${a.title}（${a.status}），已同步到${cm ? cm.short : ''}社区端${scoreTip}`);
  }).catch(err => toast((editId ? '保存失败：' : '发布失败：') + err.message, { warn: true }));
}

function renderSettings(tab) {
  state.setTab = tab;
  $$('#setMenu .set-item').forEach(x => x.classList.toggle('active', x.dataset.set === tab));
  const panel = $('#setPanel');
  if (tab === 'model') {
    const mc = MODEL_CONFIG || {};
    const opts = (cur, list) => list.map(x => `<option${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join('');
    const swRow = (k, label, sub) => `<div class="switch-row"><div><b>${label}</b><span>${sub}</span></div><span class="switch ${mc[k] ? 'on' : ''}" data-switch data-key="${k}"></span></div>`;
    panel.innerHTML = `<div class="set-title">模型配置</div><div class="set-desc">上报识别、情绪识别、整改照片比对和各端助手共用一套大模型接入；密钥只保存在服务器环境变量或本地配置文件里，页面不显示。</div>
      <div class="llm-status" id="llmStatus"><div class="rw-empty">读取接入状态…</div></div>
      <div class="set-title" style="margin-top:22px;font-size:14px">识别策略</div>
      <div class="set-form">
        <div class="field"><label>置信度阈值</label><div class="weight-input-row"><input class="input" id="setConfInput" value="${Number(mc.confThreshold || 0.75).toFixed(2)}" style="font-family:var(--font-num)"><input type="range" class="range" id="setConfRange" min="0.5" max="0.95" step="0.01" value="${Number(mc.confThreshold || 0.75)}"></div><div class="hint">识别把握低于阈值的上报进入「待复核」</div></div>
        <div class="field full">${swRow('autoManual', '低置信度转人工复核', '开启后，低于阈值的上报不进入「待立案」，先由工作人员复核识别结果')}</div>
      </div>
      <div class="set-actions"><button class="btn btn-primary" id="setModelSave">${ic('check')}保存策略</button></div>`;
    const ci = $('#setConfInput'), cr = $('#setConfRange');
    const sync = () => { const p = (cr.value - 0.5) / 0.45 * 100; cr.style.setProperty('--pct', p + '%'); };
    cr.oninput = () => { ci.value = Number(cr.value).toFixed(2); sync(); };
    ci.onchange = () => { const v = Math.max(0.5, Math.min(0.95, Number(ci.value) || 0.75)); ci.value = v.toFixed(2); cr.value = v; sync(); };
    sync();
    $('#setModelSave').onclick = () => {
      const sw = k => { const el = panel.querySelector(`[data-key="${k}"]`); return el ? el.classList.contains('on') : false; };
      const payload = { ...(MODEL_CONFIG || {}), confThreshold: Math.max(0.5, Math.min(0.95, Number($('#setConfInput').value) || 0.75)), autoManual: sw('autoManual') };
      apiSend('PUT', '/api/settings/modelConfig', payload)
        .then(res => { MODEL_CONFIG = res.value || payload; toast('识别策略已保存，新上报立即生效'); })
        .catch(err => toast('保存失败：' + err.message, { warn: true }));
    };
    const drawStatus = st => {
      const box = $('#llmStatus'); if (!box) return;
      const sel = (id, cur, list) => `<select class="select" id="${id}">${[...new Set([cur, ...list].filter(Boolean))].map(v => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
      box.innerHTML = `
        <div class="llm-head"><span class="llm-dot ${st.enabled ? 'on' : ''}"></span><b>${st.enabled ? '已连接' : st.keyConfigured ? '配置不完整' : '未配置密钥'}</b><span>${esc(st.provider || '')}</span><code>${esc(st.baseUrl || '')}</code></div>
        <div class="set-form">
          <div class="field"><label>文本模型（上报识别、情绪、助手）</label>${sel('setText', st.model, st.textModels || [])}</div>
          <div class="field"><label>视觉模型（带照片的识别、整改比对）</label>${sel('setVision', st.visionModel, st.visionModels || [])}</div>
        </div>
        <div class="llm-stats">
          <div><span>本次启动调用</span><b>${st.calls || 0}<em>次</em></b></div>
          <div><span>失败</span><b>${st.fails || 0}<em>次</em></b></div>
          <div><span>最近一次耗时</span><b>${st.lastLatencyMs >= 0 ? (st.lastLatencyMs / 1000).toFixed(1) : '—'}<em>${st.lastLatencyMs >= 0 ? '秒' : ''}</em></b></div>
          <div><span>最近调用</span><b style="font-size:13px">${esc(st.lastAt || '—')}</b><i>${esc(st.lastModel || '')}</i></div>
        </div>
        ${st.lastError ? `<div class="notice" style="margin-top:10px">${ic('alert', 'ic-16')}<div>最近一次错误：${esc(st.lastError)}</div></div>` : ''}
        ${!st.enabled ? `<div class="notice" style="margin-top:10px">${ic('info', 'ic-16')}<div>未连接时自动使用${esc(st.fallback || '规则引擎')}。在启动目录的 qh-secret.properties 写入 qingheping.llm.api-key，或设置环境变量 QH_LLM_API_KEY 后重启。</div></div>` : ''}
        <div class="set-actions"><button class="btn btn-primary" id="llmSave">${ic('check')}切换模型</button><button class="btn btn-outline" id="llmTest" ${st.enabled ? '' : 'disabled'}>${ic('bolt')}连接测试</button><span class="llm-test" id="llmTestOut"></span></div>`;
      $('#llmSave').onclick = () => apiSend('PUT', '/api/ai/model', { model: $('#setText').value, visionModel: $('#setVision').value })
        .then(res => { drawStatus(res); toast('模型已切换并保存'); }).catch(err => toast('切换失败：' + err.message, { warn: true }));
      $('#llmTest').onclick = () => {
        const out = $('#llmTestOut'); out.textContent = '测试中…';
        apiSend('POST', '/api/ai/test', {}).then(r => {
          out.innerHTML = r.ok ? `<b style="color:#17A673">正常</b> · ${esc(r.model)} · ${(r.ms / 1000).toFixed(1)} 秒 · “${esc(r.reply)}”` : `<b style="color:#D2452B">失败</b> · ${esc(r.reply)}`;
          apiSend('GET', '/api/ai/status').then(drawStatus).catch(() => {});
        }).catch(err => { out.textContent = '测试失败：' + err.message; });
      };
    };
    apiSend('GET', '/api/ai/status').then(drawStatus).catch(err => { const b = $('#llmStatus'); if (b) b.innerHTML = `<div class="rw-empty">读取失败：${esc(err.message)}</div>`; });
  } else if (tab === 'org') {
    const accRes = loadAccounts(true);
    const accList = (accRes && accRes.list) || [];
    const cntRole = r => accList.filter(a => a.role === r).length;
    const builtinCnt = accList.filter(a => a.builtin).length;
    const regCnt = accList.filter(a => !a.builtin && a.role === 'resident').length;
    const builtinRes = accList.filter(a => a.builtin && a.role === 'resident').length;
    const roleText = { admin: '区级总评端', worker: '工作人员端', resident: '社区端' };
    const roleTagCls = { admin: 'tag-sky', worker: 'tag-violet', resident: 'tag-green' };
    panel.innerHTML = `<div class="set-title">组织与权限</div>
      <div class="set-desc">账号统一存储在 MySQL 的 qh_account 表：区级总评端、工作人员端与社区管理员账号由数据库内置，不开放注册；仅社区端开放自助注册。</div>
      <div class="notice teal" style="margin-bottom:12px">${ic('info', 'ic-16')}<div>当前登录：<b>${esc(currentUser().name)}</b>（${esc(currentUser().role)}）· 账号总数 <b>${accList.length}</b> 个：内置 <b>${builtinCnt}</b> 个（区级总评端 ${cntRole('admin')} / 社区工作台 ${cntRole('worker')} / 预置居民 ${builtinRes}），居民自助注册 <b>${regCnt}</b> 个。数据来自 <code style="font-family:var(--font-num);font-size:11.5px">GET /api/auth/accounts</code>，注册后即时刷新。</div></div>
      <div class="acc-summary">
        <div class="acc-sum-card"><b>${cntRole('admin')}</b><span>区级总评端内置账号</span></div>
        <div class="acc-sum-card"><b>${cntRole('worker')}</b><span>工作人员端内置账号</span></div>
        <div class="acc-sum-card"><b>${cntRole('resident')}</b><span>居民账号（预置 ${builtinRes} + 注册 ${regCnt}）</span></div>
        <div class="acc-sum-card"><b>${builtinCnt}</b><span>数据库内置账号合计</span></div>
      </div>
      <table class="tbl acc-table"><thead><tr><th style="width:170px">账号（登录名）</th><th style="width:70px">姓名</th><th>角色</th><th style="width:100px">所属社区</th><th style="width:96px">来源</th><th style="width:130px">内置 / 注册时间</th><th style="width:120px">最近登录</th></tr></thead><tbody>
      ${accList.map(a => `<tr>
        <td><code>${esc(a.account)}</code></td>
        <td><b>${esc(a.name)}</b></td>
        <td><span class="tag ${roleTagCls[a.role] || 'tag-gray'}">${roleText[a.role] || a.role} · ${esc(a.roleLabel || '')}</span></td>
        <td>${esc(a.community || '全区')}</td>
        <td>${a.builtin ? '<span class="tag tag-teal">数据库内置</span>' : '<span class="tag tag-amber">居民自助注册</span>'}</td>
        <td class="num" style="color:var(--t2)">${esc(a.createdAt || '—')}</td>
        <td class="num" style="color:var(--t2)">${esc(a.lastLoginAt || '尚未登录')}</td>
      </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--t3);padding:18px">暂无账号数据</td></tr>'}
      </tbody></table>
      <div class="set-actions"><button type="button" class="btn btn-primary" data-acc-refresh>${ic('refresh')}刷新账号列表</button><span class="ac-hint" style="align-self:center;margin-left:4px">区级总评端 / 社区工作台账号由后端初始化内置；居民在社区端注册成功后立即入库，并实时出现在本表。</span></div>`;
  } else if (tab === 'threshold') {
    const th = THRESHOLDS;
    const counts = { '优秀': COMMUNITIES.filter(c => c.grade === '优秀').length, '良好': COMMUNITIES.filter(c => c.grade === '良好').length, '合格': COMMUNITIES.filter(c => c.grade === '合格').length, '待提升': COMMUNITIES.filter(c => c.grade === '待提升').length };
    panel.innerHTML = `<div class="set-title">等级与阈值</div><div class="set-desc">保存后写入 qh_app_config.gradeThresholds：等级判定立即生效（综合分与排名同步更新）；工单响应时限在新建工单时生效，复评期在拍照办结时写入。</div>
      <div class="grade-boxes">
        <div class="grade-box"><div class="gb-t"><i style="background:#0E9E8C"></i>优秀</div><div class="gb-range">综合得分 ≥</div><input class="input" id="setEx" value="${th.excellent}"><div class="cnt">当前 ${counts['优秀']} 个社区</div></div>
        <div class="grade-box"><div class="gb-t"><i style="background:#3B82F6"></i>良好</div><div class="gb-range">综合得分 ≥</div><input class="input" id="setGood" value="${th.good}"><div class="cnt">当前 ${counts['良好']} 个社区</div></div>
        <div class="grade-box"><div class="gb-t"><i style="background:#EFA13B"></i>合格</div><div class="gb-range">综合得分 ≥</div><input class="input" id="setPass" value="${th.pass}"><div class="cnt">当前 ${counts['合格']} 个社区</div></div>
        <div class="grade-box"><div class="gb-t"><i style="background:#EF6A4C"></i>待提升</div><div class="gb-range">综合得分 &lt;</div><input class="input" value="${th.pass}" disabled style="background:#F5FAF9"><div class="cnt">当前 ${counts['待提升']} 个社区</div></div>
      </div>
      <div class="sec-label" style="margin-top:20px">工单时限规则</div>
      <div class="rule-item"><b>紧急工单</b><span class="muted">高风险 · 涉及消防通道、安全隐患等</span><div class="flex gap-6"><input class="input" id="setUrg" value="${th.urgentHours}"><span class="muted">小时</span></div></div>
      <div class="rule-item"><b>一般工单</b><span class="muted">中风险 · 常规环境卫生、设施损坏</span><div class="flex gap-6"><input class="input" id="setNorm" value="${th.normalHours}"><span class="muted">小时</span></div></div>
      <div class="rule-item"><b>低风险工单</b><span class="muted">咨询建议、低风险负向评价</span><div class="flex gap-6"><input class="input" id="setLow" value="${th.lowHours}"><span class="muted">小时</span></div></div>
      <div class="rule-item"><b>居民复评期</b><span class="muted">办结后居民确认或退回，到期自动办结</span><div class="flex gap-6"><input class="input" id="setConfDays" value="${th.confirmDays}"><span class="muted">天</span></div></div>
      <div class="set-actions"><button class="btn btn-primary" id="setThSave">${ic('check')}保存阈值</button><button class="btn btn-outline" id="setThReset">${ic('refresh')}恢复默认</button></div>`;
    const collectTh = () => ({
      excellent: Number($('#setEx').value), good: Number($('#setGood').value), pass: Number($('#setPass').value),
      urgentHours: Number($('#setUrg').value), normalHours: Number($('#setNorm').value), lowHours: Number($('#setLow').value),
      confirmDays: Number($('#setConfDays').value)
    });
    const applyTh = payload => apiSend('PUT', '/api/settings/gradeThresholds', payload).then(res => {
      THRESHOLDS = Object.assign({}, THRESHOLDS, res.value || payload);
      refreshScores();
      renderSettings('threshold');
      toast('阈值已保存并生效：等级判定已按新阈值重算，工单时限对新工单生效');
    }).catch(err => toast('保存失败：' + err.message, { warn: true }));
    $('#setThSave').onclick = () => {
      const p = collectTh();
      if (!(p.excellent > p.good && p.good > p.pass && p.pass >= 50 && p.excellent <= 100)) { toast('等级阈值须满足 100 ≥ 优秀 > 良好 > 合格 ≥ 50', { warn: true }); return; }
      if (!(p.urgentHours > 0 && p.normalHours >= p.urgentHours && p.lowHours >= p.normalHours)) { toast('工单时限须满足 紧急 ≤ 一般 ≤ 低风险', { warn: true }); return; }
      if (!(p.confirmDays >= 1 && p.confirmDays <= 30)) { toast('复评期须为 1—30 天', { warn: true }); return; }
      applyTh(p);
    };
    $('#setThReset').onclick = () => applyTh({ excellent: 85, good: 75, pass: 60, urgentHours: 2, normalHours: 24, lowHours: 72, confirmDays: 7 });
  } else if (tab === 'logs') {
    let logs = [], errMsg = '';
    try { const res = apiSync('GET', '/api/audit-logs'); logs = (res && res.list) || []; } catch (e) { errMsg = e.message; }
    panel.innerHTML = `<div class="set-title">日志审计</div><div class="set-desc">来自 MySQL 的 qh_audit_log 表：登录、注册、评价上报与转办、工单处置、活动管理、满意度提交、指标与设置修改等写操作逐条实时记录（最近 120 条）。</div>
      ${errMsg ? `<div class="notice" style="margin-bottom:12px">${ic('alert', 'ic-16')}<div>读取日志失败：${esc(errMsg)}</div></div>` : ''}
      <table class="tbl"><thead><tr><th style="width:150px">时间</th><th style="width:90px">操作人</th><th style="width:140px">角色 / 岗位</th><th style="width:130px">动作</th><th style="width:170px">对象</th><th>详情</th><th style="width:70px">结果</th></tr></thead><tbody>
      ${logs.map(l => `<tr><td class="num" style="color:var(--t2)">${esc(l.time)}</td><td>${esc(l.operator)}</td><td style="color:var(--t2)">${esc(l.role)}</td><td><b>${esc(l.action)}</b></td><td>${esc(l.target)}</td><td style="color:var(--t2)">${esc(l.detail)}</td><td><span class="tag ${l.result === '成功' ? 'tag-green' : 'tag-amber'}">${esc(l.result)}</span></td></tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--t3);padding:18px">暂无操作日志：登录、上报、转办、办结、发布活动或保存设置后会自动记录</td></tr>'}
      </tbody></table>
      <div class="set-actions"><button class="btn btn-primary" id="logRefreshBtn">${ic('refresh')}刷新日志</button><span class="ac-hint" style="align-self:center;margin-left:6px">共 ${logs.length} 条 · 数据来源 GET /api/audit-logs（仅区级总评端可读）</span></div>`;
    const rb = $('#logRefreshBtn'); if (rb) rb.onclick = () => { renderSettings('logs'); toast('日志已按数据库最新记录刷新'); };
  } else {
    const signups = ACTIVITIES.reduce((a, x) => a + (+(x.signupCount || 0)), 0);
    const objs = COMMUNITIES.reduce((a, c) => a + Object.keys(c.ind || {}).length, 0);
    let accTotal = '—';
    try { const a = apiSync('GET', '/api/auth/accounts'); accTotal = a.total; } catch (e) { /* ignore */ }
    panel.innerHTML = `<div class="set-title">数据质量</div><div class="set-desc">评分口径与各业务表当前记录数一览（实时读取；客观本底为 2026Q4 快照，其余业务记录实时联动）。</div>
      <div class="dq-grid">
        <div class="dq-card"><span>评价记录</span><b>${EVALS.length}<em>条实时</em></b><p>qh_evaluation · 居民随手拍上报、人工修正、转工单均写库</p></div>
        <div class="dq-card"><span>工单记录</span><b>${ORDERS.length}<em>单实时</em></b><p>qh_work_order · 接单 / 拍照办结 / 确认 / 提醒复评均写库</p></div>
        <div class="dq-card"><span>社区活动</span><b>${ACTIVITIES.length}<em>场 · ${signups} 人次</em></b><p>qh_activity / qh_activity_signup · 发布、下架、报名实时写库</p></div>
        <div class="dq-card"><span>满意度实时样本</span><b>${RATINGS.length}<em>份</em></b><p>qh_satisfaction_rating · 同一居民同社区重复提交按最新一份覆盖</p></div>
      </div>
      <div class="notice" style="margin-top:14px">${ic('alert', 'ic-16')}<div><b>数据来源：</b>客观本底 16 项 × 6 社区 = ${objs} 行取 2026Q4 指标采集快照，社区填报经区级审核采纳后写入；户数与建成年份为社区填报口径；公开事实为公开报道摘录，不折算为本季度得分。满意度、工单、活动为系统实时业务数据。</div></div>
      <div class="sec-title" style="font-size:13.5px;font-weight:650;margin:18px 0 8px">数据来源清单（实时读取当前记录数）</div>
      <table class="tbl"><thead><tr><th>数据项</th><th>MySQL 表</th><th>当前记录数</th><th>状态</th></tr></thead><tbody>
        <tr><td>社区档案</td><td><code>qh_community</code></td><td class="num">${COMMUNITIES.length}</td><td><span class="tag tag-amber">预置</span></td></tr>
        <tr><td>指标定义（16 项）</td><td><code>qh_indicator</code></td><td class="num">${INDICATORS.length}</td><td><span class="tag tag-teal">可配置 · 实时生效</span></td></tr>
        <tr><td>客观指标得分（快照）</td><td><code>qh_community_indicator</code></td><td class="num">${objs}</td><td><span class="tag tag-amber">2026Q4 快照</span></td></tr>
        <tr><td>居民评价</td><td><code>qh_evaluation</code></td><td class="num">${EVALS.length}</td><td><span class="tag tag-green">实时</span></td></tr>
        <tr><td>工单</td><td><code>qh_work_order</code></td><td class="num">${ORDERS.length}</td><td><span class="tag tag-green">实时</span></td></tr>
        <tr><td>社区活动 / 报名</td><td><code>qh_activity</code> / <code>qh_activity_signup</code></td><td class="num">${ACTIVITIES.length} / ${signups}</td><td><span class="tag tag-green">实时</span></td></tr>
        <tr><td>满意度评分</td><td><code>qh_satisfaction_rating</code></td><td class="num">${RATINGS.length}</td><td><span class="tag tag-green">实时</span></td></tr>
        <tr><td>复评提醒</td><td><code>qh_review_reminder</code></td><td class="num">${REMINDERS.length}</td><td><span class="tag tag-green">实时</span></td></tr>
        <tr><td>账号</td><td><code>qh_account</code></td><td class="num">${accTotal}</td><td><span class="tag tag-green">实时</span></td></tr>
        <tr><td>知识库</td><td><code>qh_kb_article</code></td><td class="num">${KB.length}</td><td><span class="tag tag-sky">预置 · 两题按实时数据拼接</span></td></tr>
        <tr><td>操作审计日志</td><td><code>qh_audit_log</code></td><td class="num">见「日志审计」</td><td><span class="tag tag-green">实时</span></td></tr>
      </tbody></table>
      <div class="set-actions"><button class="btn btn-primary" id="qualityExportBtn">${ic('download')}导出数据质量清单（CSV）</button></div>`;
    const qb = $('#qualityExportBtn'); if (qb) qb.onclick = () => exportCsv('quality');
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
    toast(`当前为${CLIENTS[state.client].name}，指挥大屏仅区级总评端可用，请切换客户端登录`, { warn: true });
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
  /* 顶部 KPI 跟随实时综评 */
  const bsBig = $('#bsBig'); if (bsBig) bsBig.innerHTML = `${AVG.comp.toFixed(1)}<small>分</small>`;
  const bsSub = $('#bsBigSub'); if (bsSub) bsSub.textContent = `客观 ${AVG.obj.toFixed(1)} · 满意度 ${AVG.sat.toFixed(1)}`;
  const bsUp = $('#bsBigUp'); if (bsUp) bsUp.textContent = `实时 · 客观55% 满意度20% 处置15% 活动10%`;
  const setBs = (id, val, dec = 1) => { const el = $('#' + id); if (el) el.innerHTML = `${Number(val).toFixed(dec)}<small>分</small>`; };
  setBs('bsKpiComp', AVG.comp); setBs('bsKpiObj', AVG.obj); setBs('bsKpiSat', AVG.sat);
  /* 趋势 */
  const t = TREND.m6;
  const tAll = [...t.comp, ...t.obj, ...t.sat].map(Number);
  const tLo = Math.floor(Math.min(...tAll) - 1), tHi = Math.ceil(Math.max(...tAll) + 1);
  const tStep = Math.max(1, Math.ceil((tHi - tLo) / 4));
  const tTicks = []; for (let v = tLo + tStep; v <= tHi; v += tStep) tTicks.push(v);
  $('#bsTrend').innerHTML = lineChart({
    w: 394, h: 188, pad: { l: 28, r: 16, t: 10, b: 24 }, yMin: tLo, yMax: tHi, ticks: tTicks, labels: t.labels, dark: true, endLabels: false,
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
  /* 中部态势 */
  renderBsSituation();
  applyBsFocus();
  /* 重点洞察 */
  const c1min = COMMUNITIES.map(c => ({ c, v: c.ind.C1 })).sort((a, b) => a.v - b.v)[0];
  const objTop = [...COMMUNITIES].sort((a, b) => b.obj - a.obj)[0];
  const satTop = [...COMMUNITIES].sort((a, b) => b.sat - a.sat)[0];
  const alerts = [
    { warn: false, t: `${c1min.c.name} · 基本公共服务仅 ${c1min.v} 分`, d: `低于区均 <em>${(indMean('C1') - c1min.v).toFixed(1)}</em> 分，该社区 A3 生态优化 ${c1min.c.ind.A3} 分、A4 文态塑造 ${c1min.c.ind.A4} 分` },
    { warn: true, t: `${objTop.short}社区：客观 ${objTop.obj.toFixed(1)} / 满意度 ${objTop.sat.toFixed(1)}`, d: `综合 <em>${objTop.comp.toFixed(1)}</em> 分 · 第 ${objTop.rank} 名；本期新评价 ${objTop.live ? objTop.live.counts.ratings : 0} 份，满意度最高为${satTop.short}（${satTop.sat.toFixed(1)}）` },
    { warn: false, t: `${COMMUNITIES[COMMUNITIES.length - 1].short}社区 · 综合 ${COMMUNITIES[COMMUNITIES.length - 1].comp.toFixed(1)} 分`, d: `等级 <em>${COMMUNITIES[COMMUNITIES.length - 1].grade}</em>；客观本底 ${COMMUNITIES[COMMUNITIES.length - 1].obj.toFixed(1)}、处置响应 ${(COMMUNITIES[COMMUNITIES.length - 1].live ? COMMUNITIES[COMMUNITIES.length - 1].live.parts.handle.score : 85).toFixed(1)}，排名实时计算` },
  ];
  const a4min = COMMUNITIES.map(c => ({ c, v: c.ind.A4 })).sort((a, b) => a.v - b.v)[0];
  alerts.push({ warn: true, t: `${a4min.c.name} · 文态塑造 ${a4min.v} 分`, d: `低于区均 <em>${(indMean('A4') - a4min.v).toFixed(1)}</em> 分，该社区综治 ${a4min.c.ind.B6} 分` });
  $('#bsAlerts').innerHTML = alerts.map(a => `<div class="bs-alert ${a.warn ? 'warn' : ''}"><span class="ai">${ic(a.warn ? 'clock' : 'alert')}</span><div><b>${a.t}</b><span>${a.d}</span></div></div>`).join('');
  updateBadge();
}
const BS_SHORT = { A1: ['形态', '改善'], A2: ['业态', '提升'], A3: ['生态', '优化'], A4: ['文态', '塑造'], B1: ['自治'], B2: ['法治'], B3: ['德治'], B4: ['共治'], B5: ['智治'], B6: ['综治'], B7: ['小区', '治理'], C1: ['公共', '服务'], C2: ['便民', '服务'], C3: ['特色', '服务'], C4: ['志愿', '服务'], C5: ['关爱', '服务'] };
const bsShort = code => BS_SHORT[code] || [(IND_MAP[code] && IND_MAP[code].short) || code];
function bsRelations() {
  const rel = {};
  COMMUNITIES.forEach(c => {
    const dev = INDICATORS.map(it => ({ code: it.code, d: c.ind[it.code] - indMean(it.code) })).sort((a, b) => a.d - b.d);
    rel[c.id] = { weak: dev.slice(0, 3).map(x => x.code), strong: dev.slice(-2).map(x => x.code) };
  });
  return rel;
}
function renderBsSituation() {
  const open = orders.filter(o => o.status !== '已办结');
  const tiles = COMMUNITIES.map(c => {
    const oo = open.filter(o => o.cid === c.id);
    const care = oo.filter(o => o.careNote || (o.careTags && o.careTags.length)).length;
    const ev = evals.filter(e => e.cid === c.id && e.mood);
    const neg = ev.filter(e => e.mood.negative).length;
    const gd = c.grade === '优秀' ? 'gd-excellent' : c.grade === '良好' ? 'gd-good' : 'gd-pass';
    return `<div class="bs-tile" data-bs-focus="${c.id}">
      <div class="bt-h"><b>${esc(c.short)}</b><span class="gd ${gd}">${c.grade}</span></div>
      <div class="bt-v">${c.comp.toFixed(1)}<small>第 ${c.rank} 名</small></div>
      <div class="bt-m"><span>在办 <b>${oo.length}</b></span><span>关爱 <b class="${care ? 'hot' : ''}">${care}</b></span><span>负面情绪 <b>${ev.length ? Math.round(neg / ev.length * 100) + '%' : '—'}</b></span></div>
    </div>`;
  }).join('');
  $('#bsTiles').innerHTML = tiles;
  const mxColor = v => v >= 90 ? '#0F8F80' : v >= 85 ? '#14756C' : v >= 80 ? '#1F5D5E' : v >= 75 ? '#7A6A2E' : v >= 70 ? '#8C4B2C' : '#9A3324';
  $('#bsMatrix').innerHTML = `<div class="bs-mx-row bs-mx-head"><span class="mn"></span>${INDICATORS.map(it => `<span class="bs-mx-c" title="${esc(it.name)}">${it.code}</span>`).join('')}</div>`
    + COMMUNITIES.map(c => `<div class="bs-mx-row" data-bs-focus="${c.id}"><span class="mn">${esc(c.short)}</span>${INDICATORS.map(it => {
      const v = c.ind[it.code];
      return `<span class="bs-mx-c" data-ind="${it.code}" style="background:${mxColor(v)}" title="${esc(c.short)} · ${it.code} ${esc(it.name)} ${v}">${Math.round(v)}</span>`;
    }).join('')}</div>`).join('');
  const feed = orders.slice().sort((a, b) => String(b.created || '').localeCompare(String(a.created || ''))).slice(0, 8);
  $('#bsFeed').innerHTML = feed.map(o => {
    const cm = COM_MAP[o.cid] || {};
    const st = o.status === '已办结' ? 'done' : o.status === '待响应' ? 'todo' : 'doing';
    return `<div class="bs-feed-row"><span class="fs ${st}">${esc(o.status)}</span><span class="fc">${esc(cm.short || '')}</span><span class="fl">${esc(o.loc || '')}</span><span class="ft">${esc(String(o.created || '').slice(5, 16))}</span></div>`;
  }).join('') || '<div class="bs-feed-row"><span class="fl">暂无工单</span></div>';
  const urgent = open.filter(o => o.urgent === '紧急' || o.urgent === '高').length;
  const careAll = open.filter(o => o.careNote || (o.careTags && o.careTags.length)).length;
  const ts = $('#bsTodoSub'); if (ts) ts.innerHTML = `<em class="down">紧急 ${urgent} 单</em>未办结`;
  const bc = $('#bsCare'); if (bc) bc.innerHTML = `${careAll}<small>单</small>`;
}
function applyBsFocus() {
  const f = bs.focus, c = COM_MAP[f];
  const rel = bsRelations()[f];
  $$('#bsTiles .bs-tile').forEach(t => t.classList.toggle('on', t.dataset.bsFocus === f));
  $$('#bsMatrix .bs-mx-row').forEach(r => r.classList.toggle('on', r.dataset.bsFocus === f));
  $$('#bsMatrix .bs-mx-row').forEach(r => { const rr = bsRelations()[r.dataset.bsFocus]; $$('.bs-mx-c', r).forEach(cel => cel.classList.toggle('weak', r.dataset.bsFocus === f && rr.weak.includes(cel.dataset.ind))); });
  $$('#bsRank .bs-rank-row').forEach(r => r.classList.toggle('on', r.dataset.bsFocus === f));
  /* 聚焦社区摘要（显示在右侧六微面板顶部） */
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
let captchaId = '';
function refreshCaptcha() {
  const box = $('#captchaBox'); if (!box) return;
  apiSend('GET', '/api/auth/captcha').then(r => { captchaId = r.id; box.src = r.image; if (r.code) box.dataset.code = r.code; }).catch(() => {});
  const inp = $('#loginCaptcha'); if (inp) inp.value = '';
}
function showLoginPane(kind) {
  $$('#loginTabs button').forEach(b => b.classList.toggle('on', b.dataset.ltab === kind));
  const pwd = $('#loginPwdPane'), reg = $('#loginRegPane');
  if (pwd) pwd.style.display = kind === 'pwd' ? '' : 'none';
  if (reg) reg.style.display = kind === 'reg' ? '' : 'none';
}
function openLogin(clientKey) {
  const key = CLIENTS[clientKey] ? clientKey : (state.client || 'admin');
  state.loginClient = key;
  syncLoginClient();
  showLoginPane('pwd');
  refreshCaptcha();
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
  /* 登录页右侧两张小卡取真实的最新上报与最新工单 */
  const lastEv = (typeof evals !== 'undefined' && evals.length) ? [...evals].sort((a, b) => (b.time || '').localeCompare(a.time || ''))[0] : null;
  const lastWo = (typeof orders !== 'undefined' && orders.length) ? [...orders].sort((a, b) => (b.created || '').localeCompare(a.created || ''))[0] : null;
  if (lastEv) { set('#lvAiTitle', `最新上报 · ${lastEv.scene || '居民反映'}`); set('#lvAiSub', `${(COM_MAP[lastEv.cid] || {}).short || ''} · ${lastEv.ind} ${(IND_MAP[lastEv.ind] || {}).name || ''} · ${lastEv.status}`); }
  else { set('#lvAiTitle', '暂无上报'); set('#lvAiSub', '居民上报后在这里显示'); }
  if (lastWo) { set('#lvWoTitle', `工单 ${lastWo.id} · ${lastWo.status}`); set('#lvWoSub', `${lastWo.urgent || ''} · ${(COM_MAP[lastWo.cid] || {}).short || ''}社区 · ${lastWo.owner || ''}`); }
  else { set('#lvWoTitle', '暂无工单'); set('#lvWoSub', '核实转办后生成'); }
  const acc = $('#loginAccount'); if (acc) acc.value = c.account;
  const pwd = $('#loginPwd'); if (pwd) pwd.value = c.pwd;
  const cap = $('#loginCaptcha'); if (cap) cap.value = '';
  const btn = $('#loginBtn'); if (btn) btn.textContent = c.btn;
  set('#loginHint', key === 'resident' ? '可选择上方内置账号，新居民请点「注册账号」' : c.hint);
  const lr = $('#loginRoles');
  if (lr) lr.innerHTML = key === 'resident'
    ? `<span>内置账号</span><button type="button" data-login-fill="13800006621">居民 · 李慧</button><button type="button" data-login-fill="hhc.admin">社区管理员 · 王芳</button>`
    : '';
  /* 仅社区端（居民入口）显示「注册账号」标签 */
  const regTab = $('#loginRegTab');
  if (regTab) regTab.style.display = key === 'resident' ? '' : 'none';
  if (key !== 'resident' && regTab && regTab.classList.contains('on')) showLoginPane('pwd');
  renderLoginPreview();
}

/* 登录 / 注册成功后把数据库账号身份写入会话，并重置该端的草稿状态 */
function applySession(res) {
  state.session = res;
  state.cadminData = null; state.cm = {}; state.ai = { msgs: [], busy: false }; state.qa.msgs = []; state.qa.inited = false;
  setApiToken(res.token || '');
  const u = res.user || {};
  if (res.client === 'resident') {
    const mineRate = RATINGS.find(x => x.uid === u.uid);
    Object.assign(state.resident, {
      uid: u.uid, cid: u.cid || 'hhc', name: u.name || '居民', scene: '', text: '', loc: '', photos: [], uploading: false, rec: null, recBusy: false,
      rate: mineRate && mineRate.scores ? { ...mineRate.scores } : {}, rated: !!mineRate
    });
  }
  if (res.client === 'worker') {
    const idx = WORKER_ROLES.findIndex(r => r.name === u.name);
    if (idx >= 0) { state.worker.role = idx; state.worker.filter = '全部'; }
  }
}

/* 会话失效：清空登录态并回到登录页（由 boot.js 在接口返回 401 时调用） */
function onAuthExpired() {
  if (!state.session) return;
  state.session = null;
  toast('登录状态已失效，请重新登录', { warn: true });
  setTimeout(() => openLogin(state.client), 250);
}

/* 退出登录：吊销服务端会话令牌并回到登录页 */
function doLogout() {
  try { apiSend('POST', '/api/auth/logout', {}).catch(() => { }); } catch (e) { /* 忽略 */ }
  setApiToken('');
  state.session = null;
  state.accounts = null;
  Object.assign(state.resident, { uid: null, name: '', rated: false, photos: [] });
  toast('已退出登录');
  state.ai = { msgs: [], busy: false }; aiSync();
  setTimeout(() => openLogin(state.client), 200);
}

function doLogin(key, mode) {
  const c = CLIENTS[key] || CLIENTS.admin;
  /* 账号密码 + 图形验证码，由后端校验 */
  try {
    const res = apiSync('POST', '/api/auth/login', {
      client: c.key,
      account: (($('#loginAccount') || {}).value || '').trim(),
      password: (($('#loginPwd') || {}).value || '').trim(),
      captchaId, captcha: (($('#loginCaptcha') || {}).value || '').trim()
    });
    if (!res || !res.ok) { refreshCaptcha(); toast((res && res.message) || '登录失败，请检查账号密码', { warn: true }); return; }
    if (res.client === 'admin') state.accounts = null;
    applySession(res);
  } catch (err) {
    toast('登录失败：' + err.message, { warn: true });
    return;
  }
  applyClient(c.key);
  closeLogin();
  navigate(c.home);
  const u = currentUser();
  toast(`已登录${c.name}：${u.name}（${u.role}）`);
}

/* 社区端注册：仅居民可注册，区级总评端 / 社区工作台为数据库内置账号 */
function doRegister() {
  const name = (($('#regName') || {}).value || '').trim();
  const phone = (($('#regPhone') || {}).value || '').trim();
  const cid = ($('#regCid') || {}).value || '';
  const pwd = (($('#regPwd') || {}).value || '').trim();
  const pwd2 = (($('#regPwd2') || {}).value || '').trim();
  if (name.length < 2) { toast('请填写 2 个字以上的真实姓名', { warn: true }); return; }
  if (!/^1[3-9]\d{9}$/.test(phone)) { toast('请输入正确的 11 位手机号', { warn: true }); return; }
  if (!cid) { toast('请选择所在社区', { warn: true }); return; }
  if (pwd.length < 6 || pwd.length > 20) { toast('密码长度需为 6—20 位', { warn: true }); return; }
  if (pwd !== pwd2) { toast('两次输入的密码不一致', { warn: true }); return; }
  const btn = $('#regBtn'); if (btn) { btn.disabled = true; btn.textContent = '注册中…'; }
  apiSend('POST', '/api/auth/register', { name, phone, cid, password: pwd }).then(res => {
    if (btn) { btn.disabled = false; btn.textContent = '注册并加入社区端'; }
    if (!res || !res.ok) { toast((res && res.message) || '注册失败，请稍后重试', { warn: true }); return; }
    state.accounts = null;
    applySession(res);
    const key = res.client || 'resident';
    applyClient(key);
    closeLogin();
    navigate((CLIENTS[key] || CLIENTS.resident).home);
    const u = currentUser();
    toast(`注册成功，已进入社区端：${u.name}（${u.cid ? (COM_MAP[u.cid] || {}).short : ''}社区居民）`);
  }).catch(err => {
    if (btn) { btn.disabled = false; btn.textContent = '注册并加入社区端'; }
    toast('注册失败：' + err.message, { warn: true });
  });
}

/* 登录页左侧「社区综合评价」预览：随实时综评数据生成（数据与区级总评端、社区端同源） */
function renderLoginPreview() {
  const gv = $('#lvGaugeVal'); if (gv) gv.textContent = AVG.comp.toFixed(1);
  const bars = $('#lvBars');
  if (bars) bars.innerHTML = COMMUNITIES.map((c, i) => {
    const w = Math.max(6, Math.min(100, (c.comp - 60) / 40 * 100));
    const cls = i === 0 ? 'top' : i === COMMUNITIES.length - 1 ? 'low' : '';
    return `<div class="lv-bar ${cls}"><span>${esc(c.short)}</span><i><em style="width:${w.toFixed(1)}%"></em></i><b>${c.comp.toFixed(1)}</b></div>`;
  }).join('');
  const foot = $('#lvFoot');
  if (foot) foot.innerHTML = `<span>综合得分</span><i>=</i><b>0.55</b><span>客观</span><i>+</i><b>0.20</b><span>满意度</span><i>+</i><b>0.15</b><span>处置</span><i>+</i><b>0.10</b><span>活动</span><em>实时</em>`;
  const tag = $('#lvTag'); if (tag) tag.innerHTML = '<i></i>实时综评';
  const sub = $('#lvSub'); if (sub) sub.textContent = '2026 Q4 · 金牛区 6 个“创特色”社区 · 综合分实时计算';
}

function initLogin() {
  const csel = $('#regCid');
  if (csel && !csel.options.length) {
    csel.innerHTML = COM_ORDER.map(id => `<option value="${id}" ${id === 'hhc' ? 'selected' : ''}>${esc(COM_MAP[id].name)}（${esc(COM_MAP[id].street)}）</option>`).join('');
  }
  $('#lgClients').addEventListener('click', e => {
    const b = e.target.closest('.lg-client'); if (!b) return;
    state.loginClient = b.dataset.client;
    syncLoginClient();
  });
  $('#loginTabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-ltab]'); if (!b) return;
    if (b.dataset.ltab === 'reg' && state.loginClient !== 'resident') return;
    showLoginPane(b.dataset.ltab);
  });
  $('#captchaBox').addEventListener('click', refreshCaptcha);
  $('#loginClose').addEventListener('click', closeLogin);
  $('#loginBtn').addEventListener('click', () => {
    const acc = $('#loginAccount').value.trim(), pwd = $('#loginPwd').value.trim(), code = $('#loginCaptcha').value.trim();
    if (!acc || !pwd) { toast('请输入账号和密码', { warn: true }); return; }
    if (code.length !== 4) { toast('请输入 4 位验证码', { warn: true }); return; }
    doLogin(state.loginClient, 'pwd');
  });
  const rbtn = $('#regBtn');
  if (rbtn) rbtn.addEventListener('click', doRegister);
  ['regName', 'regPhone', 'regPwd', 'regPwd2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); doRegister(); } });
  });
  $('#loginForgot').addEventListener('click', () => {
    const c = CLIENTS[state.loginClient] || CLIENTS.admin;
    toast(c.key === 'resident' ? '居民账号可用内置示例 13800006621 / 123456，或点击上方「注册账号」创建新账号' : '内置账号请展开下方「查看数据库内置账号」；区级总评端账号可由区级管理员重置密码', { warn: true });
  });
}

/* ==========================================================================
   全局事件
   ========================================================================== */
/* ==========================================================================
   多端客户端（Web 版）：社区端 / 社区工作台
   ========================================================================== */
/* RS_SCENES 由 boot.js 从后端配置加载 */
function wRole() { return WORKER_ROLES[state.worker.role] || WORKER_ROLES[0]; }
function workerCid() { return (state.session && state.session.user && state.session.user.cid) || 'hhc'; }
function pendingWorkerEvals() { return evals.filter(e => e.status === '待复核' || e.status === '待立案'); }
function myEvals() { return evals.filter(e => state.resident.uid != null && e.uid === state.resident.uid); }

/* WORKER_ROLES 由 boot.js 从后端配置加载 */
const GRADE_COLOR = { '优秀': '#0E9E8C', '良好': '#3B82F6', '合格': '#EFA13B' };

/* ---------- 社区端 ---------- */
function rsPreset() { return RS_SCENES.find(s => s.key === state.resident.scene) || RS_SCENES[0]; }

/* ---------- 社区端 · 现场照片上传 ---------- */
const RS_MAX_PHOTOS = 4;

/* 评价 / 工单缩略图：有居民上传的真实照片就显示照片，否则按问题类型配图 */
function rsThumbOf(e) {
  if (e && e.photos && e.photos.length) return `<span class="thumb thumb-photo"><img src="${esc(e.photos[0])}" alt="现场照片"></span>`;
  return `<span class="thumb">${sceneThumb(e.art)}</span>`;
}

/* 弹窗内的现场照片块（评价原文 / 工单详情共用） */
function pmPhotos(urls) {
  if (!urls || !urls.length) return '';
  return `<div class="pm-block"><b>${ic('camera')}居民上传现场照片 · ${urls.length} 张</b><div class="pm-photos">${urls.map((u, i) => `<img src="${esc(u)}" alt="现场照片 ${i + 1}" data-photo-view="${esc(u)}">`).join('')}</div></div>`;
}
function pmAfterPhotos(urls) {
  if (!urls || !urls.length) return '';
  return `<div class="pm-block"><b>${ic('camera')}整改后现场照片 · ${urls.length} 张</b><div class="pm-photos">${urls.map((u, i) => `<img src="${esc(u)}" alt="整改后照片 ${i + 1}" data-photo-view="${esc(u)}">`).join('')}</div></div>`;
}

/* 大图查看 */
function openPhotoViewer(url) {
  let v = $('#photoViewer');
  if (!v) {
    v = document.createElement('div');
    v.id = 'photoViewer'; v.className = 'photo-viewer';
    v.innerHTML = `<button type="button" class="pv-close" title="关闭">${ic('x', 'ic-16')}</button><img alt="现场照片预览">`;
    document.body.appendChild(v);
    v.addEventListener('click', () => v.classList.remove('open'));
  }
  v.querySelector('img').src = url;
  v.classList.add('open');
}

/* 前端压缩：长边 ≤ 1280px，JPEG 0.82，避免手机原图过大 */
function rsCompressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type || '')) { reject(new Error('请选择图片文件（JPG / PNG / WebP）')); return; }
    if (file.size > 15 * 1024 * 1024) { reject(new Error('单张图片不能超过 15MB')); return; }
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('读取图片失败'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解析失败，请换一张图片'));
      img.onload = () => {
        const max = 1280;
        const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * scale)), h = Math.max(1, Math.round((img.height || 1) * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        cv.toBlob(blob => blob ? resolve(blob) : reject(new Error('图片压缩失败')), 'image/jpeg', 0.82);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* 选好文件后逐张压缩并上传到 POST /api/files，成功返回 /uploads/** 地址 */
async function rsHandleFiles(fileList) {
  const r = state.resident;
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const room = RS_MAX_PHOTOS - r.photos.length;
  if (room <= 0) { toast(`最多上传 ${RS_MAX_PHOTOS} 张现场照片，可先移除再上传`, { warn: true }); return; }
  const batch = files.slice(0, room);
  r.uploading = true; renderResident();
  let ok = 0;
  for (const f of batch) {
    try {
      const blob = await rsCompressImage(f);
      const fd = new FormData();
      fd.append('file', blob, ((f.name || 'photo').replace(/\.[^.]+$/, '') || 'photo') + '.jpg');
      const res = await apiFetch('/api/files', { method: 'POST', body: fd });
      let data = null; try { data = await res.json(); } catch (err) { data = null; }
      if (!res.ok || !data || !data.url) throw new Error((data && data.message) || ('上传失败（HTTP ' + res.status + '）'));
      r.photos.push({ url: data.url, name: f.name || '现场照片' });
      ok++; renderResident();
    } catch (err) {
      toast('照片上传失败：' + err.message, { warn: true });
    }
  }
  r.uploading = false; renderResident(); rsRecLater(0);
  if (ok) toast(`已上传 ${ok} 张现场照片${files.length > room ? `（最多 ${RS_MAX_PHOTOS} 张，其余未添加）` : ''}`);
}

/* 社区端 · 本社区综合评价（四维构成，实时） */
function scoreBoardHtml(c) {
  const live = c.live || null, parts = (live && live.parts) || null;
  const W = (SCORE_MODEL && SCORE_MODEL.weights) || { obj: 55, sat: 20, handle: 15, act: 10 };
  const defs = [
    { key: 'obj', name: '客观本底', ic: 'layers', tone: 'teal' },
    { key: 'sat', name: '居民满意度', ic: 'star', tone: 'sky' },
    { key: 'handle', name: '处置响应', ic: 'clip', tone: 'amber' },
    { key: 'act', name: '活动参与', ic: 'calendar', tone: 'violet' }
  ];
  const valOf = (x, key) => {
    if (x.live && x.live.parts && x.live.parts[key]) return x.live.parts[key].score;
    return key === 'obj' ? x.obj : key === 'sat' ? x.sat : key === 'handle' ? 85 : 60;
  };
  const tiles = defs.map(t => {
    const fallback = t.key === 'obj' ? c.obj : t.key === 'sat' ? c.sat : t.key === 'handle' ? 85 : 60;
    const p = (parts && parts[t.key]) || { score: fallback, weight: W[t.key], source: 'snapshot', label: '' };
    const src = p.source === 'live' ? '<em class="rw-src live">实时</em>' : p.source === 'none' ? '<em class="rw-src">中性分</em>' : '<em class="rw-src">快照</em>';
    const areaAvg = COMMUNITIES.reduce((a, x) => a + valOf(x, t.key), 0) / COMMUNITIES.length;
    return `<div class="rw-eval-tile">
      <div class="rw-eval-tile-h"><span class="rw-eval-ic ${t.tone}">${ic(t.ic)}</span><b>${t.name}</b>${src}<i>${p.weight}%</i></div>
      <div class="rw-eval-score"><b>${Number(p.score).toFixed(1)}</b><small>分</small><span>区均 ${areaAvg.toFixed(1)}</span></div>
      <div class="rw-eval-bar"><i style="width:${Math.max(2, Math.min(100, p.score))}%"></i></div>
      <div class="rw-eval-note">${esc(p.label || '')}</div>
    </div>`;
  }).join('');
  const diff = c.comp - AVG.comp;
  const formula = (SCORE_MODEL && SCORE_MODEL.formula) || '综合分 = 客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%';
  const note = (SCORE_MODEL && SCORE_MODEL.note) || '满意度、处置响应、活动参与按 MySQL 实时数据计算；客观本底为 2026Q4 评价批次快照（16 项指标）';
  const stamp = (SCORE_MODEL && SCORE_MODEL.generatedAt) ? SCORE_MODEL.generatedAt.slice(11, 16) : '';
  return `<div class="card rw-card rw-eval" id="rsScoreCard" style="margin-top:18px">
    <div class="card-h">
      <div><div class="card-title">本社区综合评价 · 四维构成</div><div class="card-sub">${esc(formula)}</div></div>
      <span class="tag tag-teal tag-dot">实时计算${stamp ? ' · ' + esc(stamp) + ' 更新' : ''}</span>
    </div>
    <div class="card-b">
      <div class="rw-eval-top">
        <div class="rw-eval-total"><b>${c.comp.toFixed(1)}</b><small>分</small><em>${esc(c.short)}社区 · ${esc(c.grade)} · 全区第 ${c.rank}</em></div>
        <div class="rw-eval-vs">区均 <b>${AVG.comp.toFixed(1)}</b> 分 · 本社区${diff >= 0 ? '高于' : '低于'}区均 <b>${Math.abs(diff).toFixed(1)}</b> 分</div>
      </div>
      <div class="rw-eval-grid">${tiles}</div>
      <div class="rw-eval-foot">${ic('info', 'ic-14')}<span>${esc(note)}。居民提交满意度、社区发布活动、居民报名或工作人员办结工单后，四项分值与排名会随下一次读取刷新；客观本底由区级总评端统一维护。</span></div>
    </div>
  </div>`;
}

function renderResident() {
  const el = $('#residentRoot'); if (!el) return;
  const r = state.resident, preset = rsPreset(), c = COM_MAP[r.cid] || COM_MAP.hhc;
  const live = c.live || null, parts = (live && live.parts) || null;
  const myList = myEvals();
  const hour = new Date().getHours();
  const greet = hour < 12 ? '上午好' : hour < 18 ? '下午好' : '晚上好';
  const photos = r.photos || [];
  const ratedAll = SAT_INDICES.every(s => r.rate[s.code]);
  const avg = ratedAll ? Math.round(SAT_INDICES.reduce((a, s) => a + r.rate[s.code], 0) / SAT_INDICES.length * 20) : '—';
  const micro = SAT_INDICES.map(s => {
    const v = c.satV[s.code], a = SAT_AVG[s.code];
    return `<div class="rw-micro-row"><span>${s.short}</span><div class="track"><i style="width:${v}%"></i><em style="left:${a}%"></em></div><b>${v}</b></div>`;
  }).join('');
  const sumWeight = SAT_INDICES.reduce((x, s) => x + s.weight, 0);
  const mine = myList.map(ev => {
    const order = ev.order ? orders.find(o => o.id === ev.order) : null;
    const st = order ? order.status : ev.status;
    let act = '';
    if (order && order.status === '待复评') act = `<button type="button" class="btn btn-primary btn-sm" data-r-confirm="${order.id}">${ic('check')}确认办结</button>`;
    else if (order && order.status === '已办结') act = `<span class="rw-state done">${ic('check')}已办结</span>`;
    else if (!order) act = `<span class="rw-state">待工作人员核实</span>`;
    else act = `<span class="rw-state going">处置中</span>`;
    return `<div class="rw-mrow">
      ${rsThumbOf(ev)}
      <div class="rw-mrow-main"><b>${esc(ev.loc)}</b><span>${ev.time.slice(5)} · ${ev.ind} ${(IND_MAP[ev.ind] || {}).name || ''} · ${ev.channel}</span></div>
      <div class="rw-mrow-mid"><code>${order ? order.id : ev.id}</code>${statusTag(st)}</div>
      <div class="rw-mrow-act">${act}</div>
    </div>`;
  }).join('');
  const rankRows = COM_ORDER.map(id => {
    const x = COM_MAP[id], on = id === r.cid;
    return `<div class="rw-rank-row ${on ? 'on' : ''}"><span class="no">${x.rank}</span><b>${x.short}</b>
      <div class="track"><i style="width:${x.comp}%;background:${GRADE_COLOR[x.grade] || '#0E9E8C'}"></i></div><span class="sc">${x.comp.toFixed(1)}</span></div>`;
  }).join('');
  const fact = (c.facts || [])[0];
  const rateRows = SAT_INDICES.map(s => `<div class="rw-rate-row"><span>${s.name}<i>${s.desc || ''}</i></span>
    <div class="rw-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= (r.rate[s.code] || 0) ? 'on' : ''}" data-r-star="${s.code}:${n}" title="${n} 星">★</button>`).join('')}</div></div>`).join('');
  /* 社区工作者「提醒复评」推送来的待复评提醒（后端落库，登录即可见） */
  const myReminders = (typeof REMINDERS !== 'undefined' ? REMINDERS : []).filter(x => x.cid === r.cid && x.status === '待确认' && orders.some(o => o.id === x.orderId && o.status === '待复评'));
  const remindHtml = myReminders.length ? `<div class="rw-reminds">
    <div class="rw-reminds-h"><span>${ic('bell')}复评提醒 · ${myReminders.length} 条待确认</span><em>社区工作者已提醒您对整改结果进行确认，确认后工单办结、指标得分回写</em></div>
    ${myReminders.map(x => {
      const o = orders.find(y => y.id === x.orderId) || {};
      const ap = o.afterPhotos || [], it = IND_MAP[o.ind] || {};
      return `<div class="rw-remind">
        <span class="rw-remind-ic">${ic('bell')}</span>
        <div class="rw-remind-main">
          <b>${esc(x.fromRole || '社区工作者')} ${esc(x.fromName || '')} 提醒您复评：<code>${esc(x.orderId)}</code></b>
          <span>${esc(it.name || '')} · ${esc(o.owner || '')} 已提交整改${ap.length ? ` · 整改后照片 ${ap.length} 张` : ''} · 提醒时间 ${esc((x.createdAt || '').slice(5))} · 复评期剩 ${esc(String(o.confirmDays == null ? '—' : o.confirmDays))} 天</span>
        </div>
        ${ap.length ? `<div class="rw-remind-thumbs">${ap.map((u, i) => `<img src="${esc(u)}" alt="整改后照片 ${i + 1}" data-photo-view="${esc(u)}">`).join('')}</div>` : ''}
        <div class="rw-remind-acts">
          <button type="button" class="btn btn-outline btn-sm" data-r-say="${esc(x.orderId)}">${ic('camera')}查看整改后照片</button>
          <button type="button" class="btn btn-primary btn-sm" data-r-confirm="${esc(x.orderId)}">${ic('check')}确认办结</button>
        </div>
      </div>`;
    }).join('')}
  </div>` : '';

  el.innerHTML = `
  <div class="rw-hero">
    <div class="rw-hero-l">
      <span class="rw-eyebrow"><i></i>2026 年第四季度 · ${esc(c.short)}社区端</span>
      <h2>${esc(r.name || '居民')}，${greet}<span>${esc(c.name)} · ${isCadmin() ? '社区管理员' : '居民'}</span></h2>
      <p>可以在这里看${esc(c.short)}社区的评分和排名，上报身边的问题、给社区打分、报名活动。上报会由区里的工作人员跟进，办结后请您确认。</p>
      <div class="rw-hero-acts">
        <button type="button" class="btn btn-white btn-sm" data-r-scroll="rsRateCard">${ic('star')}填写满意度评价</button>
        <button type="button" class="btn btn-ghost-w btn-sm" data-r-scroll="rsReportCard">${ic('camera')}随手拍上报</button>
        ${isCadmin() ? `<button type="button" class="btn btn-white btn-sm" data-goto="cadmin">${ic('gear')}进入社区管理</button>` : ''}
      </div>
    </div>
    <div class="rw-score">
      <div class="rw-score-lab">${esc(c.short)}社区 · 综合得分<em class="rw-live-tag"><i></i>实时</em></div>
      <div class="rw-score-val"><b>${c.comp.toFixed(1)}</b><small>分</small><em>${c.grade} · 全区第 ${c.rank}</em></div>
      <div class="rw-score-sub rw-score-sub4">
        <div><b>${c.obj.toFixed(1)}</b><span>客观 55%</span></div>
        <div><b>${c.sat.toFixed(1)}</b><span>满意度 20%</span></div>
        <div><b>${(parts ? parts.handle.score : 85).toFixed(1)}</b><span>处置 15%</span></div>
        <div><b>${(parts ? parts.act.score : 60).toFixed(1)}</b><span>活动 10%</span></div>
      </div>
    </div>
  </div>

  ${remindHtml}
  ${residentNoticesHtml(r.cid)}

  ${scoreBoardHtml(c)}

  ${residentActivitiesHtml(c)}

  <div class="grid-12" style="margin-top:18px">
    <div class="col-7">
      <div class="card rw-card" id="rsReportCard">
        <div class="card-h">
          <div><div class="card-title">随手拍上报</div><div class="card-sub">拍照并描述问题，系统识别问题类型并归到对应的评价指标</div></div>
          
        </div>
        <div class="card-b rw-report">
          <div class="rw-photo">
            <div class="rw-photo-img ${photos.length ? 'has' : ''}">
              ${photos.length
                ? `<img src="${esc(photos[0].url)}" alt="现场照片" data-photo-view="${esc(photos[0].url)}"><button type="button" class="rw-photo-x" data-r-delphoto="0" title="移除这张照片">${ic('x')}</button>`
                : `<button type="button" class="rw-photo-empty" data-r-pick>${ic('camera')}<b>上传现场照片</b><span>JPG / PNG / WebP，最多 ${RS_MAX_PHOTOS} 张</span></button>`}
              <input type="file" id="rsPhotoInput" accept="image/jpeg,image/png,image/webp,image/gif,image/*" multiple hidden>
            </div>
            <div class="rw-photo-bar"><span>现场照片 · ${photos.length} 张${r.uploading ? ' · 上传中…' : ''}</span>${photos.length ? `<button type="button" class="rw-re" data-r-pick ${r.uploading ? 'disabled' : ''}>${ic('camera')}继续添加</button>` : ''}</div>
            ${photos.length > 1 ? `<div class="rw-photo-thumbs">${photos.map((p, i) => `<span class="${i === 0 ? 'on' : ''}"><img src="${esc(p.url)}" alt="第 ${i + 1} 张" data-photo-view="${esc(p.url)}"><button type="button" data-r-delphoto="${i}" title="移除">${ic('x')}</button></span>`).join('')}</div>` : ''}
          </div>
          <div class="rw-form">
            <label class="rw-loc">${ic('pin')}<input id="rsLoc" maxlength="40" placeholder="位置，如 ${esc(c.short)}社区 5 号院 2 单元" value="${esc(r.loc || '')}"></label>
            <textarea id="rsText" maxlength="200" placeholder="说说具体情况：什么问题、在哪里、影响到谁">${esc(r.text || '')}</textarea>
            <div class="rw-scenes"><span class="rw-scenes-l">问题类型（可选）</span>${RS_SCENES.map(s => `<button type="button" class="${s.name === r.scene ? 'on' : ''}" data-r-scene="${esc(s.name)}">${s.name}</button>`).join('')}</div>
            <div class="rw-ai" id="rsRec">${rsRecHtml()}</div>
            <div class="rw-mood" id="rsMood"></div>
            <div class="rw-form-foot">
              <span class="hint">${photos.length ? '提交后进入「待立案」，由工作人员核实后转工单' : '请先上传至少 1 张现场照片'}</span>
              <button type="button" class="btn btn-primary" data-r-btn="report" ${r.recBusy ? 'disabled' : ''}>${ic('send')}${r.recBusy ? '识别中…' : '提交上报'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="col-5">
      <div class="card rw-card" id="rsRateCard">
        <div class="card-h">
          <div><div class="card-title">满意度评价 · 六微指数</div><div class="card-sub">为${esc(c.short)}社区本季度治理感受打星 · 提交后落库并与账号关联</div></div>
          ${r.rated ? '<span class="tag tag-green tag-dot">已提交</span>' : '<span class="tag tag-amber tag-dot">待评价</span>'}
        </div>
        <div class="card-b rw-rate-b">
          <div class="rw-rate">${rateRows}</div>
          <div class="rw-rate-sum">
            <div><span>折算为百分制满意度</span><b>${avg}<small>分</small></b></div>
            <button type="button" class="btn btn-primary btn-sm" data-r-btn="rate">${r.rated ? ic('refresh') + '更新评价' : ic('send') + '提交评价'}</button>
          </div>
          <p class="rw-tip">${isCadmin() ? '<b style="color:#B4236A">你是社区管理员（被评价方）：评价会留痕，但不计入本社区得分。</b>' : ''}六微指数权重：${SAT_INDICES.map(s => s.short + ' ' + s.weight).join(' · ')}（合计 ${sumWeight} 分）。提交后实时计入本社区满意度分值（总评权重 20%），并即时影响全区排名；同一居民重复提交将覆盖本人上一份样本（不重复计份），防刷分；不替代正式入户问卷。</p>
        </div>
      </div>
    </div>
  </div>

  <div class="grid-12" style="margin-top:18px">
    <div class="col-7">
      <div class="card rw-card" id="rsMine">
        <div class="card-h">
          <div><div class="card-title">我的上报</div><div class="card-sub">${esc(r.name || '居民')} 共 ${myList.length} 条 · 与后台评价中心、工单中心实时同步</div></div>
          ${myList.length ? '<span class="tag tag-teal">闭环跟踪</span>' : ''}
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
        <div class="card-h"><div><div class="card-title">全区社区总评榜</div><div class="card-sub">综合分实时计算 · 全区 6 个“创特色”社区 · 本社区高亮</div></div><span class="tag tag-teal">公开透明</span></div>
        <div class="card-b rw-ranks">${rankRows}
          <div class="rw-rank-foot">${ic('refresh', 'ic-14')}总分 = 客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%，随业务数据实时更新</div>
        </div>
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
            <p>覆盖全区 6 个“创特色”社区，含综合得分、客观指标与满意度构成及社区排名；居民可在线查看公开摘要，完整报告与指标明细由区级总评端发布。</p>
            <div class="rw-rep-meta"><span>${ic('layers')}6 个社区</span><span>${ic('target')}16 项指标</span><span>${ic('star')}六微指数</span><span>${ic('check')}评价—整改—复评闭环</span></div>
          </div>
          ${fact ? `<div class="rw-fact rw-fact-card"><span class="src">${fact.date} · ${fact.src}</span><b>${fact.title}</b><p>${fact.summary}</p><em>${fact.tag}</em></div>` : ''}
        </div>
      </div>
    </div>
  </div>`;
  if (state.client === 'resident') updateClientFoot();
  setTimeout(rsMoodNow, 0);
}

function residentSubmit(kind) {
  const r = state.resident;
  if (kind === 'rate') {
    if (!r.uid) { toast('请先登录居民账号', { warn: true }); return; }
    if (!SAT_INDICES.every(x => r.rate[x.code])) { toast('六项指数都打星后再提交', { warn: true }); return; }
    /* 六微指数打星提交到后端留痕，并关联居民账号 */
    apiSend('POST', '/api/satisfaction', { cid: r.cid, uid: r.uid, scores: { ...r.rate } }).then(res => {
      r.rated = true;
      /* 同一居民在同一社区保留一份有效样本：重复提交覆盖原记录，不重复累加样本数 */
      const row = { id: res.id, uid: r.uid, cid: res.cid || r.cid, scores: { ...r.rate }, createdAt: res.createdAt };
      const idx = RATINGS.findIndex(x => x.uid === r.uid && (x.cid || r.cid) === row.cid);
      if (idx >= 0) RATINGS[idx] = row; else RATINGS.push(row);
      refreshScores();
      renderResident();
      const cm = COM_MAP[r.cid];
      if (res.excluded) { toast('评价已留痕：社区管理员为被评价方，评价不计入本社区满意度得分'); renderResident(); return; }
      toast(`满意度评价${res.updated ? '已更新' : '已提交'}（样本 #${res.id}）：已实时计入 ${cm.short}社区满意度分值，本社区综评 ${cm.comp.toFixed(1)} 分 · 全区第 ${cm.rank}`);
    }).catch(err => toast('满意度提交失败：' + err.message, { warn: true }));
    return;
  }
  if (r.uploading) { toast('照片正在上传，请稍候再提交…'); return; }
  if (!r.photos || !r.photos.length) { toast('请先上传至少 1 张现场照片，再提交上报（支持 JPG / PNG / WebP）', { warn: true }); return; }
  const ta = $('#rsText'), lo = $('#rsLoc');
  const text = ((ta && ta.value) || r.text || '').trim();
  const loc = ((lo && lo.value) || r.loc || '').trim();
  if (!r.uid) { toast('请先登录居民账号后再上报', { warn: true }); return; }
  if (text.length < 4) { toast('请简单描述一下问题（至少 4 个字）', { warn: true }); return; }
  if (!loc) { toast('请填写问题所在位置', { warn: true }); return; }
  r.recBusy = true; renderResident();
  apiSend('POST', '/api/evals', {
    loc, text, hint: r.scene || '', channel: '随手拍', photos: r.photos.map(p => p.url)
  }).then(ev => {
    evals.unshift(ev);
    r.text = ''; r.loc = ''; r.photos = []; r.rec = null; r.recBusy = false; r.scene = '';
    renderResident();
    if ($('#page-evals.active')) renderEvals();
    if ($('#page-dashboard.active')) { renderDashEvals(); updateBadge(); }
    updateBadge();
    toast(`上报成功：已生成 ${ev.id}（${ev.reporter || r.name} · 含 ${(ev.photos || []).length} 张现场照片），进入评价中心「待立案」队列` + (ev.mood && ev.mood.needCare ? `；已识别到需要关爱（${(ev.mood.careTags || []).join('、') || ev.mood.emotion}），社区将优先处理` : ''));
  }).catch(err => { r.recBusy = false; renderResident(); toast('上报失败：' + err.message, { warn: true }); });
}

/* ---------- 社区工作台 ---------- */
function syncWorkerNav() {
  const role = wRole();
  const a = document.querySelector('#sideNav .nav-block[data-nav="worker"] [data-page="worker"] span'); if (a) a.textContent = role.orderNav;
  const b = document.querySelector('#sideNav [data-wjump="wwPatrol"] span'); if (b) b.textContent = role.patrolNav;
}

function renderWorker() {
  const el = $('#workerRoot'); if (!el) return;
  const w = state.worker, role = wRole(), me = currentUser();
  const rank = { '待响应': 0, '办理中': 1, '待复评': 2, '已办结': 3 }, urg = { '紧急': 0, '一般': 1, '低': 2 };
  /* 工作人员端：统一受理全部社区的工单（关爱优先、紧急优先） */
  const allOrders = orders.slice().sort((a, b) => rank[a.status] - rank[b.status] || (b.careNote ? 1 : 0) - (a.careNote ? 1 : 0) || urg[a.urgent] - urg[b.urgent] || a.id.localeCompare(b.id));
  const byCom = w.cid ? allOrders.filter(o => o.cid === w.cid) : allOrders;
  const cnt = st => byCom.filter(o => o.status === st).length;
  const filters = ['全部', '关爱优先', '待响应', '办理中', '待复评', '已办结'];
  const fcnt = f => f === '全部' ? byCom.length : f === '关爱优先' ? byCom.filter(o => o.careNote && o.status !== '已办结').length : cnt(f);
  const list = w.filter === '全部' ? byCom : w.filter === '关爱优先' ? byCom.filter(o => o.careNote && o.status !== '已办结') : byCom.filter(o => o.status === w.filter);
  const evList = pendingWorkerEvals().filter(e => !w.cid || e.cid === w.cid);
  const careOpen = allOrders.filter(o => o.careNote && o.status !== '已办结').length;
  const overdue = allOrders.filter(o => (o.status === '待响应' || o.status === '办理中') && liveRemaining(o) <= 0).length;
  const stats = [
    { tone: 'amber', ic: 'clip', v: pendingWorkerEvals().length, l: '待核实上报', h: '居民上报待核实转办' },
    { tone: 'coral', ic: 'alert', v: allOrders.filter(o => o.status === '待响应').length, l: '待响应工单', h: overdue ? `${overdue} 单已超时` : '按时限尽快接单' },
    { tone: 'sky', ic: 'tool', v: allOrders.filter(o => o.status === '办理中').length, l: '办理中', h: '现场处置并拍照办结' },
    { tone: 'rose', ic: 'users', v: careOpen, l: '关爱优先', h: '独居老人 / 留守儿童 / 残疾人' }
  ].map(k => `<div class="ww-stat"><span class="si ${k.tone}">${ic(k.ic)}</span><div><b>${k.v}</b><span>${k.l}</span><i>${k.h}</i></div></div>`).join('');
  const rows = (w.tab === 'eval' ? [] : list.slice(((Math.min(w.pg || 1, Math.max(1, Math.ceil(list.length / 6)))) - 1) * 6, (Math.min(w.pg || 1, Math.max(1, Math.ceil(list.length / 6)))) * 6)).map(o => {
    const it = IND_MAP[o.ind] || { code: o.ind, name: '' };
    const rem = liveRemaining(o);
    const isOpen = o.status === '待响应' || o.status === '办理中';
    const cd = isOpen
      ? `<span class="ww-cd ${rem <= 0 ? 'over' : rem < 7200 ? 'warn' : ''}" data-cd="${o.id}">${ic('clock')}${fmtCd(rem)}</span>`
      : o.status === '待复评' ? `<span class="ww-cd warn">${ic('clock')}复评剩 ${o.confirmDays} 天</span>` : `<span class="ww-cd ok">${ic('check')}已办结</span>`;
    let btn = '';
    if (o.status === '待响应') btn = `<button type="button" class="btn btn-primary btn-sm" data-w-act="accept" data-w-id="${o.id}">立即接单</button>`;
    else if (o.status === '办理中') btn = `<button type="button" class="btn btn-primary btn-sm" data-w-act="close" data-w-id="${o.id}">拍照办结</button>`;
    else if (o.status === '待复评') btn = `<button type="button" class="btn btn-outline btn-sm" data-w-act="urge" data-w-id="${o.id}">提醒复评</button>`;
    const cm = COM_MAP[o.cid] || {};
    return `<div class="ww-row ${o.urgent === '紧急' && o.status !== '已办结' ? 'urgent' : ''}">
      <div class="ww-row-main">
        <div class="ww-row-top"><span class="tag tag-teal">${esc(cm.short || '')}社区</span><code>${o.id}</code>${o.urgent === '紧急' && o.status !== '已办结' ? '<span class="tag tag-coral">紧急</span>' : ''}${o.careNote ? `<span class="tag mood-care" title="${esc(o.careNote)}">${ic('users')}关爱优先</span>` : ''}<span class="tag tag-gray">${it.code} ${it.name}</span></div>
        <b>${esc(o.loc)}</b>
        <span class="ww-row-sub">${ic('pin')}${esc(o.grid || '')} · 责任人 ${esc(o.owner || '')}${o.unit ? ' · ' + esc(o.unit) : ''}</span>
      </div>
      <div class="ww-row-cd">${cd}</div>
      <div class="ww-row-st">${statusTag(o.status)}</div>
      <div class="ww-row-act">${btn}<button type="button" class="btn btn-ghost btn-sm" data-w-view="${o.id}">查看详情</button></div>
    </div>`;
  }).join('');
  const PER = 6;
  const tab = w.tab === 'eval' ? 'eval' : 'orders';
  const pages = n => Math.max(1, Math.ceil(n / PER));
  const curPage = Math.min(w.pg || 1, pages(tab === 'eval' ? evList.length : list.length));
  const slice = arr => arr.slice((curPage - 1) * PER, curPage * PER);
  const pager = total => {
    const n = pages(total); if (n <= 1) return `<div class="ww-pager"><span>共 ${total} 条</span></div>`;
    const btns = [];
    for (let k = 1; k <= n; k++) btns.push(`<button type="button" data-w-pg="${k}" class="${k === curPage ? 'on' : ''}">${k}</button>`);
    return `<div class="ww-pager"><span>共 ${total} 条 · 第 ${curPage} / ${n} 页</span><div><button type="button" data-w-pg="${curPage - 1}" ${curPage <= 1 ? 'disabled' : ''}>${ic('chevron-left')}</button>${btns.join('')}<button type="button" data-w-pg="${curPage + 1}" ${curPage >= n ? 'disabled' : ''}>${ic('chevron-right')}</button></div></div>`;
  };
  const evRows = slice(evList).map(e => {
    const it = IND_MAP[e.ind] || { code: e.ind, name: '' }, cm = COM_MAP[e.cid] || {};
    const aiLine = (e.ai || '').replace(/[，；]?建议人工复核$/, '').replace(/。+$/, '') + '。' + (e.suggest || '');
    const open = w.evOpen === e.id;
    return `<div class="ww-ev ${open ? 'open' : ''}">
      <div class="ww-ev-head" data-w-evtoggle="${e.id}">
        <span class="ww-ev-chev">${ic('chevron-right')}</span>
        <div class="ww-ev-sum">
          <div class="ww-row-top"><span class="tag tag-teal">${esc(cm.short || '')}社区</span><code>${e.id}</code>${statusTag(e.status)}<span class="tag tag-gray">${it.code} ${esc(it.name)}</span>${moodChips(e.mood)}</div>
          <b>${esc(e.loc)}</b>
          ${open ? '' : `<span class="ww-ev-line">${esc(e.text)}</span>`}
        </div>
        <div class="ww-ev-act">
          <button type="button" class="btn btn-ghost btn-sm" data-w-eval="${e.id}">${ic('eye')}原文</button>
          <button type="button" class="btn btn-primary btn-sm" data-w-verify="${e.id}">${ic('check')}核实转工单</button>
        </div>
      </div>
      ${open ? `<div class="ww-ev-body"><p>${esc(e.text)}</p><div class="ww-ev-ai">${ic('target')}<span>${esc(aiLine)}</span></div></div>` : ''}
    </div>`;
  }).join('');
  /* 各社区待办分布 */
  const dist = COM_ORDER.map(id => {
    const c = COM_MAP[id], os = allOrders.filter(o => o.cid === id);
    const open = os.filter(o => o.status === '待响应' || o.status === '办理中').length;
    const care = os.filter(o => o.careNote && o.status !== '已办结').length;
    const ev = pendingWorkerEvals().filter(e => e.cid === id).length;
    return `<button type="button" class="ww-com2 ${w.cid === id ? 'on' : ''}" data-w-com="${id}">
      <b>${esc(c.short)}社区</b>
      <div class="ww-com2-ns"><span class="n"><em>${open}</em>处置中</span><span class="n"><em>${ev}</em>待核实</span><span class="n ${care ? 'care' : 'zero'}"><em>${care}</em>关爱</span></div>
    </button>`;
  }).join('');
  const recent = allOrders.slice().sort((a, b) => String(b.created || '').localeCompare(String(a.created || ''))).slice(0, 3)
    .map(o => `<div class="ww-note"><i class="${o.careNote ? 'coral' : o.urgent === '紧急' ? 'amber' : 'sky'}"></i><div><b>${esc((COM_MAP[o.cid] || {}).short || '')}社区 · ${esc(o.loc)}</b><span>${o.careNote ? esc(o.careNote) : `${o.id} · ${o.urgent} · ${o.status} · 责任人 ${esc(o.owner || '')}`}</span><em>${esc((o.created || '').slice(5))}</em></div></div>`).join('');
  const tips = (role.tips || []).map(t => `<div class="ww-tip"><span class="ti ${t.tone}">${ic(t.ic)}</span><div><b>${esc(t.t)}</b><span>${esc(t.d)}</span></div></div>`).join('');

  el.innerHTML = `
  <div class="ww-hero">
    <span class="ww-ava" style="background:${role.color || 'linear-gradient(135deg,#0E9E8C,#2BB8A6)'}">${esc((me.name || '工').slice(0, 1))}</span>
    <div class="ww-id"><b>${esc(me.name)}<em>${esc(me.role)}</em></b><span>${esc(role.team || '金牛区社区治理工作人员')}</span><i class="ww-duty">${esc(role.duty || '统一受理全部社区上报')}</i></div>
    <div class="ww-scope">${ic('layers')}受理范围：金牛区 6 个社区</div>
  </div>

  <div class="ww-stats">${stats}</div>

  <div class="ww-layout">
    <div class="card ww-card ww-work" id="wwWork">
      <div class="ww-tabs">
        <button type="button" data-w-tab="orders" class="${tab === 'orders' ? 'on' : ''}">${ic('clip')}工单处置<em>${byCom.filter(o => o.status !== '已办结').length}</em></button>
        <button type="button" data-w-tab="eval" class="${tab === 'eval' ? 'on' : ''}">${ic('msg')}待核实上报<em class="${evList.length ? 'warn' : ''}">${evList.length}</em></button>
        <div class="ww-tabs-r">
          <label class="ww-comsel">${ic('building')}<select data-w-comsel>${['', ...COM_ORDER].map(id => `<option value="${id}" ${w.cid === id ? 'selected' : ''}>${id ? esc(COM_MAP[id].short) + '社区' : '全部社区'}</option>`).join('')}</select></label>
        </div>
      </div>
      ${tab === 'orders' ? `
      <div class="ww-subbar">
        <div class="seg ww-filters">${filters.map(f => `<button type="button" data-w-filter="${f}" class="${w.filter === f ? 'on' : ''}">${f} ${fcnt(f)}</button>`).join('')}</div>
        <span class="ww-subnote">关爱优先 → 紧急 → 时限排序 · 与总评端工单中心实时同步</span>
      </div>
      <div class="card-b ww-rows">
        <div class="ww-rows-list">${rows || '<div class="rw-empty">当前筛选下暂无工单</div>'}</div>
        ${pager(list.length)}
        <div class="ww-flow">
          <div class="ww-flow-steps"><span><i>1</i>核实转办</span><em></em><span><i>2</i>接单响应</span><em></em><span><i>3</i>拍照办结</span><em></em><span><i>4</i>居民复评</span><em></em><span><i>5</i>回写社区总评</span></div>
        </div>
      </div>` : `
      <div class="ww-subbar"><span class="ww-subnote">来自${w.cid ? esc(COM_MAP[w.cid].short) + '社区' : '全部社区'}的居民上报 · 点击一行展开原文和处置建议，核实后转工单</span></div>
      <div class="card-b ww-evals">${evRows || '<div class="rw-empty">暂无待核实的上报</div>'}${pager(evList.length)}</div>`}
    </div>
    <div class="ww-side">
      <div class="card ww-card" id="wwDist">
        <div class="card-h"><div><div class="card-title">各社区待办</div><div class="card-sub">点击只看该社区，再点取消</div></div></div>
        <div class="card-b ww-coms2">${dist}</div>
      </div>
      <div class="card ww-card" id="wwNotes">
        <div class="card-h"><div><div class="card-title">最新动态</div><div class="card-sub">全区最新工单与关爱提醒</div></div></div>
        <div class="card-b ww-notes">${recent || '<div class="rw-empty">暂无动态</div>'}</div>
      </div>
      <div class="card ww-card" id="wwTips">
        <div class="card-h"><div><div class="card-title">处置规范</div><div class="card-sub">${esc(me.role)}岗位口径</div></div></div>
        <div class="card-b ww-tips">${tips}</div>
      </div>
    </div>
  </div>`;
  if (state.client === 'worker') { updateClientFoot(); syncClientUser(); }
}

/* ---------- 客户端弹窗：社区端公开摘要 / 社区工作台工单详情 ---------- */
function openPubModal(html) {
  const box = $('#pubModalBody'); if (!box) return;
  box.innerHTML = html;
  $('#pubModal').classList.add('open');
}
function closePubModal() {
  const m = $('#pubModal'); if (m) m.classList.remove('open');
  state.close = null;
}

function openPubReport() {
  const W = (SCORE_MODEL && SCORE_MODEL.weights) || { obj: 55, sat: 20, handle: 15, act: 10 };
  const pv = (c, k) => {
    if (k === 'comp') return c.comp;
    if (c.live && c.live.parts && c.live.parts[k]) return c.live.parts[k].score;
    return k === 'obj' ? c.obj : k === 'sat' ? c.sat : k === 'handle' ? 85 : 60;
  };
  const avg = k => round1(COM_ORDER.reduce((a, id) => a + pv(COM_MAP[id], k), 0) / COM_ORDER.length);
  const rows = COM_ORDER.map(id => {
    const c = COM_MAP[id];
    return `<tr>
      <td><span class="pm-no">${c.rank}</span>${esc(c.name)}</td>
      <td class="num"><b>${c.comp.toFixed(1)}</b></td>
      <td>${gradeTag(c.grade)}</td>
      <td class="num">${pv(c, 'obj').toFixed(1)}</td>
      <td class="num">${pv(c, 'sat').toFixed(1)}</td>
      <td class="num">${pv(c, 'handle').toFixed(1)}</td>
      <td class="num">${pv(c, 'act').toFixed(1)}</td>
    </tr>`;
  }).join('');
  const formula = (SCORE_MODEL && SCORE_MODEL.formula) || '综合分 = 客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%';
  openPubModal(`
    <div class="pm-head">
      <span class="pm-eyebrow">评价结果公开 · 社区端</span>
      <h3>金牛区社区治理综合评价 · 2026 年第四季度公开摘要</h3>
      <p>覆盖全区 6 个“创特色”社区 · ${esc(formula)} · 综合分实时计算，客观本底为 2026Q4 评价批次快照</p>
    </div>
    <div class="pm-stats">
      <div><span>区均综合得分</span><b>${avg('comp').toFixed(1)}<small>分</small></b></div>
      <div><span>客观本底均分</span><b>${avg('obj').toFixed(1)}<small>分</small></b></div>
      <div><span>满意度均分</span><b>${avg('sat').toFixed(1)}<small>分</small></b></div>
      <div><span>处置 / 活动均分</span><b>${avg('handle').toFixed(1)} / ${avg('act').toFixed(1)}<small>分</small></b></div>
    </div>
    <table class="pm-table pm-table-wide">
      <thead><tr><th>社区</th><th class="num">综合得分</th><th>等级</th><th class="num">客观本底（${W.obj}%）</th><th class="num">满意度（${W.sat}%）</th><th class="num">处置响应（${W.handle}%）</th><th class="num">活动参与（${W.act}%）</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="pm-note">公开摘要展示综合得分、等级及四维构成，数据来自同一个 MySQL 库并随业务实时更新，供居民查阅与监督；三章十六项指标明细、短板诊断与整改建议在区级总评端季度报告中查看。</div>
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
      <span class="pm-eyebrow">工单详情 · 社区工作台</span>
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
    ${pmPhotos(o.photos)}
    ${pmAfterPhotos(o.afterPhotos)}
    <div class="pm-block"><b>${ic('msg')}居民描述</b><p>${esc(o.rawText || '（无原始描述）')}</p></div>
    <div class="pm-block ai"><b>${ic('tool')}识别结果 · 把握 ${(o.aiConf || 0).toFixed(2)}</b><p>${esc(o.aiScene || '')}${o.aiSuggest ? ' · 建议：' + esc(o.aiSuggest) : ''}</p></div>
    ${o.reply ? `<div class="pm-block"><b>${ic('tool')}处置反馈${o.closed ? ` · 办结于 ${o.closed}` : ''}</b><p>${esc(o.reply)}</p></div>` : ''}
    ${o.afterCheck ? `<div class="pm-block ${o.afterCheckPassed === false ? '' : 'ai'}"><b>${ic(o.afterCheckPassed === false ? 'alert' : 'check')}照片比对${o.afterCheckPassed === true ? '通过' : o.afterCheckPassed === false ? '未通过' : '需人工复核'} · ${esc(o.afterCheckEngine || '')}</b><p>${esc(o.afterCheck)}</p></div>` : ''}
    <div class="pm-score"><span>指标得分回写</span><span>整改前 <b>${o.scoreBefore}</b></span><span class="arw">${ic('arrow-right')}</span><span>整改后 <b>${o.scoreAfter}</b></span><span>${o.status === '待复评' ? `· 复评剩 ${o.confirmDays} 天` : o.status === '已办结' ? '· 已完成居民确认' : '· 办结并经居民确认后生效'}</span></div>
    <div class="pm-foot">${o.status === '办理中' ? `<button type="button" class="btn btn-primary btn-sm" data-w-closefrom="${o.id}">${ic('camera')}拍照办结</button>` : ''}<button type="button" class="btn btn-outline btn-sm" data-pm-close="1">关闭</button></div>
  `);
}

/* ---------- 拍照办结：必须先上传整改后现场照片才能提交复评 ---------- */
const CW_MAX_PHOTOS = 4;
function openCloseFlow(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  if (o.status === '待复评' || o.status === '已办结') { toast('该工单已提交办结，无需重复提交'); return; }
  state.close = { id: o.id, photos: [], uploading: false, reply: o.reply || '' };
  renderCloseFlow();
  $('#pubModal').classList.add('open');
}
function renderCloseFlow() {
  const s = state.close; if (!s) return;
  const o = orders.find(x => x.id === s.id); if (!o) return;
  const it = IND_MAP[o.ind] || { code: o.ind, name: '' };
  const photos = s.photos || [];
  $('#pubModalBody').innerHTML = `
    <div class="pm-head">
      <span class="pm-eyebrow">拍照办结 · 社区工作台</span>
      <h3>${o.id}</h3>
      <p>${esc(o.loc)}</p>
      <div class="pm-tags">${statusTag(o.status)}<span class="tag tag-gray">${it.code} ${esc(it.name)}</span><span class="tag tag-sky">责任人 ${esc(o.owner)}</span></div>
    </div>
    <div class="pm-block"><b>${ic('camera')}整改后现场照片 · ${photos.length} / ${CW_MAX_PHOTOS} 张</b>
      <div class="cw-photos">
        ${photos.map((p, i) => `<span class="cw-photo"><img src="${esc(p.url)}" alt="整改后照片 ${i + 1}" data-photo-view="${esc(p.url)}"><button type="button" data-cw-del="${i}" title="移除">${ic('x')}</button></span>`).join('')}
        ${photos.length < CW_MAX_PHOTOS ? `<button type="button" class="cw-add" data-cw-pick ${s.uploading ? 'disabled' : ''}>${ic('camera')}<b>${s.uploading ? '上传中…' : photos.length ? '继续添加' : '上传整改后照片'}</b><span>JPG / PNG / WebP，可一次多选</span></button>` : ''}
      </div>
      <input type="file" id="cwPhotoInput" accept="image/*" multiple hidden>
    </div>
    <div class="pm-block"><b>${ic('edit')}处置回复（将同步给居民）</b>
      <textarea id="cwReply" class="cw-reply" maxlength="200" placeholder="说明整改处置情况…">${esc(s.reply || '')}</textarea>
    </div>
    <div class="pm-block ai"><b>${ic('info')}办结说明</b><p>至少上传 1 张整改后照片；提交后由视觉模型与居民原图比对并给出结论，工单进入 7 天居民复评期，指标分在居民确认后回写。</p></div>
    <div class="pm-foot">
      <button type="button" class="btn btn-outline btn-sm" data-pm-close="1">取消</button>
      <button type="button" class="btn btn-primary btn-sm" data-cw-confirm ${s.uploading ? 'disabled' : ''}>${ic('check')}${s.uploading ? '照片上传中…' : '提交办结并进入复评'}</button>
    </div>`;
  const ta = $('#cwReply');
  if (ta) ta.addEventListener('input', () => { if (state.close) state.close.reply = ta.value; });
}
async function cwHandleFiles(fileList) {
  const s = state.close; if (!s) return;
  const files = Array.from(fileList || []); if (!files.length) return;
  const room = CW_MAX_PHOTOS - s.photos.length;
  if (room <= 0) { toast(`最多上传 ${CW_MAX_PHOTOS} 张整改后照片，可先移除再上传`, { warn: true }); return; }
  const batch = files.slice(0, room);
  s.uploading = true; renderCloseFlow();
  let ok = 0;
  for (const f of batch) {
    try {
      const blob = await rsCompressImage(f);
      const fd = new FormData();
      fd.append('file', blob, ((f.name || 'after').replace(/\.[^.]+$/, '') || 'after') + '.jpg');
      const res = await apiFetch('/api/files', { method: 'POST', body: fd });
      let data = null; try { data = await res.json(); } catch (err) { data = null; }
      if (!res.ok || !data || !data.url) throw new Error((data && data.message) || ('上传失败（HTTP ' + res.status + '）'));
      s.photos.push({ url: data.url, name: f.name || '整改后照片' });
      ok++; renderCloseFlow();
    } catch (err) { toast('照片上传失败：' + err.message, { warn: true }); }
  }
  s.uploading = false; renderCloseFlow();
  if (ok) toast(`已上传 ${ok} 张整改后照片${files.length > room ? `（最多 ${CW_MAX_PHOTOS} 张，其余未添加）` : ''}`);
}
function submitCloseFlow() {
  const s = state.close; if (!s) return;
  const o = orders.find(x => x.id === s.id); if (!o) return;
  if (s.uploading) { toast('照片正在上传，请稍候…'); return; }
  if (!s.photos.length) { toast('请先上传至少 1 张整改后现场照片，再提交办结', { warn: true }); return; }
  const payload = { photos: s.photos.map(p => p.url), reply: (s.reply || '').trim() };
  state.close = null;
  closePubModal();
  state.wo = o.id;
  woAction('close', payload);
  state.wo = null;
}

/* 社区工作者：查看低置信度评价原文 / 核实后转为本人名下的工单 */
function openWorkerEval(evId) {
  const e = evals.find(x => x.id === evId); if (!e) return;
  const it = IND_MAP[e.ind] || { code: e.ind, name: '' }, c = COM_MAP[e.cid] || {};
  const aiLine = e.ai.replace(/[，；]?建议人工复核$/, '') + '。' + e.suggest;
  openPubModal(`
    <div class="pm-head">
      <span class="pm-eyebrow">评价原文 · 社区工作台</span>
      <h3>${e.id}</h3>
      <p>${esc(e.loc)}</p>
      <div class="pm-tags">${statusTag(e.status)}<span class="tag tag-gray">${it.code} ${esc(it.name)}</span><span class="tag tag-sky">${esc(e.channel)}</span><span class="tag tag-coral">置信度 ${e.conf.toFixed(2)}</span></div>
    </div>
    <div class="pm-grid">
      <div><span>所属社区</span><b>${esc(c.name || '')}</b></div>
      <div><span>提交时间</span><b>${e.time}</b></div>
      <div><span>风险等级</span><b>${esc(e.risk)}</b></div>
      <div><span>问题类型</span><b>${esc(e.scene || '')}</b></div>
    </div>
    ${pmPhotos(e.photos)}
    <div class="pm-block"><b>${ic('msg')}居民原文</b><p>${esc(e.text)}</p></div>
    <div class="pm-block ai"><b>${ic('target')}识别结果 · 把握 ${e.conf.toFixed(2)}</b><p>${esc(aiLine)}</p></div>
    <div class="pm-score"><span>核实口径</span><span>现场/电话核实后：<b>成立</b>→转工单处置；<b>不成立</b>→写明理由归档</span></div>
    <div class="pm-foot">${(e.status === '待复核' || e.status === '待立案') ? `<button type="button" class="btn btn-primary btn-sm" data-w-verify="${e.id}">${ic('check')}核实并转工单</button>` : ''}<button type="button" class="btn btn-outline btn-sm" data-pm-close="1">关闭</button></div>
  `);
}

function workerConvertEval(evId) {
  const e = evals.find(x => x.id === evId); if (!e) return;
  const role = wRole();
  if (e.order && orders.find(o => o.id === e.order)) { toast(`该评价已转工单 ${e.order}`); return; }
  const grid = ((COM_MAP[e.cid] || {}).short || '') + '社区网格';
  /* 核实成立：后端生成归属当前岗位的工单，评价状态同步改为「已转工单」 */
  apiSend('POST', '/api/evals/' + encodeURIComponent(e.id) + '/convert', { owner: role.name, unit: role.unit, grid }).then(res => {
    Object.assign(e, res.eval);
    if (!orders.some(x => x.id === res.order.id)) { orders.unshift(res.order); }
    ORDER_MAP[res.order.id] = res.order;
    refreshScores();
    updateBadge();
    if (state.page === 'worker') renderWorker();
    toast(`核实通过：已生成工单 ${res.order.id}，分派给 ${role.name}（${role.role}）`, { action: { label: '查看详情', onClick: () => openWorkerDetail(res.order.id) } });
  }).catch(err => toast('转工单失败：' + err.message, { warn: true }));
}

function handleClientClick(e, t, hit) {
  if (cadminClick(t, hit)) return true;
  /* 社区端 */
  const rsc = hit('[data-r-scene]'); if (rsc) { const v = rsc.dataset.rScene; state.resident.scene = state.resident.scene === v ? '' : v; renderResident(); rsRecLater(0); return true; }
  const rpick = hit('[data-r-pick]');
  if (rpick) { if (state.resident.uploading) { toast('照片正在上传，请稍候…'); return true; } const inp = $('#rsPhotoInput'); if (inp) inp.click(); return true; }
  const rdel = hit('[data-r-delphoto]');
  if (rdel) { const i = +rdel.dataset.rDelphoto; if (state.resident.photos[i]) { state.resident.photos.splice(i, 1); renderResident(); rsRecLater(0); toast('已移除该照片'); } return true; }
  const rst = hit('[data-r-star]'); if (rst) { const [code, n] = rst.dataset.rStar.split(':'); state.resident.rate[code] = +n; renderResident(); return true; }
  const rbtn = hit('[data-r-btn]'); if (rbtn) { residentSubmit(rbtn.dataset.rBtn); return true; }
  const asign = hit('[data-act-sign]'); if (asign) { signupActivity(+asign.dataset.actSign); return true; }
  const acancel = hit('[data-act-cancel-sign]'); if (acancel) { cancelSignup(+acancel.dataset.actCancelSign); return true; }
  const rcf = hit('[data-r-confirm]');
  if (rcf) {
    const o = orders.find(x => x.id === rcf.dataset.rConfirm);
    if (o) {
      state.wo = o.id;
      Promise.resolve(woAction('confirm')).then(() => refreshReminders()).then(() => {
        state.wo = null;
        if ($('#page-resident.active')) renderResident();
        updateBadge();
      });
      renderResident();
    }
    return true;
  }
  const rsay = hit('[data-r-say]');
  if (rsay) {
    const o = orders.find(x => x.id === rsay.dataset.rSay);
    const ap = (o && o.afterPhotos) || [];
    if (ap.length) openPhotoViewer(ap[0]);
    else toast('该工单暂未附带整改后照片，可直接点击「确认办结」');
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
  /* 社区工作台 */
  const wr = hit('[data-w-role]');
  if (wr) {
    const next = +wr.dataset.wRole;
    if (next !== state.worker.role) { state.worker.role = next; state.worker.filter = '全部'; }
    const x = wRole();
    renderWorker();
    toast(`已切换为 ${x.role} · ${x.name}`);
    return true;
  }
  const wf = hit('[data-w-filter]'); if (wf) { state.worker.filter = wf.dataset.wFilter; state.worker.pg = 1; renderWorker(); return true; }
  const wt = hit('[data-w-tab]'); if (wt) { state.worker.tab = wt.dataset.wTab; state.worker.pg = 1; renderWorker(); return true; }
  const wpg = hit('[data-w-pg]'); if (wpg) { if (wpg.disabled) return true; state.worker.pg = +wpg.dataset.wPg; renderWorker(); const c = $('#wwWork'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return true; }
  const we = hit('[data-w-evtoggle]'); if (we && !e.target.closest('button')) { const id = we.dataset.wEvtoggle; state.worker.evOpen = state.worker.evOpen === id ? '' : id; renderWorker(); return true; }
  const wcm = hit('[data-w-com]'); if (wcm) { const id = wcm.dataset.wCom; state.worker.cid = (!id || state.worker.cid === id) ? '' : id; state.worker.pg = 1; renderWorker(); return true; }
  const wa = hit('[data-w-act]');
  if (wa) {
    const o = orders.find(x => x.id === wa.dataset.wId);
    if (o) {
      /* 拍照办结必须先上传整改后照片，不能直接改状态 */
      if (wa.dataset.wAct === 'close') { openCloseFlow(o.id); return true; }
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
    const role = wRole(), idx = +wp.dataset.wPatrol, p = role.patrol[idx]; if (!p || p.ok) return true;
    /* 巡查 / 走访 / 巡检打卡持久化到后端岗位配置 */
    apiSend('POST', `/api/worker-roles/${state.worker.role}/patrol/${idx}`, {}).then(() => {
      p.ok = true; renderWorker();
      const left = role.patrol.filter(x => !x.ok).length;
      toast(left ? `${role.patrolToast}：${p.name}，还剩 ${left} ${role.itemWord}` : `${role.patrolToast}：${p.name}，今日 ${role.patrol.length} ${role.itemWord}已全部完成`);
    }).catch(err => toast('打卡失败：' + err.message, { warn: true }));
    return true;
  }
  /* 社区工作者：查看评价原文 / 核实并转工单 */
  const wev = hit('[data-w-eval]'); if (wev) { openWorkerEval(wev.dataset.wEval); return true; }
  const wvf = hit('[data-w-verify]'); if (wvf) { closePubModal(); workerConvertEval(wvf.dataset.wVerify); return true; }
  const wtt = hit('[data-w-toast]'); if (wtt) { toast(wtt.dataset.wToast); return true; }
  /* 社区工作台 · 本社区活动：发布 / 编辑 / 下架 / 重新上架 */
  const wActNew = hit('#wActNewBtn');
  if (wActNew) {
    if (!canPublishActivity()) { toast('仅社区管理员可发布本社区活动', { warn: true }); return true; }
    if (!state.act.form) { state.act.editId = null; state.act.cat = '志愿服务'; }
    state.act.form = !state.act.form; renderActHost(); return true;
  }
  const wActCancel = hit('[data-act-cancel]'); if (wActCancel) { state.act.form = false; state.act.editId = null; renderActHost(); return true; }
  const wActCover = hit('[data-act-cover]'); if (wActCover) { state.act.cover = wActCover.dataset.actCover; $$('.ac-cover-pick').forEach(x => x.classList.toggle('on', x === wActCover)); return true; }
  if (hit('[data-act-submit]')) { publishActivity(); return true; }
  const wActEdit = hit('[data-act-edit]');
  if (wActEdit) {
    if (!canPublishActivity()) { toast('仅社区管理员可编辑本社区活动', { warn: true }); return true; }
    const a = ACTIVITIES.find(x => x.id === +wActEdit.dataset.actEdit);
    if (!a) return true;
    if (a.status === '已举办') { toast('活动已结束，不能再修改'); return true; }
    state.act.form = true; state.act.editId = a.id; state.act.cat = a.category || '志愿服务'; state.act.cover = a.cover || state.act.cover;
    renderActHost();
    const form = $('#actForm'); if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }
  const wActOff = hit('[data-act-offline]');
  if (wActOff) {
    const a = ACTIVITIES.find(x => x.id === +wActOff.dataset.actOffline);
    if (!a) return true;
    if (!canPublishActivity()) { toast('仅社区管理员可下架本社区活动', { warn: true }); return true; }
    apiSend('POST', '/api/activities/' + a.id + '/offline', {}).then(saved => {
      const i = ACTIVITIES.findIndex(x => x.id === saved.id); if (i >= 0) ACTIVITIES[i] = saved;
      if (state.act.editId === saved.id) { state.act.form = false; state.act.editId = null; }
      refreshScores(); renderActHost();
      const cm = COM_MAP[saved.cid];
      toast(`已下架：${saved.title}，${cm ? cm.short : ''}社区端不再展示${cm && cm.live ? '；活动参与分 ' + cm.live.parts.act.score.toFixed(1) : ''}`);
    }).catch(err => toast('下架失败：' + err.message, { warn: true }));
    return true;
  }
  const wActOn = hit('[data-act-online]');
  if (wActOn) {
    const a = ACTIVITIES.find(x => x.id === +wActOn.dataset.actOnline);
    if (!a) return true;
    if (!canPublishActivity()) { toast('仅社区管理员可重新上架本社区活动', { warn: true }); return true; }
    apiSend('POST', '/api/activities/' + a.id + '/online', {}).then(saved => {
      const i = ACTIVITIES.findIndex(x => x.id === saved.id); if (i >= 0) ACTIVITIES[i] = saved;
      refreshScores(); renderActHost();
      toast(`已重新上架：${saved.title}（当前状态：${saved.status}）`);
    }).catch(err => toast('上架失败：' + err.message, { warn: true }));
    return true;
  }
  return false;
}

function bindEvents() {
  bindAi();
  document.addEventListener('click', e => {
    const lf = e.target.closest('[data-login-fill]'); if (!lf) return;
    const acc = $('#loginAccount'), pwd = $('#loginPwd');
    if (acc) acc.value = lf.dataset.loginFill; if (pwd) pwd.value = '123456';
    $$('#loginRoles button').forEach(b => b.classList.toggle('on', b === lf));
  });
  /* 客户端文本输入同步 */
  $('#content').addEventListener('input', e => {
    if (e.target && e.target.id === 'rsText') { state.resident.text = e.target.value; rsMoodLater(); rsRecLater(); }
    if (e.target && e.target.id === 'rsLoc') { state.resident.loc = e.target.value; }
  });
  /* 社区端现场照片选择 / 发布活动类别联动封面 */
  $('#content').addEventListener('change', e => {
    if (e.target.matches('[data-w-comsel]')) { state.worker.cid = e.target.value; state.worker.pg = 1; renderWorker(); return; }
    if (e.target && e.target.id === 'rsPhotoInput') { rsHandleFiles(e.target.files); }
    if (e.target && e.target.id === 'afCat') {
      state.act.cat = e.target.value;
      const hitCover = ACT_COVERS.find(x => x[1] === e.target.value);
      if (hitCover) {
        state.act.cover = hitCover[0];
        $$('.ac-cover-pick').forEach(x => x.classList.toggle('on', x.dataset.actCover === state.act.cover));
      }
    }
  });
  /* 现场照片点击查看大图 */
  document.addEventListener('click', e => {
    const pv = e.target.closest('[data-photo-view]');
    if (pv) openPhotoViewer(pv.dataset.photoView);
  });
  /* 侧栏 */
  $('#sideNav').addEventListener('click', e => {
    const item = e.target.closest('.nav-item'); if (!item) return;
    if (item.dataset.page === 'bigscreen') { openBigScreen(); return; }
    if (item.dataset.page === 'worker' && state.worker) { state.worker.tab = 'orders'; state.worker.pg = 1; }
    if (window.innerWidth <= 820) $('#sidebar').classList.remove('open');
    const rj = item.dataset.rjump, wj = item.dataset.wjump, cj = item.dataset.cjump;
    if (rj || wj || cj) {
      const home = rj ? 'resident' : cj ? 'cadmin' : 'worker';
      let target = rj || wj || cj;
      const CM_JUMP = { cmTasks: 'tasks', cmOrders: 'orders', cmCare: 'care', cmReport: 'report', cmResidents: 'residents' };
      if (cj && CM_JUMP[cj]) { const u = state.cm || (state.cm = {}); u.tab = CM_JUMP[cj]; u.pg = 1; target = 'cmWork'; if (state.page === 'cadmin') renderCadmin(); }
      if (wj === 'wwEvalCard') { state.worker.tab = 'eval'; state.worker.pg = 1; target = 'wwWork'; if (state.page === 'worker') renderWorker(); }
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
      if (state.client !== 'admin') { toast('指挥大屏仅区级总评端可用，请切换客户端登录', { warn: true }); openLogin('admin'); return; }
      openBigScreen();
    }
    if (a === 'login') openLogin(state.client);
    if (a === 'logout') doLogout();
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
  /* 客户端弹窗关闭与拍照办结交互 */
  $('#pubModal').addEventListener('click', e => {
    const cwPick = e.target.closest('[data-cw-pick]');
    if (cwPick) {
      if (state.close && state.close.uploading) { toast('照片正在上传，请稍候…'); return; }
      const inp = $('#cwPhotoInput'); if (inp) inp.click();
      return;
    }
    const cwDel = e.target.closest('[data-cw-del]');
    if (cwDel) {
      if (state.close) { state.close.photos.splice(+cwDel.dataset.cwDel, 1); renderCloseFlow(); toast('已移除该照片'); }
      return;
    }
    if (e.target.closest('[data-cw-confirm]')) { submitCloseFlow(); return; }
    const wcf = e.target.closest('[data-w-closefrom]');
    if (wcf) { const id = wcf.dataset.wClosefrom; closePubModal(); openCloseFlow(id); return; }
    const wvf = e.target.closest('[data-w-verify]');
    if (wvf && state.client === 'worker') { closePubModal(); workerConvertEval(wvf.dataset.wVerify); return; }
    if (e.target.closest('#pubModalClose') || e.target.closest('.pm-close') || e.target.closest('[data-pm-close]') || e.target === e.currentTarget) closePubModal();
  });
  /* 拍照办结：选择整改后照片 */
  document.addEventListener('change', e => {
    if (e.target && e.target.id === 'cwPhotoInput') cwHandleFiles(e.target.files);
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
      else if ($('#photoViewer') && $('#photoViewer').classList.contains('open')) $('#photoViewer').classList.remove('open');
      else if ($('#loginScreen').classList.contains('open')) closeLogin();
      $('#userMenu').classList.remove('open');
    }
  });

  /* 内容区事件委托 */
  $('#content').addEventListener('click', e => {
    const t = e.target;
    const hit = sel => t.closest(sel);
    if (state.page === 'resident' || state.page === 'worker' || state.page === 'cadmin') { if (handleClientClick(e, t, hit)) return; }
    if (state.page === 'community' && districtClick(t, hit)) return;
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
    const ej = hit('[data-eval-jump]'); if (ej) { const id = ej.dataset.evalJump; navigate('evals'); selectEval(id); return; }
    const ep = hit('[data-ev-page]'); if (ep) { if (ep.disabled) return; state.ev.page = Number(ep.dataset.evPage); renderEvalList(); return; }
    /* 评价详情操作 */
    const act = hit('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'convert') { convertEval(state.ev.sel); return; }
      if (a === 'adopt') {
        const ev = evals.find(x => x.id === state.ev.sel);
        if (ev) apiSend('PUT', '/api/evals/' + encodeURIComponent(ev.id), { status: '已采纳' }).then(saved => {
          Object.assign(ev, saved); renderEvalList(); renderEvalDetail(); toast('已确认采纳该评价');
        }).catch(err => toast('采纳失败：' + err.message, { warn: true }));
        return;
      }
      if (a === 'edit-eval') { state.ev.edit = true; renderEvalDetail(); return; }
      if (a === 'cancel-edit') { state.ev.edit = false; renderEvalDetail(); return; }
      if (a === 'save-eval') { saveEvalEdit(); return; }
      if (a === 'close-eval') { state.ev.sel = null; state.ev.edit = false; renderEvalList(); renderEvalDetail(); return; }
      if (a === 'view-order') { const ev = evals.find(x => x.id === state.ev.sel); if (ev && ev.order) { navigate('workorders'); openWorkOrder(ev.order); } return; }
    }
    /* 工单 */
    const od = hit('[data-order]'); if (od) { if (state.page !== 'workorders') navigate('workorders'); openWorkOrder(od.dataset.order); return; }
    if (hit('[data-wo-back]')) { state.wo = null; $('#woKanbanView').style.display = ''; $('#woDetailView').style.display = 'none'; renderKanban(); return; }
    const wa = hit('[data-wo-act]'); if (wa) { if (wa.dataset.woAct === 'close') { openCloseFlow(state.wo); return; } woAction(wa.dataset.woAct); return; }
    /* 指标 */
    const ich = hit('[data-ind-ch]');
    if (ich && !hit('[data-ind-item]')) { const k = ich.dataset.indCh; state.ind.open[k] = !state.ind.open[k]; renderIndTree(); return; }
    const iit = hit('[data-ind-item]'); if (iit) { state.ind.sel = iit.dataset.indItem; state.ind.open[IND_MAP[state.ind.sel].ch] = true; renderIndTree(); renderIndEdit(); return; }
    if (hit('[data-ind-save]')) { saveIndicator(); return; }
    if (hit('[data-ind-reset]')) { renderIndEdit(); toast('已还原为当前保存值'); return; }
    /* 社区切换 */
    const csw = hit('[data-com-switch]'); if (csw) { const i = COM_ORDER.indexOf(state.com); state.com = COM_ORDER[(i + (csw.dataset.comSwitch === 'next' ? 1 : COM_ORDER.length - 1)) % COM_ORDER.length]; renderCommunity(); return; }
    /* 报告 */
    const tp = hit('[data-tpl]'); if (tp) { state.reportTpl = tp.dataset.tpl; state.reportHistId = null; state.reportOpen = false; renderReports(); return; }
    const hi = hit('[data-hist]'); if (hi) {
      const h = REPORT_HIST.find(x => x.id === hi.dataset.hist);
      if (!h || !h.html) { toast('该版本未保存正文快照，无法回看', { warn: true }); return; }
      state.reportHistId = h.id; renderReports(); toast('已加载历史版本快照：' + h.time); return;
    }
    if (hit('[data-acc-refresh]')) { state.accounts = null; renderSettings('org'); toast('账号列表已刷新'); return; }
    /* 设置 */
    const si = hit('#setMenu .set-item'); if (si) { renderSettings(si.dataset.set); return; }
    if (hit('[data-switch]')) { hit('[data-switch]').classList.toggle('on'); return; }
    /* 问答 */
    const chip = hit('[data-qa-ask]'); if (chip) { askQA(chip.dataset.qaAsk); return; }
    const cite = hit('.cite-ref'); if (cite) { const sid = cite.dataset.src; $$('#qaSources .qa-src').forEach(x => x.classList.remove('flash')); const src = $(`#qaSources .qa-src[data-sid="${sid}"]`); if (src) { src.classList.add('flash'); src.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); setTimeout(() => src.classList.remove('flash'), 1600); } return; }
    /* 驾驶舱按钮 */
    if (hit('#dashExportBtn')) { exportCsv('dash'); return; }
    if (hit('#evExportBtn')) { exportCsv('evals'); return; }
    if (hit('#woExportBtn')) { exportCsv('orders'); return; }
    if (hit('#anaExportBtn')) { exportCsv('analysis'); return; }
    if (hit('#comExportBtn')) { exportCsv('community'); return; }
    if (hit('#dashReportBtn')) { state.reportTpl = 'quarter'; state.reportOpen = false; navigate('reports'); return; }
    if (hit('#comReportBtn')) { state.reportTpl = 'profile'; state.reportCom = state.com; state.reportOpen = false; navigate('reports'); return; }
    if (hit('#indVersionBtn')) { toast('指标版本：v2026.5（当前，新增 B7 住宅小区治理、C5 特殊群体关爱服务）· v2026.4（2026-12）· v2026.3（2026-09）'); return; }
    if (hit('#indRefsBtn') || hit('[data-refs-open]')) { openRefsModal(); return; }
    if (hit('#indPublishBtn')) {
      const total = CHAPTERS.reduce((a, ch) => a + chapterWeight(ch.key), 0);
      if (Math.abs(total - 100) > 1e-6) { toast(`权重合计 ${total} 分，须调整为 100 分后才能发布`, { warn: true }); return; }
      const curV = (IND_VERSION && IND_VERSION.version) || META.version || 'v2026.5';
      const mt = /^v(\d{4})\.(\d+)$/.exec(curV);
      const nextV = mt ? `v${mt[1]}.${Number(mt[2]) + 1}` : curV + '.1';
      const now = new Date(); const p = n => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
      const payload = { version: nextV, publishedAt: stamp, publishedBy: currentUser().name };
      const btn = hit('#indPublishBtn'); if (btn) btn.disabled = true;
      apiSend('PUT', '/api/settings/indicatorVersion', payload)
        .then(res => { IND_VERSION = res.value || payload; META.version = nextV; renderIndPage(); toast('已发布指标版本 ' + nextV + '，并写入数据库'); })
        .catch(err => { if (btn) btn.disabled = false; toast('发布失败：' + err.message, { warn: true }); });
      return;
    }
    if (hit('#evReset')) { state.ev.q = ''; state.ev.cid = ''; state.ev.ch = ''; state.ev.status = ''; state.ev.page = 1; $('#evSearch').value = ''; $('#evCom').value = ''; $('#evDim').value = ''; $('#evStatus').value = ''; renderEvalList(); return; }
    if (hit('#btnToggleReport') || hit('#btnToggleReportTop')) { toggleReport(); return; }
    if (hit('#btnRegenReport')) {
      const b = $('#btnRegenReport'); if (b.disabled) return;
      b.disabled = true; b.innerHTML = `${ic('refresh')}生成中…`;
      setTimeout(() => {
        const r = buildReport(state.reportTpl);
        const now = new Date(); const p = n => String(n).padStart(2, '0');
        const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
        const tplName = (REPORT_TEMPLATES.find(t => t.id === state.reportTpl) || {}).name || '评价报告';
        const entry = { id: 'r' + Date.now(), name: r.title, time: stamp, note: '按当前实时数据生成 · ' + tplName, tpl: state.reportTpl, title: r.title, meta: r.meta, html: r.html, snapshot: true };
        const next = [entry, ...REPORT_HIST.filter(x => x.snapshot)].slice(0, 5);
        apiSend('PUT', '/api/settings/reportHist', next)
          .then(res => {
            REPORT_HIST = (res && res.value) || next;
            state.reportHistId = entry.id; state.reportOpen = true;
            if (b) { b.disabled = false; b.innerHTML = `${ic('refresh')}按当前数据重新生成`; }
            renderReports();
            toast('已按当前数据重新生成，版本快照已写入数据库');
          })
          .catch(err => { if (b) { b.disabled = false; b.innerHTML = `${ic('refresh')}按当前数据重新生成`; } toast('生成失败：' + err.message, { warn: true }); });
      }, 600);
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
  $('#bsTiles').addEventListener('click', e => { const g = e.target.closest('[data-bs-focus]'); if (g) bsSetFocus(g.dataset.bsFocus); });
  $('#bsMatrix').addEventListener('click', e => { const g = e.target.closest('[data-bs-focus]'); if (g) bsSetFocus(g.dataset.bsFocus); });
  $('#bsRank').addEventListener('click', e => { const r = e.target.closest('[data-bs-focus]'); if (r) bsSetFocus(r.dataset.bsFocus); });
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
