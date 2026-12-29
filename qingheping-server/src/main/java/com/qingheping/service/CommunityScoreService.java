package com.qingheping.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.Activity;
import com.qingheping.entity.Community;
import com.qingheping.entity.CommunityIndicatorScore;
import com.qingheping.entity.CommunitySatScore;
import com.qingheping.entity.Indicator;
import com.qingheping.entity.SatIndex;
import com.qingheping.entity.SatisfactionRating;
import com.qingheping.entity.WorkOrder;
import com.qingheping.repository.ActivityRepository;
import com.qingheping.repository.ActivitySignupRepository;
import com.qingheping.repository.AppConfigRepository;
import com.qingheping.repository.CommunityIndicatorScoreRepository;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.repository.CommunitySatScoreRepository;
import com.qingheping.repository.EvaluationRepository;
import com.qingheping.repository.IndicatorRepository;
import com.qingheping.repository.SatIndexRepository;
import com.qingheping.repository.SatisfactionRatingRepository;
import com.qingheping.repository.WorkOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 社区综合评价（实时）：
 * 综合分 = 客观本底 × 55% + 居民满意度 × 20% + 处置响应 × 15% + 活动参与 × 10%。
 * <p>
 * - 客观本底：2026Q4 评价批次的十六项客观指标加权得分（评价批次快照）；
 * - 居民满意度：qh_satisfaction_rating 实时样本按六微指数权重折算百分制，无实时样本时回落快照满意度；
 * - 处置响应：qh_work_order 按状态赋分（已办结 100 / 待复评 90 / 办理中 75 / 待响应 60）取平均，无工单按 85 分中性分计；
 * - 活动参与：20 分基础 + 活动覆盖（场次 × 8，上限 40）+ 报名参与（人次 × 10，上限 40）。
 * <p>
 * 管理端（区级总评端）与社区端读取同一份实时结果：居民提交满意度、工作人员办结工单、
 * 社区发布活动或居民报名后，总分、等级与排名会随下一次读取立即变化。
 */
@Service
@RequiredArgsConstructor
public class CommunityScoreService {

    public static final double W_OBJ = 55;
    public static final double W_SAT = 20;
    public static final double W_HANDLE = 15;
    public static final double W_ACT = 10;
    private static final double NEUTRAL_HANDLE = 85;

    private static final Map<String, Double> ORDER_POINTS = Map.of(
            "已办结", 100d, "待复评", 90d, "办理中", 75d, "待响应", 60d);

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final CommunityRepository communityRepo;
    private final CommunitySatScoreRepository comSatRepo;
    private final SatIndexRepository satIndexRepo;
    private final IndicatorRepository indicatorRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final AppConfigRepository configRepo;
    private final SatisfactionRatingRepository ratingRepo;
    private final WorkOrderRepository orderRepo;
    private final ActivityRepository activityRepo;
    private final ActivitySignupRepository signupRepo;
    private final EvaluationRepository evalRepo;
    private final ObjectMapper mapper;

