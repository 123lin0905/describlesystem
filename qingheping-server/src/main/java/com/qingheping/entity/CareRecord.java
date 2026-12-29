package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 特殊群体关爱台账：社区管理员建档并记录巡访，居民上报中识别出的关爱线索可一键建档 */
@Entity
@Table(name = "qh_care_record")
@Getter
@Setter
@NoArgsConstructor
public class CareRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 16)
    private String cid;

    /** 对象称呼（脱敏，如 王婆婆） */
    @Column(length = 40)
    private String name;

    /** 独居老人 / 留守儿童 / 残疾人 / 困境家庭 等 */
    @Column(name = "care_group", length = 20)
    private String group;

    @Column(length = 120)
    private String address;

    @Column(length = 300)
    private String note;

    /** 关爱等级：重点 / 一般 */
    @Column(length = 8)
    private String level;

    /** 巡访周期（天） */
    @Column(name = "visit_cycle")
    private Integer visitCycle;

    @Column(name = "last_visit", length = 24)
    private String lastVisit;

    @Column(name = "last_visit_note", length = 300)
    private String lastVisitNote;

    @Column(name = "visit_count")
    private Integer visitCount;

    /** 来源：手动建档 / 上报识别 */
    @Column(length = 12)
    private String source;

    @Column(name = "eval_id", length = 32)
    private String evalId;

    @Column(name = "created_at", length = 24)
    private String createdAt;
}
