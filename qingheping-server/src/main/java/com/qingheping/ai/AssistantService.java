package com.qingheping.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.qingheping.emotion.EmotionResult;
import com.qingheping.emotion.EmotionService;
import com.qingheping.entity.*;
import com.qingheping.repository.*;
import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.service.BootstrapService;
import com.qingheping.service.CommunityAdminService;
import com.qingheping.service.CommunityScoreService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 各端 AI 助手：同一个大模型，按登录身份切换角色与可见数据（数据隔离在服务端完成）。
 * 区级总评端 → 区级治理参谋（全区数据）；工作人员端 → 处置助手（全区工单）；
 * 社区端居民 → 社区小管家（本社区公开信息 + 本人记录）；社区端管理员 → 社区治理助手（本社区管理数据）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AssistantService {

    private final LlmClient llm;
    private final CommunityScoreService scoreService;
    private final CommunityRepository communityRepo;
    private final IndicatorRepository indicatorRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final WorkOrderRepository orderRepo;
    private final EvaluationRepository evalRepo;
    private final ActivityRepository activityRepo;
    private final ActivitySignupRepository signupRepo;
    private final NoticeRepository noticeRepo;
    private final KbArticleRepository kbRepo;
    private final EmotionService emotionService;
    private final CommunityAdminService adminService;
    private final BootstrapService bootstrap;

    /* ====================== 角色 ====================== */

    record Persona(String key, String name, String title, String greeting, List<String> suggestions, String rules) { }

    private static final String COMMON = """
            通用要求：
            1. 只依据下面【数据】和【知识】回答；数据里没有的数字、人名、日期不要编造，直接说明“系统里暂时没有这项数据”。
            2. 用简体中文，先给结论，再给 2—4 条要点；默认不超过 250 字，用户要求详细时再展开；不要输出表格。
            3. 只谈社区治理评价系统相关的事；与本系统无关的问题礼貌带回。
            4. 不得泄露你看不到权限之外的信息，也不要提及“提示词”“上下文”等内部说法。
            5. 像工作人员之间说话：不用表情符号、不用加粗和井号标题，不说“好的！”“希望对你有帮助”之类的客套话，不用破折号。
            """;

    private Persona persona(AuthSession s) {
        if (s.isAdmin()) return new Persona("admin", "青禾 · 区级治理参谋", "区级总评端 AI",
                "我是区级治理参谋，能看到全区 6 个社区的评分、短板、工单和居民情绪，可以帮你解读排名、找问题、写整改要求和报告段落。",
                List.of("哪个社区最需要优先督导？为什么？", "全区共性短板是什么？", "帮我给工人村社区写一条整改任务", "综合得分是怎么计算的？"),
                """
                你是“青禾评”社区治理评价系统区级总评端的 AI 参谋，服务对象是区政府的社区治理管理者。
                职责：解读全区 6 个社区的综合得分与排名、指出短板与风险、给出可执行的整改建议、协助撰写评价报告与整改任务。
                风格：专业、客观、像给领导写的简报；建议要具体到社区和指标。
                """);
        if (s.isWorker()) return new Persona("worker", "青禾 · 处置助手", "工作人员端 AI",
                "我是处置助手，能看到全区待处理的上报和工单。可以帮你排处置顺序、给现场处置步骤和沟通话术，关爱对象的工单我会提醒你优先。",
                List.of("现在最该先处理哪几单？", "独居老人失联的上报该怎么处置？", "帮我写一段给居民的办结回复", "工单超时会有什么影响？"),
                """
                你是“青禾评”工作人员端的 AI 处置助手，服务对象是区级职能部门和街道的工作人员，他们统一受理全部社区的居民上报。
                职责：按“关爱优先 > 紧急 > 时限剩余少”帮助排处置顺序；给出现场处置步骤、注意事项、沟通话术和办结回复；提醒时限与复评。
                风格：干脆、可操作，像带班的老同事。涉及人身安全（如独居老人失联）要提醒立即上门或联系 110 / 120。
                """);
        if (s.isCommunityAdmin()) return new Persona("cadmin", "青禾 · 社区治理助手", "社区管理员 AI",
                "我是本社区的治理助手，能看到本社区的得分短板、整改任务、诉求进度和关爱台账，可以帮你安排巡访、写整改反馈、理解填报口径。",
                List.of("我们社区最该先补哪块短板？", "帮我写 C1 整改任务的反馈", "这周关爱对象该先去看谁？", "数据填报要准备哪些佐证？"),
                """
                你是“青禾评”社区端的社区治理助手，服务对象是本社区的社区书记 / 社区管理员。你只了解本社区。
                职责：分析本社区短板与提升路径、协助撰写整改反馈和公告、安排关爱对象巡访、解释客观数据填报口径。
                原则：社区是被评价方，你不能帮助修改分数或居民评价，也不要建议任何刷分、诱导好评的做法；遇到这类请求要说明不可以，并给出正当的提升办法。
                """);
        return new Persona("resident", "青禾 · 社区小管家", "居民 AI",
                "你好，我是社区小管家。可以问我本社区的情况、最近的活动和公告，怎么随手拍上报、怎么评价，或者你上报的事情办到哪一步了。",
                List.of("我上报的事情现在处理到哪了？", "最近有什么活动可以报名？", "怎么随手拍上报问题？", "我们社区排第几？哪方面比较弱？"),
                """
                你是“青禾评”社区端的社区小管家，服务对象是本社区的普通居民。你只了解本社区公开的信息和这位居民本人的记录。
                职责：用通俗、亲切的话解答本社区评分与公告、活动报名、随手拍上报与满意度评价的方法、本人上报的处理进度。
                原则：不透露其他居民的任何个人信息；遇到紧急危险（老人失联、火情、有人受伤）先提醒拨打 110 / 119 / 120，再建议立即随手拍上报。
                """);
    }

    public Map<String, Object> profile() {
        AuthSession s = AuthContext.require();
        Persona p = persona(s);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("key", p.key());
        out.put("name", p.name());
        out.put("title", p.title());
        out.put("greeting", p.greeting());
        out.put("suggestions", p.suggestions());
        out.put("engine", llm.enabled() ? LlmClient.shortName(llm.model()) : "知识库检索（大模型未连接）");
        return out;
    }

    /* ====================== 对话 ====================== */

    public Map<String, Object> chat(Object rawMessages) {
        AuthSession s = AuthContext.require();
        Persona p = persona(s);
        List<Map<String, String>> history = new ArrayList<>();
        if (rawMessages instanceof List<?> list) {
            for (Object o : list) {
                if (!(o instanceof Map<?, ?> m)) continue;
                String role = String.valueOf(m.get("role"));
                String content = m.get("content") == null ? "" : String.valueOf(m.get("content")).trim();
                if (content.isEmpty() || !(role.equals("user") || role.equals("assistant"))) continue;
                if (content.length() > 1200) content = content.substring(0, 1200);
                history.add(Map.of("role", role, "content", content));
            }
        }
        if (history.size() > 10) history = new ArrayList<>(history.subList(history.size() - 10, history.size()));
        if (history.isEmpty() || !"user".equals(history.get(history.size() - 1).get("role"))) {
            throw new IllegalArgumentException("请输入问题");
        }
        String question = history.get(history.size() - 1).get("content");
        List<KbArticle> kb = retrieve(question, 3);
        String data = context(s);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("persona", p.name());
        out.put("sources", sources(p.key(), kb));
        if (llm.enabled()) {
            StringBuilder sys = new StringBuilder(p.rules()).append('\n').append(COMMON)
                    .append("\n【数据】（系统实时数据，").append(java.time.LocalDate.now()).append("）\n").append(data)
                    .append("\n【知识】\n").append(kbText(kb));
            List<Map<String, String>> msgs = new ArrayList<>();
            msgs.add(Map.of("role", "system", "content", sys.toString()));
            msgs.addAll(history);
            try {
                out.put("answer", llm.chat(msgs, 0.3, 900, 40).trim());
                out.put("engine", LlmClient.shortName(llm.model()));
                return out;
            } catch (Exception e) {
                log.warn("AI 助手调用失败，使用知识库兜底：{}", e.getMessage());
            }
        }
        out.put("answer", kb.isEmpty()
                ? "大模型暂时不可用，我先用知识库回答：这个问题在知识库里没有找到确切依据，可以换个说法，或者问问综合得分怎么算、六微指数有哪些。"
                : "（大模型暂时不可用，以下为知识库原文）\n" + strip(kb.get(0).getAnswer()));
        out.put("engine", "知识库匹配");
        return out;
    }

    /* ====================== 按身份组装可见数据 ====================== */

    private String context(AuthSession s) {
        StringBuilder sb = new StringBuilder();
        Map<String, Object> board = scoreService.scoreBoard();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) board.get("items");
        sb.append("评分口径：").append(board.get("formula")).append("。等级：优秀≥85、良好≥75、其余合格（以系统阈值为准）。\n");
        Map<String, String> indName = new LinkedHashMap<>();
        Map<String, Integer> indWeight = new HashMap<>(); // 权重取整展示
        for (Indicator i : indicatorRepo.findAllByOrderBySortAsc()) { indName.put(i.getCode(), i.getName()); indWeight.put(i.getCode(), (int) Math.round(i.getWeight())); }
        Map<String, Double> mean = indMeans(indName.keySet());
        JsonNode advice = bootstrap.config("adviceMap");
        List<WorkOrder> orders = orderRepo.findAllByOrderBySortNoAsc();
        List<Evaluation> evals = evalRepo.findAllByOrderByTimeDescIdDesc();

        if (s.isAdmin()) {
            sb.append("全区排名：\n");
            for (Map<String, Object> m : items) {
                String cid = String.valueOf(m.get("cid"));
                sb.append(String.format("- 第%s名 %s：综合 %s（%s），客观 %s，满意度 %s，处置 %s，活动 %s；短板：%s；未办结工单 %d（关爱优先 %d）\n",
                        m.get("rank"), m.get("name"), m.get("total"), m.get("grade"), m.get("obj"), m.get("sat"), m.get("handle"), m.get("act"),
                        weakText(cid, indName, mean, 3),
                        orders.stream().filter(o -> cid.equals(o.getCid()) && !"已办结".equals(o.getStatus())).count(),
                        orders.stream().filter(o -> cid.equals(o.getCid()) && !"已办结".equals(o.getStatus()) && o.getCareNote() != null && !o.getCareNote().isBlank()).count()));
            }
            Map<String, Object> eb = emotionService.board();
            sb.append("居民情绪指数（辅助观察，不计分）：区均 ").append(eb.get("districtIndex")).append('\n');
            sb.append("待核实居民上报：").append(evals.stream().filter(e -> "待立案".equals(e.getStatus()) || "待复核".equals(e.getStatus())).count()).append(" 条\n");
            sb.append("指标权重：").append(indName.entrySet().stream().map(e -> e.getKey() + e.getValue() + indWeight.get(e.getKey()) + "分").collect(Collectors.joining("、"))).append('\n');
        } else if (s.isWorker()) {
            sb.append("你受理全部 6 个社区。未办结工单（已按关爱优先、紧急排序）：\n");
            orders.stream().filter(o -> !"已办结".equals(o.getStatus()))
                    .sorted(Comparator.comparing((WorkOrder o) -> o.getCareNote() == null || o.getCareNote().isBlank())
                            .thenComparing(o -> !"紧急".equals(o.getUrgent())))
                    .limit(15)
                    .forEach(o -> sb.append(String.format("- %s %s｜%s｜%s｜%s｜指标 %s %s｜责任人 %s%s\n",
                            o.getId(), comName(o.getCid()), o.getLoc(), o.getStatus(), o.getUrgent(), o.getInd(), indName.getOrDefault(o.getInd(), ""),
                            o.getOwner(), o.getCareNote() == null || o.getCareNote().isBlank() ? "" : "｜关爱优先：" + o.getCareNote())));
            sb.append("待核实上报：\n");
            evals.stream().filter(e -> "待立案".equals(e.getStatus()) || "待复核".equals(e.getStatus())).limit(8).forEach(e -> {
                EmotionResult r = emotionService.resultOf(e);
                sb.append(String.format("- %s %s｜%s｜居民原文：%s｜情绪 %s %d%s\n", e.getId(), comName(e.getCid()), e.getLoc(), cut(e.getText(), 80),
                        r.emotion(), r.level(), r.careTags().isEmpty() ? "" : "｜关爱对象 " + String.join("、", r.careTags())));
            });
            sb.append("处置时限：紧急 2 小时响应、一般 24 小时、低 72 小时；办结须上传整改后照片，居民 7 天内复评，逾期视为默认满意。\n");
        } else {
            String cid = s.getCid();
            Map<String, Object> me = items.stream().filter(m -> cid.equals(m.get("cid"))).findFirst().orElse(Map.of());
            sb.append(String.format("本社区：%s，综合 %s（%s），全区第 %s / %d；客观 %s，满意度 %s，处置 %s，活动 %s。\n",
                    me.get("name"), me.get("total"), me.get("grade"), me.get("rank"), items.size(), me.get("obj"), me.get("sat"), me.get("handle"), me.get("act")));
            sb.append("相对区均偏弱的指标：").append(weakText(cid, indName, mean, 3)).append('\n');
            List<Activity> acts = activityRepo.findAll().stream().filter(a -> cid.equals(a.getCid()) && !Boolean.TRUE.equals(a.getCancelled()))
                    .sorted(Comparator.comparing(Activity::getHeldAt, Comparator.nullsLast(Comparator.reverseOrder()))).limit(5).toList();
            sb.append("本社区活动：\n");
            for (Activity a : acts) sb.append(String.format("- %s｜%s｜%s｜%s｜已报名 %d / %s\n", a.getTitle(), a.getHeldAt(), a.getLocation(),
                    a.getStatus(), signupRepo.countByActivityId(a.getId()), a.getCapacity() == null ? "不限" : a.getCapacity()));
            sb.append("社区公告：\n");
            noticeRepo.findByCidOrderByIdDesc(cid).stream().limit(3).forEach(n -> sb.append("- [").append(n.getTag()).append("] ").append(n.getTitle()).append("：").append(cut(n.getContent(), 80)).append('\n'));
            sb.append("这位居民（").append(s.getName()).append("）本人的上报：\n");
            List<Evaluation> mine = evals.stream().filter(e -> Objects.equals(e.getUid(), s.getUid())).limit(6).toList();
            if (mine.isEmpty()) sb.append("- 暂无\n");
            for (Evaluation e : mine) {
                WorkOrder o = e.getOrder() == null ? null : orders.stream().filter(x -> x.getId().equals(e.getOrder())).findFirst().orElse(null);
                sb.append(String.format("- %s %s｜%s｜%s\n", e.getTime(), e.getLoc(),
                        o == null ? "状态：" + e.getStatus() + "（等待工作人员核实）" : "工单 " + o.getId() + " " + o.getStatus() + "，责任人 " + o.getOwner(),
                        o != null && "待复评".equals(o.getStatus()) ? "请在社区端「我的上报」确认办结" : ""));
            }
            sb.append("使用方法：社区首页「随手拍上报」选场景、写描述、至少 1 张照片后提交；「满意度评价」给六微指数打星；活动卡片点「立即报名」。\n");
            if (s.isCommunityAdmin()) {
                Map<String, Object> ov = adminService.overview();
                sb.append("\n【社区管理数据】\n本社区 Top3 短板与建议：\n");
                for (String code : weakCodes(cid, indName.keySet(), mean, 3)) {
                    sb.append("- ").append(code).append(' ').append(indName.get(code)).append("（权重 ").append(indWeight.get(code)).append("）：")
                            .append(advice == null ? "" : advice.path(code).asText("")).append('\n');
                }
                sb.append("整改任务：\n");
                for (Object o : (List<?>) ov.get("tasks")) {
                    Map<?, ?> t = (Map<?, ?>) o;
                    sb.append(String.format("- [%s] %s（%s，截止 %s）：%s%s\n", t.get("status"), t.get("title"), t.get("ind"), t.get("deadline"), cut(String.valueOf(t.get("content")), 80),
                            t.get("feedback") == null ? "" : "｜已反馈：" + cut(String.valueOf(t.get("feedback")), 60)));
                }
                sb.append("关爱台账：\n");
                for (Object o : (List<?>) ov.get("care")) {
                    Map<?, ?> r = (Map<?, ?>) o;
                    sb.append(String.format("- %s（%s，%s）%s｜最近巡访 %s｜%s\n", r.get("name"), r.get("group"), r.get("level"), r.get("note") == null ? "" : r.get("note"),
                            r.get("lastVisit") == null ? "未巡访" : r.get("lastVisit"), Boolean.TRUE.equals(r.get("overdue")) ? "需尽快巡访" : "按周期"));
                }
                sb.append("待建档关爱线索 ").append(((List<?>) ov.get("careLeads")).size()).append(" 条；");
                sb.append("本社区未办结工单 ").append(orders.stream().filter(o -> cid.equals(o.getCid()) && !"已办结".equals(o.getStatus())).count()).append(" 单。\n");
                sb.append("客观数据填报：社区按采集模板填原始数据和佐证，区级总评端审核采纳后才写入得分；管理员本人的满意度评价不计分。\n");
            }
        }
        return sb.toString();
    }

    private Map<String, Double> indMeans(Collection<String> codes) {
        Map<String, double[]> acc = new HashMap<>();
        for (Community c : communityRepo.findAll()) {
            for (CommunityIndicatorScore x : comIndRepo.findByCommunityId(c.getId())) {
                double[] a = acc.computeIfAbsent(x.getCode(), k -> new double[2]);
                a[0] += x.getScore();
                a[1]++;
            }
        }
        Map<String, Double> out = new HashMap<>();
        for (String c : codes) { double[] a = acc.get(c); out.put(c, a == null || a[1] == 0 ? 0 : a[0] / a[1]); }
        return out;
    }

    private List<String> weakCodes(String cid, Collection<String> codes, Map<String, Double> mean, int n) {
        Map<String, Double> sc = new HashMap<>();
        for (CommunityIndicatorScore x : comIndRepo.findByCommunityId(cid)) sc.put(x.getCode(), x.getScore());
        return codes.stream().filter(sc::containsKey)
                .sorted(Comparator.comparingDouble(c -> sc.get(c) - mean.getOrDefault(c, 0.0))).limit(n).toList();
    }

    private String weakText(String cid, Map<String, String> indName, Map<String, Double> mean, int n) {
        Map<String, Double> sc = new HashMap<>();
        for (CommunityIndicatorScore x : comIndRepo.findByCommunityId(cid)) sc.put(x.getCode(), x.getScore());
        return weakCodes(cid, indName.keySet(), mean, n).stream()
                .map(c -> String.format("%s%s %.0f（区均 %.1f）", c, indName.get(c), sc.get(c), mean.get(c)))
                .collect(Collectors.joining("、"));
    }

    private String comName(String cid) {
        return communityRepo.findById(cid == null ? "" : cid).map(Community::getShortName).orElse(cid);
    }

    /* ====================== 知识检索 ====================== */

    private List<KbArticle> retrieve(String q, int n) {
        String t = q.toLowerCase();
        List<KbArticle> all = kbRepo.findAllByOrderBySortAsc();
        record Hit(KbArticle a, int score) { }
        List<Hit> hits = new ArrayList<>();
        for (KbArticle a : all) {
            int sc = 0;
            for (String k : (a.getKeysCsv() == null ? "" : a.getKeysCsv()).split(",")) {
                String kk = k.trim().toLowerCase();
                if (!kk.isEmpty() && t.contains(kk)) sc += 2 + kk.length();
            }
            if (sc > 0) hits.add(new Hit(a, sc));
        }
        hits.sort((x, y) -> y.score() - x.score());
        List<KbArticle> out = new ArrayList<>(hits.stream().limit(n).map(Hit::a).toList());
        return out;
    }

    private String kbText(List<KbArticle> kb) {
        StringBuilder sb = new StringBuilder();
        if (kb.isEmpty()) return "（本问题未匹配到知识库条目，按数据回答）\n";
        for (KbArticle a : kb) sb.append("《").append(a.getQuestion()).append("》").append(cut(strip(a.getAnswer()), 700)).append('\n');
        return sb.toString();
    }

    private List<String> sources(String key, List<KbArticle> kb) {
        List<String> out = new ArrayList<>();
        out.add(switch (key) {
            case "admin" -> "全区实时评分与工单数据";
            case "worker" -> "全区待办工单与待核实上报";
            case "cadmin" -> "本社区评分、整改任务与关爱台账";
            default -> "本社区公开信息与本人上报记录";
        });
        for (KbArticle a : kb) out.add("知识库：" + a.getQuestion());
        return out;
    }

    private static String strip(String html) {
        if (html == null) return "";
        return html.replaceAll("(?i)<br\\s*/?>", "\n").replaceAll("<[^>]+>", "").replace("&nbsp;", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").trim();
    }

    private static String cut(String s, int n) {
        if (s == null) return "";
        return s.length() > n ? s.substring(0, n) + "…" : s;
    }
}