    public Map<String, Object> scoreBoard() {
        List<SatIndex> indices = satIndexRepo.findAllByOrderBySortAsc();
        List<Community> communities = communityRepo.findAllByOrderByRankAsc();
        List<Indicator> inds = indicatorRepo.findAllByOrderBySortAsc();
        double[] gradeCuts = gradeCuts();

        /* 1. 实时满意度样本：按 cid + 六微指数代号累计 [得分和, 样本数]（单指数百分制 = 星级 × 20） */
        Map<String, Map<String, double[]>> liveRatings = new HashMap<>();
        Map<String, Integer> ratingSamples = new HashMap<>();
        for (SatisfactionRating r : ratingRepo.findAll()) {
            String cid = r.getCid();
            if (Boolean.TRUE.equals(r.getExcluded())) continue;
            if (cid == null || r.getScoresJson() == null || r.getScoresJson().isBlank()) continue;
            JsonNode scores;
            try {
                scores = mapper.readTree(r.getScoresJson());
            } catch (Exception e) {
                continue;
            }
            if (scores == null || !scores.isObject()) continue;
            boolean counted = false;
            for (SatIndex s : indices) {
                JsonNode v = scores.path(s.getCode());
                if (!v.isNumber()) continue;
                double pct = Math.max(0, Math.min(5, v.asDouble())) * 20;
                double[] acc = liveRatings.computeIfAbsent(cid, k -> new HashMap<>())
                        .computeIfAbsent(s.getCode(), k -> new double[2]);
                acc[0] += pct;
                acc[1] += 1;
                counted = true;
            }
            if (counted) ratingSamples.merge(cid, 1, Integer::sum);
        }

        /* 2. 工单：按社区统计总量、已办结数与处置响应分 */
        Map<String, Integer> orderTotal = new HashMap<>();
        Map<String, Integer> orderDone = new HashMap<>();
        Map<String, Double> orderPointSum = new HashMap<>();
        List<WorkOrder> orders = orderRepo.findAllByOrderBySortNoAsc();
        for (WorkOrder o : orders) {
            if (o.getCid() == null) continue;
            orderTotal.merge(o.getCid(), 1, Integer::sum);
            if ("已办结".equals(o.getStatus())) orderDone.merge(o.getCid(), 1, Integer::sum);
            orderPointSum.merge(o.getCid(), ORDER_POINTS.getOrDefault(o.getStatus(), 70d), Double::sum);
        }

        /* 3. 活动与报名：按社区统计活动场次与报名人次 */
        Map<String, Integer> actCount = new HashMap<>();
        Map<String, Integer> signupCount = new HashMap<>();
        List<Activity> activities = activityRepo.findAllByOrderByHeldAtDescIdDesc();
        for (Activity a : activities) {
            /* 已下架活动不计入活动参与分（对应报名人次也不计） */
            if (a.getCid() == null || Boolean.TRUE.equals(a.getCancelled())) continue;
            actCount.merge(a.getCid(), 1, Integer::sum);
            int n = signupRepo.findByActivityIdOrderByIdAsc(a.getId()).size();
            signupCount.merge(a.getCid(), n, Integer::sum);
        }

        /* 4. 居民评价条数（按社区） */
        Map<String, Integer> evalCount = new HashMap<>();
        evalRepo.findAllByOrderByTimeDescIdDesc().forEach(e -> {
            if (e.getCid() != null) evalCount.merge(e.getCid(), 1, Integer::sum);
        });

        /* 5. 逐社区计算四项分值与总分 */
        List<Map<String, Object>> items = new ArrayList<>();
        for (Community c : communities) {
            String cid = c.getId();
            Map<String, Double> snapSat = new LinkedHashMap<>();
            for (CommunitySatScore s : comSatRepo.findByCommunityId(cid)) snapSat.put(s.getCode(), s.getScore());

            Map<String, double[]> live = liveRatings.get(cid);
            boolean satLive = live != null && !live.isEmpty() && ratingSamples.getOrDefault(cid, 0) > 0;

            Map<String, Object> satV = new LinkedHashMap<>();
            double sat;
            if (satLive) {
                double weighted = 0;
                double wSum = 0;
                for (SatIndex s : indices) {
                    double[] acc = live.get(s.getCode());
                    double v = (acc != null && acc[1] > 0) ? acc[0] / acc[1] : snapSat.getOrDefault(s.getCode(), 0d);
                    v = round1(v);
                    satV.put(s.getCode(), v);
                    weighted += s.getWeight() * v;
                    wSum += s.getWeight();
                }
                sat = wSum > 0 ? round1(weighted / wSum) : round1(c.getSat());
            } else {
                satV.putAll(snapSat);
                sat = round1(c.getSat());
            }

            /* 客观本底：按当前指标权重对全部指标快照分实时加权（指标配置页改权重后总分、等级、排名同步变化） */
            double sumSW = 0, sumW = 0;
            for (CommunityIndicatorScore s : comIndRepo.findByCommunityId(cid)) {
                Indicator it = inds.stream().filter(x -> x.getCode().equals(s.getCode())).findFirst().orElse(null);
                if (it == null) continue;
                sumSW += s.getScore() * it.getWeight();
                sumW += it.getWeight();
            }
            double obj = sumW > 0 ? round1(sumSW / sumW) : round1(c.getObj());

            int oTotal = orderTotal.getOrDefault(cid, 0);
            double handle;
            String handleSource;
            if (oTotal > 0) {
                handle = round1(orderPointSum.getOrDefault(cid, 0d) / oTotal);
                handleSource = "live";
            } else {
                handle = NEUTRAL_HANDLE;
                handleSource = "none";
            }

            int aCnt = actCount.getOrDefault(cid, 0);
            int sCnt = signupCount.getOrDefault(cid, 0);
            double act = round1(Math.min(100, 20 + Math.min(40, aCnt * 8) + Math.min(40, sCnt * 10)));

            double total = round1(obj * W_OBJ / 100 + sat * W_SAT / 100 + handle * W_HANDLE / 100 + act * W_ACT / 100);

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("cid", cid);
            m.put("name", c.getName());
            m.put("short", c.getShortName());
            m.put("total", total);
            m.put("grade", gradeOf(total, gradeCuts));
            m.put("obj", obj);
            m.put("sat", sat);
            m.put("handle", handle);
            m.put("act", act);
            m.put("satV", satV);

            Map<String, Object> parts = new LinkedHashMap<>();
            parts.put("obj", part(obj, W_OBJ, "snapshot", "2026Q4 评价批次 · " + inds.size() + " 项指标", Map.of()));
            parts.put("sat", part(sat, W_SAT, satLive ? "live" : "snapshot",
                    satLive ? "居民实时样本 " + ratingSamples.getOrDefault(cid, 0) + " 份" : "暂无实时样本 · 使用快照",
                    Map.of("samples", ratingSamples.getOrDefault(cid, 0))));
            parts.put("handle", part(handle, W_HANDLE, handleSource,
                    oTotal > 0 ? "工单 " + oTotal + " 单 · 已办结 " + orderDone.getOrDefault(cid, 0) + " 单" : "暂无工单 · 按中性分 85 计",
                    Map.of("orders", oTotal, "done", orderDone.getOrDefault(cid, 0))));
            parts.put("act", part(act, W_ACT, "live",
                    "活动 " + aCnt + " 场 · 报名 " + sCnt + " 人次",
                    Map.of("activities", aCnt, "signups", sCnt)));
            m.put("parts", parts);

            Map<String, Object> counts = new LinkedHashMap<>();
            counts.put("ratings", ratingSamples.getOrDefault(cid, 0));
            counts.put("orders", oTotal);
            counts.put("ordersDone", orderDone.getOrDefault(cid, 0));
            counts.put("activities", aCnt);
            counts.put("signups", sCnt);
            counts.put("evals", evalCount.getOrDefault(cid, 0));
            m.put("counts", counts);

            items.add(m);
        }

        /* 6. 排序与名次：总分降序，同分先比客观本底，再按社区编号稳定排序 */
        items.sort(Comparator
                .comparing((Map<String, Object> m) -> (Double) m.get("total")).reversed()
                .thenComparing(m -> (Double) m.get("obj"), Comparator.reverseOrder())
                .thenComparing(m -> (String) m.get("cid")));
        for (int i = 0; i < items.size(); i++) items.get(i).put("rank", i + 1);

        Map<String, Object> weights = new LinkedHashMap<>();
        weights.put("obj", W_OBJ);
        weights.put("sat", W_SAT);
        weights.put("handle", W_HANDLE);
        weights.put("act", W_ACT);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("weights", weights);
        out.put("formula", "综合分 = 客观本底×55% + 居民满意度×20% + 处置响应×15% + 活动参与×10%");
        out.put("note", "满意度、处置响应、活动参与按 MySQL 实时数据计算；客观本底为 2026Q4 评价批次快照（" + indicatorRepo.count() + " 项指标）");
        out.put("generatedAt", LocalDateTime.now().format(TS));
        out.put("items", items);
        return out;
    }

    private static Map<String, Object> part(double score, double weight, String source, String label, Map<String, Object> extra) {
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("score", score);
        p.put("weight", weight);
        p.put("source", source);
        p.put("label", label);
        p.putAll(extra);
        return p;
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }

    /** 等级阈值从 qh_app_config.gradeThresholds 读取（区级总评端保存后即时生效），缺省 85 / 75 / 60 */
    private double[] gradeCuts() {
        double ex = 85, good = 75, pass = 60;
        try {
            var cfg = configRepo.findById("gradeThresholds").orElse(null);
            if (cfg != null) {
                JsonNode n = mapper.readTree(cfg.getJsonValue());
                if (n.path("excellent").isNumber()) ex = n.path("excellent").asDouble();
                if (n.path("good").isNumber()) good = n.path("good").asDouble();
                if (n.path("pass").isNumber()) pass = n.path("pass").asDouble();
            }
        } catch (Exception ignored) {
        }
        return new double[] { ex, good, pass };
    }

    private static String gradeOf(double total, double[] cuts) {
        if (total >= cuts[0]) return "优秀";
        if (total >= cuts[1]) return "良好";
        if (total >= cuts[2]) return "合格";
        return "待提升";
    }
}
