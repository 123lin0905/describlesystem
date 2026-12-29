package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 客观评价指标（v2026.5 共 16 项，权重合计 100 分） */
@Entity
@Table(name = "qh_indicator")
@Getter
@Setter
@NoArgsConstructor
public class Indicator {
    @Id
    @Column(length = 8)
    private String code;

    @Column(name = "chapter_key", length = 4)
    private String ch;

    private String name;

    @Column(name = "short_name")
    private String shortName;

    private double weight;

    @Column(name = "clause_text")
    private String clause;

    @Column(length = 1000)
    private String obs;

    @Column(name = "data_source")
    private String src;

    @Column(name = "sort_no")
    private int sort;
}
