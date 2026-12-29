package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区档案与综合评分快照（综合分 = 0.7 × 客观分 + 0.3 × 满意度分） */
@Entity
@Table(name = "qh_community")
@Getter
@Setter
@NoArgsConstructor
public class Community {
    @Id
    @Column(length = 16)
    private String id;

    private String name;

    @Column(name = "short_name")
    private String shortName;

    private String street;

    @Column(name = "type_name")
    private String type;

    @Column(name = "form_name")
    private String form;

    @Column(name = "group_name")
    private String group;

    private int households;

    @Column(name = "built_year")
    private int year;

    @Column(name = "pub_info", length = 500)
    private String pub;

    @Column(name = "rank_no")
    private int rank;

    private double obj;

    private double sat;

    private double comp;

    private String grade;

    /** 相对上季度综合分变化（演示值） */
    private double delta;
}
