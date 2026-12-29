/* ==========================================================================
   青禾评 · 数据接入层（Spring Boot REST）
   启动时从 GET /api/bootstrap 拉取 MySQL 中的业务数据，字段与原 data.js 完全一致；
   同时提供 apiSync / apiSend 两个调用工具，供 app.js 中的写操作同步到后端。
   ========================================================================== */
const BOOT = (() => {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', '/api/bootstrap', false);
  xhr.send(null);
  if (xhr.status !== 200) throw new Error('数据加载失败：GET /api/bootstrap 返回 ' + xhr.status);
  return JSON.parse(xhr.responseText);
})();

const META = BOOT.meta;
const CHAPTERS = BOOT.chapters;
const INDICATORS = BOOT.indicators;
const SAT_INDICES = BOOT.satIndices;
const COMMUNITIES = BOOT.communities;
const EVALS = BOOT.evals;
const ORDERS = BOOT.orders;
const TREND = BOOT.trend;
const DELTA = BOOT.delta;
const KB = BOOT.kb;
const KB_SUGGESTIONS = BOOT.kbSuggestions;
const REPORT_TEMPLATES = BOOT.reportTemplates;
/* 系统设置（qh_app_config，区级总评端保存后即时生效） */
let THRESHOLDS = Object.assign({ excellent: 85, good: 75, pass: 60, urgentHours: 2, normalHours: 24, lowHours: 72, confirmDays: 7 }, BOOT.gradeThresholds || {});
let MODEL_CONFIG = Object.assign({ visionModel: 'Qwen2.5-VL-7B（默认）', textModel: 'Qwen2.5-14B-Instruct（默认）', confThreshold: 0.75, maxImageSeconds: 8, apiUrl: 'https://api.qinghe-eval.local/v1/multimodal', autoManual: true, autoDraft: true, voiceEditable: true, realMap: false }, BOOT.modelConfig || {});
let IND_VERSION = Object.assign({ version: (BOOT.meta && BOOT.meta.version) || 'v2026.4', publishedAt: '', publishedBy: '系统' }, BOOT.indicatorVersion || {});
let REPORT_HIST = Array.isArray(BOOT.reportHist) ? BOOT.reportHist.slice() : [];
const BS_FOCUS = BOOT.bsFocus;

/* 由后端配置下发的多端数据（原 app.js 中的静态常量） */
const CLIENTS = BOOT.clients;
const RS_SCENES = BOOT.rsScenes;
const WORKER_ROLES = BOOT.workerRoles;
const ADVICE_MAP = BOOT.adviceMap;

/* 复评提醒（工作端「提醒复评」落库，居民端展示并可确认办结） */
let REMINDERS = BOOT.reminders || [];

/* 社区活动与满意度提交记录（MySQL 实时数据） */
let ACTIVITIES = BOOT.activities || [];
let RATINGS = BOOT.ratings || [];

/* ---------- 后端接口工具（统一携带登录会话令牌 X-Auth-Token） ---------- */
let API_TOKEN = '';
function setApiToken(t) { API_TOKEN = t || ''; }
function authHeaders(extra) {
  const h = Object.assign({}, extra || {});
  if (API_TOKEN) h['X-Auth-Token'] = API_TOKEN;
  return h;
}
/* 令牌失效（401）时清理本地令牌并通知应用层回到登录页 */
function handleUnauthorized(status) {
  if (status !== 401) return;
  const had = !!API_TOKEN;
  setApiToken('');
  if (had && typeof onAuthExpired === 'function') onAuthExpired();
}
function apiSync(method, url, body) {
  const xhr = new XMLHttpRequest();
  xhr.open(method, url, false);
  if (API_TOKEN) xhr.setRequestHeader('X-Auth-Token', API_TOKEN);
  if (body !== undefined) xhr.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
  xhr.send(body === undefined ? null : JSON.stringify(body));
  let data = null;
  try { data = xhr.responseText ? JSON.parse(xhr.responseText) : null; } catch (e) { data = null; }
  if (xhr.status >= 400 || xhr.status === 0) {
    handleUnauthorized(xhr.status);
    const err = new Error((data && data.message) || ('请求失败（HTTP ' + xhr.status + '）'));
    err.status = xhr.status;
    throw err;
  }
  return data;
}
function apiSend(method, url, body) {
  return fetch(url, {
    method,
    headers: authHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
    body: body === undefined ? undefined : JSON.stringify(body)
  }).then(r => r.text().then(t => {
    let data = null;
    try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
    if (!r.ok) {
      handleUnauthorized(r.status);
      const err = new Error((data && data.message) || ('请求失败（HTTP ' + r.status + '）'));
      err.status = r.status;
      throw err;
    }
    return data;
  }));
}
/* 文件上传等 fetch 调用统一使用的请求头 */
function apiFetch(url, opt) {
  const o = Object.assign({}, opt || {});
  o.headers = authHeaders(o.headers || {});
  return fetch(url, o).then(r => {
    if (r.status === 401) handleUnauthorized(401);
    return r;
  });
}

