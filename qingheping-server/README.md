# 青禾评 · 社区治理评价系统（Spring Boot 3 + MySQL）

按《基于多模态大模型的社区治理评价系统 设计方案》实现的 Java Web 工程：后端 Spring Boot 3 + Spring Data JPA + MySQL 8，前端沿用上一版界面（原生 HTML/CSS/JS 静态资源），数据全部改为通过 REST API 从数据库读取和写入。登录页为全屏左右分屏，含管理端 / 居民端 / 社区工作端三类客户端。

> 旧的纯静态单文件版本保留在仓库根目录：`../index.html`（当前版）与 `../index-v1-static-backup.html`（改全屏前备份），本工程不依赖它们。

## 1. 技术栈

| 层 | 技术 |
| --- | --- |
| 语言 / JDK | Java 17 |
| 后端框架 | Spring Boot 3.2.5（spring-boot-starter-web / data-jpa / validation） |
| 持久层 | Spring Data JPA（Hibernate 6）+ MySQL 8.0（`mysql-connector-j`） |
| 构建 | Maven 3.9 |
| 前端 | 原生 HTML / CSS / JavaScript（`src/main/resources/static`，无构建步骤） |

## 2. 快速开始

环境要求：JDK 17、Maven 3.9+、MySQL 8（本机已启动）。

```bash
cd qingheping-server
# 默认连接 localhost:3306，账号 root / root，库名 qingheping（首次启动自动建库建表并灌入种子数据）
mvn spring-boot:run
# 打开 http://localhost:8090
```

如需改数据库账号密码，可设环境变量或直接改 `src/main/resources/application.yml`：

```bash
# Windows PowerShell: $env:MYSQL_USER="root"; $env:MYSQL_PWD="你的密码"
MYSQL_USER=root MYSQL_PWD=123456 mvn spring-boot:run
```

也支持先手工导入 SQL 再启动（脚本已含表结构与全部种子数据）：

```bash
mysql -uroot -proot < sql/qingheping.sql
mvn spring-boot:run
```

启动日志出现 `Started QinghepingApplication` 后访问 <http://localhost:8090>。首次启动 `DataInitializer` 读取 `resources/seed/seed.json` 写入 13 张表；库里已有社区数据时会跳过，不覆盖运行期产生的工单 / 评价。

### 演示账号

| 客户端 | 账号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 区级总评端 | `admin@jinniucn` | `qinghe2026` | 区级管理员 林晓：驾驶舱 / 评价中心 / 工单中心 / 指标配置 / 社区画像（下发整改、审核填报） / 专题分析 / 报告中心 / 知识问答 / 系统设置 / 指挥大屏 |
| 社区端 · 居民 | `13800006621` | `123456` | 荷花池社区居民 李慧：随手拍上报、六微指数满意度评价、活动报名、进度查询与办结确认 |
| 社区端 · 社区管理员 | `hhc.admin` | `123456` | 荷花池社区管理员 王芳：居民全部功能 + 社区管理（其余社区：gst / al / yj / xq / hg.admin） |
| 工作人员端 | `zhangmin@jnq` | `123456` | 综合受理员 张敏，统一受理全部社区；另有 `chenxue@jnq` 民政关爱专员、`zhanghai@jnq` 物业监管专员 |

登录页每个客户端会自动填入对应演示账号；账号密码与验证码由后端 `POST /api/auth/login` 校验，输错会提示并停留在登录页；扫码页签为「模拟扫码登录」，走后端 `/api/auth/qr-login`。

## 2.1 指标体系 v2026.5 与依据文件

客观指标依据《成都市社区发展治理促进条例》（2020）设置，观测点参照《成都市“十四五”城乡社区发展治理规划》（2022）专栏指标，满意度六微指数参照成华区“美好社区”指数（2018）。2026-12 对照原文补齐两项：

| 新增指标 | 章 | 权重 | 依据 |
| --- | --- | --- | --- |
| B7 住宅小区治理 | 治理 | 4 | 条例第二十六条（“将治理情况作为评价……的重要指标”）；规划专栏1“四有一化”完成率 100% |
| C5 特殊群体关爱服务 | 服务 | 6 | 条例第二十七条第二、三款；规划 34 条、（二十）社会心理危机干预；十大工程（十）全龄友好 |

