/* ==========================================================================
   青禾评 · 数据层
   数据来源：《青禾评_社区治理评价数据整理.xlsx》（2026Q4 演示快照）
   口径：综合分 = 0.7 × 客观分 + 0.3 × 满意度分；客观 14 项合计 100 分；满意度六微指数合计 100 分
   说明：评分为系统演示种子值，不代表真实社区排名；公开事实为历史报道摘录
   ========================================================================== */
const META = {
  brand: '青禾评',
  system: '社区治理评价系统',
  region: '成都市金牛区',
  batch: '2026 年第四季度',
  updated: '2026-12-21 10:05',
  version: 'v2026.4',
  totalEvals: 2486,
  evalDelta: 12.4,
};

/* 三章（客观评价） */
const CHAPTERS = [
  { key: 'A', name: '发展', full: '社区发展', weight: 30, color: '#0E9E8C' },
  { key: 'B', name: '治理', full: '社区治理', weight: 40, color: '#3B82F6' },
  { key: 'C', name: '服务', full: '社区服务', weight: 30, color: '#8B5CF6' },
];

/* 14 项客观指标（权重合计 100 分） */
const INDICATORS = [
  { code: 'A1', ch: 'A', name: '形态改善', short: '形态改善', weight: 10, clause: '第十二条', obs: '老旧院落改造完成率；公共空间与绿道可达性；无障碍与适老化改造；背街小巷与特色街区整治', src: '住建/城管部门台账 + 现场核验' },
  { code: 'A2', ch: 'A', name: '业态提升', short: '业态提升', weight: 8, clause: '第十三条', obs: '社区商业网点密度；生活性服务业项目数；社区消费场景营造', src: '商务部门台账 + 现场走访' },
  { code: 'A3', ch: 'A', name: '生态优化', short: '生态优化', weight: 7, clause: '第十四条', obs: '垃圾分类准确率；绿地养护完好率；环境卫生达标率', src: '城管巡查 + 多模态证据' },
  { code: 'A4', ch: 'A', name: '文态塑造', short: '文态塑造', weight: 5, clause: '第十五条', obs: '历史建筑与非遗传习；公共文化活动场次；天府文化场景', src: '文旅部门台账 + 活动记录' },
  { code: 'B1', ch: 'B', name: '自治', short: '自治', weight: 10, clause: '第二十条', obs: '议事协商开展频次；居民议事参与率；居民公约与居务公开', src: '社区议事台账 + 居务公开记录' },
  { code: 'B2', ch: 'B', name: '法治', short: '法治', weight: 6, clause: '第二十一条', obs: '人民调解组织覆盖率；矛盾纠纷化解率；法治宣传场次', src: '司法所台账 + 调解卷宗' },
  { code: 'B3', ch: 'B', name: '德治', short: '德治', weight: 6, clause: '第二十二条', obs: '新时代文明实践活动场次；道德评议与诚信激励；邻里关系和谐度', src: '文明实践站记录 + 居民评价' },
  { code: 'B4', ch: 'B', name: '共治', short: '共治', weight: 8, clause: '第二十三条', obs: '社会组织与社会企业参与；驻区单位资源开放；社区基金运行', src: '社会组织台账 + 社区基金账目' },
  { code: 'B5', ch: 'B', name: '智治', short: '智治', weight: 6, clause: '第二十四条', obs: '智慧服务场景覆盖；智慧安防设备覆盖；数据平台接入与隐私保护', src: '街道城运中心 + 设备台账' },
  { code: 'B6', ch: 'B', name: '综治', short: '综治', weight: 4, clause: '第二十五条', obs: '消防安全达标；网格事件处置效率；风险隐患排查', src: '网格事件系统 + 消防检查记录' },
  { code: 'C1', ch: 'C', name: '基本公共服务', short: '基本公共服务', weight: 12, clause: '第二十七条', obs: '十五分钟生活圈完备率；社区综合体服务项目；养老托幼服务供给', src: '民政/教育/卫健部门数据' },
  { code: 'C2', ch: 'C', name: '便民生活服务', short: '便民服务', weight: 8, clause: '第三十一条', obs: '便民网点密度；家政维修可及性；再生资源回收点', src: '商务部门台账 + 现场走访' },
  { code: 'C3', ch: 'C', name: '特色项目服务', short: '特色服务', weight: 5, clause: '第三十二条', obs: '社区美空间；特色街区运营；社群活动项目', src: '社区项目台账 + 现场核验' },
  { code: 'C4', ch: 'C', name: '社区志愿服务', short: '志愿服务', weight: 5, clause: '第三十三条', obs: '志愿服务队伍数；人均服务时长；志愿服务站运行', src: '志愿服务信息系统' },
];

/* 满意度六微指数（权重合计 100 分） */
const SAT_INDICES = [
  { code: 'S1', name: '安全微指数', short: '安全', weight: 16, desc: '夜间出行、治安、消防等居民感受' },
  { code: 'S2', name: '健康微指数', short: '健康', weight: 17, desc: '就医、健身、卫生服务感受' },
  { code: 'S3', name: '便利微指数', short: '便利', weight: 17, desc: '办事、购物、交通和生活服务便利度' },
  { code: 'S4', name: '舒适微指数', short: '舒适', weight: 17, desc: '环境、噪声、公共空间感受' },
  { code: 'S5', name: '活力微指数', short: '活力', weight: 16, desc: '文化活动、商业和社区活动情况' },
  { code: 'S6', name: '亲和微指数', short: '亲和', weight: 17, desc: '邻里关系、归属感和社区参与感' },
];

