package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 操作审计日志（真实写入数据库，由各业务写操作与登录/注册记录） */
@Entity
@Table(name = "qh_audit_log")
@Getter
@Setter
@NoArgsConstructor
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "log_time", length = 19)
    private String logTime;

    @Column(length = 64)
    private String operator;

    @Column(length = 64)
    private String role;

    @Column(length = 64)
    private String action;

    @Column(length = 160)
    private String target;

    @Column(length = 600)
    private String detail;

    @Column(length = 16)
    private String result;
}
