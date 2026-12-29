package com.qingheping.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;

/**
 * 统一登录鉴权拦截器：
 * 1）白名单外所有 /api/** 接口必须携带有效令牌（X-Auth-Token 或 Authorization: Bearer xxx），否则 401；
 * 2）标注了 @RequireRole 的接口再校验账号角色，不匹配返回 403；
 * 3）把会话写入 AuthContext，供 Service 层做“只能操作本社区 / 本人数据”的数据级校验。
 * <p>
 * 白名单仅包含登录、扫码登录、居民注册、退出以及页面初始数据 /api/bootstrap（登录页预览与初始渲染所需，只读）。
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    private final SessionStore store;
    private final ObjectMapper mapper;

    private static final Set<String> PUBLIC_PATHS = Set.of(
            "/api/auth/login", "/api/auth/qr-login", "/api/auth/register", "/api/auth/logout",
            "/api/bootstrap");

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) return true;
        String path = request.getRequestURI();
        if (!path.startsWith("/api/") || PUBLIC_PATHS.contains(path)) return true;

        String token = request.getHeader("X-Auth-Token");
        if (token == null || token.isBlank()) {
            String auth = request.getHeader("Authorization");
            if (auth != null && auth.regionMatches(true, 0, "Bearer ", 0, 7)) token = auth.substring(7).trim();
        }
        AuthSession session = store.get(token);
        if (session == null) {
            deny(response, 401, "登录已失效或未登录，请重新登录");
            return false;
        }
        AuthContext.set(session);

        if (handler instanceof HandlerMethod hm) {
            RequireRole rr = hm.getMethodAnnotation(RequireRole.class);
            if (rr == null) rr = hm.getBeanType().getAnnotation(RequireRole.class);
            if (rr != null && !Arrays.asList(rr.value()).contains(session.getRole())) {
                AuthContext.clear();
                deny(response, 403, "当前账号（" + session.getRoleLabel() + "）无权执行该操作");
                return false;
            }
        }
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        AuthContext.clear();
    }

    private void deny(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(mapper.writeValueAsString(Map.of("ok", false, "message", message)));
    }
}
