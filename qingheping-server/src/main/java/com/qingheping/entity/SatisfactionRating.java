package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 居民满意度评价提交记录（六微指数打星） */
@Entity
@Table(name = "qh_satisfaction_rating")
@Getter
@Setter
@NoArgsConstructor
public class SatisfactionRating {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 16)
    private String cid;

    @Lob
    @Column(name = "scores_json", columnDefinition = "LONGTEXT")
    private String scoresJson;

    @Column(name = "created_at", length = 24)
    private String createdAt;

    /** 提交满意度评价的居民账号 id */
    @Column(name = "uid")
    private Long uid;

    /** 是否不计入社区得分（社区管理员为被评价方，其评价仅留痕不计分） */
    @Column(name = "excluded")
    private Boolean excluded;
}
