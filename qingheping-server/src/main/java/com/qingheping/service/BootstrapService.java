package com.qingheping.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.*;
import com.qingheping.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * 读取库内数据并组装成前端约定的 bootstrap 结构（与原 data.js 字段保持一致）。
 */
@Service
@RequiredArgsConstructor
public class BootstrapService {

    private final ObjectMapper mapper;
    private final ChapterRepository chapterRepo;
    private final IndicatorRepository indicatorRepo;
    private final SatIndexRepository satIndexRepo;
    private final CommunityRepository communityRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final CommunitySatScoreRepository comSatRepo;
    private final CommunityChapterScoreRepository comChRepo;
    private final CommunityFactRepository factRepo;
    private final EvaluationRepository evalRepo;
    private final WorkOrderRepository orderRepo;
    private final KbArticleRepository kbRepo;
    private final AppConfigRepository configRepo;
    private final ReviewReminderRepository reminderRepo;
    private final ActivityRepository activityRepo;
    private final ActivitySignupRepository activitySignupRepo;
    private final SatisfactionRatingRepository ratingRepo;
    private final CommunityScoreService scoreService;
    private final com.qingheping.emotion.EmotionService emotionService;
    private final NoticeRepository noticeRepo;

    public Map<String, Object> bootstrap() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("meta", config("meta"));
        out.put("chapters", chapters());
        out.put("indicators", indicators());
        out.put("satIndices", satIndices());
        out.put("communities", communities());
        out.put("evals", evalDtos());
        out.put("orders", orderDtos());
        out.put("delta", deltas());
        out.put("kb", kbDtos());
        out.put("kbSuggestions", config("kbSuggestions"));
        out.put("reportTemplates", config("reportTemplates"));
        out.put("reportHist", config("reportHist"));
        out.put("bsFocus", config("bsFocus"));
        out.put("clients", config("clients"));
        out.put("workerRoles", config("workerRoles"));
        out.put("rsScenes", config("rsScenes"));
        out.put("adviceMap", config("adviceMap"));
        out.put("reminders", reminderDtos());
        out.put("emotionBoard", emotionService.board());
        List<Map<String, Object>> notices = new ArrayList<>();
        for (com.qingheping.entity.Notice n : noticeRepo.findAllByOrderByIdDesc()) {
            Map<String, Object> nm = new LinkedHashMap<>();
            nm.put("id", n.getId()); nm.put("cid", n.getCid()); nm.put("title", n.getTitle()); nm.put("content", n.getContent());
            nm.put("tag", n.getTag()); nm.put("author", n.getAuthor()); nm.put("createdAt", n.getCreatedAt());
            notices.add(nm);
        }
        out.put("notices", notices);
        out.put("activities", activityDtos());
        out.put("ratings", ratingDtos());
        Map<String, Object> board = scoreService.scoreBoard();
        out.put("scoreBoard", board);
        /* 趋势序列：历史点为配置值，最后一个点（当前月 / 当前周）实时取当前综评区均，避免图表与实时分数不一致 */
        out.put("trend", trendWithLive(board));
        out.put("modelConfig", configOrDefault("modelConfig", defaultModelConfig()));
        out.put("gradeThresholds", configOrDefault("gradeThresholds", defaultThresholds()));
        out.put("indicatorVersion", configOrDefault("indicatorVersion", defaultIndicatorVersion()));
        return out;
    }

    /* ---------- 配置读写 ---------- */

    public JsonNode config(String key) {
        AppConfig cfg = configRepo.findById(key).orElse(null);
        if (cfg == null) return mapper.nullNode();
        try {
            return mapper.readTree(cfg.getJsonValue());
        } catch (Exception e) {
            throw new IllegalStateException("配置解析失败: " + key, e);
        }
    }

    public void saveConfig(String key, Object value) {
        try {
            AppConfig cfg = new AppConfig();
            cfg.setConfigKey(key);
            cfg.setJsonValue(mapper.writeValueAsString(value));
            configRepo.save(cfg);
        } catch (Exception e) {
            throw new IllegalStateException("配置保存失败: " + key, e);
        }
    }

    private JsonNode configOrDefault(String key, Object def) {
        JsonNode n = config(key);
        if (n == null || n.isNull() || n.isMissingNode()) return mapper.valueToTree(def);
        return n;
    }

    public static Map<String, Object> defaultModelConfig() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("visionModel", "Qwen2.5-VL-7B（默认）");
        m.put("textModel", "Qwen2.5-14B-Instruct（默认）");
        m.put("confThreshold", 0.75);
        m.put("maxImageSeconds", 8);
        m.put("apiUrl", "https://api.qinghe-eval.local/v1/multimodal");
        m.put("autoManual", true);
        m.put("autoDraft", true);
        m.put("voiceEditable", true);
        m.put("realMap", false);
        return m;
    }

    public static Map<String, Object> defaultThresholds() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("excellent", 85);
        m.put("good", 75);
        m.put("pass", 60);
        m.put("urgentHours", 2);
        m.put("normalHours", 24);
        m.put("lowHours", 72);
        m.put("confirmDays", 7);
        return m;
    }

    public static Map<String, Object> defaultIndicatorVersion() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("version", "v2026.4");
        m.put("publishedAt", "2026-12-21 10:05");
        m.put("publishedBy", "系统");
        return m;
    }

    /** 用当前实时综评区均覆盖趋势序列的最后一个点（m6 当前月 / w12 当前周） */
    @SuppressWarnings("unchecked")
    private JsonNode trendWithLive(Map<String, Object> board) {
        JsonNode node = config("trend");
        if (node == null || !node.isObject()) return node;
        try {
            Object rawItems = board.get("items");
            if (!(rawItems instanceof List<?>) || ((List<?>) rawItems).isEmpty()) return node;
            List<Map<String, Object>> items = (List<Map<String, Object>>) rawItems;
            double obj = 0, sat = 0, handle = 0, act = 0;
            for (Map<String, Object> it : items) {
                obj += ((Number) it.get("obj")).doubleValue();
                sat += ((Number) it.get("sat")).doubleValue();
                handle += ((Number) it.get("handle")).doubleValue();
                act += ((Number) it.get("act")).doubleValue();
            }
            int n = items.size();
            obj = obj / n; sat = sat / n; handle = handle / n; act = act / n;
            double wo = CommunityScoreService.W_OBJ, ws = CommunityScoreService.W_SAT, wh = CommunityScoreService.W_HANDLE, wa = CommunityScoreService.W_ACT;
            double wsum = wo + ws + wh + wa;
            com.fasterxml.jackson.databind.node.ObjectNode root = (com.fasterxml.jackson.databind.node.ObjectNode) node.deepCopy();
            for (String range : new String[] { "m6", "w12" }) {
                JsonNode r = root.get(range);
                if (r instanceof com.fasterxml.jackson.databind.node.ObjectNode ro) {
                    setLast(ro, "obj", Math.round(obj * 10) / 10.0);
                    setLast(ro, "sat", Math.round(sat * 10) / 10.0);
                    /* 综合分按现行口径重算：历史期用当期客观、满意度，处置与活动取本期实时值（历史未留存） */
                    JsonNode oa = ro.get("obj"), sa = ro.get("sat");
                    if (oa instanceof com.fasterxml.jackson.databind.node.ArrayNode oarr && sa instanceof com.fasterxml.jackson.databind.node.ArrayNode sarr) {
                        com.fasterxml.jackson.databind.node.ArrayNode ca = ro.putArray("comp");
                        for (int i = 0; i < oarr.size(); i++) {
                            double v = (oarr.get(i).asDouble() * wo + sarr.get(i).asDouble() * ws + handle * wh + act * wa) / wsum;
                            ca.add(Math.round(v * 10) / 10.0);
                        }
                    }
                }
            }
            return root;
        } catch (Exception e) {
            return node;
        }
    }

    private static void setLast(com.fasterxml.jackson.databind.node.ObjectNode ro, String field, double val) {
        JsonNode arr = ro.get(field);
        if (arr instanceof com.fasterxml.jackson.databind.node.ArrayNode an && an.size() > 0) {
            an.set(an.size() - 1, new com.fasterxml.jackson.databind.node.DoubleNode(val));
        }
    }

    /* ---------- 各数据集 ---------- */

    public List<Map<String, Object>> chapters() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Chapter c : chapterRepo.findAllByOrderBySortAsc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("key", c.getKey());
            m.put("name", c.getName());
            m.put("full", c.getFull());
            m.put("weight", c.getWeight());
            m.put("color", c.getColor());
            list.add(m);
        }
        return list;
    }

    public List<Map<String, Object>> indicators() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Indicator i : indicatorRepo.findAllByOrderBySortAsc()) {
            list.add(indicatorDto(i));
        }
        return list;
    }

    public Map<String, Object> indicatorDto(Indicator i) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("code", i.getCode());
        m.put("ch", i.getCh());
        m.put("name", i.getName());
        m.put("short", i.getShortName());
        m.put("weight", i.getWeight());
        m.put("clause", i.getClause());
        m.put("obs", i.getObs());
        m.put("src", i.getSrc());
        return m;
    }

    public List<Map<String, Object>> satIndices() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (SatIndex s : satIndexRepo.findAllByOrderBySortAsc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("code", s.getCode());
            m.put("name", s.getName());
            m.put("short", s.getShortName());
            m.put("weight", s.getWeight());
            m.put("desc", s.getDesc());
            list.add(m);
        }
        return list;
    }

    public List<Map<String, Object>> communities() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Community c : communityRepo.findAllByOrderByRankAsc()) {
            list.add(communityDto(c));
        }
        return list;
    }

    public Map<String, Object> communityDto(Community c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("name", c.getName());
        m.put("short", c.getShortName());
        m.put("street", c.getStreet());
        m.put("type", c.getType());
        m.put("form", c.getForm());
        m.put("group", c.getGroup());
        m.put("households", c.getHouseholds());
        m.put("year", c.getYear());
        m.put("pub", c.getPub());
        m.put("rank", c.getRank());
        m.put("obj", c.getObj());
        m.put("sat", c.getSat());
        m.put("comp", c.getComp());
        m.put("grade", c.getGrade());

        Map<String, Object> ind = new LinkedHashMap<>();
        for (CommunityIndicatorScore s : comIndRepo.findByCommunityId(c.getId())) ind.put(s.getCode(), s.getScore());
        m.put("ind", ind);

        Map<String, Object> satV = new LinkedHashMap<>();
        for (CommunitySatScore s : comSatRepo.findByCommunityId(c.getId())) satV.put(s.getCode(), s.getScore());
        m.put("satV", satV);

        /* 客观本底与三章得分按当前指标权重实时加权：指标配置页保存权重后立即生效 */
        List<Indicator> inds = indicatorRepo.findAllByOrderBySortAsc();
        double sumSW = 0, sumW = 0;
        Map<String, double[]> chAcc = new LinkedHashMap<>();
        for (Indicator it : inds) {
            Object sc = ind.get(it.getCode());
            if (!(sc instanceof Number sn)) continue;
            double w = it.getWeight();
            sumSW += sn.doubleValue() * w;
            sumW += w;
            double[] acc = chAcc.computeIfAbsent(it.getCh(), k -> new double[2]);
            acc[0] += sn.doubleValue() * w;
            acc[1] += w;
        }
        m.put("obj", sumW > 0 ? Math.round(sumSW / sumW * 10) / 10.0 : c.getObj());

        Map<String, Object> ch = new LinkedHashMap<>();
        for (Chapter chp : chapterRepo.findAllByOrderBySortAsc()) {
            double[] acc = chAcc.get(chp.getKey());
            ch.put(chp.getKey(), acc != null && acc[1] > 0 ? Math.round(acc[0] / acc[1] * 10) / 10.0 : 0d);
        }
        m.put("ch", ch);

        List<Map<String, Object>> facts = new ArrayList<>();
        for (CommunityFact f : factRepo.findByCommunityIdOrderBySortAsc(c.getId())) {
            Map<String, Object> fm = new LinkedHashMap<>();
            fm.put("date", f.getDate());
            fm.put("src", f.getSrc());
            fm.put("title", f.getTitle());
            fm.put("summary", f.getSummary());
            fm.put("tag", f.getTag());
            facts.add(fm);
        }
        m.put("facts", facts);
        return m;
    }

    public Map<String, Object> evalDto(Evaluation e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("cid", e.getCid());
        m.put("loc", e.getLoc());
        m.put("ind", e.getInd());
        m.put("pol", e.getPol());
        m.put("conf", e.getConf());
        m.put("risk", e.getRisk());
        m.put("scene", e.getScene());
        m.put("art", e.getArt());
        m.put("channel", e.getChannel());
        m.put("time", e.getTime());
        m.put("status", e.getStatus());
        m.put("order", e.getOrder());
        m.put("text", e.getText());
        m.put("ai", e.getAi());
        m.put("aiEngine", e.getAiEngine() == null ? "" : e.getAiEngine());
        m.put("suggest", e.getSuggest());
        m.put("photos", parsePhotos(e.getPhotos()));
        m.put("uid", e.getUid());
        m.put("reporter", e.getReporter());
        m.put("mood", emotionService.dto(e));
        return m;
    }

    /** 解析照片 JSON 数组，异常或空值统一返回空列表 */
    public List<String> parsePhotos(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return mapper.readValue(json, new TypeReference<List<String>>() { });
        } catch (Exception e) {
            return List.of();
        }
    }

    public List<Map<String, Object>> evalDtos() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Evaluation e : evalRepo.findAllByOrderByTimeDescIdDesc()) list.add(evalDto(e));
        return list;
    }

    public Map<String, Object> orderDto(WorkOrder o) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", o.getId());
        m.put("cid", o.getCid());
        m.put("loc", o.getLoc());
        m.put("ind", o.getInd());
        m.put("urgent", o.getUrgent());
        m.put("status", o.getStatus());
        m.put("remaining", o.getRemaining());
        m.put("created", o.getCreated());
        m.put("deadline", o.getDeadline());
        m.put("unit", o.getUnit());
        m.put("owner", o.getOwner());
        m.put("grid", o.getGrid());
        m.put("source", o.getSource());
        m.put("scoreBefore", o.getScoreBefore());
        m.put("scoreAfter", o.getScoreAfter());
        m.put("art", o.getArt());
        m.put("rawText", o.getRawText());
        m.put("aiScene", o.getAiScene());
        m.put("aiConf", o.getAiConf());
        m.put("aiSuggest", o.getAiSuggest());
        m.put("reply", o.getReply());
        m.put("accepted", o.getAccepted());
        m.put("closed", o.getClosed());
        m.put("reviewed", o.getReviewed());
        m.put("confirmDays", o.getConfirmDays());
        m.put("totalDays", o.getTotalDays());
        m.put("photos", parsePhotos(o.getPhotos()));
        m.put("afterPhotos", parsePhotos(o.getAfterPhotos()));
        m.put("afterCheck", o.getAfterCheck() == null ? "" : o.getAfterCheck());
        m.put("afterCheckPassed", o.getAfterCheckPassed());
        m.put("afterCheckEngine", o.getAfterCheckEngine() == null ? "" : o.getAfterCheckEngine());
        m.put("careNote", o.getCareNote() == null ? "" : o.getCareNote());
        m.put("careTags", o.getCareTags() == null || o.getCareTags().isBlank() ? List.of() : List.of(o.getCareTags().split(",")));
        return m;
    }

    public List<Map<String, Object>> orderDtos() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (WorkOrder o : orderRepo.findAllByOrderBySortNoAsc()) list.add(orderDto(o));
        return list;
    }

    /** 复评提醒：居民端按 cid 取自己的待确认提醒 */
    public List<Map<String, Object>> reminderDtos() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (ReviewReminder r : reminderRepo.findAllByOrderByIdDesc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("orderId", r.getOrderId());
            m.put("cid", r.getCid());
            m.put("fromName", r.getFromName());
            m.put("fromRole", r.getFromRole());
            m.put("note", r.getNote());
            m.put("createdAt", r.getCreatedAt());
            m.put("status", r.getStatus());
            m.put("handledAt", r.getHandledAt());
            list.add(m);
        }
        return list;
    }

    public Map<String, Object> deltas() {
        Map<String, Object> d = new LinkedHashMap<>();
        for (Community c : communityRepo.findAllByOrderByRankAsc()) d.put(c.getId(), c.getDelta());
        return d;
    }

    /** 社区活动（含报名人数与已报名居民 uid 列表） */
    public Map<String, Object> activityDto(Activity a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("cid", a.getCid());
        m.put("title", a.getTitle());
        m.put("category", a.getCategory());
        m.put("cover", a.getCover());
        m.put("summary", a.getSummary());
        m.put("heldAt", a.getHeldAt());
        m.put("location", a.getLocation());
        m.put("host", a.getHost());
        /* 对外状态按时间与下架标记实时推导：报名中 / 进行中 / 已举办 / 已下架 */
        m.put("status", ActivityService.effectiveStatus(a));
        m.put("storedStatus", a.getStatus());
        m.put("cancelled", Boolean.TRUE.equals(a.getCancelled()));
        m.put("capacity", a.getCapacity());
        m.put("createdAt", a.getCreatedAt());
        m.put("updatedAt", a.getUpdatedAt());
        List<Long> uids = new ArrayList<>();
        for (ActivitySignup s : activitySignupRepo.findByActivityIdOrderByIdAsc(a.getId())) uids.add(s.getAccountId());
        m.put("signupUids", uids);
        m.put("signupCount", uids.size());
        return m;
    }

    public List<Map<String, Object>> activityDtos() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Activity a : activityRepo.findAllByOrderByHeldAtDescIdDesc()) list.add(activityDto(a));
        return list;
    }

    public List<Map<String, Object>> activityDtos(String cid) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Activity a : activityRepo.findByCidOrderByHeldAtDescIdDesc(cid)) list.add(activityDto(a));
        return list;
    }

    /** 居民满意度评价提交记录（供居民端回显「已提交」与后台统计） */
    public List<Map<String, Object>> ratingDtos() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (SatisfactionRating r : ratingRepo.findAll()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("uid", r.getUid());
            m.put("cid", r.getCid());
            m.put("excluded", Boolean.TRUE.equals(r.getExcluded()));
            Object scores;
            try {
                scores = mapper.readTree(r.getScoresJson());
            } catch (Exception e) {
                scores = null;
            }
            m.put("scores", scores);
            m.put("createdAt", r.getCreatedAt());
            list.add(m);
        }
        return list;
    }

    public List<Map<String, Object>> kbDtos() {
        Map<String, Object> board = null;
        List<Map<String, Object>> list = new ArrayList<>();
        for (KbArticle k : kbRepo.findAllByOrderBySortAsc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            List<String> keys = new ArrayList<>();
            if (k.getKeysCsv() != null) {
                for (String s : k.getKeysCsv().split(",")) if (!s.isBlank()) keys.add(s.trim());
            }
            m.put("keys", keys);
            m.put("q", k.getQuestion());
            String answer = k.getAnswer();
            String q = k.getQuestion() == null ? "" : k.getQuestion();
            if (q.contains("综合得分是怎么计算的") || q.contains("综合评价等级如何划分")) {
                if (board == null) board = scoreService.scoreBoard();
                String live = liveScoreKbAnswer(q, board);
                if (live != null) answer = live;
            }
            m.put("answer", answer);
            try {
                m.put("sources", mapper.readTree(k.getSourcesJson()));
                m.put("cases", mapper.readTree(k.getCasesJson()));
            } catch (Exception e) {
                m.put("sources", List.of());
                m.put("cases", List.of());
            }
            list.add(m);
        }
        return list;
    }

    /** 综评口径类知识问答：示例数字按当前实时综评生成，避免硬编码分数过期 */
    @SuppressWarnings("unchecked")
    private String liveScoreKbAnswer(String question, Map<String, Object> board) {
        Object rawItems = board.get("items");
        if (!(rawItems instanceof List<?> raw) || raw.isEmpty()) return null;
        List<Map<String, Object>> items = (List<Map<String, Object>>) raw;
        Map<String, Object> top = items.get(0);
        final String cite = "<i class=\"cite-ref\" data-src=\"s1\">[1]</i>";
        if (question.contains("综合得分是怎么计算的")) {
            Map<String, Object> parts = (Map<String, Object>) top.get("parts");
            Map<String, Object> ps = (Map<String, Object>) parts.get("sat");
            Map<String, Object> ph = (Map<String, Object>) parts.get("handle");
            String satNote = "live".equals(ps.get("source"))
                    ? "（实时样本 " + ps.get("samples") + " 份）"
                    : "（快照回落）";
            String handleNote = "none".equals(ph.get("source")) ? "（暂无工单，按中性分 85 计）" : "";
            return "综合得分采用「客观本底 + 实时业务数据」四维加权口径："
                    + "<strong>综合分 = 55% × 客观本底 + 20% × 居民满意度 + 15% × 处置响应 + 10% × 活动参与</strong>。<br><br>"
                    + "· <strong>客观本底</strong>：三章十六项客观指标加权得分（2026Q4 评价批次快照，满分 100）；<br>"
                    + "· <strong>居民满意度</strong>：居民在社区端提交的六微指数打星按权重折算为百分制，同一居民重复提交按最新一份覆盖；暂无实时样本时回落快照满意度；<br>"
                    + "· <strong>处置响应</strong>：工单按状态赋分（已办结 100、待复评 90、办理中 75、待响应 60）取平均，无工单按 85 分中性分计；<br>"
                    + "· <strong>活动参与</strong>：20 分基础 + 活动覆盖（场次 × 8，上限 40）+ 报名参与（人次 × 10，上限 40）。<br><br>"
                    + "以当前" + top.get("short") + "社区为例：客观 " + n1(top.get("obj")) + "×55% + 满意度 " + n1(top.get("sat")) + "×20%" + satNote
                    + " + 处置 " + n1(top.get("handle")) + "×15%" + handleNote + " + 活动 " + n1(top.get("act")) + "×10% = <strong>" + n1(top.get("total")) + "</strong> 分。"
                    + "满意度、处置、活动三项随 MySQL 业务数据实时变化，区级总评端与社区端读取同一口径。" + cite;
        }
        double sum = 0;
        List<String> segs = new ArrayList<>();
        for (Map<String, Object> it : items) {
            segs.add(it.get("short") + " " + n1(it.get("total")) + "（" + it.get("grade") + "）");
            sum += num(it.get("total"));
        }
        double avg = Math.round(sum / items.size() * 10) / 10.0;
        return "按综合得分分为四档：<strong>优秀 ≥ 85，良好 75—85，合格 60—75，待提升 &lt; 60</strong>。"
                + "等级与排名由后端按当前库内数据实时计算：以当前数据为例，" + String.join("、", segs)
                + "，区均综合分约 " + String.format(Locale.ROOT, "%.1f", avg) + "。"
                + "居民提交满意度、工作人员办结工单或社区发布活动后，分数与排名会随下一次读取立即变化。" + cite;
    }

    private static String n1(Object v) {
        return v instanceof Number n ? String.format(Locale.ROOT, "%.1f", n.doubleValue()) : String.valueOf(v);
    }

    private static double num(Object v) {
        return v instanceof Number n ? n.doubleValue() : 0d;
    }
}
