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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 大模型调用客户端（OpenAI 兼容 /chat/completions，默认硅基流动 SiliconFlow）。
 * 情绪识别与各端 AI 助手共用；密钥只从环境变量 QH_LLM_API_KEY 或本地 qh-secret.properties 读取。
 */
@Slf4j
@Component
public class LlmClient {

    private final ObjectMapper mapper;
    private final String baseUrl;
    private final String apiKey;
    private final String model;
    private final int timeout;
    private final HttpClient http;

    public LlmClient(ObjectMapper mapper,
                     @Value("${qingheping.llm.base-url:}") String baseUrl,
                     @Value("${qingheping.llm.api-key:}") String apiKey,
                     @Value("${qingheping.llm.model:}") String model,
                     @Value("${qingheping.llm.timeout-seconds:12}") int timeout) {
        this.mapper = mapper;
        this.baseUrl = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null ? "" : model.trim();
        this.timeout = Math.max(5, timeout);
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        log.info("大模型：{}", enabled() ? this.model + " @ " + this.baseUrl : "未配置（QH_LLM_API_KEY / base-url / model），使用规则与知识库兜底");
    }

    public boolean enabled() {
        return !apiKey.isEmpty() && !baseUrl.isEmpty() && !model.isEmpty();
    }

    public String model() {
        return model;
    }

    /** messages: [{role: system|user|assistant, content}]；返回模型回复正文，失败抛异常 */
    public String chat(List<Map<String, String>> messages, double temperature, int maxTokens, int timeoutSeconds) throws Exception {
        if (!enabled()) throw new IllegalStateException("大模型未配置");
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("temperature", temperature);
        if (maxTokens > 0) body.put("max_tokens", maxTokens);
        body.put("messages", messages);
        HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/chat/completions"))
                .timeout(Duration.ofSeconds(timeoutSeconds > 0 ? timeoutSeconds : timeout))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() / 100 != 2) {
            String b = res.body() == null ? "" : res.body();
            throw new IllegalStateException("HTTP " + res.statusCode() + " " + (b.length() > 160 ? b.substring(0, 160) : b));
        }
        return mapper.readTree(res.body()).path("choices").path(0).path("message").path("content").asText("");
    }
}
