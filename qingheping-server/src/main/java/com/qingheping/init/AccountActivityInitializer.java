package com.qingheping.init;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.Account;
import com.qingheping.entity.Activity;
import com.qingheping.entity.ActivitySignup;
import com.qingheping.entity.AppConfig;
import com.qingheping.entity.Evaluation;
import com.qingheping.entity.KbArticle;
import com.qingheping.repository.AccountRepository;
import com.qingheping.repository.ActivityRepository;
import com.qingheping.repository.ActivitySignupRepository;
import com.qingheping.repository.AppConfigRepository;
import com.qingheping.repository.EvaluationRepository;
import com.qingheping.repository.KbArticleRepository;
import com.qingheping.service.PasswordService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * 账号与社区活动初始化（幂等）：
 * 1）写入数据库内置账号：管理端 1 个、社区工作端 3 个、预置示例居民 1 个（仅居民端开放注册）；
 * 2）首次启动写入 10 条社区活动（配图随 jar 打包在 /media/activities/）；
 * 3）为预置居民李慧回填两条历史上报的 uid / 上报人，保证「我的上报」按账号真实过滤。
 */
@Component
@Order(2)
@RequiredArgsConstructor
public class AccountActivityInitializer implements CommandLineRunner {

    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final String SEED_TIME = "2026-12-21 10:05";

