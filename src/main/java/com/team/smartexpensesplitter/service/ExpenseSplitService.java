package com.team.smartexpensesplitter.service;

import com.team.smartexpensesplitter.dto.ExpenseSplitResponseDTO;
import com.team.smartexpensesplitter.entity.Expense;
import com.team.smartexpensesplitter.entity.ExpenseSplit;
import com.team.smartexpensesplitter.entity.GroupMember;
import com.team.smartexpensesplitter.repository.ExpenseRepository;
import com.team.smartexpensesplitter.repository.ExpenseSplitRepository;
import com.team.smartexpensesplitter.repository.GroupMemberRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class ExpenseSplitService {

    private final ExpenseSplitRepository expenseSplitRepository;
    private final ExpenseRepository expenseRepository;
    private final GroupMemberRepository groupMemberRepository;

    public ExpenseSplitService(
            ExpenseSplitRepository expenseSplitRepository,
            ExpenseRepository expenseRepository,
            GroupMemberRepository groupMemberRepository) {

        this.expenseSplitRepository = expenseSplitRepository;
        this.expenseRepository = expenseRepository;
        this.groupMemberRepository = groupMemberRepository;
    }

    // Generate Equal Expense Splits
    @Transactional
    public List<ExpenseSplitResponseDTO> splitExpense(Long expenseId) {

        Expense expense = expenseRepository.findById(expenseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Expense not found"));

        if (expense.getAmount() == null ||
                expense.getAmount().compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense amount must be greater than zero");
        }

        if (expenseSplitRepository.existsByExpense_Id(expenseId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Expense splits already generated");
        }

        List<GroupMember> members =
                groupMemberRepository.findByGroup_Id(
                        expense.getGroup().getId());

        if (members.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No members found in this group");
        }

        boolean payerIsMember = members.stream()
                .anyMatch(member ->
                        member.getUser().getId()
                                .equals(expense.getPaidBy().getId()));

        if (!payerIsMember) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The user who paid must be a group member");
        }

        int memberCount = members.size();

        BigDecimal totalAmount =
                expense.getAmount().setScale(2, RoundingMode.HALF_UP);

        BigDecimal baseShare = totalAmount.divide(
                BigDecimal.valueOf(memberCount),
                2,
                RoundingMode.DOWN);

        BigDecimal remainder = totalAmount.subtract(
                baseShare.multiply(BigDecimal.valueOf(memberCount)));

        BigDecimal oneCent = new BigDecimal("0.01");

        List<ExpenseSplit> splits = new ArrayList<>();

        for (GroupMember member : members) {

            BigDecimal share = baseShare;

            if (remainder.compareTo(oneCent) >= 0) {
                share = share.add(oneCent);
                remainder = remainder.subtract(oneCent);
            }

            ExpenseSplit split = new ExpenseSplit(
                    expense,
                    member.getUser(),
                    share
            );

            splits.add(split);
        }

        List<ExpenseSplit> savedSplits =
                expenseSplitRepository.saveAll(splits);

        return savedSplits.stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get Expense Splits
    public List<ExpenseSplitResponseDTO> getExpenseSplits(Long expenseId) {

        if (!expenseRepository.existsById(expenseId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Expense not found");
        }

        return expenseSplitRepository.findByExpense_Id(expenseId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }
    // Delete Existing Expense Splits
    @Transactional
    public void deleteExpenseSplits(Long expenseId) {

        if (!expenseRepository.existsById(expenseId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Expense not found"
            );
        }

        List<ExpenseSplit> splits =
                expenseSplitRepository.findByExpense_Id(expenseId);

        if (splits.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No expense splits found"
            );
        }

        expenseSplitRepository.deleteAll(splits);
    }

    // Convert Entity to Response DTO
    private ExpenseSplitResponseDTO convertToResponse(
            ExpenseSplit split) {

        return new ExpenseSplitResponseDTO(
                split.getId(),
                split.getExpense().getId(),
                split.getExpense().getDescription(),
                split.getUser().getId(),
                split.getUser().getName(),
                split.getShareAmount(),
                split.getExpense().getPaidBy().getId(),
                split.getExpense().getPaidBy().getName()
        );
    }
}