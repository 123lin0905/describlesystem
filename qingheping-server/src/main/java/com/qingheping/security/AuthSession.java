package com.qingheping.security;

import lombok.Getter;

/** 登录成功后的服务端会话（保存在内存会话表中，前端通过 X-Auth-Token 请求头携带） */
@Getter
public class AuthSession {

    private final String token;
    private final Long uid;
    /** 登录角色：admin（区级总评端）/ worker（社区工作台）/ resident（社区端居民） */
    private final String role;
    /** 岗位/身份标签：如 区级总评管理员、社区工作者、荷花池社区居民 */
    private final String roleLabel;
    /** 所属社区编号；区级总评端为 null */
    private final String cid;
    private final String name;
    private final String account;
    /** 登录过期时间（毫秒时间戳） */
    private final long expiresAt;

    public AuthSession(String token, Long uid, String role, String roleLabel, String cid,
                       String name, String account, long expiresAt) {
        this.token = token;
        this.uid = uid;
        this.role = role;
        this.roleLabel = roleLabel == null ? "" : roleLabel;
        this.cid = cid;
        this.name = name;
        this.account = account;
        this.expiresAt = expiresAt;
    }

    public boolean isAdmin() { return "admin".equals(role); }
    public boolean isWorker() { return "worker".equals(role); }
    public boolean isResident() { return "resident".equals(role); }
    /** 社区端中的社区管理员（社区书记 / 社区长）：拥有居民全部功能 + 本社区管理功能 */
    public boolean isCommunityAdmin() { return isResident() && roleLabel.endsWith("社区管理员"); }
}
