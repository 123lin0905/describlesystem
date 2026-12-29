package com.qingheping.security;

/** 当前请求的登录会话（由 AuthInterceptor 在请求开始时写入、结束时清理） */
public final class AuthContext {

    private static final ThreadLocal<AuthSession> HOLDER = new ThreadLocal<>();

    private AuthContext() { }

    public static void set(AuthSession s) { HOLDER.set(s); }

    public static AuthSession get() { return HOLDER.get(); }

    public static AuthSession require() {
        AuthSession s = HOLDER.get();
        if (s == null) throw new ForbiddenException("登录已失效，请重新登录");
        return s;
    }

    public static void clear() { HOLDER.remove(); }
}
