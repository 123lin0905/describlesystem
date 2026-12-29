package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区活动报名记录：同一居民同一活动只保留一条 */
@Entity
@Table(name = "qh_activity_signup",
        uniqueConstraints = @UniqueConstraint(name = "uk_activity_account", columnNames = {"activity_id", "account_id"}))
@Getter
@Setter
@NoArgsConstructor
public class ActivitySignup {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "activity_id", nullable = false)
    private Long activityId;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "created_at", length = 24)
    private String createdAt;
}
