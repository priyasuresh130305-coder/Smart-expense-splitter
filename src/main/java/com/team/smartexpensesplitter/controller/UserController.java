package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.UserDTO;
import com.team.smartexpensesplitter.dto.UserResponseDTO;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.service.UserService;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    private UserResponseDTO convertToDTO(User user) {
        return new UserResponseDTO(
                user.getId(),
                user.getName(),
                user.getEmail()
        );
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

        return ResponseEntity.ok(convertToDTO(savedUser));
    }

    // Get All Users
    @GetMapping
    public ResponseEntity<List<UserResponseDTO>> getAllUsers() {
        List<UserResponseDTO> users = userService.getAllUsers()
                .stream()
                .map(this::convertToDTO)
                .toList();

        return ResponseEntity.ok(users);
    }

    // Get User By ID
    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO> getUserById(@PathVariable Long id) {
        User user = userService.getUserById(id);
        return ResponseEntity.ok(convertToDTO(user));
    }
}