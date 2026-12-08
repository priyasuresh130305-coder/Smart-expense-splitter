package com.team.smartexpensesplitter.service;

import com.team.smartexpensesplitter.dto.PaymentDTO;
import com.team.smartexpensesplitter.dto.PaymentResponseDTO;
import com.team.smartexpensesplitter.entity.*;
import com.team.smartexpensesplitter.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final GroupRepository groupRepository;
    private final UserRepository userRepository;
    private final GroupMemberRepository groupMemberRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            GroupRepository groupRepository,
            UserRepository userRepository,
            GroupMemberRepository groupMemberRepository) {

        this.paymentRepository = paymentRepository;
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
        this.groupMemberRepository = groupMemberRepository;
    }

    // Add Payment
    public PaymentResponseDTO addPayment(PaymentDTO dto) {

        if (dto.getAmount() == null ||
                dto.getAmount().compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment amount must be greater than zero");
        }

        if (dto.getPaymentDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment date is required");
        }

        if (dto.getGroupId() == null ||
                dto.getPaidByUserId() == null ||
                dto.getReceivedByUserId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Group ID, payer ID and receiver ID are required");
        }

        if (dto.getPaidByUserId().equals(dto.getReceivedByUserId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payer and receiver cannot be the same user");
        }

        Group group = groupRepository.findById(dto.getGroupId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group not found"));

        User paidBy = userRepository.findById(dto.getPaidByUserId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payer not found"));

        User receivedBy = userRepository.findById(dto.getReceivedByUserId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Receiver not found"));

        // Check payer membership
        if (!groupMemberRepository.existsByGroup_IdAndUser_Id(
                group.getId(), paidBy.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payer is not a group member");
        }

        // Check receiver membership
        if (!groupMemberRepository.existsByGroup_IdAndUser_Id(
                group.getId(), receivedBy.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Receiver is not a group member");
        }

        Payment payment = new Payment();

        payment.setAmount(dto.getAmount());
        payment.setPaymentDate(dto.getPaymentDate());
        payment.setDescription(dto.getDescription());
        payment.setGroup(group);
        payment.setPaidBy(paidBy);
        payment.setReceivedBy(receivedBy);

        Payment savedPayment = paymentRepository.save(payment);

        return convertToResponse(savedPayment);
    }

    // Get Payments By Group
    public List<PaymentResponseDTO> getPaymentsByGroup(Long groupId) {

        if (!groupRepository.existsById(groupId)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Group not found");
        }

        return paymentRepository.findByGroup_Id(groupId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get Payment By ID
    public PaymentResponseDTO getPaymentById(Long id) {

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment not found"));

        return convertToResponse(payment);
    }

    // Delete Payment
    public void deletePayment(Long id) {

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment not found"));

        paymentRepository.delete(payment);
    }

    // Convert Entity to Response DTO
    private PaymentResponseDTO convertToResponse(Payment payment) {

        return new PaymentResponseDTO(
                payment.getId(),
                payment.getAmount(),
                payment.getPaymentDate(),
                payment.getDescription(),
                payment.getGroup().getId(),
                payment.getGroup().getGroupName(),
                payment.getPaidBy().getId(),
                payment.getPaidBy().getName(),
                payment.getReceivedBy().getId(),
                payment.getReceivedBy().getName()
        );
    }
}