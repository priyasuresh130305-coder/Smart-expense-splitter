package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.GroupDTO;
import com.team.smartexpensesplitter.dto.GroupResponseDTO;
import com.team.smartexpensesplitter.entity.Group;
import com.team.smartexpensesplitter.service.GroupService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/groups")
public class GroupController {

    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    // Convert Entity to Response DTO
    private GroupResponseDTO convertToDTO(Group group) {

        return new GroupResponseDTO(
                group.getId(),
                group.getGroupName(),
                group.getCreatedBy().getId(),
                group.getCreatedBy().getName()
        );
    }

    // Create Group
    @PostMapping
    public ResponseEntity<GroupResponseDTO> createGroup(
            @Valid @RequestBody GroupDTO groupDTO) {

        Group group = groupService.createGroup(
                groupDTO.getGroupName(),
                groupDTO.getCreatedByUserId()
        );

        return ResponseEntity.ok(convertToDTO(group));
    }

    // Get All Groups
    @GetMapping
    public ResponseEntity<List<GroupResponseDTO>> getAllGroups() {

        List<GroupResponseDTO> groups = groupService.getAllGroups()
                .stream()
                .map(this::convertToDTO)
                .toList();

        return ResponseEntity.ok(groups);
    }

    // Get Group By ID
    @GetMapping("/{id}")
    public ResponseEntity<GroupResponseDTO> getGroupById(
            @PathVariable Long id) {

        Group group = groupService.getGroupById(id);

        return ResponseEntity.ok(convertToDTO(group));
    }
}