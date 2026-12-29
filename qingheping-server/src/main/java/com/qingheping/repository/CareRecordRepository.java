package com.qingheping.repository;

import com.qingheping.entity.CareRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CareRecordRepository extends JpaRepository<CareRecord, Long> {
    List<CareRecord> findByCidOrderByIdDesc(String cid);

    List<CareRecord> findAllByOrderByIdDesc();
}