    private final AccountRepository accountRepo;
    private final ActivityRepository activityRepo;
    private final ActivitySignupRepository signupRepo;
    private final EvaluationRepository evalRepo;
    private final AppConfigRepository configRepo;
    private final KbArticleRepository kbRepo;
    private final PasswordService passwordService;
    private final ObjectMapper mapper;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        seedAccounts();
        seedActivities();
        backfillLegacy();
        upgradeMultiClientBranding();
        upgradeScoreKnowledge();
        upgradeSystemSettings();
    }

    /**
     * 系统设置升级（幂等）：
     * - 模型配置 / 等级阈值 / 指标版本缺省时写入默认值（后续区级总评端保存即覆盖）；
     * - 旧版预置的「报告历史版本」（无 snapshot 的演示条目）清空为真实生成记录列表。
     */
    private void upgradeSystemSettings() {
        try {
            if (configRepo.findById("modelConfig").isEmpty()) {
                saveCfg("modelConfig", com.qingheping.service.BootstrapService.defaultModelConfig());
            }
            if (configRepo.findById("gradeThresholds").isEmpty()) {
                saveCfg("gradeThresholds", com.qingheping.service.BootstrapService.defaultThresholds());
            }
            if (configRepo.findById("indicatorVersion").isEmpty()) {
                saveCfg("indicatorVersion", com.qingheping.service.BootstrapService.defaultIndicatorVersion());
            }
            AppConfig hist = configRepo.findById("reportHist").orElse(null);
            boolean legacyHist = hist == null;
            if (hist != null) {
                JsonNode arr = mapper.readTree(hist.getJsonValue());
                if (arr.isArray()) {
                    for (JsonNode e : arr) {
                        if (!e.has("snapshot")) { legacyHist = true; break; }
                    }
                } else {
                    legacyHist = true;
                }
            }
            if (legacyHist) saveCfg("reportHist", List.of());
        } catch (Exception e) {
            throw new IllegalStateException("系统设置初始化失败", e);
        }
    }

    private void saveCfg(String key, Object value) throws Exception {
        AppConfig cfg = new AppConfig();
        cfg.setConfigKey(key);
        cfg.setJsonValue(mapper.writeValueAsString(value));
        configRepo.save(cfg);
    }

    /**
     * 多端定位升级（幂等）：区级总评端（1 个）+ 社区端（每社区 1 个，含居民入口）+ 社区工作台（工作人员入口）。
     * 旧库中 clients 配置仍为「管理端 / 居民端 / 社区工作端」时，用 seed.json 中的新配置覆盖。
     */
    private void upgradeMultiClientBranding() {
        AppConfig cfg = configRepo.findById("clients").orElse(null);
        if (cfg == null) return;
        try {
            JsonNode cur = mapper.readTree(cfg.getJsonValue());
            boolean legacy = "管理端".equals(cur.path("admin").path("name").asText(""))
                    || "居民端".equals(cur.path("resident").path("name").asText(""))
                    || "社区工作端".equals(cur.path("worker").path("name").asText(""));
            /* 区级总评端不再管理活动、活动发布迁入社区工作台：同步修正旧登录说明；
             * 工作台默认演示账号由网格员陈雪改为社区工作者张敏（可发布本社区活动） */
            boolean staleAdmin = cur.path("admin").path("desc").asText("").contains("与活动");
            /* 三端调整（2026-12）：工作人员端统一受理全部社区；社区端合并居民与社区管理员 */
            boolean staleWorker = !cur.path("worker").path("desc").asText("").contains("全部社区");
            boolean staleResident = !cur.path("resident").path("desc").asText("").contains("社区管理员");
            /* 2026-12-30 文案调整：去掉演示口吻与写死的识别示例 */
            boolean staleCopy = cfg.getJsonValue().contains("演示账号") || cfg.getJsonValue().contains("AI 置信度") || cfg.getJsonValue().contains("AI 结构化");
            if (staleCopy) legacy = true;
            if (!legacy && !staleAdmin && !staleWorker && !staleResident) return;
            JsonNode root;
            try (InputStream in = new ClassPathResource("seed/seed.json").getInputStream()) {
                root = mapper.readTree(in);
            }
            JsonNode seedClients = root.get("clients");
            if (legacy) {
                cfg.setJsonValue(mapper.writeValueAsString(seedClients));
            } else {
                com.fasterxml.jackson.databind.node.ObjectNode obj = (com.fasterxml.jackson.databind.node.ObjectNode) cur;
                if (staleAdmin) obj.set("admin", seedClients.get("admin"));
                if (staleWorker) obj.set("worker", seedClients.get("worker"));
                if (staleResident) obj.set("resident", seedClients.get("resident"));
                cfg.setJsonValue(mapper.writeValueAsString(obj));
            }
            configRepo.save(cfg);
        } catch (Exception e) {
            throw new IllegalStateException("多端命名升级失败", e);
        }
    }

    /** 知识问答口径升级（幂等）：综合分由「0.7 客观 + 0.3 满意度」改为四维实时加权口径 */
    private void upgradeScoreKnowledge() {
        for (KbArticle k : kbRepo.findAllByOrderBySortAsc()) {
            String q = k.getQuestion() == null ? "" : k.getQuestion();
            String answer = k.getAnswer() == null ? "" : k.getAnswer();
            if (q.contains("综合得分是怎么计算的") && !answer.contains("按最新一份覆盖")) {
                k.setAnswer(KB_FORMULA);
                kbRepo.save(k);
            } else if (q.contains("综合评价等级如何划分") && answer.contains("85.7")) {
                k.setAnswer(KB_GRADE);
                kbRepo.save(k);
            } else if (q.contains("当前数据真实吗") && !answer.contains("实时计算")) {
                k.setAnswer(KB_AUTHENTIC);
                kbRepo.save(k);
            }
        }
    }

    private static final String KB_FORMULA = "综合得分采用「客观本底 + 实时业务数据」四维加权口径："
            + "<strong>综合分 = 55% × 客观本底 + 20% × 居民满意度 + 15% × 处置响应 + 10% × 活动参与</strong>。<br><br>"
            + "· <strong>客观本底</strong>：三章十六项客观指标加权得分（2026Q4 评价批次快照，满分 100）；<br>"
            + "· <strong>居民满意度</strong>：居民在社区端提交的六微指数打星按权重折算为百分制，同一居民重复提交按最新一份覆盖；暂无实时样本时回落快照满意度；<br>"
            + "· <strong>处置响应</strong>：工单按状态赋分（已办结 100、待复评 90、办理中 75、待响应 60）取平均，无工单按 85 分中性分计；<br>"
            + "· <strong>活动参与</strong>：20 分基础 + 活动覆盖（场次 × 8，上限 40）+ 报名参与（人次 × 10，上限 40）。<br><br>"
            + "以高笋塘社区为例：客观 90.2×55% + 满意度 86.8×20%（1 份实时样本）+ 处置 85.0×15% + 活动 54.0×10% = <strong>85.1</strong> 分。"
            + "满意度、处置、活动三项随 MySQL 业务数据实时变化，区级总评端与社区端读取同一口径。<i class=\"cite-ref\" data-src=\"s1\">[1]</i>";

    private static final String KB_GRADE = "按综合得分分为四档：<strong>优秀 ≥ 85，良好 75—85，合格 60—75，待提升 &lt; 60</strong>。"
            + "等级与排名由后端按当前库内数据实时计算：以当前数据为例，高笋塘 85.1（优秀）、跃进 77.7（良好）、荷花池 75.6（良好）、"
            + "奥林 74.7（合格）、新桥 72.8（合格）、工人村 71.6（合格），区均综合分约 76.3。"
            + "居民提交满意度、工作人员办结工单或社区发布活动后，分数与排名会随下一次读取立即变化。<i class=\"cite-ref\" data-src=\"s1\">[1]</i>";

    private static final String KB_AUTHENTIC = "<strong>综合分已按「客观快照 + 实时业务数据」实时计算</strong>：满意度、处置响应、活动参与三项来自 MySQL 中的真实记录；"
            + "但其中的<strong>客观本底（16 项指标）仍是 2026Q4 演示快照</strong>，户数、建成年份为未核实的演示填充值，「公开事实」为历史公开报道摘录。"
            + "因此当前分数<strong>可用于演示与逻辑验证，不得作为正式社区排名或论文实证结论</strong>；"
            + "正式使用前须按采集模板补齐 6 社区 × 16 项共 96 行客观原始值并完成人工核验。<i class=\"cite-ref\" data-src=\"s1\">[1]</i>";

    private void seedAccounts() {
        ensureAccount("admin@jinniucn", "林晓", "admin", "区级管理员", "qinghe2026", null, "林");
        ensureAccount("chenxue@hhc", "陈雪", "worker", "网格员", "123456", "hhc", "陈");
        ensureAccount("zhangmin@hhc", "张敏", "worker", "社区工作者", "123456", "hhc", "张");
        ensureAccount("zhanghai@hhc", "张海", "worker", "物业人员", "123456", "hhc", "张");
        /* 预置示例居民：便于直接登录演示；其余居民均通过居民端自助注册 */
        ensureAccount("13800006621", "李慧", "resident", "荷花池社区居民", "123456", "hhc", "李");
        /* 其余五个社区各内置一名居民（不在登录页展示，供各社区端测试） */
        ensureAccount("13800006601", "赵敏", "resident", "高笋塘社区居民", "123456", "gst", "赵");
        ensureAccount("13800006602", "孙磊", "resident", "奥林社区居民", "123456", "al", "孙");
        ensureAccount("13800006603", "周婷", "resident", "跃进社区居民", "123456", "yj", "周");
        ensureAccount("13800006604", "吴刚", "resident", "新桥社区居民", "123456", "xq", "吴");
        ensureAccount("13800006605", "郑丽", "resident", "工人村社区居民", "123456", "hg", "郑");
    }

    private void ensureAccount(String account, String name, String role, String roleLabel,
                               String rawPassword, String cid, String avatar) {
        if (accountRepo.existsByAccountIgnoreCase(account)) return;
        Account a = new Account();
        a.setAccount(account);
        a.setName(name);
        a.setRole(role);
        a.setRoleLabel(roleLabel);
        a.setPasswordHash(passwordService.hash(rawPassword));
        a.setCid(cid);
        a.setAvatar(avatar);
        a.setBuiltin(true);
        a.setEnabled(true);
        a.setCreatedAt(SEED_TIME);
        accountRepo.save(a);
    }

    private void seedActivities() throws Exception {
        if (activityRepo.count() > 0) return;
        JsonNode root;
        try (InputStream in = new ClassPathResource("seed/activities.json").getInputStream()) {
            root = mapper.readTree(in);
        }
        int sort = 0;
        Account lihui = accountRepo.findByAccountIgnoreCase("13800006621").orElse(null);
        for (JsonNode n : root) {
            Activity a = new Activity();
            a.setCid(n.get("cid").asText());
            a.setTitle(n.get("title").asText());
            a.setCategory(n.get("category").asText());
            a.setCover(n.get("cover").asText());
            a.setSummary(n.get("summary").asText());
            a.setHeldAt(n.get("heldAt").asText());
            a.setLocation(n.get("location").asText());
            a.setHost(n.get("host").asText());
            a.setStatus(n.get("status").asText());
            a.setCapacity(n.get("capacity").asInt());
            a.setCreatedAt(LocalDateTime.now().format(MIN));
            a.setSortNo(sort++);
            activityRepo.save(a);
            /* 预置示例居民李慧预报名两条荷花池社区活动，报名数据同样落库 */
            if (lihui != null && "hhc".equals(a.getCid())
                    && ("志愿服务".equals(a.getCategory()) || "绿色共治".equals(a.getCategory()))) {
                ActivitySignup s = new ActivitySignup();
                s.setActivityId(a.getId());
                s.setAccountId(lihui.getId());
                s.setCreatedAt(SEED_TIME);
                signupRepo.save(s);
            }
        }
    }

    private void backfillLegacy() {
        Account lihui = accountRepo.findByAccountIgnoreCase("13800006621").orElse(null);
        if (lihui == null) return;
        List<String> legacyIds = List.of("EV202612210012", "EV202612190037");
        for (String id : legacyIds) {
            Evaluation e = evalRepo.findById(id).orElse(null);
            if (e != null && e.getUid() == null) {
                e.setUid(lihui.getId());
                e.setReporter(lihui.getName());
                evalRepo.save(e);
            }
        }
    }
}
