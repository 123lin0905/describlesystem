package com.qingheping.repository;

import com.qingheping.entity.KbArticle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KbArticleRepository extends JpaRepository<KbArticle, Long> {
    List<KbArticle> findAllByOrderBySortAsc();
}