/* 六社区档案 + 演示评分快照（顺序即总榜名次） */
const COMMUNITIES = [
  {
    "id": "gst",
    "name": "高笋塘社区",
    "short": "高笋塘",
    "street": "驷马桥街道",
    "type": "智慧科技型",
    "form": "新建更新",
    "group": "商品房类",
    "households": 3680,
    "year": 2016,
    "pub": "本次未找到可靠公开数值",
    "rank": 1,
    "obj": 90.2,
    "sat": 75.1,
    "comp": 85.7,
    "grade": "优秀",
    "ind": {
      "A1": 90,
      "A2": 95,
      "A3": 92,
      "A4": 90,
      "B1": 88,
      "B2": 89,
      "B3": 90,
      "B4": 91,
      "B5": 98,
      "B6": 93,
      "C1": 86,
      "C2": 87,
      "C3": 91,
      "C4": 89
    },
    "satV": {
      "S1": 84,
      "S2": 79,
      "S3": 74,
      "S4": 69,
      "S5": 64,
      "S6": 80.6
    },
    "ch": {
      "A": 91.8,
      "B": 91.0,
      "C": 87.6
    },
    "facts": [
      {
        "date": "2024-12-26",
        "src": "四川经济网",
        "title": "“笋宝”新型宜居社区治理五大路径",
        "summary": "2024 年 6 月实现议事驿站覆盖；各点月均收集民情 24 条，直接协调解决率超过 92%；全年活动 100 余场、志愿者 200 余名、8 支队伍。",
        "tag": "自治 · 共治 · 服务 · 问题处置 · 形态改善"
      }
    ]
  },
  {
    "id": "al",
    "name": "奥林社区",
    "short": "奥林",
    "street": "茶店子街道",
    "type": "多元共治型",
    "form": "商品房",
    "group": "商品房类",
    "households": 4150,
    "year": 2008,
    "pub": "本次未找到可靠公开数值",
    "rank": 2,
    "obj": 86.6,
    "sat": 76.3,
    "comp": 83.5,
    "grade": "良好",
    "ind": {
      "A1": 81,
      "A2": 87,
      "A3": 83,
      "A4": 82,
      "B1": 90,
      "B2": 91,
      "B3": 81,
      "B4": 87,
      "B5": 83,
      "B6": 84,
      "C1": 88,
      "C2": 93,
      "C3": 90,
      "C4": 91
    },
    "satV": {
      "S1": 77,
      "S2": 72,
      "S3": 67,
      "S4": 62,
      "S5": 93,
      "S6": 88
    },
    "ch": {
      "A": 83.2,
      "B": 86.5,
      "C": 90.2
    },
    "facts": [
      {
        "date": "2024-03-21",
        "src": "人民网四川频道",
        "title": "“春风五礼”与商居共治联盟",
        "summary": "上世纪 90 年代建成；聚集 30 余位传统手艺人、20 余家特色美食商家；2023 年底“春风五礼”销售额近 30 万元。",
        "tag": "共治 · 业态 · 特色服务 · 文态"
      }
    ]
  },
  {
    "id": "yj",
    "name": "跃进社区",
    "short": "跃进",
    "street": "西华街道",
    "type": "人文生态型",
    "form": "涉农转型",
    "group": "涉农转型类",
    "households": 1980,
    "year": 1998,
    "pub": "本次未找到可靠公开数值",
    "rank": 3,
    "obj": 81.7,
    "sat": 78.6,
    "comp": 80.8,
    "grade": "良好",
    "ind": {
      "A1": 82,
      "A2": 83,
      "A3": 90,
      "A4": 90,
      "B1": 80,
      "B2": 81,
      "B3": 82,
      "B4": 83,
      "B5": 81,
      "B6": 85,
      "C1": 78,
      "C2": 75,
      "C3": 80,
      "C4": 81
    },
    "satV": {
      "S1": 67,
      "S2": 62,
      "S3": 93,
      "S4": 88,
      "S5": 83,
      "S6": 78
    },
    "ch": {
      "A": 85.5,
      "B": 81.7,
      "C": 78.0
    },
    "facts": [
      {
        "date": "2024-03-15",
        "src": "人民网四川频道",
        "title": "老城新生再启芳华",
        "summary": "2018 年入选四川首批“创特色”；推进有机更新、天府艺术公园、党群服务中心、友谊食堂、一刻钟便民生活圈与“四事四共”议事平台。",
        "tag": "形态 · 生态 · 文态 · 公共服务"
      }
    ]
  },
  {
    "id": "xq",
    "name": "新桥社区",
    "short": "新桥",
    "street": "沙河源街道",
    "type": "贴心关爱型",
    "form": "安置混合",
    "group": "老旧院落类",
    "households": 3420,
    "year": 2001,
    "pub": "8747 户（四川省政府网站 2023 报道；另一来源写 8700 余户）",
    "rank": 4,
    "obj": 76.3,
    "sat": 80.1,
    "comp": 77.4,
    "grade": "良好",
    "ind": {
      "A1": 79,
      "A2": 78,
      "A3": 79,
      "A4": 69,
      "B1": 75,
      "B2": 76,
      "B3": 80,
      "B4": 76,
      "B5": 79,
      "B6": 69,
      "C1": 77,
      "C2": 74,
      "C3": 75,
      "C4": 76
    },
    "satV": {
      "S1": 80.6,
      "S2": 90,
      "S3": 85,
      "S4": 80,
      "S5": 75,
      "S6": 70
    },
    "ch": {
      "A": 77.1,
      "B": 76.1,
      "C": 75.7
    },
    "facts": [
      {
        "date": "2023-03-14",
        "src": "四川省人民政府网站",
        "title": "基层河湖管护看新桥社区",
        "summary": "服务面积 1.04 平方公里，5 个小区／院落，3 条河道合计约 3 公里；建立河长工作室、巡查和志愿机制。",
        "tag": "生态 · 综治 · 志愿服务"
      },
      {
        "date": "2023-09-14",
        "src": "共产党员网",
        "title": "坚持党建引领、深化多方共融",
        "summary": "常住居民 8700 余户、2.2 万余人；5 座公园；5 大类 21 项直接办理、8 大类 66 项协助办理，月均服务 6000 余人次。",
        "tag": "公共服务 · 生态 · 共治"
      }
    ]
  },
  {
    "id": "hg",
    "name": "工人村社区",
    "short": "工人村",
    "street": "驷马桥街道",
    "type": "自治互助型",
    "form": "老旧院落",
    "group": "老旧院落类",
    "households": 2860,
    "year": 1985,
    "pub": "本次未找到可靠公开数值",
    "rank": 5,
    "obj": 76.5,
    "sat": 77.2,
    "comp": 76.7,
    "grade": "良好",
    "ind": {
      "A1": 70,
      "A2": 77,
      "A3": 75,
      "A4": 79,
      "B1": 79,
      "B2": 75,
      "B3": 80,
      "B4": 77,
      "B5": 72,
      "B6": 79,
      "C1": 83,
      "C2": 73,
      "C3": 74,
      "C4": 75
    },
    "satV": {
      "S1": 73,
      "S2": 68,
      "S3": 63,
      "S4": 86.8,
      "S5": 89,
      "S6": 84
    },
    "ch": {
      "A": 74.5,
      "B": 77.1,
      "C": 77.5
    },
    "facts": [
      {
        "date": "2023-06-12",
        "src": "人民网四川频道",
        "title": "“四大关系”韧性社区共同行动",
        "summary": "59 人参加仪式，5 个联盟单位、50 名个人成员／协调者；以工作坊、坝坝会、茶话会等形式收集居民意见。",
        "tag": "自治 · 共治 · 居民参与"
      }
    ]
  },
  {
    "id": "hhc",
    "name": "荷花池社区",
    "short": "荷花池",
    "street": "荷花池街道",
    "type": "慈善友邻型",
    "form": "商圈混合",
    "group": "老旧院落类",
    "households": 5230,
    "year": 1992,
    "pub": "本次未找到可靠公开数值",
    "rank": 6,
    "obj": 70.3,
    "sat": 80.5,
    "comp": 73.4,
    "grade": "合格",
    "ind": {
      "A1": 67,
      "A2": 73,
      "A3": 69,
      "A4": 75,
      "B1": 70,
      "B2": 71,
      "B3": 74,
      "B4": 73,
      "B5": 74,
      "B6": 71,
      "C1": 65,
      "C2": 69,
      "C3": 70,
      "C4": 71
    },
    "satV": {
      "S1": 93,
      "S2": 88,
      "S3": 83,
      "S4": 78,
      "S5": 73,
      "S6": 68
    },
    "ch": {
      "A": 70.4,
      "B": 72.0,
      "C": 67.9
    },
    "facts": [
      {
        "date": "2022-02-16",
        "src": "搜狐转载（来源：成都民政）",
        "title": "“荷花公益”慈善行动",
        "summary": "2021 年筹款活动 9 场、参与 3200 余人次、社区慈善基金 76100 余元，实施 30 多个微项目。",
        "tag": "共治 · 志愿服务 · 特色项目"
      },
      {
        "date": "2023-12-28",
        "src": "金台资讯（搜狐页面）",
        "title": "社商联手献爱心，共建慈善友邻型社区",
        "summary": "单场活动 70 余家企业／商家／组织参与，现场募集超 10 万元，宣传志愿服务和慈善友邻创建。",
        "tag": "共治 · 志愿服务 · 特色项目"
      }
    ]
  }
];

