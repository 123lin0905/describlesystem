package com.qingheping.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingheping.emotion.EmotionService;
import com.qingheping.emotion.RuleEmotionAnalyzer;
import com.qingheping.entity.Evaluation;
import com.qingheping.repository.EvaluationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * 启动后在后台用大模型重新识别历史上报（场景、指标、情绪），替换启动时的规则结果。
 * 已转工单的上报保留原指标映射，只更新识别说明与情绪；大模型未连接时不运行。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AiBackfill {

    private final LlmClient llm;
    private final RecognizeService recognizer;
    private final EmotionService emotion;
    private final EvaluationRepository evalRepo;
    private final ObjectMapper mapper;

    @Order(100)
    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        if (!llm.enabled()) return;
        Thread t = new Thread(this::run, "ai-backfill");
        t.setDaemon(true);
        t.start();
    }

    private void run() {
        int n = 0;
        for (Evaluation e : evalRepo.findAll()) {
            boolean needRec = e.getAiEngine() == null || e.getAiEngine().isBlank() || RecognizeService.RULE_ENGINE.equals(e.getAiEngine());
            boolean needMood = e.getEmotionEngine() == null || RuleEmotionAnalyzer.ENGINE.equals(e.getEmotionEngine()) || e.getEmotionEngine().startsWith("规则");
            if (!needRec && !needMood) continue;
            try {
                if (needRec) {
                    List<String> photos = List.of();
                    try { if (e.getPhotos() != null) photos = mapper.readValue(e.getPhotos(), new TypeReference<List<String>>() { }); } catch (Exception ignored) { }
                    Map<String, Object> r = recognizer.recognize(e.getText(), e.getLoc(), photos, "");
                    if (Boolean.TRUE.equals(r.get("llm"))) {
                        if (e.getOrder() == null || e.getOrder().isBlank()) {
                            e.setInd(String.valueOf(r.get("ind")));
                            e.setRisk(String.valueOf(r.get("risk")));
                            e.setScene(String.valueOf(r.get("category")));
                        }
                        e.setConf(((Number) r.get("conf")).doubleValue());
                        e.setAi(String.valueOf(r.get("ai")));
                        e.setSuggest(String.valueOf(r.get("suggest")));
                        e.setAiEngine(String.valueOf(r.get("engine")));
                    }
                }
                if (needMood) emotion.apply(e);
                evalRepo.save(e);
                n++;
            } catch (Exception ex) {
                log.warn("历史上报 {} 重新识别失败：{}", e.getId(), ex.getMessage());
            }
        }
        if (n > 0) log.info("大模型已重新识别 {} 条历史上报", n);
    }
}
