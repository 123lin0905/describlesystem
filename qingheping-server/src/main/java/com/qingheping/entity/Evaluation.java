package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 多模态评价记录（随手拍 / 语音 / 巡查上报，AI 预识别后进入人工核实或转工单） */
@Entity
@Table(name = "qh_evaluation")
@Getter
@Setter
@NoArgsConstructor
public class Evaluation {
    @Id
    @Column(length = 32)
    private String id;

    @Column(length = 16)
    private String cid;

    private String loc;

    @Column(name = "ind_code", length = 8)
    private String ind;

    private int pol;

    private double conf;

    private String risk;

    private String scene;

    private String art;

    private String channel;

    @Column(name = "time_str", length = 24)
    private String time;

    private String status;

    /** 关联工单号（转工单后回填） */
    @Column(name = "order_id", length = 32)
    private String order;

    @Column(name = "content", length = 1000)
    private String text;

    @Column(length = 500)
    private String ai;

    @Column(length = 500)
    private String suggest;

    /** 居民上传的现场照片相对路径（JSON 数组，如 ["/uploads/2026/12/xxx.jpg"]） */
    @Column(name = "photos", length = 2000)
    private String photos;

    /** 上报居民账号 id（居民端上报后回填，用于「我的上报」与后台溯源） */
    @Column(name = "uid")
    private Long uid;

    /** 上报人姓名快照 */
    @Column(name = "reporter", length = 40)
    private String reporter;

    /** 情绪识别：满意 / 平和 / 不满 / 焦虑 / 愤怒 / 求助 / 无助 */
    @Column(name = "emotion", length = 8)
    private String emotion;

    /** 情绪强度 0—100 */
    @Column(name = "emotion_level")
    private Integer emotionLevel;

    /** 关爱对象标签，英文逗号分隔（独居老人、留守儿童、残疾人等） */
    @Column(name = "care_tags", length = 120)
    private String careTags;

    /** 情绪识别线索词，英文逗号分隔 */
    @Column(name = "emotion_cues", length = 200)
    private String emotionCues;

    /** 情绪识别引擎（大模型名称或规则引擎） */
    @Column(name = "emotion_engine", length = 60)
    private String emotionEngine;

    /** 场景识别与指标映射引擎（大模型名称或规则引擎） */
    @Column(name = "ai_engine", length = 60)
    private String aiEngine;
}
