package com.qingheping.repository;

import com.qingheping.entity.CommunitySatScore;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunitySatScoreRepository extends JpaRepository<CommunitySatScore, Long> {
    List<CommunitySatScore> findByCommunityId(String communityId);
}
