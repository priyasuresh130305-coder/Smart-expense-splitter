package com.team.smartexpensesplitter.dto;

import java.math.BigDecimal;

public class ExpenseSplitResponseDTO {

    private Long id;
    private Long expenseId;
    private String description;
    private Long userId;
    private String userName;
    private BigDecimal shareAmount;
    private Long paidByUserId;
    private String paidByName;

    public ExpenseSplitResponseDTO() {
    }

    public ExpenseSplitResponseDTO(
            Long id,
            Long expenseId,
            String description,
            Long userId,
            String userName,
            BigDecimal shareAmount,
            Long paidByUserId,
            String paidByName) {

        this.id = id;
        this.expenseId = expenseId;
        this.description = description;
        this.userId = userId;
        this.userName = userName;
        this.shareAmount = shareAmount;
        this.paidByUserId = paidByUserId;
        this.paidByName = paidByName;
    }

    public Long getId() {
        return id;
    }

    public Long getExpenseId() {
        return expenseId;
    }

    public String getDescription() {
        return description;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUserName() {
        return userName;
    }

    public BigDecimal getShareAmount() {
        return shareAmount;
    }

    public Long getPaidByUserId() {
        return paidByUserId;
    }

    public String getPaidByName() {
        return paidByName;
    }
}