/* 派生索引与工具 */
const IND_MAP = Object.fromEntries(INDICATORS.map(i => [i.code, i]));
const SAT_MAP = Object.fromEntries(SAT_INDICES.map(i => [i.code, i]));
const CH_MAP = Object.fromEntries(CHAPTERS.map(c => [c.key, c]));
const COM_MAP = Object.fromEntries(COMMUNITIES.map(c => [c.id, c]));
const COM_ORDER = COMMUNITIES.map(c => c.id);

function gradeOf(score) {
  if (score >= 85) return '优秀';
  if (score >= 75) return '良好';
  if (score >= 60) return '合格';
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

/* 增长/趋势（演示：仅用于呈现走势，不是真实月度数据） */
const TREND = {
  m6: {
    labels: ['7月', '8月', '9月', '10月', '11月', '12月'],
    comp: [78.2, 78.5, 78.8, 79.0, 79.3, 79.6],
    obj: [79.0, 79.2, 79.6, 79.8, 80.1, 80.3],
    sat: [76.4, 76.8, 77.1, 77.4, 77.7, 78.0],
  },
  w12: {
    labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12'],
    comp: [78.4, 78.6, 78.5, 78.8, 79.0, 78.9, 79.1, 79.2, 79.2, 79.4, 79.5, 79.6],
    obj: [79.1, 79.3, 79.3, 79.6, 79.8, 79.7, 79.9, 80.0, 80.0, 80.1, 80.2, 80.3],
    sat: [76.6, 76.9, 76.8, 77.1, 77.3, 77.2, 77.4, 77.5, 77.5, 77.7, 77.8, 78.0],
  },
  delta: { comp: +1.4, obj: +1.3, sat: +1.6, prev: 78.2 },
};

/* 评价数据（演示：基于数据包「证据样例」与随手拍场景构造） */
const EVALS = [
  { id: 'EV202612210012', cid: 'hhc', loc: '荷花池市场北侧垃圾收集点', ind: 'A3', pol: -2, conf: 0.90, risk: '高', scene: '环境卫生', art: 'trash', channel: '随手拍', time: '2026-12-21 10:12', status: '已转工单', order: 'WO20261221-0042',
    text: '市场北侧垃圾收集点的桶已经装满外溢，地上散落菜叶和包装袋，气味很重，连续三天没人清运。', ai: '检出暴露垃圾与垃圾桶满溢，判定「生态优化 · 环境卫生」不达标', suggest: '建议 2 小时内完成清运并冲洗地面，同步核查市场保洁清运频次。' },
  { id: 'EV202612210011', cid: 'hg', loc: '工人村 3 号院 2 单元楼道', ind: 'A1', pol: -2, conf: 0.86, risk: '高', scene: '安全隐患', art: 'corridor', channel: '随手拍', time: '2026-12-21 09:48', status: '待立案',
    text: '3 号楼 2 单元楼道纸箱和旧家具堆在楼道，消防通道被占，老人上下楼很不方便。', ai: '检出楼道堆物占用疏散通道，判定「形态改善 · 院落整治」不达标', suggest: '建议 2 小时内上门告知并组织清理，清理后拍照回传比对。' },
  { id: 'EV202612210010', cid: 'al', loc: '奥林春天小区地下车库 B1 入口', ind: 'B6', pol: -2, conf: 0.82, risk: '高', scene: '停车秩序', art: 'car', channel: '随手拍', time: '2026-12-21 09:20', status: '已转工单', order: 'WO20261221-0040',
    text: '地下车库出口的消防通道又被两辆私家车占起停了，物业劝了也没用，万一出事消防车根本进不来。', ai: '连续 3 帧检出车辆占用消防通道，判定「综治 · 消防安全」不达标', suggest: '建议 2 小时内联系车主挪车并设置禁停标识，纳入网格日常巡查。' },
  { id: 'EV202612210009', cid: 'xq', loc: '新桥丽景 7 栋 1 单元入口', ind: 'A1', pol: -2, conf: 0.80, risk: '中', scene: '设施损坏', art: 'rail', channel: '随手拍', time: '2026-12-21 08:55', status: '已转工单', order: 'WO20261221-0041',
    text: '单元门口只有台阶没有坡道，推婴儿车和坐轮椅的老年人进出都要靠人抬，希望能加装无障碍坡道。', ai: '未识别到坡道与扶手，判定「形态改善 · 无障碍改造」不达标', suggest: '建议 24 小时内现场勘测，纳入老旧院落适老化改造清单并公示工期。' },
  { id: 'EV202612210008', cid: 'hhc', loc: '荷花池商圈 2 楼公共通道', ind: 'B3', pol: -1, conf: 0.71, risk: '中', scene: '其他', art: 'generic', channel: '语音', time: '2026-12-21 08:40', status: '待复核',
    text: '两家商户因为门口堆货吵起来了，社区来调解过，但最近又有反复，希望有个长效的办法。', ai: '文本分类为邻里（商户）纠纷，判定「德治 · 邻里关系」部分达标；置信度偏低，建议人工复核', suggest: '建议人工复核并转交社区调解室，7 日内回访一次。' },
  { id: 'EV202612200047', cid: 'gst', loc: '高笋塘社区商业综合体一层', ind: 'A2', pol: 2, conf: 0.90, risk: '低', scene: '其他', art: 'generic', channel: '巡查上报', time: '2026-12-20 17:30', status: '已采纳',
    text: '社区商业综合体一层便民业态齐全，便利店、药店、洗衣店都在步行 5 分钟范围内。', ai: '识别到便利店、药店、洗衣店，判定「业态提升」达标', suggest: '可作为「业态提升」正面案例纳入季度报告。' },
  { id: 'EV202612200046', cid: 'gst', loc: '高笋塘社区智慧治理中心', ind: 'B5', pol: 2, conf: 0.90, risk: '低', scene: '其他', art: 'facility', channel: '巡查上报', time: '2026-12-20 16:10', status: '已采纳',
    text: '智慧社区综合平台大屏运行正常，安防、消防、环境等 6 类感知设备均已接入。', ai: '识别到平台与 6 类感知设备，判定「智治」达标', suggest: '建议整理为「智治」典型案例，供其他社区参考。' },
  { id: 'EV202612200045', cid: 'al', loc: '奥林社区便民服务一条街', ind: 'C2', pol: 1, conf: 0.90, risk: '低', scene: '其他', art: 'generic', channel: '巡查上报', time: '2026-12-20 15:02', status: '已采纳',
    text: '社区商业网点公示了便民服务清单，涵盖维修、家政、缝纫等 12 类服务。', ai: '识别到 12 类便民服务，判定「便民生活服务」达标', suggest: '建议补充线上预约入口，提升可达性。' },
  { id: 'EV202612200044', cid: 'yj', loc: '跃进社区川西林盘文化走廊', ind: 'A4', pol: 2, conf: 0.80, risk: '低', scene: '其他', art: 'poster', channel: '随手拍', time: '2026-12-20 14:26', status: '已采纳',
    text: '林盘边上的农耕文化展示墙做得很好，周末很多家长带娃娃来拍照打卡。', ai: '识别到农耕文化元素，判定「文态塑造」达标', suggest: '可作为社区文化场景案例，纳入下季度共建计划。' },
  { id: 'EV202612200043', cid: 'yj', loc: '跃进社区天府艺术公园东侧绿地', ind: 'A3', pol: -1, conf: 0.80, risk: '中', scene: '环境卫生', art: 'tree', channel: '随手拍', time: '2026-12-20 11:05', status: '待复核',
    text: '公园东侧有一片绿地黄土裸露，草皮被踩没了，下雨天全是泥，看起很不舒服。', ai: '植被覆盖不足，判定「生态优化 · 绿地养护」部分达标', suggest: '建议 5 个工作日内补植草皮并设置汀步，避免再次踩踏。' },
  { id: 'EV202612190039', cid: 'hg', loc: '工人村社区 5 号院主出入口', ind: 'B5', pol: -1, conf: 0.80, risk: '中', scene: '设施损坏', art: 'facility', channel: '巡查上报', time: '2026-12-19 16:20', status: '已转工单', order: 'WO20261220-0035',
    text: '智慧安防设备台账缺失，摄像头只覆盖了主出入口，院落后侧基本是盲区。', ai: '设备覆盖低于标准，判定「智治 · 安防覆盖」部分达标', suggest: '建议 5 个工作日内补点并完善设备台账，接入街道城运平台。' },
  { id: 'EV202612190038', cid: 'xq', loc: '新桥社区日间照料中心', ind: 'C1', pol: 1, conf: 0.80, risk: '低', scene: '其他', art: 'facility', channel: '随手拍', time: '2026-12-19 10:40', status: '已采纳',
    text: '日间照料中心把助餐、助浴、康复 3 类服务项目都公示上墙了，很清楚。', ai: '识别到助餐、助浴、康复 3 类服务，判定「基本公共服务」达标', suggest: '建议同步在线上公开服务时段与预约方式。' },
  { id: 'EV202612190037', cid: 'hhc', loc: '荷花池社区日间照料中心', ind: 'C1', pol: -2, conf: 0.78, risk: '中', scene: '其他', art: 'facility', channel: '随手拍', time: '2026-12-19 09:15', status: '已转工单', order: 'WO20261219-0033',
    text: '日间照料中心的助餐只在中午开一个小时，晚上下班的子女根本来不及给老人打饭。', ai: '助餐服务时段覆盖不足，判定「基本公共服务 · 养老助餐」不达标', suggest: '建议增设晚餐时段或引入配送，5 个工作日内给出方案。' },
];

const EVAL_MAP = Object.fromEntries(EVALS.map(e => [e.id, e]));

/* 工单（演示） */
const ORDERS = [
  { id: 'WO20261221-0042', cid: 'hhc', loc: '荷花池市场北侧垃圾收集点', ind: 'A3', urgent: '紧急', status: '待响应', remaining: 5580, created: '2026-12-21 10:15', deadline: '2026-12-21 12:15', unit: '荷花池市场管理方 · 环卫班组', owner: '张海', grid: '市场网格 03', source: 'EV202612210012', scoreBefore: 69, scoreAfter: 74, art: 'trash',
    rawText: '市场北侧垃圾收集点的桶已经装满外溢，地上散落菜叶和包装袋，气味很重。', aiScene: '暴露垃圾 / 垃圾桶满溢', aiConf: 0.90, aiSuggest: '2 小时内完成清运并冲洗地面，核查清运频次。', reply: '' },
  { id: 'WO20261221-0040', cid: 'al', loc: '奥林春天小区地下车库 B1 入口', ind: 'B6', urgent: '紧急', status: '待响应', remaining: 4620, created: '2026-12-21 09:22', deadline: '2026-12-21 11:22', unit: '奥林社区居委会 · 物业服务中心', owner: '王磊', grid: '奥林春天网格 02', source: 'EV202612210010', scoreBefore: 84, scoreAfter: 88, art: 'car',
    rawText: '地下车库出口的消防通道被两辆私家车占用，物业劝阻无效。', aiScene: '车辆占用消防通道', aiConf: 0.82, aiSuggest: '联系车主挪车，增设禁停标识并纳入日常巡查。', reply: '' },
  { id: 'WO20261221-0041', cid: 'xq', loc: '新桥丽景 7 栋 1 单元入口', ind: 'A1', urgent: '一般', status: '待响应', remaining: 72000, created: '2026-12-21 08:58', deadline: '2026-12-22 08:58', unit: '新桥社区居委会 · 适老化改造专班', owner: '李敏', grid: '新桥丽景网格 01', source: 'EV202612210009', scoreBefore: 79, scoreAfter: 83, art: 'rail',
    rawText: '单元门口只有台阶没有坡道，轮椅和婴儿车进出都要靠人抬。', aiScene: '无障碍坡道缺失', aiConf: 0.80, aiSuggest: '24 小时内现场勘测，纳入适老化改造清单。', reply: '' },
  { id: 'WO20261221-0043', cid: 'hhc', loc: '荷花池商圈 1 楼消防通道', ind: 'B6', urgent: '一般', status: '待响应', remaining: 21600, created: '2026-12-21 11:05', deadline: '2026-12-21 17:05', unit: '荷花池市场管理方 · 物业安保组', owner: '张海', grid: '市场网格 03', source: '12345 转办', scoreBefore: 71, scoreAfter: 75, art: 'corridor',
    rawText: '商圈 1 楼消防通道被商户堆放的货物和 3 辆电动车占用，防火门无法完全打开，物业劝了几次没效果。', aiScene: '消防通道被占用', aiConf: 0.88, aiSuggest: '立即清理通道并施划禁停标线，2 小时内反馈现场照片。', reply: '' },
  { id: 'WO20261221-0047', cid: 'hhc', loc: '荷花池社区日间照料中心', ind: 'C1', urgent: '一般', status: '待响应', remaining: 43200, created: '2026-12-21 09:05', deadline: '2026-12-22 09:05', unit: '荷花池社区居委会 · 养老服务站', owner: '张敏', grid: '荷花池网格 02', source: '居民议事厅', scoreBefore: 65, scoreAfter: 69, art: 'facility',
    rawText: '几位老人反映日间照料中心助浴要提前一天预约，临时过去洗不了，希望开放当日预约名额。', aiScene: '养老服务预约不便', aiConf: 0.76, aiSuggest: '开放当日预约名额并公示助浴时段，3 个工作日内反馈方案。', reply: '' },
  { id: 'WO20261221-0044', cid: 'hhc', loc: '荷花池社区 5 号院 2 单元楼道', ind: 'A1', urgent: '一般', status: '待响应', remaining: 28800, created: '2026-12-21 11:40', deadline: '2026-12-21 19:40', unit: '荷花池社区居委会 · 院落自治小组', owner: '陈雪', grid: '荷花池网格 01', source: '12345 转办', scoreBefore: 74, scoreAfter: 78, art: 'corridor',
    rawText: '5 号院 2 单元 3 楼楼道堆着旧沙发和纸箱，晚上楼道灯也坏了，老人上下楼要打手电。', aiScene: '楼道堆物 + 照明缺失', aiConf: 0.84, aiSuggest: '当日清理楼道堆物并更换楼道灯，清理后拍照回传比对。', reply: '' },
  { id: 'WO20261221-0045', cid: 'hhc', loc: '荷花池商圈北门外非机动车停放区', ind: 'A1', urgent: '一般', status: '办理中', remaining: 25200, created: '2026-12-21 08:30', deadline: '2026-12-22 08:30', unit: '荷花池社区居委会 · 商圈共治小组', owner: '陈雪', grid: '商圈网格 01', source: '网格巡查', scoreBefore: 73, scoreAfter: 77, art: 'generic',
    rawText: '商圈北门外电动车、共享单车乱停，占压盲道和人行通道，行人只能绕到机动车道。', aiScene: '非机动车乱停占压盲道', aiConf: 0.86, aiSuggest: '施划非机动车泊位并现场劝离，纳入每日巡查。', reply: '已联系商圈物业完成泊位勘划，现场劝离违停车辆 12 辆，今日下午补划标线并设置引导牌。', accepted: '2026-12-21 09:05' },
  { id: 'WO20261220-0046', cid: 'hhc', loc: '荷花池社区 5 号院 1 单元院墙', ind: 'B6', urgent: '一般', status: '待复评', remaining: 0, created: '2026-12-17 14:10', deadline: '2026-12-19 14:10', unit: '荷花池社区居委会 · 院落自治小组', owner: '陈雪', grid: '荷花池网格 01', source: '网格巡查', scoreBefore: 70, scoreAfter: 74, art: 'generic',
    rawText: '5 号院 1 单元有住户从楼上飞线给电动车充电，电线挂在燃气管道旁边，下雨天很危险。', aiScene: '飞线充电', aiConf: 0.85, aiSuggest: '上门告知并拆除飞线，引导至集中充电点。', reply: '已联合物业拆除飞线 3 处，在院墙外侧安装集中充电插座 6 个，并逐户张贴安全告知书。', accepted: '2026-12-17 15:00', closed: '2026-12-19 17:20', confirmDays: 5, totalDays: 7 },
  { id: 'WO20261220-0037', cid: 'hhc', loc: '荷花池市场东门入口通道', ind: 'A1', urgent: '一般', status: '办理中', remaining: 46800, created: '2026-12-20 09:15', deadline: '2026-12-22 09:15', unit: '荷花池市场管理方 · 物业维修组', owner: '张海', grid: '市场网格 03', source: '12345 转办', scoreBefore: 72, scoreAfter: 76, art: 'facility',
    rawText: '市场东门入口通道地砖破损了 8 块，雨天积水，推车和老人进出容易绊倒。', aiScene: '路面破损积水', aiConf: 0.84, aiSuggest: '更换破损地砖并做好排水坡度，施工期间设置围挡与临时通道。', reply: '已现场勘查并采购同色防滑砖，12 月 21 日下午进场施工，目前先铺设临时钢板并设置警示围挡。', accepted: '2026-12-20 09:30' },
  { id: 'WO20261218-0031', cid: 'hhc', loc: '荷花池社区 5 号院议事亭', ind: 'B1', urgent: '一般', status: '已办结', remaining: 0, created: '2026-12-14 10:10', deadline: '2026-12-17 10:10', unit: '荷花池社区居委会 · 院落自治小组', owner: '张敏', grid: '荷花池网格 01', source: '居民议事厅', scoreBefore: 68, scoreAfter: 73, art: 'generic',
    rawText: '5 号院停车位和晾晒区没有明确划分，居民经常为抢位置起争执，希望社区组织大家商量个办法。', aiScene: '院落停车与晾晒空间矛盾', aiConf: 0.79, aiSuggest: '组织院落议事会，形成居民公约并公示。', reply: '已组织 2 场院落议事会，32 户居民参与，形成《5 号院停车与晾晒公约》并上墙公示，重新划设晾晒区 2 处。', accepted: '2026-12-14 10:40', closed: '2026-12-16 17:00', reviewed: '2026-12-18 10:30', confirmDays: 0, totalDays: 7 },
  { id: 'WO20261217-0028', cid: 'hhc', loc: '荷花池商圈东侧消防车通道', ind: 'B6', urgent: '一般', status: '已办结', remaining: 0, created: '2026-12-12 09:30', deadline: '2026-12-14 09:30', unit: '荷花池社区居委会 · 商圈共治小组', owner: '陈雪', grid: '商圈网格 01', source: '12345 转办', scoreBefore: 72, scoreAfter: 76, art: 'car',
    rawText: '商圈东侧消防车通道地面上划着禁停线，但常年停满私家车，投诉过多次。', aiScene: '消防车通道被占用', aiConf: 0.83, aiSuggest: '施划黄色网格禁停线并增设隔离桩。', reply: '已重新施划黄色禁停网格线 60 米，增设隔离桩 8 根，违停车辆已全部清理。', accepted: '2026-12-12 10:00', closed: '2026-12-14 16:10', reviewed: '2026-12-16 09:20', confirmDays: 0, totalDays: 7 },
  { id: 'WO20261215-0026', cid: 'hhc', loc: '荷花池市场西侧公共卫生间', ind: 'A3', urgent: '一般', status: '已办结', remaining: 0, created: '2026-12-13 08:50', deadline: '2026-12-15 08:50', unit: '荷花池市场管理方 · 环卫班组', owner: '张海', grid: '市场网格 03', source: '12345 转办', scoreBefore: 66, scoreAfter: 71, art: 'facility',
    rawText: '市场西侧公厕两个隔间门锁坏了，洗手台下水也不通，保洁跟不上。', aiScene: '公厕设施破损 + 保洁不足', aiConf: 0.82, aiSuggest: '维修隔间门锁与下水管道，保洁频次提高到每 2 小时一次。', reply: '已更换门锁 2 套、疏通下水管道，保洁调整为每 2 小时巡回一次并上墙公示记录。', accepted: '2026-12-13 09:10', closed: '2026-12-14 16:40', reviewed: '2026-12-16 09:00', confirmDays: 0, totalDays: 7 },
  { id: 'WO20261221-0039', cid: 'hg', loc: '工人村 3 号院 2 单元楼道', ind: 'A1', urgent: '一般', status: '办理中', remaining: 51600, created: '2026-12-20 15:40', deadline: '2026-12-22 15:40', unit: '工人村社区居委会 · 院落自治小组', owner: '赵强', grid: '工人村网格 02', source: '12345 转办', scoreBefore: 70, scoreAfter: 75, art: 'corridor',
    rawText: '3 号院 2 单元楼道堆放纸箱和旧家具，占用疏散通道，老人上下楼不便。', aiScene: '楼道堆物', aiConf: 0.86, aiSuggest: '上门告知并组织清理，清理后拍照回传比对。', reply: '已联系堆放住户并约定 12 月 21 日下午集中清运，同步在楼道张贴清理告知书。', accepted: '2026-12-20 16:05' },
  { id: 'WO20261221-0038', cid: 'hhc', loc: '荷花池商圈 2 楼公共通道', ind: 'B3', urgent: '低', status: '办理中', remaining: 186000, created: '2026-12-20 11:20', deadline: '2026-12-23 11:20', unit: '荷花池社区居委会 · 人民调解室', owner: '张敏', grid: '商圈网格 01', source: '居民议事厅', scoreBefore: 74, scoreAfter: 78, art: 'generic',
    rawText: '两家商户因门口堆货反复发生争执，此前调解后仍有反弹。', aiScene: '邻里（商户）纠纷', aiConf: 0.71, aiSuggest: '转交社区调解室，7 日内回访并签订门前三包承诺。', reply: '已约谈双方商户，拟于 12 月 22 日签订门前三包承诺书并明确公共通道界线。', accepted: '2026-12-20 14:10' },
  { id: 'WO20261220-0036', cid: 'yj', loc: '跃进社区天府艺术公园东侧绿地', ind: 'A3', urgent: '一般', status: '待复评', remaining: 0, created: '2026-12-16 09:30', deadline: '2026-12-18 09:30', unit: '跃进社区居委会 · 公园管护单位', owner: '周宁', grid: '艺术公园网格 01', source: 'EV202612160031', scoreBefore: 88, scoreAfter: 91, art: 'tree',
    rawText: '公园东侧一片绿地黄土裸露，草皮被踩踏退化。', aiScene: '绿地黄土裸露', aiConf: 0.80, aiSuggest: '补植草皮并设置汀步。', reply: '已完成草皮补植 120 平方米，并沿人流方向铺设汀步 18 块。', accepted: '2026-12-16 10:05', closed: '2026-12-18 16:40', confirmDays: 3, totalDays: 7 },
  { id: 'WO20261220-0035', cid: 'hg', loc: '工人村社区 5 号院主出入口', ind: 'B5', urgent: '低', status: '办理中', remaining: 96000, created: '2026-12-19 16:30', deadline: '2026-12-22 16:30', unit: '工人村社区居委会 · 街道城运中心', owner: '赵强', grid: '工人村网格 01', source: 'EV202612190039', scoreBefore: 72, scoreAfter: 76, art: 'facility',
    rawText: '智慧安防设备台账缺失，摄像头仅覆盖主出入口，院落后侧存在盲区。', aiScene: '智慧安防覆盖不足', aiConf: 0.80, aiSuggest: '补点并完善设备台账，接入街道城运平台。', reply: '已完成盲区点位勘测，设备采购申请已提交街道，预计 12 月 24 日前完成安装。', accepted: '2026-12-20 09:15' },
  { id: 'WO20261219-0033', cid: 'hhc', loc: '荷花池社区日间照料中心', ind: 'C1', urgent: '一般', status: '待复评', remaining: 0, created: '2026-12-17 09:10', deadline: '2026-12-19 09:10', unit: '荷花池社区居委会 · 养老服务站', owner: '张敏', grid: '荷花池网格 02', source: 'EV202612190037', scoreBefore: 65, scoreAfter: 69, art: 'facility',
    rawText: '日间照料中心助餐仅中午开放 1 小时，晚间无人值守。', aiScene: '养老助餐时段不足', aiConf: 0.78, aiSuggest: '增设晚餐时段或引入配送。', reply: '已协调第三方运营方增设 17:00—18:30 晚餐时段，并为行动不便老人提供配送。', accepted: '2026-12-17 10:30', closed: '2026-12-19 15:20', confirmDays: 2, totalDays: 7 },
  { id: 'WO20261218-0029', cid: 'xq', loc: '新桥社区新时代文明实践站', ind: 'A4', urgent: '低', status: '已办结', remaining: 0, created: '2026-12-12 10:00', deadline: '2026-12-15 10:00', unit: '新桥社区居委会 · 文明实践站', owner: '李敏', grid: '新桥社区网格 03', source: '居民议事厅', scoreBefore: 67, scoreAfter: 69, art: 'poster',
    rawText: '文明实践站周末开放时段偏少，居民文化活动场地预约困难。', aiScene: '公共文化空间开放不足', aiConf: 0.79, aiSuggest: '延长周末开放时段并开放线上预约。', reply: '自 12 月 14 日起周末开放时间延长至 9:00—20:00，并上线场地预约二维码。', accepted: '2026-12-12 11:20', closed: '2026-12-15 09:30', reviewed: '2026-12-17 20:10', confirmDays: 7, totalDays: 7 },
  { id: 'WO20261217-0027', cid: 'yj', loc: '跃进社区友谊食堂', ind: 'C1', urgent: '一般', status: '已办结', remaining: 0, created: '2026-12-08 09:40', deadline: '2026-12-11 09:40', unit: '跃进社区居委会 · 友谊食堂', owner: '周宁', grid: '跃进社区网格 02', source: '居民议事厅', scoreBefore: 77, scoreAfter: 80, art: 'facility',
    rawText: '友谊食堂对高龄、失能老人没有送餐上门服务，部分老人中午就餐困难。', aiScene: '助餐配送缺位', aiConf: 0.81, aiSuggest: '组建志愿送餐队伍，覆盖 80 岁以上独居老人。', reply: '已组建 12 人志愿送餐队，为 23 位 80 岁以上独居老人提供工作日午餐配送。', accepted: '2026-12-08 10:30', closed: '2026-12-11 14:00', reviewed: '2026-12-17 09:20', confirmDays: 7, totalDays: 7 },
];
const ORDER_MAP = Object.fromEntries(ORDERS.map(o => [o.id, o]));
const ORDER_STATUS = ['待响应', '办理中', '待复评', '已办结'];

/* 演示趋势：每个社区分项环比（相对上季度，演示值） */
const DELTA = { gst: +0.6, al: +0.8, yj: +1.2, xq: +0.4, hg: -0.3, hhc: -0.9 };

/* 知识问答知识库 */
const KB = [
  {
    keys: ['综合', '怎么算', '计算', '口径', '公式', '得分'],
    q: '综合得分是怎么计算的？',
    answer: `综合得分采用「客观 + 满意度」双轨合成口径：<strong>综合分 = 0.7 × 客观分 + 0.3 × 满意度分</strong>。客观分由 14 项指标加权求和（合计 100 分），满意度分由六微指数加权求和（合计 100 分）。<br><br>以高笋塘社区为例：客观分 90.2、满意度分 75.1，综合分 = 0.7 × 90.2 + 0.3 × 75.1 = <strong>85.7</strong>，为本次唯一「优秀」档。<i class="cite-ref" data-src="s1">[1]</i><i class="cite-ref" data-src="s2">[2]</i>`,
    sources: [
      { id: 's1', no: '01', title: '青禾评数据包 · 先看这里', meta: '评分口径说明', rel: '直接依据', text: '综合分 = 0.7×客观分 + 0.3×满意度；客观 14 项合计 100 分；满意度六微指数合计 100 分。' },
      { id: 's2', no: '02', title: '演示总览 · 社区评分快照', meta: '2026Q4 批次', rel: '直接依据', text: '高笋塘 90.2 / 75.1 / 85.7；奥林 86.6 / 76.3 / 83.5；跃进 81.7 / 78.6 / 80.8；新桥 76.3 / 80.1 / 77.4；工人村 76.5 / 77.2 / 76.7；荷花池 70.3 / 80.5 / 73.4。' },
    ],
    cases: ['高笋塘社区客观分 90.2（第 1），满意度 75.1（第 6）——硬件强、体感弱', '新桥社区客观 76.3（第 5），满意度 80.1（第 2）——体感优于硬件'],
  },
  {
    keys: ['14项', '指标', '权重', '客观', '三章', '发展', '治理', '服务'],
    q: '客观评价指标有哪些，权重怎么分配？',
    answer: `客观评价共 <strong>3 章 14 项、合计 100 分</strong>，依据《成都市社区发展治理促进条例》设置：<br><br>· <strong>发展（30 分）</strong>：形态改善 10、业态提升 8、生态优化 7、文态塑造 5<br>· <strong>治理（40 分）</strong>：自治 10、法治 6、德治 6、共治 8、智治 6、综治 4<br>· <strong>服务（30 分）</strong>：基本公共服务 12、便民生活服务 8、特色项目服务 5、社区志愿服务 5<br><br>其中权重最高的是「基本公共服务」（12 分）、「形态改善」和「自治」（各 10 分）。<i class="cite-ref" data-src="s1">[1]</i>`,
    sources: [
      { id: 's1', no: '01', title: '客观指标 14 项 · 权重表', meta: '青禾评数据包', rel: '直接依据', text: 'A1 10 / A2 8 / A3 7 / A4 5；B1 10 / B2 6 / B3 6 / B4 8 / B5 6 / B6 4；C1 12 / C2 8 / C3 5 / C4 5，权重合计 100 分。' },
    ],
    cases: ['14 项指标区均分最低：形态改善 78.2、便民生活服务 78.5、基本公共服务 79.5', '荷花池社区基本公共服务仅 65 分，为全部社区×指标中的最低值'],
  },
  {
    keys: ['六微', '满意度', '微指数', '问卷', '居民'],
    q: '居民满意度「六微指数」包含哪些维度？',
    answer: `满意度采用六微指数，参考成华区「美好社区」指数公开报道，合计 100 分：<strong>安全（16）、健康（17）、便利（17）、舒适（17）、活力（16）、亲和（17）</strong>。六项均通过居民统一问卷采集，反映就医、办事、环境、文化活动、邻里关系等主观感受。<br><br>需要说明的是，当前系统内的分值为<strong>合成演示值</strong>，并非问卷回收结果；正式评分应使用同周期统一问卷并记录有效样本数。<i class="cite-ref" data-src="s1">[1]</i>`,
    sources: [
      { id: 's1', no: '01', title: '满意度六微指数表', meta: '权重 16 / 17 / 17 / 17 / 16 / 17', rel: '直接依据', text: '当前系统分数为合成演示值；正式评分应使用同周期统一问卷。' },
    ],
    cases: ['区均最低：健康微指数 76.5、舒适 77.3、便利 77.5', '跃进社区健康微指数 62 分最低，但便利微指数 93 分最高'],
  },
  {
    keys: ['等级', '优秀', '良好', '合格', '分档', '排名'],
    q: '综合评价等级如何划分？本次结果如何？',
    answer: `按综合得分分为四档：<strong>优秀 ≥ 85，良好 75—85，合格 60—75，待提升 &lt; 60</strong>。本次 2026Q4 演示快照中：优秀 1 个（高笋塘 85.7）、良好 4 个（奥林 83.5、跃进 80.8、新桥 77.4、工人村 76.7）、合格 1 个（荷花池 73.4），暂无「待提升」社区；区均综合分 <strong>79.6</strong>。<i class="cite-ref" data-src="s1">[1]</i>`,
    sources: [
      { id: 's1', no: '01', title: '演示总览 · 综合分与档次', meta: '2026Q4 演示快照', rel: '直接依据', text: '高笋塘 85.7 优秀；奥林 83.5、跃进 80.8、新桥 77.4、工人村 76.7 良好；荷花池 73.4 合格。' },
    ],
    cases: ['荷花池社区综合分 73.4，为唯一「合格」档', '奥林社区与跃进社区相差 2.7 分，均处「良好」中段'],
  },
  {
    keys: ['数据', '真实', '演示', '核实', '能不能', '可靠', '来源'],
    q: '当前数据真实吗？能否用于真实排名或论文结论？',
    answer: `<strong>不能。</strong>工作簿明确说明：当前评分快照由本地系统以确定性种子程序生成，属于<strong>演示数据</strong>，基础户数、建成年份亦为未核实的演示填充值，禁止作为真实社区排名或论文实证结论。<br><br>「公开事实」页的 11 条资料为历史公开报道摘录，只用于支撑社区画像与采集设计，不能直接换算为本季度得分。正式使用前，需按采集模板填报原始值、分母、采集日期与来源，并完成人工核验。<i class="cite-ref" data-src="s1">[1]</i><i class="cite-ref" data-src="s2">[2]</i>`,
    sources: [
      { id: 's1', no: '01', title: '先看这里 · 真实性标记', meta: '数据包说明', rel: '直接依据', text: '当前评分数据为演示种子值，禁止作为真实社区排名或论文实证结论。' },
      { id: 's2', no: '02', title: '客观数据采集模板 / 满意度采集模板', meta: '84 行 + 36 行，状态均为待采集', rel: '直接依据', text: '正式采集需填原始值、单位、分母、采集日期与来源；无数据标「未公开/待采集」，不要补造。' },
    ],
    cases: ['客观采集模板 84 行（6 社区 × 14 项）当前均待采集', '满意度采集模板 36 行（6 社区 × 6 项）当前均待采集'],
  },
];
const KB_SUGGESTIONS = ['综合得分是怎么计算的？', '客观指标权重怎么分配？', '六微指数包含哪些维度？', '当前数据能用于真实排名吗？'];

/* 报告模板与历史版本 */
const REPORT_TEMPLATES = [
  { id: 'quarter', name: '季度综合评价报告', desc: '总体 + 维度 + 问题 + 整改建议' },
  { id: 'profile', name: '社区画像专报', desc: '单社区得分、短板与公开事实' },
  { id: 'weak', name: '指标短板分析', desc: '14 项指标横向对比与成因' },
];
const REPORT_HIST = [
  { id: 'v3', name: '2026Q4 季度报告', time: '2026-12-21 10:05', note: '当前版本 · 演示快照' },
  { id: 'v2', name: '2026Q4 季度报告', time: '2026-12-15 17:20', note: '草稿 · 未含满意度合成' },
  { id: 'v1', name: '2026Q3 季度报告', time: '2026-10-08 09:30', note: '历史归档' },
];

/* 大屏聚焦顺序（社区） */
const BS_FOCUS = ['hhc', 'gst', 'xq', 'yj', 'hg', 'al'];
