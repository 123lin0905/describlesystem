package com.qingheping.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 大模型调用客户端（OpenAI 兼容 /chat/completions，默认硅基流动 SiliconFlow）。
 * 文本任务用 model，带照片的任务用 visionModel；密钥只从环境变量 QH_LLM_API_KEY 或本地 qh-secret.properties 读取。
 */
@Slf4j
@Component
public class LlmClient {

    private final ObjectMapper mapper;
    private final String baseUrl;
    private final String apiKey;
    private volatile String model;
    private volatile String visionModel;
    private final int timeout;
    private final HttpClient http;

    private final AtomicLong calls = new AtomicLong();
    private final AtomicLong fails = new AtomicLong();
    private volatile long lastLatencyMs = -1;
    private volatile String lastError = "";
    private volatile String lastAt = "";
    private volatile String lastModel = "";

    public LlmClient(ObjectMapper mapper,
                     @Value("${qingheping.llm.base-url:}") String baseUrl,
                     @Value("${qingheping.llm.api-key:}") String apiKey,
                     @Value("${qingheping.llm.model:}") String model,
                     @Value("${qingheping.llm.vision-model:}") String visionModel,
                     @Value("${qingheping.llm.timeout-seconds:12}") int timeout) {
        this.mapper = mapper;
        this.baseUrl = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null ? "" : model.trim();
        this.visionModel = visionModel == null ? "" : visionModel.trim();
        this.timeout = Math.max(5, timeout);
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        log.info("大模型：{}", enabled() ? this.model + " / 视觉 " + this.visionModel + " @ " + this.baseUrl : "未配置（QH_LLM_API_KEY），使用规则引擎兜底");
    }

    public boolean enabled() { return !apiKey.isEmpty() && !baseUrl.isEmpty() && !model.isEmpty(); }
    public boolean visionEnabled() { return enabled() && !visionModel.isEmpty(); }
    public String model() { return model; }
    public String visionModel() { return visionModel; }
    public String baseUrl() { return baseUrl; }
    public boolean keyConfigured() { return !apiKey.isEmpty(); }
    public void setModel(String m) { if (m != null && !m.isBlank()) model = m.trim(); }
    public void setVisionModel(String m) { if (m != null) visionModel = m.trim(); }

    /** 界面展示用的短名：deepseek-ai/DeepSeek-V3.2 → DeepSeek-V3.2 */
    public static String shortName(String m) {
        if (m == null) return "";
        int i = m.lastIndexOf('/');
        return i >= 0 ? m.substring(i + 1) : m;
    }

    public Map<String, Object> stats() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("calls", calls.get());
        m.put("fails", fails.get());
        m.put("lastLatencyMs", lastLatencyMs);
        m.put("lastError", lastError);
        m.put("lastAt", lastAt);
        m.put("lastModel", shortName(lastModel));
        return m;
    }

    /** 文本对话：messages 为 [{role, content}] */
    public String chat(List<? extends Map<String, ?>> messages, double temperature, int maxTokens, int timeoutSeconds) throws Exception {
        return chatWith(model, messages, temperature, maxTokens, timeoutSeconds);
    }

    /** 指定模型调用；content 可以是字符串，也可以是 OpenAI 多模态数组（text + image_url） */
    public String chatWith(String useModel, List<? extends Map<String, ?>> messages, double temperature, int maxTokens, int timeoutSeconds) throws Exception {
        if (!enabled()) throw new IllegalStateException("大模型未配置");
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", useModel);
        body.put("temperature", temperature);
        if (maxTokens > 0) body.put("max_tokens", maxTokens);
        body.put("messages", messages);
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/chat/completions"))
                .timeout(Duration.ofSeconds(timeoutSeconds > 0 ? timeoutSeconds : timeout))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();
        long t0 = System.currentTimeMillis();
        calls.incrementAndGet();
        lastModel = useModel;
        lastAt = LocalDateTime.now().format(DateTimeFormatter.ofPattern("MM-dd HH:mm:ss"));
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            lastLatencyMs = System.currentTimeMillis() - t0;
            if (res.statusCode() / 100 != 2) {
                String b = res.body() == null ? "" : res.body();
                throw new IllegalStateException("HTTP " + res.statusCode() + " " + (b.length() > 160 ? b.substring(0, 160) : b));
            }
            lastError = "";
            return mapper.readTree(res.body()).path("choices").path(0).path("message").path("content").asText("");
        } catch (Exception e) {
            fails.incrementAndGet();
            lastError = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
            throw e;
        }
    }
}
