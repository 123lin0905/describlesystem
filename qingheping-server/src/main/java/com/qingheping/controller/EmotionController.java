package com.qingheping.controller;

import com.qingheping.emotion.EmotionService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** 情绪与关爱识别：实时预识别（居民上报时预览）与社区居民情绪指数 */
@RestController
@RequestMapping("/api/emotion")
@RequiredArgsConstructor
public class EmotionController {

    private final EmotionService emotionService;

    @PostMapping("/analyze")
    public Map<String, Object> analyze(@RequestBody Map<String, Object> body) {
        Object t = body.get("text");
        String text = t == null ? "" : String.valueOf(t);
        if (text.length() > 1000) text = text.substring(0, 1000);
        return emotionService.dto(emotionService.analyze(text));
    }

    @GetMapping("/board")
    public Map<String, Object> board() {
        return emotionService.board();
    }
}
