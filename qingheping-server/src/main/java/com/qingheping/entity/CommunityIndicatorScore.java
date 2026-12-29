package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区 × 客观指标得分 */
@Entity
@Table(name = "qh_community_indicator", uniqueConstraints = @UniqueConstraint(columnNames = {"community_id", "ind_code"}))
@Getter
@Setter
@NoArgsConstructor
public class CommunityIndicatorScore {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "community_id", length = 16)
    private String communityId;

    @Column(name = "ind_code", length = 8)
    private String code;

    private double score;
}