三章总分不变（发展 30 / 治理 40 / 服务 30），调整后：A1 10、A2 8、A3 7、A4 5；B1 9、B2 5、B3 5、B4 7、B5 5、B6 5、B7 4；C1 10、C2 6、C3 4、C4 4、C5 6。

- 已有数据库无需重建：启动时 `IndicatorUpgradeInitializer`（幂等，库里已有 B7 即跳过）会写入新指标、重分配权重、补齐 6 个社区的 B7 / C5 演示得分、更新整改建议与知识库，并重算客观本底与三章得分。`sql/qingheping.sql` 与 `seed.json` 仍是 v2026.4 基线，导入后首次启动会自动升级。
- 依据原文随 jar 打包在 `src/main/resources/static/docs/`：01 条例全文、02 规划原文 PDF、03 十大工程意见全文、04 六微指数出处报道、05 指标对照说明；`docs/refs.json` 记录每项指标对应的条款原文。
- 前端「指标配置」页：右上角「依据文件」打开文件清单与“指标 × 条款”对照表；选中任一指标，编辑面板下方显示该指标的条款原文，可一键打开 PDF。
- 新指标 B7、C5 的社区得分为演示值，正式评价前须按采集模板核验。

## 2.2 情绪与关爱识别（2026-12 新增）

依据《成都市“十四五”城乡社区发展治理规划》（二十）强化社会心理危机干预、34 条“一老一小”和特殊群体服务：

- **识别**：居民上报时识别情绪（满意 / 平和 / 不满 / 焦虑 / 愤怒 / 求助 / 无助）、强度 0—100、关爱对象（独居老人、老年人、留守儿童、儿童、残疾人、孕婴家庭）与线索词，写入 `qh_evaluation`（`emotion`、`emotion_level`、`care_tags`、`emotion_cues`、`emotion_engine`）。居民端输入时实时预览（`POST /api/emotion/analyze`）。
- **关爱优先**：涉及独居老人 / 留守儿童 / 残疾人且情绪负面，或居民求助 / 无助时，转工单紧急度自动上调一级，并在工单写入 `care_note`。
- **居民情绪指数**：社区画像新增卡片（`GET /api/emotion/board`），按情绪折算心情分取平均，仅作辅助观察，不计入综合分。
- **接入大模型**：当前为关键词规则占位（`emotion/RuleEmotionAnalyzer`）。新增一个 `EmotionAnalyzer` 实现类调用多模态模型，提示词见 `emotion/EmotionPrompt.SYSTEM`，标 `@Primary` 即可替换，业务代码不用改。
- 启动时 `EmotionInitializer`（幂等）为历史评价补做识别，并写入 3 条演示上报（荷花池独居老人、工人村留守儿童、新桥轮椅居民）及居民端“关爱求助”场景模板。

## 2.3 三端分工（2026-12 调整）

| 端 | 使用者 | 范围 | 主要功能 |
|---|---|---|---|
| 区级总评端 | 区政府管理者 | 全部 6 个社区 | 指标与权重、总评排名、报告、大屏；在「社区画像」下发整改任务、确认整改、审核社区填报（采纳后写入指标得分并重算） |
| 工作人员端 | 区级职能部门 / 街道工作人员（不归属某个社区） | 全部社区的问题 | 统一受理居民上报：核实转办、接单处置、拍照办结、提醒复评；按社区筛选，关爱优先、紧急优先排序 |
| 社区端 | 居民 + 社区管理员，同一入口按账号区分 | 本社区 | 居民：本社区评分与公告、随手拍、满意度、活动报名、确认办结。社区管理员额外有「社区管理」：治理看板、整改任务反馈、诉求跟踪与催办、特殊群体关爱台账（上报识别的关爱线索可一键建档、巡访记录）、公告与活动发布、客观数据填报、居民入驻核验 |

防自评：社区管理员是被评价方，不能修改得分与居民评价；其满意度评价留痕但不计分（`qh_satisfaction_rating.excluded`）；客观数据填报须总评端审核采纳。

