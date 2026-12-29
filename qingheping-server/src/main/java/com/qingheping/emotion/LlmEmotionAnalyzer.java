package com.qingheping.emotion;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.ai.LlmClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * 大模型情绪识别：通过 {@link LlmClient}（默认硅基流动 DeepSeek-V3.2）按 {@link EmotionPrompt#SYSTEM} 输出 JSON。
 * 未配置或调用失败时自动回退到 {@link RuleEmotionAnalyzer}。
 */
@Slf4j
@Primary
@Component
public class LlmEmotionAnalyzer implements EmotionAnalyzer {

    private static final Set<String> EMOTIONS = Set.of("满意", "平和", "不满", "焦虑", "愤怒", "求助", "无助");
    private static final Set<String> TAGS = Set.of("独居老人", "老年人", "留守儿童", "儿童", "残疾人", "孕婴家庭");

    private final RuleEmotionAnalyzer fallback;
    private final ObjectMapper mapper;
    private final LlmClient llm;
    private final Map<String, EmotionResult> cache = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, EmotionResult> e) { return size() > 300; }
    });

    public LlmEmotionAnalyzer(RuleEmotionAnalyzer fallback, ObjectMapper mapper, LlmClient llm) {
        this.fallback = fallback;
        this.mapper = mapper;
        this.llm = llm;
    }

    public boolean enabled() {
        return llm.enabled();
    }

    @Override
    public String engineName() { return enabled() ? LlmClient.shortName(llm.model()) : RuleEmotionAnalyzer.ENGINE; }

    @Override
    public EmotionResult analyze(String text) {
        String t = text == null ? "" : text.trim();
        if (!enabled() || t.length() < 4) return fallback.analyze(t);
        EmotionResult hit = cache.get(t);
        if (hit != null) return hit;
        try {
            String content = llm.chat(List.of(
                    Map.of("role", "system", "content", EmotionPrompt.SYSTEM),
                    Map.of("role", "user", "content", t)), 0, 300, 15);
            EmotionResult r = parse(content);
            cache.put(t, r);
            return r;
        } catch (Exception e) {
            log.warn("大模型情绪识别失败，回退规则引擎：{}", e.getMessage());
            return fallback.analyze(t);
        }
    }

    private EmotionResult parse(String content) throws Exception {
        String s = content.trim();
        int a = s.indexOf('{'), b = s.lastIndexOf('}');
        if (a < 0 || b <= a) throw new IllegalStateException("模型未返回 JSON");
        JsonNode n = mapper.readTree(s.substring(a, b + 1));
        String emotion = n.path("emotion").asText("平和");
        if (!EMOTIONS.contains(emotion)) emotion = "平和";
        int level = Math.max(0, Math.min(100, n.path("level").asInt(50)));
        List<String> tags = new ArrayList<>();
        for (JsonNode x : n.path("careTags")) if (TAGS.contains(x.asText()) && !tags.contains(x.asText())) tags.add(x.asText());
        List<String> cues = new ArrayList<>();
        for (JsonNode x : n.path("cues")) if (cues.size() < 5 && !x.asText().isBlank()) cues.add(x.asText());
        return new EmotionResult(emotion, level, tags, cues, LlmClient.shortName(llm.model()));
    }
}
