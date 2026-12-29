package com.qingheping.repository;

import com.qingheping.entity.WorkOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, String> {
    List<WorkOrder> findAllByOrderBySortNoAsc();
}
