package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 客观评价三章：发展 / 治理 / 服务 */
@Entity
@Table(name = "qh_chapter")
@Getter
@Setter
@NoArgsConstructor
public class Chapter {
    @Id
    @Column(name = "chapter_key", length = 8)
    private String key;

    private String name;

    @Column(name = "full_name")
    private String full;

    private double weight;

    private String color;

    @Column(name = "sort_no")
    private int sort;
}
