package com.qingheping.repository;

import com.qingheping.entity.CommunityFact;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityFactRepository extends JpaRepository<CommunityFact, Long> {
    List<CommunityFact> findByCommunityIdOrderBySortAsc(String communityId);
}
