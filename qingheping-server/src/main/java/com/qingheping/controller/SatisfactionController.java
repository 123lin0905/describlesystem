package com.qingheping.controller;

import com.qingheping.security.AuthContext;
import com.qingheping.security.AuthSession;
import com.qingheping.security.RequireRole;
import com.qingheping.service.SatisfactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** 居民满意度六微指数评价提交：身份与所属社区以登录会话为准，禁止替他人 / 其他社区提交 */
@RestController
@RequestMapping("/api/satisfaction")
@RequiredArgsConstructor
public class SatisfactionController {

    private final SatisfactionService satisfactionService;

    @PostMapping
    @RequireRole("resident")
    public Map<String, Object> submit(@RequestBody Map<String, Object> body) {
        AuthSession s = AuthContext.require();
        return satisfactionService.submit(s.getCid(), body.get("scores"), s.getUid());
    }
}
