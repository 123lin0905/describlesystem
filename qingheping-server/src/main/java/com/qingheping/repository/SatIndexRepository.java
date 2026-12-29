package com.qingheping.repository;

import com.qingheping.entity.SatIndex;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SatIndexRepository extends JpaRepository<SatIndex, String> {
    List<SatIndex> findAllByOrderBySortAsc();
}
