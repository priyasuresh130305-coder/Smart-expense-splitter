package com.team.smartexpensesplitter.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class PaymentResponseDTO {

    private Long id;
    private BigDecimal amount;
    private LocalDate paymentDate;
    private String description;
    private Long groupId;
    private String groupName;
    private Long paidByUserId;
    private String paidByName;
    private Long receivedByUserId;
    private String receivedByName;

    public PaymentResponseDTO(
            Long id,
            BigDecimal amount,
            LocalDate paymentDate,
            String description,
            Long groupId,
            String groupName,
            Long paidByUserId,
            String paidByName,
            Long receivedByUserId,
            String receivedByName) {

        this.id = id;
        this.amount = amount;
        this.paymentDate = paymentDate;
        this.description = description;
        this.groupId = groupId;
        this.groupName = groupName;
        this.paidByUserId = paidByUserId;
        this.paidByName = paidByName;
        this.receivedByUserId = receivedByUserId;
        this.receivedByName = receivedByName;
    }

    public Long getId() {
        return id;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public String getDescription() {
        return description;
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

    public Long getReceivedByUserId() {
        return receivedByUserId;
    }

    public String getReceivedByName() {
        return receivedByName;
    }
}