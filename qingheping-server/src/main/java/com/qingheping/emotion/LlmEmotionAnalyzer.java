package com.qingheping.emotion;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

/**
 * 大模型情绪识别（OpenAI 兼容的 /chat/completions 接口，通义千问 DashScope 兼容模式、DeepSeek 等均可）。
 * 配置见 application.yml 的 qingheping.llm.*，密钥只从环境变量 QH_LLM_API_KEY 读取，不写进代码仓库。
 * 未配置或调用失败时自动回退到 {@link RuleEmotionAnalyzer}，保证演示不中断。
 */
@Slf4j
@Primary
@Component
public class LlmEmotionAnalyzer implements EmotionAnalyzer {

    private static final Set<String> EMOTIONS = Set.of("满意", "平和", "不满", "焦虑", "愤怒", "求助", "无助");
    private static final Set<String> TAGS = Set.of("独居老人", "老年人", "留守儿童", "儿童", "残疾人", "孕婴家庭");

    private final RuleEmotionAnalyzer fallback;
    private final ObjectMapper mapper;
    private final String baseUrl;
    private final String apiKey;
    private final String model;
    private final HttpClient http;
    private final Map<String, EmotionResult> cache = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, EmotionResult> e) { return size() > 300; }
    });

    public LlmEmotionAnalyzer(RuleEmotionAnalyzer fallback, ObjectMapper mapper,
                              @Value("${qingheping.llm.base-url:}") String baseUrl,
                              @Value("${qingheping.llm.api-key:}") String apiKey,
                              @Value("${qingheping.llm.model:}") String model,
                              @Value("${qingheping.llm.timeout-seconds:12}") int timeout) {
        this.fallback = fallback;
        this.mapper = mapper;
        this.baseUrl = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null ? "" : model.trim();
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(Math.max(3, timeout))).build();
        log.info("情绪识别引擎：{}", enabled() ? "大模型 " + this.model + " @ " + this.baseUrl : "规则引擎（未配置 QH_LLM_API_KEY / base-url / model）");
    }

    public boolean enabled() {
        return !apiKey.isEmpty() && !baseUrl.isEmpty() && !model.isEmpty();
    }

    @Override
    public String engineName() { return enabled() ? "大模型 " + model : RuleEmotionAnalyzer.ENGINE; }

    @Override
    public EmotionResult analyze(String text) {
        String t = text == null ? "" : text.trim();
        if (!enabled() || t.length() < 4) return fallback.analyze(t);
        EmotionResult hit = cache.get(t);
        if (hit != null) return hit;
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("temperature", 0);
            body.put("messages", List.of(
                    Map.of("role", "system", "content", EmotionPrompt.SYSTEM),
                    Map.of("role", "user", "content", t)));
            HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/chat/completions"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() / 100 != 2) throw new IllegalStateException("HTTP " + res.statusCode() + " " + abbreviate(res.body()));
            String content = mapper.readTree(res.body()).path("choices").path(0).path("message").path("content").asText("");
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
        if (a < 0 || b <= a) throw new IllegalStateException("模型未返回 JSON：" + abbreviate(s));
        JsonNode n = mapper.readTree(s.substring(a, b + 1));
        String emotion = n.path("emotion").asText("平和");
        if (!EMOTIONS.contains(emotion)) emotion = "平和";
        int level = Math.max(0, Math.min(100, n.path("level").asInt(50)));
        List<String> tags = new ArrayList<>();
        for (JsonNode x : n.path("careTags")) if (TAGS.contains(x.asText()) && !tags.contains(x.asText())) tags.add(x.asText());
        List<String> cues = new ArrayList<>();
        for (JsonNode x : n.path("cues")) if (cues.size() < 5 && !x.asText().isBlank()) cues.add(x.asText());
        return new EmotionResult(emotion, level, tags, cues, "大模型 " + model);
    }

    private static String abbreviate(String s) {
        if (s == null) return "";
        return s.length() > 160 ? s.substring(0, 160) + "…" : s;
    }
}