演示账号（密码 123456）：社区管理员 `hhc.admin`、`gst.admin`、`al.admin`、`yj.admin`、`xq.admin`、`hg.admin`；工作人员 `zhangmin@jnq`（综合受理员）、`chenxue@jnq`（民政关爱专员）、`zhanghai@jnq`（物业监管专员）。旧的 `*@hhc` 工作台账号已停用。新表：`qh_rectify_task`、`qh_care_record`、`qh_notice`、`qh_indicator_report`，由 `ThreeClientInitializer` 幂等初始化。

## 3. 工程结构

```
qingheping-server/
├── pom.xml
├── README.md
├── sql/qingheping.sql                  # mysqldump 导出的建库 + 种子数据脚本
├── tools/extract_seed.mjs              # 从旧版前端 src/data.js、src/app.js 抽取 seed.json 的脚本
└── src/main/
    ├── java/com/qingheping/
    │   ├── QinghepingApplication.java  # 启动类
    │   ├── init/DataInitializer.java   # 启动时把 seed.json 写入 MySQL（仅空库执行）
    │   ├── entity/                     # 12 个 JPA 实体（表 qh_*）
    │   ├── repository/                 # Spring Data JPA 仓库接口
    │   ├── service/                    # 业务层：Bootstrap / Evaluation / WorkOrder / Indicator / WorkerRole / Auth / Satisfaction
    │   └── controller/                 # REST 控制器 + ApiExceptionHandler 统一异常
    └── resources/
        ├── application.yml             # 端口 8090、数据源、JPA 配置
        ├── seed/seed.json              # 种子数据（原静态版数据包）
        └── static/                     # 前端：index.html、style.css、boot.js、art.js、app.js
```

分层调用：`controller → service → repository(JPA) → MySQL`。实体字段与前端 JSON 字段一一对应，`BootstrapService` 负责把库里的规范化表数据组装回前端原有结构（`ind` / `satV` / `ch` / `facts` 等嵌套对象）。

## 4. 数据库表

| 表 | 说明 |
| --- | --- |
| `qh_chapter` | 客观评价三章（发展 30 / 治理 40 / 服务 30） |
| `qh_indicator` | 16 项客观指标（编码、章节、权重、条例条款、观测点、数据来源；v2026.5 新增 B7、C5） |
| `qh_sat_index` | 满意度六微指数（权重 16/17/17/17/16/17） |
| `qh_community` | 6 个社区档案、客观分/满意度分/综合分、等级、名次、环比 delta |
| `qh_community_indicator` | 社区 × 16 项指标得分 |
| `qh_community_sat` | 社区 × 六微指数得分 |
| `qh_community_chapter` | 社区三章得分 |
| `qh_community_fact` | 社区公开事实摘录（11 条，不参与评分） |
| `qh_evaluation` | 多模态评价记录（随手拍/语音/巡查上报，AI 预识别结果、状态、关联工单、`photos` 上传照片 JSON 数组） |
| `qh_work_order` | 整改工单（紧急度、状态、剩余秒数、责任人、处置反馈、复评天数、指标回写前后分值、`photos` 居民原图、`after_photos` 整改后照片） |
| `qh_kb_article` | 知识问答知识库（关键词、回答 HTML、依据来源、案例） |
| `qh_app_config` | JSON 配置：meta / trend / clients / workerRoles / rsScenes / adviceMap / reportTemplates / reportHist / bsFocus / kbSuggestions |
| `qh_satisfaction_rating` | 居民满意度打星提交记录 |
| `qh_review_reminder` | 复评提醒（工作端「提醒复评」落库：工单、社区 `cid`、发起人/岗位、提醒时间、状态 待确认/已确认；居民确认办结后自动置为已确认） |

综合分口径保持原数据说明：`综合分 = 0.7 × 客观分 + 0.3 × 满意度分`；分数为演示种子值，非真实社区排名。

