package com.qingheping.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.qingheping.entity.Account;
import com.qingheping.entity.Community;
import com.qingheping.repository.AccountRepository;
import com.qingheping.repository.CommunityRepository;
import com.qingheping.security.AuthSession;
import com.qingheping.security.SessionStore;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 登录认证与居民注册：
 * 账号统一存放在 MySQL 的 qh_account 表；区级总评端 / 社区工作台为数据库内置账号，
 * 仅社区端（居民入口）开放自助注册，注册成功即刻落库并可用于登录。
 * 登录 / 注册 / 模拟扫码成功后签发随机会话令牌（SessionStore），后续接口凭 X-Auth-Token 访问。
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final DateTimeFormatter MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final Map<String, String> CLIENT_NAMES = Map.of(
            "admin", "区级总评端", "worker", "工作人员端", "resident", "社区端");

    private final BootstrapService bootstrap;
    private final AccountRepository accountRepo;
    private final CommunityRepository communityRepo;
    private final PasswordService passwordService;
    private final SessionStore sessionStore;
    private final AuditService audit;

    /* ---------- 登录 ---------- */

    @Transactional
    public Map<String, Object> login(String client, String account, String password) {
        String key = client == null ? "" : client.trim();
        JsonNode c = bootstrap.config("clients").get(key);
        if (c == null || c.isNull()) return fail("未知的客户端类型");
        String acc = account == null ? "" : account.trim();
        String pwd = password == null ? "" : password.trim();
        if (acc.isEmpty() || pwd.isEmpty()) return fail("请输入账号和密码");

        Account a = accountRepo.findByAccountIgnoreCase(acc).orElse(null);
        if (a == null) {
            return fail("resident".equals(key)
                    ? "该手机号尚未注册，请先点击「注册账号」创建居民账号"
                    : "账号或密码不正确，请使用提示中的内置账号登录");
        }
        if (!a.getRole().equals(key)) {
            return fail("该账号属于" + CLIENT_NAMES.getOrDefault(a.getRole(), a.getRole())
                    + "，请切换到对应客户端后登录");
        }
        if (!a.isEnabled()) return fail("账号已停用，请联系区级管理员");
        if (!passwordService.matches(pwd, a.getPasswordHash())) {
            return fail("账号或密码不正确，请重新输入");
        }
        a.setLastLoginAt(LocalDateTime.now().format(MIN));
        accountRepo.save(a);
        audit.logAs(a.getName(), a.getRoleLabel(), "登录系统", CLIENT_NAMES.getOrDefault(key, key), "账号 " + a.getAccount() + " · 账号密码登录", "成功");
        return ok(key, c, a);
    }

    @Transactional
    public Map<String, Object> qrLogin(String client) {
        String key = client == null ? "" : client.trim();
        JsonNode c = bootstrap.config("clients").get(key);
        if (c == null || c.isNull()) return fail("未知的客户端类型");
        Account a;
        if ("worker".equals(key)) {
            /* 社区工作台模拟扫码默认进入「社区工作者」岗位（可处置工单并发布本社区活动） */
            a = accountRepo.findFirstByRoleAndRoleLabelAndEnabledTrueAndBuiltinTrueOrderByIdAsc(key, "综合受理员")
                    .orElseGet(() -> accountRepo.findFirstByRoleAndEnabledTrueAndBuiltinTrueOrderByIdAsc(key).orElse(null));
        } else {
            a = accountRepo.findFirstByRoleAndEnabledTrueAndBuiltinTrueOrderByIdAsc(key).orElse(null);
        }
        if (a == null) return fail("该端暂无可用的账号，请使用账号密码登录");
        a.setLastLoginAt(LocalDateTime.now().format(MIN));
        accountRepo.save(a);
        audit.logAs(a.getName(), a.getRoleLabel(), "模拟扫码登录", CLIENT_NAMES.getOrDefault(key, key), "账号 " + a.getAccount(), "成功");
        return ok(key, c, a);
    }

    /* ---------- 居民注册（仅居民端） ---------- */

    @Transactional
    public Map<String, Object> register(String name, String phone, String cid, String password) {
        String n = name == null ? "" : name.trim();
        String p = phone == null ? "" : phone.trim();
        String q = cid == null ? "" : cid.trim();
        String pwd = password == null ? "" : password.trim();
        if (n.length() < 2 || n.length() > 20) throw new IllegalArgumentException("姓名长度需为 2—20 个字符");
        if (!p.matches("^1[3-9]\\d{9}$")) throw new IllegalArgumentException("请输入正确的 11 位手机号");
        if (pwd.length() < 6 || pwd.length() > 20) throw new IllegalArgumentException("密码长度需为 6—20 位");
        if (pwd.contains(" ")) throw new IllegalArgumentException("密码不能包含空格");
        Community community = communityRepo.findById(q)
                .orElseThrow(() -> new IllegalArgumentException("请选择所在社区"));
        if (accountRepo.existsByAccountIgnoreCase(p)) {
            throw new IllegalArgumentException("该手机号已注册，请直接登录");
        }

        Account a = new Account();
        a.setAccount(p);
        a.setName(n);
        a.setRole("resident");
        a.setRoleLabel(community.getShortName() + "社区居民");
        a.setPasswordHash(passwordService.hash(pwd));
        a.setCid(community.getId());
        a.setAvatar(n.substring(0, 1));
        a.setBuiltin(false);
        a.setEnabled(true);
        a.setVerified(false);
        a.setCreatedAt(LocalDateTime.now().format(MIN));
        accountRepo.save(a);

        audit.logAs(a.getName(), a.getRoleLabel(), "居民自助注册", p, "加入 " + community.getName() + " · 账号已写入 qh_account", "成功");
        JsonNode c = bootstrap.config("clients").get("resident");
        Map<String, Object> out = ok("resident", c, a);
        out.put("registered", true);
        return out;
    }

    /* ---------- 退出登录 ---------- */

    public Map<String, Object> logout(String token) {
        sessionStore.revoke(token);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        return out;
    }

    /* ---------- 账号列表（区级总评端组织与权限 / 社区工作台查看报名人） ---------- */

    public Map<String, Object> accounts(String onlyCid) {
        Map<String, String> comNames = new LinkedHashMap<>();
        for (Community cm : communityRepo.findAll()) comNames.put(cm.getId(), cm.getName());

        List<Map<String, Object>> list = new ArrayList<>();
        Map<String, Integer> counts = new LinkedHashMap<>();
        counts.put("admin", 0);
        counts.put("worker", 0);
        counts.put("resident", 0);
        counts.put("builtin", 0);
        for (Account a : accountRepo.findAll(Sort.by(Sort.Direction.DESC, "builtin").and(Sort.by(Sort.Direction.ASC, "id")))) {
            if (onlyCid != null && !("resident".equals(a.getRole()) && onlyCid.equals(a.getCid()))) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("account", a.getAccount());
            m.put("name", a.getName());
            m.put("role", a.getRole());
            m.put("roleLabel", a.getRoleLabel());
            m.put("cid", a.getCid());
            m.put("community", a.getCid() == null ? "" : comNames.getOrDefault(a.getCid(), a.getCid()));
            m.put("avatar", a.getAvatar());
            m.put("builtin", a.isBuiltin());
            m.put("enabled", a.isEnabled());
            m.put("createdAt", a.getCreatedAt());
            m.put("lastLoginAt", a.getLastLoginAt());
            list.add(m);
            counts.merge(a.getRole(), 1, Integer::sum);
            if (a.isBuiltin()) counts.merge("builtin", 1, Integer::sum);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("total", list.size());
        out.put("counts", counts);
        out.put("list", list);
        return out;
    }

    private Map<String, Object> ok(String client, JsonNode c, Account a) {
        AuthSession session = sessionStore.issue(a);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("token", session.getToken());
        out.put("expiresAt", session.getExpiresAt());
        out.put("client", client);
        out.put("name", c == null || c.isNull() ? CLIENT_NAMES.getOrDefault(client, client) : c.path("name").asText());
        out.put("shell", c == null || c.isNull() ? "" : c.path("shell").asText());
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("uid", a.getId());
        user.put("name", a.getName());
        user.put("role", a.getRoleLabel());
        user.put("avatar", a.getAvatar());
        user.put("account", a.getAccount());
        user.put("cid", a.getCid());
        user.put("builtin", a.isBuiltin());
        user.put("cadmin", session.isCommunityAdmin());
        user.put("verified", a.getVerified() == null || a.getVerified());
        out.put("user", user);
        return out;
    }

    private Map<String, Object> fail(String msg) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", false);
        out.put("message", msg);
        return out;
    }
}
