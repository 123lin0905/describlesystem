package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 居民满意度六微指数 */
@Entity
@Table(name = "qh_sat_index")
@Getter
@Setter
@NoArgsConstructor
public class SatIndex {
    @Id
    @Column(length = 8)
    private String code;

    private String name;

    @Column(name = "short_name")
    private String shortName;

    private double weight;

    @Column(name = "descr")
    private String desc;

    @Column(name = "sort_no")
    private int sort;
}
