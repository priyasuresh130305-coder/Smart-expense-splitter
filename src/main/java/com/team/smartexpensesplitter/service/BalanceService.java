package com.team.smartexpensesplitter.service;

import com.team.smartexpensesplitter.dto.*;
import com.team.smartexpensesplitter.entity.*;
import com.team.smartexpensesplitter.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

@Service
public class BalanceService {

    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository expenseSplitRepository;

    public BalanceService(
            GroupRepository groupRepository,
            GroupMemberRepository groupMemberRepository,
            ExpenseRepository expenseRepository,
            ExpenseSplitRepository expenseSplitRepository) {

        this.groupRepository = groupRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.expenseRepository = expenseRepository;
        this.expenseSplitRepository = expenseSplitRepository;
    }

    // Calculate Group Balance
    public GroupBalanceResponseDTO getGroupBalance(Long groupId) {

        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group not found"));

        Map<Long, MemberBalanceDTO> balances = new LinkedHashMap<>();

        // Initialize all group members
        List<GroupMember> members =
                groupMemberRepository.findByGroup_Id(groupId);

        for (GroupMember member : members) {

            User user = member.getUser();

            balances.put(user.getId(),
                    new MemberBalanceDTO(
                            user.getId(),
                            user.getName(),
                            BigDecimal.ZERO,
                            BigDecimal.ZERO,
                            BigDecimal.ZERO
                    ));
        }

        BigDecimal totalExpense = BigDecimal.ZERO;

        // Get expenses belonging to this group
        List<Expense> expenses =
                expenseRepository.findByGroup_Id(groupId);

        for (Expense expense : expenses) {

            // Only include expenses with generated splits
            List<ExpenseSplit> splits =
                    expenseSplitRepository.findByExpense_Id(
                            expense.getId());

            if (splits.isEmpty()) {
                continue;
            }

            totalExpense = totalExpense.add(expense.getAmount());

            // Add amount paid by the payer
            Long payerId = expense.getPaidBy().getId();

            MemberBalanceDTO payer = balances.get(payerId);

            if (payer == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Expense payer is not a current group member");
            }

            payer.setTotalPaid(
                    payer.getTotalPaid().add(expense.getAmount()));

            // Add each member's share
            for (ExpenseSplit split : splits) {

                Long userId = split.getUser().getId();

                MemberBalanceDTO memberBalance = balances.get(userId);

                if (memberBalance == null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "An expense recipient is not a current group member");
                }

                memberBalance.setTotalShare(
                        memberBalance.getTotalShare()
                                .add(split.getShareAmount()));
            }
        }

        // Calculate net balance
        List<MemberBalanceDTO> memberBalances =
                new ArrayList<>(balances.values());

        for (MemberBalanceDTO member : memberBalances) {

            BigDecimal balance = member.getTotalPaid()
                    .subtract(member.getTotalShare());

            member.setBalance(balance);
        }

        // Generate settlement suggestions
        List<SettlementDTO> settlements =
                calculateSettlements(memberBalances);

        return new GroupBalanceResponseDTO(
                group.getId(),
                group.getGroupName(),
                totalExpense,
                memberBalances,
                settlements
        );
    }

    // Calculate who owes whom
    private List<SettlementDTO> calculateSettlements(List<MemberBalanceDTO> balances) {

        List<SettlementDTO> settlements = new ArrayList<>();

        List<MemberBalanceDTO> debtors = new ArrayList<>();
        List<MemberBalanceDTO> creditors = new ArrayList<>();

        List<BigDecimal> debtorAmounts = new ArrayList<>();
        List<BigDecimal> creditorAmounts = new ArrayList<>();

        // Separate debtors and creditors
        for (MemberBalanceDTO member : balances) {

            if (member.getBalance().compareTo(BigDecimal.ZERO) < 0) {
                debtors.add(member);
                debtorAmounts.add(member.getBalance().abs());
            }
            else if (member.getBalance().compareTo(BigDecimal.ZERO) > 0) {
                creditors.add(member);
                creditorAmounts.add(member.getBalance());
            }
        }

        int debtorIndex = 0;
        int creditorIndex = 0;

        // Calculate settlements without changing original balances
        while (debtorIndex < debtors.size()
                && creditorIndex < creditors.size()) {

            MemberBalanceDTO debtor = debtors.get(debtorIndex);
            MemberBalanceDTO creditor = creditors.get(creditorIndex);

            BigDecimal amountOwed = debtorAmounts.get(debtorIndex);
            BigDecimal amountToReceive = creditorAmounts.get(creditorIndex);

            BigDecimal settlementAmount = amountOwed.min(amountToReceive);

            SettlementDTO settlement = new SettlementDTO();

            settlement.setFromUserId(debtor.getUserId());
            settlement.setFromUserName(debtor.getUserName());

            settlement.setToUserId(creditor.getUserId());
            settlement.setToUserName(creditor.getUserName());

            settlement.setAmount(settlementAmount);

            settlements.add(settlement);

            // Update temporary amounts only
            debtorAmounts.set(
                    debtorIndex,
                    amountOwed.subtract(settlementAmount)
            );

            creditorAmounts.set(
                    creditorIndex,
                    amountToReceive.subtract(settlementAmount)
            );

            if (debtorAmounts.get(debtorIndex)
                    .compareTo(BigDecimal.ZERO) == 0) {
                debtorIndex++;
            }

            if (creditorAmounts.get(creditorIndex)
                    .compareTo(BigDecimal.ZERO) == 0) {
                creditorIndex++;
            }
        }

        return settlements;
    }


}