package com.qingheping.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** 社区 × 满意度六微指数得分 */
@Entity
@Table(name = "qh_community_sat", uniqueConstraints = @UniqueConstraint(columnNames = {"community_id", "sat_code"}))
@Getter
@Setter
@NoArgsConstructor
public class CommunitySatScore {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "community_id", length = 16)
    private String communityId;

    @Column(name = "sat_code", length = 8)
    private String code;

    private double score;
}