/* 派生索引与工具 */
const IND_MAP = Object.fromEntries(INDICATORS.map(i => [i.code, i]));
const SAT_MAP = Object.fromEntries(SAT_INDICES.map(i => [i.code, i]));
const CH_MAP = Object.fromEntries(CHAPTERS.map(c => [c.key, c]));
const COM_MAP = Object.fromEntries(COMMUNITIES.map(c => [c.id, c]));
const COM_ORDER = COMMUNITIES.map(c => c.id);

function gradeOf(score) {
  if (score >= THRESHOLDS.excellent) return '优秀';
  if (score >= THRESHOLDS.good) return '良好';
  if (score >= THRESHOLDS.pass) return '合格';
  return '待提升';
}
function chScores(c) {
  const out = {};
  CHAPTERS.forEach(ch => {
    const items = INDICATORS.filter(i => i.ch === ch.key);
    out[ch.key] = items.reduce((a, i) => a + c.ind[i.code] * i.weight, 0) / items.reduce((a, i) => a + i.weight, 0);
  });
  return out;
}
function indMean(code) {
  return COMMUNITIES.reduce((a, c) => a + c.ind[code], 0) / COMMUNITIES.length;
}
function satMean(code) {
  return COMMUNITIES.reduce((a, c) => a + c.satV[code], 0) / COMMUNITIES.length;
}
function chMean(key) {
  return COMMUNITIES.reduce((a, c) => a + c.ch[key], 0) / COMMUNITIES.length;
}
const AVG = {
  obj: +(COMMUNITIES.reduce((a, c) => a + c.obj, 0) / COMMUNITIES.length).toFixed(1),
  sat: +(COMMUNITIES.reduce((a, c) => a + c.sat, 0) / COMMUNITIES.length).toFixed(1),
  comp: +(COMMUNITIES.reduce((a, c) => a + c.comp, 0) / COMMUNITIES.length).toFixed(1),
};
const SAT_AVG = Object.fromEntries(SAT_INDICES.map(s => [s.code, +satMean(s.code).toFixed(1)]));
const CH_AVG = Object.fromEntries(CHAPTERS.map(c => [c.key, +chMean(c.key).toFixed(1)]));

/* 社区短板/优势指标（相对区均偏差） */
function weakInds(c, n) {
  return INDICATORS.map(i => ({ code: i.code, name: i.name, score: c.ind[i.code], mean: +indMean(i.code).toFixed(1), gap: +(c.ind[i.code] - indMean(i.code)).toFixed(1), weight: i.weight }))
    .sort((a, b) => a.gap - b.gap).slice(0, n || 3);
}
function strongInds(c, n) {
  return INDICATORS.map(i => ({ code: i.code, name: i.name, score: c.ind[i.code], mean: +indMean(i.code).toFixed(1), gap: +(c.ind[i.code] - indMean(i.code)).toFixed(1), weight: i.weight }))
    .sort((a, b) => b.gap - a.gap).slice(0, n || 3);
}

/* 派生映射（供评价中心 / 工单中心使用） */
const EVAL_MAP = Object.fromEntries(EVALS.map(e => [e.id, e]));
const ORDER_MAP = Object.fromEntries(ORDERS.map(o => [o.id, o]));
const ORDER_STATUS = ['待响应', '办理中', '待复评', '已办结'];

/* ==========================================================================
   社区综合评价（实时）：
   后端 /api/bootstrap → scoreBoard 与 /api/community-scores 下发同一份结果：
   综合分 = 客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%
   满意度 / 处置 / 活动 随 MySQL 业务数据实时变化，客观本底为 2026Q4 评价批次快照。
   ========================================================================== */
COMMUNITIES.forEach(c => {
  c.snap = { obj: c.obj, sat: c.sat, comp: c.comp, rank: c.rank, grade: c.grade, satV: Object.assign({}, c.satV) };
});
let SCORE_MODEL = null;

function applyCommunityScores(board) {
  if (!board || !Array.isArray(board.items) || !board.items.length) return;
  SCORE_MODEL = {
    weights: board.weights || { obj: 55, sat: 20, handle: 15, act: 10 },
    formula: board.formula || '综合分 = 客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%',
    note: board.note || '',
    generatedAt: board.generatedAt || ''
  };
  board.items.forEach(it => {
    const c = COM_MAP[it.cid]; if (!c) return;
    c.obj = +it.obj; c.sat = +it.sat; c.comp = +it.total; c.grade = it.grade; c.rank = +it.rank;
    c.live = it;
    c.satV = Object.assign({}, c.snap.satV, it.satV || {});
  });
  /* 名次变化后，列表顺序跟随实时排名 */
  COMMUNITIES.sort((a, b) => a.rank - b.rank || String(a.id).localeCompare(String(b.id)));
  COM_ORDER.sort((a, b) => COM_MAP[a].rank - COM_MAP[b].rank);
  AVG.obj = +(COMMUNITIES.reduce((a, c) => a + c.obj, 0) / COMMUNITIES.length).toFixed(1);
  AVG.sat = +(COMMUNITIES.reduce((a, c) => a + c.sat, 0) / COMMUNITIES.length).toFixed(1);
  AVG.comp = +(COMMUNITIES.reduce((a, c) => a + c.comp, 0) / COMMUNITIES.length).toFixed(1);
  SAT_INDICES.forEach(s => { SAT_AVG[s.code] = +satMean(s.code).toFixed(1); });
}

applyCommunityScores(BOOT.scoreBoard);
