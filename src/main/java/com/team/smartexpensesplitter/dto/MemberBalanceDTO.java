package com.team.smartexpensesplitter.dto;

import java.math.BigDecimal;

public class MemberBalanceDTO {

    private Long userId;
    private String userName;
    private BigDecimal totalPaid;
    private BigDecimal totalShare;
    private BigDecimal balance;

    public MemberBalanceDTO() {
    }

    public MemberBalanceDTO(Long userId, String userName,
                            BigDecimal totalPaid,
                            BigDecimal totalShare,
                            BigDecimal balance) {
        this.userId = userId;
        this.userName = userName;
        this.totalPaid = totalPaid;
        this.totalShare = totalShare;
        this.balance = balance;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public BigDecimal getTotalPaid() {
        return totalPaid;
    }

    public void setTotalPaid(BigDecimal totalPaid) {
        this.totalPaid = totalPaid;
    }

    public BigDecimal getTotalShare() {
        return totalShare;
    }

    public void setTotalShare(BigDecimal totalShare) {
        this.totalShare = totalShare;
    }

    public BigDecimal getBalance() {
        return balance;
    }

    public void setBalance(BigDecimal balance) {
        this.balance = balance;
    }
}