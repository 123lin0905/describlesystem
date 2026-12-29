// 从旧版静态前端（../src/data.js、../src/app.js）抽取种子数据，输出 seed.json 供 Spring Boot 启动时写入 MySQL
// 用法：node tools/extract_seed.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const legacySrc = path.resolve(here, '../../src');
const outFile = path.resolve(here, '../src/main/resources/seed/seed.json');

const dataJs = fs.readFileSync(path.join(legacySrc, 'data.js'), 'utf8');
const appJs = fs.readFileSync(path.join(legacySrc, 'app.js'), 'utf8');

function between(text, startMarker, endMarker, name) {
  const a = text.indexOf(startMarker);
  const b = text.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error('marker not found: ' + name);
  return text.slice(a, b);
}

const clientsBlock = between(appJs, 'const CLIENTS = {', 'const CLIENT_PAGES', 'CLIENTS');
const scenesBlock = between(appJs, 'const RS_SCENES = [', 'function wRole()', 'RS_SCENES');
const rolesBlock = between(appJs, 'const WORKER_ROLES = [', 'const GRADE_COLOR', 'WORKER_ROLES');
const adviceBlock = between(appJs, 'const ADVICE_MAP = {', 'function initComSelect', 'ADVICE_MAP');

const ctx = vm.createContext({});
vm.runInContext(`
  ${clientsBlock}
  ${scenesBlock}
  ${rolesBlock}
  ${adviceBlock}
  globalThis.__client = { CLIENTS, RS_SCENES, WORKER_ROLES, ADVICE_MAP };
`, ctx);
vm.runInContext(`${dataJs}
  globalThis.__data = { META, CHAPTERS, INDICATORS, SAT_INDICES, COMMUNITIES, EVALS, ORDERS, TREND, DELTA, KB, KB_SUGGESTIONS, REPORT_TEMPLATES, REPORT_HIST, BS_FOCUS };
`, ctx);

const d = ctx.__data;
const c = ctx.__client;
const seed = {
  meta: d.META,
  chapters: d.CHAPTERS,
  indicators: d.INDICATORS,
  satIndices: d.SAT_INDICES,
  communities: d.COMMUNITIES,
  evals: d.EVALS,
  orders: d.ORDERS,
  trend: d.TREND,
  delta: d.DELTA,
  kb: d.KB,
  kbSuggestions: d.KB_SUGGESTIONS,
  reportTemplates: d.REPORT_TEMPLATES,
  reportHist: d.REPORT_HIST,
  bsFocus: d.BS_FOCUS,
  clients: c.CLIENTS,
  workerRoles: c.WORKER_ROLES,
  rsScenes: c.RS_SCENES,
  adviceMap: c.ADVICE_MAP,
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(seed, null, 2), 'utf8');
console.log('seed written:', outFile, 'communities', seed.communities.length, 'evals', seed.evals.length, 'orders', seed.orders.length, 'kb', seed.kb.length);
