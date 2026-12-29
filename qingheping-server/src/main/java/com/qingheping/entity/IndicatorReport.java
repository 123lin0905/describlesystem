package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 客观指标数据填报：社区管理员按采集模板填报原始数据，区级总评端审核后才折算为指标得分 */
@Entity
@Table(name = "qh_indicator_report")
@Getter
@Setter
@NoArgsConstructor
public class IndicatorReport {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 16)
    private String cid;

    @Column(name = "ind_code", length = 8)
    private String ind;

    /** 原始值说明，如 “四有一化完成 18/20 个小区” */
    @Column(name = "raw_value", length = 200)
    private String rawValue;

    /** 社区自评折算分（仅供参考，不直接计分） */
    @Column(name = "self_score")
    private Double selfScore;

    @Column(length = 300)
    private String evidence;

    /** 待审核 / 已采纳 / 退回 */
    @Column(length = 8)
    private String status;

    @Column(name = "review_note", length = 300)
    private String reviewNote;

    /** 采纳后写入的指标得分 */
    @Column(name = "adopted_score")
    private Double adoptedScore;

    @Column(name = "submitted_by", length = 40)
    private String submittedBy;

    @Column(name = "submitted_at", length = 24)
    private String submittedAt;

    @Column(name = "reviewed_at", length = 24)
    private String reviewedAt;
}
