package com.team.smartexpensesplitter.controller;

import com.team.smartexpensesplitter.dto.GroupMemberDTO;
import com.team.smartexpensesplitter.dto.GroupMemberResponseDTO;

import com.team.smartexpensesplitter.entity.GroupMember;

import com.team.smartexpensesplitter.service.GroupMemberService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/group-members")
public class GroupMemberController {

    private final GroupMemberService groupMemberService;

    public GroupMemberController(
            GroupMemberService groupMemberService) {

        this.groupMemberService = groupMemberService;
    }

    // Convert Entity to Response DTO
    private GroupMemberResponseDTO convertToDTO(
            GroupMember member) {

        return new GroupMemberResponseDTO(
                member.getId(),
                member.getGroup().getId(),
                member.getGroup().getGroupName(),
                member.getUser().getId(),
                member.getUser().getName(),
                member.getUser().getEmail()
        );
    }

    // Add Member
    @PostMapping
    public ResponseEntity<GroupMemberResponseDTO> addMember(
            @Valid @RequestBody GroupMemberDTO dto) {

        GroupMember member = groupMemberService.addMember(
                dto.getGroupId(),
                dto.getUserId()
        );

        return ResponseEntity.ok(convertToDTO(member));
    }

    // Get Group Members
    @GetMapping("/group/{groupId}")
    public ResponseEntity<List<GroupMemberResponseDTO>> getGroupMembers(
            @PathVariable Long groupId) {

        List<GroupMemberResponseDTO> members =
                groupMemberService.getGroupMembers(groupId)
                        .stream()
                        .map(this::convertToDTO)
                        .toList();

        return ResponseEntity.ok(members);
    }

    // Remove Member
    @DeleteMapping("/{memberId}")
    public ResponseEntity<String> removeMember(
            @PathVariable Long memberId) {

        groupMemberService.removeMember(memberId);

        return ResponseEntity.ok(
                "Group member removed successfully");
    }
}