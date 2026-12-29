package com.qingheping.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.entity.AppConfig;
import com.qingheping.repository.AppConfigRepository;
import com.qingheping.security.RequireRole;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.*;

/** 大模型接入状态、连通性测试、模型切换，以及上报预识别 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiStatusController {

    private static final String CFG_KEY = "llmModels";

    private final LlmClient llm;
    private final RecognizeService recognize;
    private final AppConfigRepository configRepo;
    private final ObjectMapper mapper;

    @EventListener(ApplicationReadyEvent.class)
    public void loadSaved() {
        try {
            AppConfig c = configRepo.findById(CFG_KEY).orElse(null);
            if (c == null) return;
            JsonNode n = mapper.readTree(c.getJsonValue());
            if (n.hasNonNull("model")) llm.setModel(n.get("model").asText());
            if (n.hasNonNull("visionModel")) llm.setVisionModel(n.get("visionModel").asText());
        } catch (Exception ignored) {
        }
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("enabled", llm.enabled());
        m.put("keyConfigured", llm.keyConfigured());
        m.put("baseUrl", llm.baseUrl());
        String host = "";
        try { host = URI.create(llm.baseUrl()).getHost(); } catch (Exception ignored) { }
        m.put("provider", host != null && host.contains("siliconflow") ? "硅基流动 SiliconFlow" : host);
        m.put("model", llm.model());
        m.put("visionModel", llm.visionModel());
        m.put("fallback", RecognizeService.RULE_ENGINE);
        m.put("textModels", List.of("deepseek-ai/DeepSeek-V3.2", "Qwen/Qwen3-32B", "Qwen/Qwen2.5-72B-Instruct"));
        m.put("visionModels", List.of("Qwen/Qwen3-VL-32B-Instruct", "Qwen/Qwen2.5-VL-72B-Instruct"));
        m.putAll(llm.stats());
        return m;
    }

    @PostMapping("/test")
    @RequireRole("admin")
    public Map<String, Object> test() {
        Map<String, Object> m = new LinkedHashMap<>();
        long t0 = System.currentTimeMillis();
        try {
            String r = llm.chat(List.of(Map.of("role", "user", "content", "只回复：连接正常")), 0, 20, 20);
            m.put("ok", true);
            m.put("reply", r.trim());
        } catch (Exception e) {
            m.put("ok", false);
            m.put("reply", e.getMessage());
        }
        m.put("ms", System.currentTimeMillis() - t0);
        m.put("model", LlmClient.shortName(llm.model()));
        return m;
    }

    @PutMapping("/model")
    @RequireRole("admin")
    public Map<String, Object> setModel(@RequestBody Map<String, Object> body) throws Exception {
        if (body.get("model") != null) llm.setModel(String.valueOf(body.get("model")));
        if (body.get("visionModel") != null) llm.setVisionModel(String.valueOf(body.get("visionModel")));
        AppConfig c = configRepo.findById(CFG_KEY).orElseGet(() -> { AppConfig x = new AppConfig(); x.setConfigKey(CFG_KEY); return x; });
        c.setJsonValue(mapper.writeValueAsString(Map.of("model", llm.model(), "visionModel", llm.visionModel())));
        configRepo.save(c);
        return status();
    }

    @PostMapping("/recognize")
    public Map<String, Object> recognize(@RequestBody Map<String, Object> body) {
        List<String> photos = new ArrayList<>();
        if (body.get("photos") instanceof Collection<?> col) for (Object o : col) if (o != null) photos.add(String.valueOf(o));
        return recognize.recognize(str(body.get("text")), str(body.get("loc")), photos, str(body.get("hint")));
    }

    private static String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
}
