package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区公开事实摘录（用于画像佐证，不参与评分） */
@Entity
@Table(name = "qh_community_fact")
@Getter
@Setter
@NoArgsConstructor
public class CommunityFact {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "community_id", length = 16)
    private String communityId;

    @Column(name = "fact_date", length = 16)
    private String date;

    @Column(name = "source_name")
    private String src;

    private String title;

    @Column(length = 600)
    private String summary;

    private String tag;

    @Column(name = "sort_no")
    private int sort;
}
