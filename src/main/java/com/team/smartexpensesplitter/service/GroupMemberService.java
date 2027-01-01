package com.team.smartexpensesplitter.service;

import com.team.smartexpensesplitter.entity.Group;
import com.team.smartexpensesplitter.entity.GroupMember;
import com.team.smartexpensesplitter.entity.User;

import com.team.smartexpensesplitter.repository.GroupMemberRepository;
import com.team.smartexpensesplitter.repository.GroupRepository;
import com.team.smartexpensesplitter.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GroupMemberService {

    private final GroupMemberRepository groupMemberRepository;
    private final GroupRepository groupRepository;
    private final UserRepository userRepository;

    public GroupMemberService(
            GroupMemberRepository groupMemberRepository,
            GroupRepository groupRepository,
            UserRepository userRepository) {

        this.groupMemberRepository = groupMemberRepository;
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
    }

    // Add Member
    public GroupMember addMember(Long groupId, Long userId) {

        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Selected group not found."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Selected user not found."));

        if (groupMemberRepository.existsByGroup_IdAndUser_Id(groupId, userId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This user is already a member of the selected group."
            );
        }

        GroupMember member = new GroupMember();

        member.setGroup(group);
        member.setUser(user);

        return groupMemberRepository.save(member);
    }

    // Get All Members of a Group
    public List<GroupMember> getGroupMembers(Long groupId) {

        if (!groupRepository.existsById(groupId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Group not found.");
        }

        return groupMemberRepository.findByGroup_Id(groupId);
    }

    // Remove Member
    public void removeMember(Long memberId) {

        GroupMember member = groupMemberRepository.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group member not found."));

        groupMemberRepository.delete(member);
    }

}