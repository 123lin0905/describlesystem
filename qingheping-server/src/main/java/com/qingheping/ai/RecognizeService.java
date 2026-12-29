package com.qingheping.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.Indicator;
import com.qingheping.repository.IndicatorRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * 居民上报的场景识别与指标映射，以及工单整改前后照片比对。
 * 有照片时用视觉模型（默认 Qwen3-VL），纯文字用文本模型（默认 DeepSeek-V3.2）；大模型不可用时按关键词规则兜底。
 */
@Slf4j
@Service
public class RecognizeService {

    public static final String RULE_ENGINE = "规则引擎（关键词）";
    private static final Set<String> ARTS = Set.of("trash", "corridor", "car", "facility", "care", "generic");

    private final LlmClient llm;
    private final ImageLoader images;
    private final IndicatorRepository indicatorRepo;
    private final ObjectMapper mapper;
    private final Map<String, Map<String, Object>> cache = Collections.synchronizedMap(new LinkedHashMap<>(128, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Map<String, Object>> e) { return size() > 200; }
    });

    public RecognizeService(LlmClient llm, ImageLoader images, IndicatorRepository indicatorRepo, ObjectMapper mapper) {
        this.llm = llm;
        this.images = images;
        this.indicatorRepo = indicatorRepo;
        this.mapper = mapper;
    }

    /* ---------------- 场景识别 ---------------- */

    public Map<String, Object> recognize(String text, String loc, List<String> photos, String hint) {
        String t = text == null ? "" : text.trim();
        List<String> ph = photos == null ? List.of() : photos.stream().filter(Objects::nonNull).limit(2).toList();
        String key = t + "|" + String.join(",", ph) + "|" + (hint == null ? "" : hint);
        Map<String, Object> hit = cache.get(key);
        if (hit != null) return hit;
        Map<String, Object> out = null;
        if (llm.enabled() && (t.length() >= 4 || !ph.isEmpty())) {
            try {
                out = llmRecognize(t, loc, ph, hint);
            } catch (Exception e) {
                log.warn("场景识别调用大模型失败，改用规则：{}", e.getMessage());
            }
        }
        if (out == null) out = rule(t, hint);
        cache.put(key, out);
        return out;
    }

    private String indicatorList() {
        StringBuilder sb = new StringBuilder();
        for (Indicator it : indicatorRepo.findAll()) {
            sb.append(it.getCode()).append(' ').append(it.getName());
            if (it.getObs() != null && !it.getObs().isBlank()) sb.append("：").append(it.getObs().length() > 60 ? it.getObs().substring(0, 60) : it.getObs());
            sb.append('\n');
        }
        return sb.toString();
    }

    private Map<String, Object> llmRecognize(String text, String loc, List<String> photos, String hint) throws Exception {
        String sys = "你是成都市金牛区社区治理评价系统的上报分拣员。根据居民的文字（和现场照片），判断问题场景，并映射到下面 16 项客观指标中最相关的一项：\n"
                + indicatorList()
                + "\n只输出一个 JSON 对象，不要其他文字：\n"
                + "{\"scene\":\"问题场景，8字以内，如 垃圾满溢\",\"category\":\"环境卫生|安全隐患|停车秩序|设施损坏|关爱求助|邻里纠纷|公共服务|其他\","
                + "\"art\":\"trash|corridor|car|facility|care|generic 之一，用于配图\",\"ind\":\"指标码，如 A3\",\"pol\":\"-2到2的整数，负数表示问题/不满\","
                + "\"risk\":\"高|中|低（涉及安全、老人儿童或时效强为高）\",\"conf\":\"0到1之间，表示判断把握\","
                + "\"finding\":\"一句话说明看到/读到了什么、对应哪项指标为何不达标，40字以内\",\"suggest\":\"给社区的处置建议，含时限，40字以内\"}\n"
                + "照片和文字不一致时以照片为准并在 finding 里说明；无法判断就选最接近的指标并降低 conf。";
        String user = "上报位置：" + (loc == null || loc.isBlank() ? "未填写" : loc) + "\n居民描述：" + (text.isEmpty() ? "（未填写，仅照片）" : text)
                + (hint == null || hint.isBlank() ? "" : "\n居民选择的问题类型：" + hint);
        List<Map<String, Object>> msgs = new ArrayList<>();
        msgs.add(Map.of("role", "system", "content", sys));
        String engineModel;
        List<String> urls = new ArrayList<>();
        if (llm.visionEnabled()) for (String p : photos) { String d = images.dataUrl(p); if (d != null) urls.add(d); }
        String content;
        if (!urls.isEmpty()) {
            List<Map<String, Object>> parts = new ArrayList<>();
            for (String u : urls) parts.add(Map.of("type", "image_url", "image_url", Map.of("url", u)));
            parts.add(Map.of("type", "text", "text", user));
            msgs.add(Map.of("role", "user", "content", parts));
            content = llm.chatWith(llm.visionModel(), msgs, 0.1, 400, 40);
            engineModel = llm.visionModel();
        } else {
            msgs.add(Map.of("role", "user", "content", user));
            content = llm.chatWith(llm.model(), msgs, 0.1, 400, 20);
            engineModel = llm.model();
        }
        JsonNode n = json(content);
        String ind = n.path("ind").asText("").trim().toUpperCase(Locale.ROOT);
        if (indicatorRepo.findById(ind).isEmpty()) ind = rule(text, hint).get("ind").toString();
        String art = n.path("art").asText("generic");
        if (!ARTS.contains(art)) art = "generic";
        int pol = Math.max(-2, Math.min(2, n.path("pol").asInt(-2)));
        String risk = n.path("risk").asText("中");
        if (!Set.of("高", "中", "低").contains(risk)) risk = "中";
        double conf = Math.max(0.3, Math.min(0.99, n.path("conf").asDouble(0.8)));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("scene", cut(n.path("scene").asText("其他问题"), 12));
        m.put("category", cut(n.path("category").asText("其他"), 8));
        m.put("art", art);
        m.put("ind", ind);
        m.put("indName", indName(ind));
        m.put("pol", pol);
        m.put("risk", risk);
        m.put("conf", Math.round(conf * 100) / 100.0);
        m.put("ai", cut(n.path("finding").asText(""), 80));
        m.put("suggest", cut(n.path("suggest").asText(""), 80));
        m.put("engine", LlmClient.shortName(engineModel) + (urls.isEmpty() ? "" : " · 含照片"));
        m.put("llm", true);
        return m;
    }

    /** 关键词兜底 */
    private static final Object[][] RULES = {
            { new String[] { "垃圾", "满溢", "臭", "异味", "脏", "清运", "苍蝇" }, "垃圾满溢", "环境卫生", "trash", "A3", "高", "建议 2 小时内完成清运并冲洗地面，核查保洁频次。" },
            { new String[] { "堆", "杂物", "楼道", "纸箱", "旧家具" }, "楼道堆物", "安全隐患", "corridor", "A1", "高", "建议 2 小时内上门告知并组织清理，清理后拍照回传。" },
            { new String[] { "消防通道", "停车", "占道", "挪车", "车辆" }, "占用通道", "停车秩序", "car", "B6", "高", "建议 2 小时内联系车主挪车，增设禁停标识。" },
            { new String[] { "坏", "破损", "松动", "维修", "漏水", "路灯", "电梯" }, "设施破损", "设施损坏", "facility", "C2", "中", "建议 24 小时内现场核查并安排维修。" },
            { new String[] { "老人", "独居", "孩子", "留守", "残疾", "没人管", "求助" }, "关爱求助", "关爱求助", "care", "C5", "高", "建议网格员 2 小时内上门探视，必要时联系家属与社工。" },
            { new String[] { "吵", "纠纷", "矛盾", "吵架", "噪音" }, "邻里纠纷", "邻里纠纷", "generic", "B3", "中", "建议 3 日内组织双方调解并留存记录。" },
            { new String[] { "物业", "小区", "业委会", "院委会" }, "物业服务", "公共服务", "generic", "B7", "中", "建议 3 日内约谈物业并公示整改时限。" },
    };

    private Map<String, Object> rule(String text, String hint) {
        String t = (text == null ? "" : text) + " " + (hint == null ? "" : hint);
        Object[] best = null;
        int bestHits = 0;
        for (Object[] r : RULES) {
            int hits = 0;
            for (String k : (String[]) r[0]) if (t.contains(k)) hits++;
            if (hits > bestHits) { bestHits = hits; best = r; }
        }
        Map<String, Object> m = new LinkedHashMap<>();
        if (best == null) {
            m.put("scene", "其他问题"); m.put("category", "其他"); m.put("art", "generic"); m.put("ind", "B6");
            m.put("risk", "中"); m.put("suggest", "建议 24 小时内由网格员现场核实后分派。");
            m.put("conf", 0.5);
        } else {
            m.put("scene", best[1]); m.put("category", best[2]); m.put("art", best[3]); m.put("ind", best[4]);
            m.put("risk", best[5]); m.put("suggest", best[6]);
            m.put("conf", Math.min(0.85, 0.55 + bestHits * 0.1));
        }
        String ind = (String) m.get("ind");
        m.put("indName", indName(ind));
        m.put("pol", -2);
        m.put("ai", "关键词匹配到「" + m.get("scene") + "」，映射「" + indName(ind) + "」，需人工核实。");
        m.put("engine", RULE_ENGINE);
        m.put("llm", false);
        return m;
    }

    /* ---------------- 整改前后比对 ---------------- */

    /** 返回 {passed: Boolean|null, conclusion, engine}；passed 为 null 表示无法自动判断，需人工复核 */
    public Map<String, Object> verifyRectify(List<String> before, List<String> after, String problem, String reply) {
        Map<String, Object> m = new LinkedHashMap<>();
        if (llm.visionEnabled() && after != null && !after.isEmpty()) {
            List<String> b = new ArrayList<>(), a = new ArrayList<>();
            if (before != null) for (String p : before.stream().limit(1).toList()) { String d = images.dataUrl(p); if (d != null) b.add(d); }
            for (String p : after.stream().limit(2).toList()) { String d = images.dataUrl(p); if (d != null) a.add(d); }
            if (!a.isEmpty()) {
                try {
                    List<Map<String, Object>> parts = new ArrayList<>();
                    if (!b.isEmpty()) {
                        parts.add(Map.of("type", "text", "text", "【整改前·居民上传】"));
                        for (String u : b) parts.add(Map.of("type", "image_url", "image_url", Map.of("url", u)));
                    }
                    parts.add(Map.of("type", "text", "text", "【整改后·责任单位回传】"));
                    for (String u : a) parts.add(Map.of("type", "image_url", "image_url", Map.of("url", u)));
                    parts.add(Map.of("type", "text", "text", "居民反映的问题：" + (problem == null ? "" : problem) + "\n责任单位处置说明：" + (reply == null ? "" : reply)
                            + "\n请判断整改后照片是否显示问题已经解决。只输出 JSON：{\"passed\":true或false,\"sameSite\":true或false,\"conclusion\":\"40字以内的判断依据\"}。"
                            + (b.isEmpty() ? "没有整改前照片时，只根据问题描述判断整改后照片。" : "两组照片明显不是同一地点时 sameSite 为 false。")));
                    List<Map<String, Object>> msgs = List.of(
                            Map.of("role", "system", "content", "你是社区治理工单的整改验收员，判断要客观，看不清就如实说明。"),
                            Map.of("role", "user", "content", parts));
                    JsonNode n = json(llm.chatWith(llm.visionModel(), msgs, 0.1, 300, 45));
                    boolean same = n.path("sameSite").asBoolean(true);
                    boolean passed = n.path("passed").asBoolean(false) && same;
                    m.put("passed", passed);
                    m.put("conclusion", cut(n.path("conclusion").asText(passed ? "整改后照片显示问题已处理。" : "整改后照片未能证明问题已解决。"), 90)
                            + (same ? "" : "（前后照片疑似非同一地点）"));
                    m.put("engine", LlmClient.shortName(llm.visionModel()));
                    return m;
                } catch (Exception e) {
                    log.warn("整改比对调用大模型失败：{}", e.getMessage());
                }
            }
        }
        m.put("passed", null);
        m.put("conclusion", "未能自动比对，需由居民复评或人工核对整改照片。");
        m.put("engine", "人工复核");
        return m;
    }

    /* ---------------- 工具 ---------------- */

    private JsonNode json(String content) throws Exception {
        String s = content == null ? "" : content.trim();
        int a = s.indexOf('{'), b = s.lastIndexOf('}');
        if (a < 0 || b <= a) throw new IllegalStateException("模型未返回 JSON");
        return mapper.readTree(s.substring(a, b + 1));
    }

    private String indName(String code) {
        return indicatorRepo.findById(code).map(Indicator::getName).orElse(code);
    }

    private static String cut(String s, int n) {
        if (s == null) return "";
        s = s.trim();
        return s.length() > n ? s.substring(0, n) : s;
    }
}
