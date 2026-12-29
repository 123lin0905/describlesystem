package com.qingheping.repository;

import com.qingheping.entity.IndicatorReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IndicatorReportRepository extends JpaRepository<IndicatorReport, Long> {
    List<IndicatorReport> findByCidOrderByIdDesc(String cid);

    List<IndicatorReport> findAllByOrderByIdDesc();
}