## 5. REST API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/bootstrap` | 页面初始化：一次性返回社区、指标、评价、工单、知识库、趋势、三端配置等全部数据 |
| POST | `/api/auth/login` | 登录校验 `{client, account, password}` |
| POST | `/api/auth/qr-login` | 模拟扫码登录 `{client}` |
| GET | `/api/communities`、`/api/communities/{id}` | 社区列表 / 单个社区画像 |
| GET | `/api/indicators` | 指标列表 |
| PUT | `/api/indicators/{code}` | 保存指标名称、条款、来源、观测点、权重 |
| POST | `/api/files` | 上传现场照片（`multipart/form-data`，字段 `file`），返回 `{url:"/uploads/yyyy/MM/xxx.jpg"}`；仅接受 ≤10MB 的图片，文件保存在 `./uploads` |
| GET | `/uploads/**` | 已上传照片的静态访问路径（映射本地上传目录） |
| GET | `/api/evals` | 评价列表（按采集时间倒序，含 `photos` 数组） |
| POST | `/api/evals` | 居民端上报，生成「待立案」评价（编号/时间由后端生成）；可带 `photos:["/uploads/..."]`（最多 4 张） |
| PUT | `/api/evals/{id}` | 人工修正指标映射/极性（重算 AI 说明），或 `{status:"已采纳"}` 采纳 |
| POST | `/api/evals/{id}/convert` | 核实并转工单：自动生成工单并回填 `order_id`；管理端按社区默认责任人分派，工作端可传 `{owner, unit, grid}` 归属当前岗位 |
| GET | `/api/orders` | 工单列表 |
| POST | `/api/orders/{id}/action` | 工单动作 `{action: accept / close / confirm / urge}`；`close` 必须附 `photos`（≥1 张整改后照片）与可选 `reply`，否则返回 400；待复评工单 `urge` 可带 `{by, role}` 生成居民端可见的复评提醒（落库 `qh_review_reminder`）；`confirm` 同步把该工单的待确认提醒置为已确认 |
| GET | `/api/reminders` | 复评提醒列表（`/api/bootstrap` 的 `reminders` 字段同步返回），居民端按 `cid=hhc` 展示待确认提醒 |
| GET | `/api/worker-roles` | 三个岗位配置与巡查点位 |
| POST | `/api/worker-roles/{roleIndex}/patrol/{patrolIndex}` | 网格巡查 / 走访 / 物业巡检打卡，状态持久化到 `qh_app_config.workerRoles` |
| POST | `/api/satisfaction` | 居民满意度六微指数打星提交，写入 `qh_satisfaction_rating` |
| GET | `/api/kb` | 知识问答知识库 |

统一异常响应：`{ "message": "..." }`，HTTP 400（参数/业务错误）或 500。

## 6. 前端与后端的对接方式

- `static/boot.js`：页面加载时同步 `GET /api/bootstrap`，把返回值挂成与原 `data.js` 完全同名的全局变量（`META`、`INDICATORS`、`COMMUNITIES`、`EVALS`、`ORDERS`、`CLIENTS`、`WORKER_ROLES`、`ADVICE_MAP` 等），并保留原有派生工具（`IND_MAP`、`GRADE` 计算、`indMean`、`satMean`、`weakInds` 等）。同时提供 `apiSync()` / `apiSend()` 两个调用工具。
- `static/app.js`：渲染逻辑不变，写操作改为调用后端接口——
  - 登录：账号/验证码/扫码走 `/api/auth/*`；
  - 居民端：上报 `POST /api/evals`（需先经 `POST /api/files` 上传至少 1 张现场照片，前端压缩长边 ≤1280px 后上传，最多 4 张，可多选/删除/点开看大图），满意度打星 `POST /api/satisfaction`，办结确认走工单 `confirm`；
  - 工作端：接单走 `/api/orders/{id}/action`，拍照办结先在弹窗上传至少 1 张整改后照片再提交 `close`（附 `photos`/`reply`），核实转工单走 `/api/evals/{id}/convert`，巡查打卡走 `/api/worker-roles/.../patrol/...`；待复评工单「提醒复评」调用 `urge` 把提醒写入 `qh_review_reminder`，居民端登录后在顶部「复评提醒」条看到发起人、工单、整改后照片缩略图并可确认办结；
  - 管理端：评价中心转工单、采纳、人工修正，工单中心各动作，指标配置保存，均写入 MySQL；刷新后状态保持。
- 若后端未启动或接口报错，`boot.js` 会抛出明确错误，写操作会弹出「××失败：…」提示，不会出现静默失败。

## 7. 重新生成种子数据（可选）

若需从旧版静态数据重新抽取种子文件：

```bash
node tools/extract_seed.mjs   # 读取 ../src/data.js 与 ../src/app.js → src/main/resources/seed/seed.json
```

清空数据库后重启应用即可重新初始化（`DROP DATABASE qingheping;` 再 `mvn spring-boot:run`）。
