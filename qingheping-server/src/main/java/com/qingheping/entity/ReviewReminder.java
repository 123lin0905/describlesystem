package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 复评提醒：社区工作者对待复评工单发起提醒后落库，居民端登录即可看到并确认办结 */
@Entity
@Table(name = "qh_review_reminder")
@Getter
@Setter
@NoArgsConstructor
public class ReviewReminder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", length = 32)
    private String orderId;

    /** 提醒对象所属社区（居民端按 cid 取自己的提醒） */
    @Column(length = 16)
    private String cid;

    /** 发起提醒的社区工作者姓名 / 岗位 */
    @Column(name = "from_name", length = 32)
    private String fromName;

    @Column(name = "from_role", length = 32)
    private String fromRole;

    @Column(length = 500)
    private String note;

    @Column(name = "created_at", length = 24)
    private String createdAt;

    /** 待确认 / 已确认 */
    @Column(length = 16)
    private String status;

    @Column(name = "handled_at", length = 24)
    private String handledAt;
}
