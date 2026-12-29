package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区活动：社区端展示与居民报名，社区工作台（社区工作者岗位）发布、编辑与上下架 */
@Entity
@Table(name = "qh_activity")
@Getter
@Setter
@NoArgsConstructor
public class Activity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 16)
    private String cid;

    @Column(nullable = false, length = 120)
    private String title;

    /** 志愿服务 / 议事协商 / 文化节庆 / 环境整治 / 关爱服务 / 亲子课堂 */
    @Column(length = 24)
    private String category;

    /** 封面图片站内路径，如 /media/activities/act-volunteer.jpg */
    @Column(length = 200)
    private String cover;

    @Column(length = 700)
    private String summary;

    /** 活动时间 yyyy-MM-dd HH:mm */
    @Column(name = "held_at", length = 24)
    private String heldAt;

    @Column(length = 120)
    private String location;

    @Column(length = 80)
    private String host;

    /** 发布时登记的状态（报名中 / 已举办）；对外展示状态由 ActivityService.effectiveStatus 按时间与下架标记实时推导 */
    @Column(length = 16)
    private String status;

    /** 手动下架标记：true 表示已下架（社区端不展示、不计入活动参与分），可重新上架 */
    @Column(name = "cancelled")
    private Boolean cancelled;

    @Column(name = "updated_at", length = 24)
    private String updatedAt;

    @Column(name = "capacity")
    private Integer capacity;

    @Column(name = "created_at", length = 24)
    private String createdAt;

    @Column(name = "sort_no")
    private Integer sortNo;
}
