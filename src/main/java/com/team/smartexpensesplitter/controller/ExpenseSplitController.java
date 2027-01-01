package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.ExpenseSplitDTO;
import com.team.smartexpensesplitter.dto.ExpenseSplitResponseDTO;
import com.team.smartexpensesplitter.service.ExpenseSplitService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expense-splits")
public class ExpenseSplitController {

    private final ExpenseSplitService expenseSplitService;

    public ExpenseSplitController(
            ExpenseSplitService expenseSplitService) {

        this.expenseSplitService = expenseSplitService;
    }

    // Generate Expense Splits
    @PostMapping
    public ResponseEntity<List<ExpenseSplitResponseDTO>> splitExpense(
            @Valid @RequestBody ExpenseSplitDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(expenseSplitService.splitExpense(
                        dto.getExpenseId()));
    }
    // Delete Expense Splits
    @DeleteMapping("/expense/{expenseId}")
    public ResponseEntity<Void> deleteExpenseSplits(
            @PathVariable Long expenseId) {

        expenseSplitService.deleteExpenseSplits(expenseId);

        return ResponseEntity.noContent().build();
    }

    // Get Expense Splits
    @GetMapping("/expense/{expenseId}")
    public ResponseEntity<List<ExpenseSplitResponseDTO>> getExpenseSplits(
            @PathVariable Long expenseId) {

        return ResponseEntity.ok(
                expenseSplitService.getExpenseSplits(expenseId));
    }
}