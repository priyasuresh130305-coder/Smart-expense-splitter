package com.team.smartexpensesplitter.repository;

import com.team.smartexpensesplitter.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByGroup_Id(Long groupId);
}