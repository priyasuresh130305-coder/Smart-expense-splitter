package com.team.smartexpensesplitter.service;

import com.team.smartexpensesplitter.entity.Group;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.repository.GroupRepository;
import com.team.smartexpensesplitter.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class GroupService {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;

    public GroupService(GroupRepository groupRepository,
                        UserRepository userRepository) {
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
    }

    // Create Group
    public Group createGroup(String groupName, Long userId) {

        String trimmedName = groupName != null ? groupName.trim() : "";
        if (trimmedName.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Group name is required.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Selected user not found."));

        Group group = new Group();
        group.setGroupName(trimmedName);
        group.setCreatedBy(user);

        return groupRepository.save(group);
    }

    // Get All Groups
    public List<Group> getAllGroups() {
        return groupRepository.findAll();
    }

    // Get Group By ID
    public Group getGroupById(Long id) {

        return groupRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group not found."));
    }
}