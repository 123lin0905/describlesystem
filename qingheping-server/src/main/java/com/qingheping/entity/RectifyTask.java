package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 整改任务：区级总评端按短板指标下发给社区，社区管理员提交整改反馈，总评端确认 */
@Entity
@Table(name = "qh_rectify_task")
@Getter
@Setter
@NoArgsConstructor
public class RectifyTask {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 16)
    private String cid;

    /** 关联指标编码 */
    @Column(name = "ind_code", length = 8)
    private String ind;

    @Column(length = 80)
    private String title;

    @Column(length = 600)
    private String content;

    /** 整改期限 yyyy-MM-dd */
    @Column(length = 16)
    private String deadline;

    /** 待反馈 / 已反馈 / 已确认 / 退回 */
    @Column(length = 12)
    private String status;

    @Column(length = 800)
    private String feedback;

    @Column(name = "feedback_by", length = 40)
    private String feedbackBy;

    @Column(name = "feedback_at", length = 24)
    private String feedbackAt;

    @Column(name = "review_note", length = 300)
    private String reviewNote;

    @Column(name = "created_by", length = 40)
    private String createdBy;

    @Column(name = "created_at", length = 24)
    private String createdAt;
}
