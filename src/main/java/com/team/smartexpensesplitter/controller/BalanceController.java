package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.GroupBalanceResponseDTO;
import com.team.smartexpensesplitter.service.BalanceService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/balances")
public class BalanceController {

    private final BalanceService balanceService;

    public BalanceController(BalanceService balanceService) {
        this.balanceService = balanceService;
    }

    // Get Group Balance
    @GetMapping("/group/{groupId}")
    public ResponseEntity<GroupBalanceResponseDTO> getGroupBalance(
            @PathVariable Long groupId) {

        return ResponseEntity.ok(
                balanceService.getGroupBalance(groupId));
    }
}