package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 整改工单（评价转办 / 12345 转办 / 居民议事厅 / 网格巡查），闭环：待响应→办理中→待复评→已办结 */
@Entity
@Table(name = "qh_work_order")
@Getter
@Setter
@NoArgsConstructor
public class WorkOrder {
    @Id
    @Column(length = 32)
    private String id;

    @Column(length = 16)
    private String cid;

    private String loc;

    @Column(name = "ind_code", length = 8)
    private String ind;

    private String urgent;

    private String status;

    /** 处置时限剩余秒数（服务端基准值） */
    private long remaining;

    @Column(name = "created_at", length = 24)
    private String created;

    @Column(name = "deadline_at", length = 24)
    private String deadline;

    private String unit;

    private String owner;

    @Column(name = "grid_name")
    private String grid;

    private String source;

    private int scoreBefore;

    private int scoreAfter;

    private String art;

    @Column(name = "raw_text", length = 1000)
    private String rawText;

    @Column(name = "ai_scene")
    private String aiScene;

    @Column(name = "ai_conf")
    private double aiConf;

    @Column(name = "ai_suggest", length = 500)
    private String aiSuggest;

    @Column(name = "reply_text", length = 1000)
    private String reply;

    @Column(name = "accepted_at", length = 24)
    private String accepted;

    @Column(name = "closed_at", length = 24)
    private String closed;

    @Column(name = "reviewed_at", length = 24)
    private String reviewed;

    private int confirmDays;

    private int totalDays;

    @Column(name = "sort_no")
    private int sortNo;

    /** 居民上报时上传的现场照片（JSON 数组，转工单时从评价复制） */
    @Column(name = "photos", length = 2000)
    private String photos;

    /** 责任单位办结时上传的整改后现场照片（JSON 数组） */
    @Column(name = "after_photos", length = 2000)
    private String afterPhotos;

    /** 关爱优先说明：情绪 / 关爱对象触发的紧急度升级记录 */
    @Column(name = "care_note", length = 300)
    private String careNote;

    /** 关爱对象标签（随来源评价写入） */
    @Column(name = "care_tags", length = 120)
    private String careTags;

    /** 办结照片比对结论（视觉模型） */
    @Column(name = "after_check", length = 300)
    private String afterCheck;

    /** 比对是否通过：true 通过 / false 未通过 / null 需人工复核 */
    @Column(name = "after_check_passed")
    private Boolean afterCheckPassed;

    @Column(name = "after_check_engine", length = 60)
    private String afterCheckEngine;
}
