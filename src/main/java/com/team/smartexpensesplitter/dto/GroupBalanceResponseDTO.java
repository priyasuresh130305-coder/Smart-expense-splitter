package com.team.smartexpensesplitter.dto;

import java.math.BigDecimal;
import java.util.List;

public class GroupBalanceResponseDTO {

    private Long groupId;
    private String groupName;
    private BigDecimal totalExpense;
    private List<MemberBalanceDTO> memberBalances;
    private List<SettlementDTO> settlements;

    public GroupBalanceResponseDTO() {
    }

    public GroupBalanceResponseDTO(
            Long groupId,
            String groupName,
            BigDecimal totalExpense,
            List<MemberBalanceDTO> memberBalances,
            List<SettlementDTO> settlements) {

        this.groupId = groupId;
        this.groupName = groupName;
        this.totalExpense = totalExpense;
        this.memberBalances = memberBalances;
        this.settlements = settlements;
    }

    public Long getGroupId() {
        return groupId;
    }

    public void setGroupId(Long groupId) {
        this.groupId = groupId;
    }

    public String getGroupName() {
        return groupName;
    }

    public void setGroupName(String groupName) {
        this.groupName = groupName;
    }

    public BigDecimal getTotalExpense() {
        return totalExpense;
    }

    public void setTotalExpense(BigDecimal totalExpense) {
        this.totalExpense = totalExpense;
    }

    public List<MemberBalanceDTO> getMemberBalances() {
        return memberBalances;
    }

    public void setMemberBalances(List<MemberBalanceDTO> memberBalances) {
        this.memberBalances = memberBalances;
    }

    public List<SettlementDTO> getSettlements() {
        return settlements;
    }

    public void setSettlements(List<SettlementDTO> settlements) {
        this.settlements = settlements;
    }
}