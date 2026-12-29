package com.qingheping.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** 各端 AI 助手：角色与可见数据由登录身份决定 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AssistantController {

    private final AssistantService service;

    @GetMapping("/profile")
    public Map<String, Object> profile() { return service.profile(); }

    @PostMapping("/chat")
    public Map<String, Object> chat(@RequestBody Map<String, Object> body) { return service.chat(body.get("messages")); }
}
