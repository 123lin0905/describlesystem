package com.qingheping.controller;

import com.qingheping.security.RequireRole;
import com.qingheping.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** 登录认证与居民注册：区级总评端 / 社区端（居民入口）/ 社区工作台（工作人员入口） */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final com.qingheping.service.CaptchaService captchaService;

    /** 账号密码登录：成功后返回会话令牌 token */
    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        if (!captchaService.verify(body.get("captchaId"), body.get("captcha"))) {
            return Map.of("ok", false, "message", "验证码不正确或已过期，请重新输入", "captcha", true);
        }
        return authService.login(body.get("client"), body.get("account"), body.get("password"));
    }

    /** 图形验证码 */
    @GetMapping("/captcha")
    public Map<String, Object> captcha() {
        return captchaService.create();
    }

    /** 仅社区端（居民入口）开放人员注册，注册成功直接落库 qh_account 并签发令牌 */
    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody Map<String, String> body) {
        return authService.register(body.get("name"), body.get("phone"), body.get("cid"), body.get("password"));
    }

    /** 退出登录：吊销当前会话令牌 */
    @PostMapping("/logout")
    public Map<String, Object> logout(HttpServletRequest request) {
        String token = request.getHeader("X-Auth-Token");
        if (token == null || token.isBlank()) {
            String auth = request.getHeader("Authorization");
            if (auth != null && auth.regionMatches(true, 0, "Bearer ", 0, 7)) token = auth.substring(7).trim();
        }
        return authService.logout(token);
    }

    /** 区级总评端「组织与权限」查看全部账号；社区工作台仅用于回显活动报名人姓名 */
    @GetMapping("/accounts")
    @RequireRole({ "admin", "worker", "resident" })
    public Map<String, Object> accounts() {
        com.qingheping.security.AuthSession s = com.qingheping.security.AuthContext.require();
        if (s.isResident()) {
            /* 社区管理员仅可查看本社区居民（用于活动报名名单）；普通居民无权访问 */
            if (!s.isCommunityAdmin()) throw new com.qingheping.security.ForbiddenException("无权查看账号列表");
            return authService.accounts(s.getCid());
        }
        return authService.accounts(null);
    }
}
