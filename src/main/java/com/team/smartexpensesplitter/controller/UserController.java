package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.UserDTO;
import com.team.smartexpensesplitter.dto.UserResponseDTO;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.service.UserService;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // Register User
    @PostMapping("/register")
    public ResponseEntity<UserResponseDTO> registerUser(
            @Valid @RequestBody UserDTO userDTO) {

        User user = new User(
                userDTO.getName(),
                userDTO.getEmail(),
                userDTO.getPassword()
        );

        User savedUser = userService.registerUser(user);

        UserResponseDTO response = new UserResponseDTO(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail()
        );

        return ResponseEntity.ok(response);
    }
}