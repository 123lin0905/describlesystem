package com.qingheping.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.Account;
import com.qingheping.entity.AppConfig;
import com.qingheping.entity.Community;
import com.qingheping.entity.CommunityIndicatorScore;
import com.qingheping.entity.Evaluation;
import com.qingheping.entity.Indicator;
import com.qingheping.entity.WorkOrder;
import com.qingheping.repository.*;
import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.security.ForbiddenException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 评价中心业务：居民上报创建评价、人工修正、核实转工单。
 */
@Service
@RequiredArgsConstructor
public class EvaluationService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final EvaluationRepository evalRepo;
    private final WorkOrderRepository orderRepo;
    private final CommunityRepository communityRepo;
    private final CommunityIndicatorScoreRepository comIndRepo;
    private final IndicatorRepository indicatorRepo;
    private final BootstrapService bootstrap;
    private final ObjectMapper mapper;
    private final AccountRepository accountRepo;
    private final AppConfigRepository configRepo;
    private final AuditService audit;
    private final com.qingheping.emotion.EmotionService emotionService;
    private final com.qingheping.ai.RecognizeService recognizer;

    /** 居民随手拍 / 语音上报：生成待立案评价 */
    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        LocalDateTime now = LocalDateTime.now();
        String prefix = "EV" + now.format(DAY);
        int max = 12;
        for (Evaluation e : evalRepo.findAll()) {
            if (e.getId().startsWith(prefix)) {
                try {
                    max = Math.max(max, Integer.parseInt(e.getId().substring(prefix.length())));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        Evaluation e = new Evaluation();
        e.setId(prefix + String.format("%04d", max + 1));
        e.setCid(str(body.get("cid"), "hhc"));
        /* 上报人与所属社区一律取自登录会话，忽略前端传入的 uid / cid，防止冒用他人名义上报 */
        AuthSession session = AuthContext.require();
        e.setUid(session.getUid());
        e.setReporter(session.getName());
        if (session.getCid() != null && !session.getCid().isBlank()) e.setCid(session.getCid());
        e.setLoc(str(body.get("loc"), ""));
        e.setInd(str(body.get("ind"), "A3"));
        e.setPol(num(body.get("pol"), -2).intValue());
        e.setConf(num(body.get("conf"), 0.8));
        e.setRisk(str(body.get("risk"), "中"));
        e.setScene(str(body.get("scene"), "其他"));
        e.setArt(str(body.get("art"), "generic"));
        e.setChannel(str(body.get("channel"), "随手拍"));
        e.setTime(now.format(MIN));
        e.setStatus("待立案");
        e.setText(str(body.get("text"), ""));
        e.setAi(str(body.get("ai"), ""));
        e.setSuggest(str(body.get("suggest"), ""));
        e.setPhotos(photoJson(body.get("photos")));
        /* 场景识别与指标映射：后端重新识别（与居民端预识别共用缓存），不信任前端传入的结果 */
        List<String> photoList = new ArrayList<>();
        try { if (e.getPhotos() != null) photoList = mapper.readValue(e.getPhotos(), new com.fasterxml.jackson.core.type.TypeReference<List<String>>() { }); } catch (Exception ignored) { }
        Map<String, Object> rec = recognizer.recognize(e.getText(), e.getLoc(), photoList, str(body.get("hint"), ""));
        e.setInd(String.valueOf(rec.get("ind")));
        e.setPol(((Number) rec.get("pol")).intValue());
        e.setConf(((Number) rec.get("conf")).doubleValue());
        e.setRisk(String.valueOf(rec.get("risk")));
        e.setScene(String.valueOf(rec.get("category")));
        e.setArt(String.valueOf(rec.get("art")));
        e.setAi(String.valueOf(rec.get("ai")));
        e.setSuggest(String.valueOf(rec.get("suggest")));
        e.setAiEngine(String.valueOf(rec.get("engine")));
        /* 识别把握低于阈值且开启「低置信度转人工复核」时，先进入待复核 */
        try {
            AppConfig mc = configRepo.findById("modelConfig").orElse(null);
            if (mc != null) {
                com.fasterxml.jackson.databind.JsonNode n = mapper.readTree(mc.getJsonValue());
                double th = n.path("confThreshold").asDouble(0.75);
                if (n.path("autoManual").asBoolean(true) && e.getConf() < th) e.setStatus("待复核");
            }
        } catch (Exception ignored) {
        }
        /* 情绪与关爱识别 */
        com.qingheping.emotion.EmotionResult mood = emotionService.apply(e);
        evalRepo.save(e);
        audit.log("提交随手拍上报", e.getId(), "社区 " + e.getCid() + " · " + e.getLoc() + " · 指标 " + e.getInd() + " · 极性 " + e.getPol() + " · 情绪 " + mood.emotion() + "(" + mood.level() + ")" + (mood.careTags().isEmpty() ? "" : " · 关爱对象 " + String.join("、", mood.careTags())));
        return bootstrap.evalDto(e);
    }

    /** 校验并序列化上传照片路径（仅接受 /api/files 返回的 /uploads/** 相对路径，最多 4 张） */
    private String photoJson(Object raw) {
        if (!(raw instanceof Collection<?> col)) return null;
        List<String> list = new ArrayList<>();
        for (Object o : col) {
            String u = o == null ? "" : String.valueOf(o).trim();
            if (u.startsWith("/uploads/") && !u.contains("..") && u.length() <= 200 && list.size() < 4) {
                list.add(u);
            }
        }
        if (list.isEmpty()) return null;
        try {
            return mapper.writeValueAsString(list);
        } catch (Exception ex) {
            return null;
        }
    }

    /** 人工修正指标映射 / 情感极性，或采纳评价 */
    @Transactional
    public Map<String, Object> update(String id, Map<String, Object> body) {
        Evaluation e = evalRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("评价不存在: " + id));
        requireOwnCommunity(e);
        if (body.containsKey("ind") || body.containsKey("pol")) {
            if (body.containsKey("ind")) e.setInd(str(body.get("ind"), e.getInd()));
            if (body.containsKey("pol")) e.setPol(num(body.get("pol"), e.getPol()).intValue());
            Indicator it = indicatorRepo.findById(e.getInd()).orElse(null);
            String indName = it == null ? e.getInd() : it.getName();
            e.setAi("人工修正：指标映射为「" + indName + "」（" + e.getInd() + "），情感极性为 "
                    + (e.getPol() >= 1 ? "正向" : "负向") + "。");
        }
        if (body.containsKey("status")) e.setStatus(str(body.get("status"), e.getStatus()));
        evalRepo.save(e);
        audit.log("修改评价", e.getId(), "指标 " + e.getInd() + " · 情感极性 " + e.getPol() + " · 状态 " + e.getStatus());
        return bootstrap.evalDto(e);
    }

    /** 核实 / 转办：评价生成工单并回填关联关系 */
    @Transactional
    public Map<String, Object> convert(String id, Map<String, Object> body) {
        Evaluation e = evalRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("评价不存在: " + id));
        requireOwnCommunity(e);
        if (e.getOrder() != null) {
            WorkOrder exists = orderRepo.findById(e.getOrder()).orElse(null);
            if (exists != null) return result(e, exists);
        }
        Community c = communityRepo.findById(e.getCid()).orElseThrow(() -> new IllegalArgumentException("社区不存在: " + e.getCid()));
        String urgent = "高".equals(e.getRisk()) ? "紧急" : "中".equals(e.getRisk()) ? "一般" : "低";
        /* 关爱优先：涉及独居老人、留守儿童、残疾人或居民求助 / 无助时，紧急度上调一级 */
        com.qingheping.emotion.EmotionResult mood = emotionService.resultOf(e);
        String[] care = emotionService.carePriority(mood, urgent);
        urgent = care[0];
        /* 工单响应时限读取 qh_app_config.gradeThresholds（默认 紧急 2h / 一般 24h / 低风险 72h） */
        double uh = 2, nh = 24, lh = 72;
        try {
            AppConfig cfg = configRepo.findById("gradeThresholds").orElse(null);
            if (cfg != null) {
                com.fasterxml.jackson.databind.JsonNode n = mapper.readTree(cfg.getJsonValue());
                if (n.path("urgentHours").isNumber()) uh = n.path("urgentHours").asDouble();
                if (n.path("normalHours").isNumber()) nh = n.path("normalHours").asDouble();
                if (n.path("lowHours").isNumber()) lh = n.path("lowHours").asDouble();
            }
        } catch (Exception ignored) {
        }
        long secs = "紧急".equals(urgent) ? Math.round(uh * 3600) : "一般".equals(urgent) ? Math.round(nh * 3600) : Math.round(lh * 3600);
        int confirmDays = thresholdInt("confirmDays", 7);

        String defaultOwner = Map.of("gst", "林澜", "al", "王磊", "yj", "周宁", "xq", "李敏", "hg", "赵强", "hhc", "陈雪")
                .getOrDefault(e.getCid(), "网格员");
        AuthSession who = AuthContext.require();
        String owner = body.get("owner") != null ? String.valueOf(body.get("owner"))
                : (who.isWorker() ? who.getName() : defaultOwner);
        String unit = body.get("unit") != null ? String.valueOf(body.get("unit")) : c.getName() + "居委会 · 责任网格";
        String grid = body.get("grid") != null ? String.valueOf(body.get("grid"))
                : c.getShortName() + "社区网格 0" + ((e.getInd().charAt(1) - '0') % 4 + 1);

        int base = 74;
        for (CommunityIndicatorScore s : comIndRepo.findByCommunityId(e.getCid())) {
            if (s.getCode().equals(e.getInd())) base = (int) Math.round(s.getScore());
        }

        int maxSeq = 42;
        for (WorkOrder o : orderRepo.findAll()) {
            int p = o.getId().lastIndexOf('-');
            if (o.getId().startsWith("WO") && p > 0) {
                try {
                    maxSeq = Math.max(maxSeq, Integer.parseInt(o.getId().substring(p + 1)));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        int minSort = 0;
        for (WorkOrder o : orderRepo.findAll()) minSort = Math.min(minSort, o.getSortNo());

        WorkOrder o = new WorkOrder();
        o.setId("WO" + LocalDateTime.now().format(DAY) + "-" + String.format("%04d", maxSeq + 1));
        o.setCid(e.getCid());
        o.setLoc(e.getLoc());
        o.setInd(e.getInd());
        o.setUrgent(urgent);
        o.setStatus("待响应");
        o.setRemaining(secs);
        o.setCreated(LocalDateTime.now().format(MIN));
        o.setDeadline(urgent + " · 限 " + Math.round(secs / 3600.0) + " 小时内响应");
        o.setUnit(unit);
        o.setOwner(owner);
        o.setGrid(grid);
        o.setSource(e.getId());
        o.setScoreBefore(base);
        o.setScoreAfter(Math.min(100, base + 5));
        o.setArt(e.getArt());
        o.setPhotos(e.getPhotos());
        o.setRawText(e.getText());
        o.setAiScene(e.getScene());
        o.setAiConf(e.getConf());
        o.setAiSuggest(e.getSuggest());
        o.setReply("");
        o.setConfirmDays(confirmDays);
        o.setCareNote(care[1]);
        o.setCareTags(String.join(",", mood.careTags()));
        o.setSortNo(minSort - 1);
        orderRepo.save(o);

        e.setStatus("已转工单");
        e.setOrder(o.getId());
        evalRepo.save(e);
        audit.log("核实并转工单", e.getId() + " → " + o.getId(),
                "责任人 " + owner + " · " + unit + " · " + o.getGrid() + " · 紧急程度 " + urgent + (care[1].isEmpty() ? "" : " · " + care[1]));
        return result(e, o);
    }

    /** 评价核实与转办：区级总评端与工作人员端可处理全部社区 */
    private void requireOwnCommunity(Evaluation e) {
        AuthSession s = AuthContext.require();
        /* 工作人员端为区级职能部门 / 街道工作人员，统一受理全部社区的问题；居民与社区管理员不能核实转办 */
        if (s.isResident()) throw new ForbiddenException("社区端账号不能核实或转办评价，由工作人员端统一受理");
    }

    private Map<String, Object> result(Evaluation e, WorkOrder o) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("eval", bootstrap.evalDto(e));
        out.put("order", bootstrap.orderDto(o));
        return out;
    }

    private int thresholdInt(String field, int def) {
        try {
            AppConfig cfg = configRepo.findById("gradeThresholds").orElse(null);
            if (cfg != null) {
                com.fasterxml.jackson.databind.JsonNode n = mapper.readTree(cfg.getJsonValue());
                if (n.path(field).isNumber()) return n.path(field).asInt();
            }
        } catch (Exception ignored) {
        }
        return def;
    }

    private static String str(Object v, String def) {
        return v == null ? def : String.valueOf(v);
    }

    private static Double num(Object v, double def) {
        if (v instanceof Number n) return n.doubleValue();
        try {
            return v == null ? def : Double.parseDouble(String.valueOf(v));
        } catch (NumberFormatException ex) {
            return def;
        }
    }
}
