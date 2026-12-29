package com.qingheping.security;

import com.qingheping.entity.Account;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 服务端会话表（内存态，Ttl 8 小时）：
 * 登录 / 注册 / 模拟扫码成功后签发随机令牌，后续请求凭令牌识别身份；
 * 服务重启后会话清空，前端收到 401 会自动回到登录页。
 */
@Component
public class SessionStore {

    private static final long TTL_MS = 8L * 3600 * 1000;

    private final Map<String, AuthSession> sessions = new ConcurrentHashMap<>();

    public AuthSession issue(Account a) {
        String token = UUID.randomUUID().toString().replace("-", "");
        AuthSession s = new AuthSession(token, a.getId(), a.getRole(), a.getRoleLabel(), a.getCid(),
                a.getName(), a.getAccount(), System.currentTimeMillis() + TTL_MS);
        sessions.put(token, s);
        /* 顺手清理已过期会话，避免内存持续累积 */
        long now = System.currentTimeMillis();
        sessions.entrySet().removeIf(e -> e.getValue().getExpiresAt() < now);
        return s;
    }

    public AuthSession get(String token) {
        if (token == null || token.isBlank()) return null;
        AuthSession s = sessions.get(token.trim());
        if (s == null) return null;
        if (s.getExpiresAt() < System.currentTimeMillis()) {
            sessions.remove(token.trim());
            return null;
        }
        return s;
    }

    public void revoke(String token) {
        if (token != null) sessions.remove(token.trim());
    }
}
