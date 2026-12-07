package com.team.smartexpensesplitter.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ExpenseResponseDTO {

    private Long id;
    private String description;
    private BigDecimal amount;
    private LocalDate expenseDate;
    private Long groupId;
    private String groupName;
    private Long paidByUserId;
    private String paidByName;

    public ExpenseResponseDTO() {
    }

    public ExpenseResponseDTO(Long id, String description,
                              BigDecimal amount, LocalDate expenseDate,
                              Long groupId, String groupName,
                              Long paidByUserId, String paidByName) {

        this.id = id;
        this.description = description;
        this.amount = amount;
        this.expenseDate = expenseDate;
        this.groupId = groupId;
        this.groupName = groupName;
        this.paidByUserId = paidByUserId;
        this.paidByName = paidByName;
    }

    public Long getId() {
        return id;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public LocalDate getExpenseDate() {
        return expenseDate;
    }

    public Long getGroupId() {
        return groupId;
    }

    public String getGroupName() {
        return groupName;
    }

    public Long getPaidByUserId() {
        return paidByUserId;
    }

    public String getPaidByName() {
        return paidByName;
    }
}