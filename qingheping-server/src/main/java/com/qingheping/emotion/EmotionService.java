package com.qingheping.emotion;

import com.qingheping.entity.Community;
import com.qingheping.entity.Evaluation;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.repository.EvaluationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 情绪与关爱服务：
 * 1）识别居民上报的情绪、强度与关爱对象，写入评价记录；
 * 2）转工单时按“关爱优先”规则上调紧急度；
 * 3）汇总各社区“居民情绪指数”与关爱对象案例，供社区画像使用。
 * 依据：《成都市“十四五”城乡社区发展治理规划》（二十）强化社会心理危机干预、34 条“一老一小”和特殊群体服务。
 */
@Service
@RequiredArgsConstructor
public class EmotionService {

    public static final List<String> EMOTIONS = List.of("满意", "平和", "不满", "焦虑", "愤怒", "求助", "无助");
    private static final Map<String, Integer> MOOD = Map.of("满意", 95, "平和", 80, "不满", 62, "焦虑", 48, "愤怒", 38, "求助", 36, "无助", 28);

    private final EmotionAnalyzer analyzer;
    private final RuleEmotionAnalyzer ruleAnalyzer;
    private final EvaluationRepository evalRepo;
    private final CommunityRepository communityRepo;

    public EmotionResult analyze(String text) {
        return analyzer.analyze(text);
    }

    /** 识别并写入评价（不保存） */
    public EmotionResult apply(Evaluation e) {
        return write(e, analyzer.analyze(e.getText()));
    }

    /** 启动回填历史数据用规则引擎（不批量调用大模型，避免拖慢启动）；新上报走 {@link #apply} */
    public EmotionResult applyQuick(Evaluation e) {
        return write(e, ruleAnalyzer.analyze(e.getText()));
    }

    private EmotionResult write(Evaluation e, EmotionResult r) {
        e.setEmotion(r.emotion());
        e.setEmotionLevel(r.level());
        e.setCareTags(String.join(",", r.careTags()));
        e.setEmotionCues(String.join(",", r.cues()));
        e.setEmotionEngine(r.engine());
        return r;
    }

    public EmotionResult resultOf(Evaluation e) {
        if (e.getEmotion() == null) return applyQuick(e);
        return new EmotionResult(e.getEmotion(), e.getEmotionLevel() == null ? 0 : e.getEmotionLevel(),
                split(e.getCareTags()), split(e.getEmotionCues()), e.getEmotionEngine() == null ? "" : e.getEmotionEngine());
    }

    /** 关爱优先：需要关爱时紧急度上调一级（低→一般，一般→紧急）；返回 [新紧急度, 说明]，说明为空表示未触发 */
    public String[] carePriority(EmotionResult r, String urgent) {
        if (!r.needCare()) return new String[]{urgent, ""};
        String up = "低".equals(urgent) ? "一般" : "紧急";
        String who = r.careTags().isEmpty() ? "" : " · 关爱对象：" + String.join("、", r.careTags());
        String note = "关爱优先：识别到情绪「" + r.emotion() + "」（强度 " + r.level() + "）" + who
                + ("紧急".equals(urgent) ? "，已是最高紧急度，标记为关爱工单" : "，紧急度由「" + urgent + "」上调为「" + up + "」");
        return new String[]{up, note};
    }

    public Map<String, Object> dto(Evaluation e) {
        EmotionResult r = resultOf(e);
        return dto(r);
    }

    public Map<String, Object> dto(EmotionResult r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("emotion", r.emotion());
        m.put("level", r.level());
        m.put("careTags", r.careTags());
        m.put("cues", r.cues());
        m.put("engine", r.engine());
        m.put("negative", r.negative());
        m.put("needCare", r.needCare());
        return m;
    }

    /** 社区居民情绪指数：每条上报按情绪折算心情分（负面情绪越强分越低），取平均；0—100，越高越好 */
    public Map<String, Object> board() {
        List<Evaluation> all = evalRepo.findAllByOrderByTimeDescIdDesc();
        List<Map<String, Object>> items = new ArrayList<>();
        double sumAll = 0;
        int nAll = 0;
        for (Community c : communityRepo.findAll()) {
            Map<String, Integer> dist = new LinkedHashMap<>();
            for (String em : EMOTIONS) dist.put(em, 0);
            double sum = 0;
            int n = 0, neg = 0, care = 0, levelSum = 0;
            List<Map<String, Object>> cases = new ArrayList<>();
            for (Evaluation e : all) {
                if (!c.getId().equals(e.getCid())) continue;
                EmotionResult r = resultOf(e);
                dist.merge(r.emotion(), 1, Integer::sum);
                sum += mood(r);
                n++;
                levelSum += r.level();
                if (r.negative()) neg++;
                if (!r.careTags().isEmpty() && (r.negative() || r.needCare())) {
                    care++;
                    if (cases.size() < 4) {
                        Map<String, Object> cs = new LinkedHashMap<>();
                        cs.put("id", e.getId());
                        cs.put("loc", e.getLoc());
                        cs.put("time", e.getTime());
                        cs.put("status", e.getStatus());
                        cs.put("order", e.getOrder());
                        cs.put("emotion", r.emotion());
                        cs.put("level", r.level());
                        cs.put("careTags", r.careTags());
                        cs.put("needCare", r.needCare());
                        cases.add(cs);
                    }
                }
            }
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("cid", c.getId());
            m.put("name", c.getName());
            m.put("short", c.getShortName());
            m.put("samples", n);
            m.put("index", n > 0 ? round1(sum / n) : null);
            m.put("negRate", n > 0 ? round1(neg * 100.0 / n) : 0);
            m.put("avgLevel", n > 0 ? Math.round(levelSum * 1.0 / n) : 0);
            m.put("careCount", care);
            m.put("dist", dist);
            m.put("cases", cases);
            items.add(m);
            sumAll += sum;
            nAll += n;
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("districtIndex", nAll > 0 ? round1(sumAll / nAll) : null);
        out.put("emotions", EMOTIONS);
        out.put("engine", analyzer.engineName());
        out.put("method", "每条居民上报按情绪折算心情分（满意 95、平和 80、不满 62、焦虑 48、愤怒 38、求助 36、无助 28），负面情绪强度每高于 50 一分再扣 0.3 分，取社区平均；仅作辅助观察，不计入综合分");
        out.put("items", items);
        return out;
    }

    private static double mood(EmotionResult r) {
        double base = MOOD.getOrDefault(r.emotion(), 70);
        if (r.negative()) base -= Math.max(0, r.level() - 50) * 0.3;
        return Math.max(0, Math.min(100, base));
    }

    private static List<String> split(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }
}
