package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.ExpenseDTO;
import com.team.smartexpensesplitter.dto.ExpenseResponseDTO;
import com.team.smartexpensesplitter.service.ExpenseService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    // Add Expense
    @PostMapping
    public ResponseEntity<ExpenseResponseDTO> addExpense(
            @Valid @RequestBody ExpenseDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(expenseService.addExpense(dto));
    }

    // Get All Expenses by Group
    @GetMapping("/group/{groupId}")
    public ResponseEntity<List<ExpenseResponseDTO>> getExpensesByGroup(
            @PathVariable Long groupId) {

        return ResponseEntity.ok(
                expenseService.getExpensesByGroup(groupId));
    }

    // Get Expense by ID
    @GetMapping("/{id}")
    public ResponseEntity<ExpenseResponseDTO> getExpenseById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                expenseService.getExpenseById(id));
    }
    // Delete Expense
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteExpense(@PathVariable Long id) {

        expenseService.deleteExpense(id);

        return ResponseEntity.ok("Expense deleted successfully");
    }
}