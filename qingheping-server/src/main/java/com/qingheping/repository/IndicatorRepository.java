package com.qingheping.repository;

import com.qingheping.entity.Indicator;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IndicatorRepository extends JpaRepository<Indicator, String> {
    List<Indicator> findAllByOrderBySortAsc();
}
