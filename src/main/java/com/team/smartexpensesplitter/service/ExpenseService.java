package com.team.smartexpensesplitter.service;

import com.team.smartexpensesplitter.dto.ExpenseDTO;
import com.team.smartexpensesplitter.dto.ExpenseResponseDTO;
import com.team.smartexpensesplitter.entity.Expense;
import com.team.smartexpensesplitter.entity.Group;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.repository.ExpenseRepository;
import com.team.smartexpensesplitter.repository.GroupRepository;
import com.team.smartexpensesplitter.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final GroupRepository groupRepository;
    private final UserRepository userRepository;

    public ExpenseService(ExpenseRepository expenseRepository,
                          GroupRepository groupRepository,
                          UserRepository userRepository) {

        this.expenseRepository = expenseRepository;
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
    }

    // Add Expense
    public ExpenseResponseDTO addExpense(ExpenseDTO dto) {

        Group group = groupRepository.findById(dto.getGroupId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group not found"));

        User user = userRepository.findById(dto.getPaidByUserId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        Expense expense = new Expense();

        expense.setDescription(dto.getDescription());
        expense.setAmount(dto.getAmount());
        expense.setExpenseDate(dto.getExpenseDate());
        expense.setGroup(group);
        expense.setPaidBy(user);

        Expense savedExpense = expenseRepository.save(expense);

        return convertToResponse(savedExpense);
    }

    // Get All Expenses in a Group
    public List<ExpenseResponseDTO> getExpensesByGroup(Long groupId) {

        if (!groupRepository.existsById(groupId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Group not found");
        }

        return expenseRepository.findByGroup_Id(groupId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get Expense by ID
    public ExpenseResponseDTO getExpenseById(Long id) {

        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Expense not found"));

        return convertToResponse(expense);
    }

    // Convert Entity to Response DTO
    private ExpenseResponseDTO convertToResponse(Expense expense) {

        return new ExpenseResponseDTO(
                expense.getId(),
                expense.getDescription(),
                expense.getAmount(),
                expense.getExpenseDate(),
                expense.getGroup().getId(),
                expense.getGroup().getGroupName(),
                expense.getPaidBy().getId(),
                expense.getPaidBy().getName()
        );
    }
    // Delete Expense
    public void deleteExpense(Long id) {

        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Expense not found"));

        expenseRepository.delete(expense);
    }
}