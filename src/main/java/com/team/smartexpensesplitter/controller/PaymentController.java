package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.PaymentDTO;
import com.team.smartexpensesplitter.dto.PaymentResponseDTO;
import com.team.smartexpensesplitter.service.PaymentService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // Add Payment
    @PostMapping
    public ResponseEntity<PaymentResponseDTO> addPayment(
            @RequestBody PaymentDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.addPayment(dto));
    }

    // Get Group Payment History
    @GetMapping("/group/{groupId}")
    public ResponseEntity<List<PaymentResponseDTO>> getPaymentsByGroup(
            @PathVariable Long groupId) {

        return ResponseEntity.ok(
                paymentService.getPaymentsByGroup(groupId));
    }

    // Get Payment By ID
    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponseDTO> getPaymentById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                paymentService.getPaymentById(id));
    }

    // Delete Payment
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deletePayment(
            @PathVariable Long id) {

        paymentService.deletePayment(id);

        return ResponseEntity.ok("Payment deleted successfully");
    }
}