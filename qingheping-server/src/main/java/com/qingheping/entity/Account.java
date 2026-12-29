package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * 系统账号：管理端 / 社区工作端账号由数据库内置（builtin = true），
 * 居民账号支持在居民端自助注册（builtin = false），全部落库 qh_account。
 */
@Entity
@Table(name = "qh_account")
@Getter
@Setter
@NoArgsConstructor
public class Account {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 登录账号：管理端 / 工作端为邮箱或工号，居民为 11 位手机号 */
    @Column(nullable = false, unique = true, length = 64)
    private String account;

    @Column(nullable = false, length = 40)
    private String name;

    /** admin / worker / resident */
    @Column(nullable = false, length = 16)
    private String role;

    /** 角色展示名：区级管理员 / 网格员 / 荷花池社区居民 */
    @Column(name = "role_label", length = 40)
    private String roleLabel;

    /** PBKDF2 加盐哈希，格式 pbkdf2$迭代次数$salt$hash */
    @Column(name = "password_hash", nullable = false, length = 200)
    private String passwordHash;

    /** 所属社区（居民、社区工作端账号必填；管理端为空） */
    @Column(length = 16)
    private String cid;

    @Column(length = 8)
    private String avatar;

    /** 是否数据库内置账号（内置账号不开放注册） */
    @Column(nullable = false)
    private boolean builtin;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "created_at", length = 24)
    private String createdAt;

    @Column(name = "last_login_at", length = 24)
    private String lastLoginAt;

    /** 居民入驻核验：社区管理员核验后为 true；null 视为历史账号（已核验） */
    @Column(name = "verified")
    private Boolean verified;
}
