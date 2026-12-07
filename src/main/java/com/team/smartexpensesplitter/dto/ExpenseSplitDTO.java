package com.team.smartexpensesplitter.dto;

import jakarta.validation.constraints.NotNull;

public class ExpenseSplitDTO {

    @NotNull(message = "Expense ID is required")
    private Long expenseId;

    public ExpenseSplitDTO() {
    }

    public ExpenseSplitDTO(Long expenseId) {
        this.expenseId = expenseId;
    }

    public Long getExpenseId() {
        return expenseId;
    }

    public void setExpenseId(Long expenseId) {
        this.expenseId = expenseId;
    }
}