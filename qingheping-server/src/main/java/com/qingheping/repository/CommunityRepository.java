package com.qingheping.repository;

import com.qingheping.entity.Community;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommunityRepository extends JpaRepository<Community, String> {
    List<Community> findAllByOrderByRankAsc();
}
