package com.team.smartexpensesplitter.repository;

import com.team.smartexpensesplitter.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByGroup_Id(Long groupId);
}