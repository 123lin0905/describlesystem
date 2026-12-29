package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区公告：社区管理员发布，本社区居民在社区端首页查看 */
@Entity
@Table(name = "qh_notice")
@Getter
@Setter
@NoArgsConstructor
public class Notice {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 16)
    private String cid;

    @Column(length = 60)
    private String title;

    @Column(length = 600)
    private String content;

    /** 通知 / 提醒 / 公示 */
    @Column(length = 8)
    private String tag;

    @Column(length = 40)
    private String author;

    @Column(name = "created_at", length = 24)
    private String createdAt;
}
