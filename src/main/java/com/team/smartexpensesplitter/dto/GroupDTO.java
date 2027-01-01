package com.team.smartexpensesplitter.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class GroupDTO {

    @NotBlank(message = "Group name is required")
    private String groupName;

    @NotNull(message = "Creator user ID is required")
    private Long createdByUserId;

    public GroupDTO() {
    }

    public GroupDTO(String groupName, Long createdByUserId) {
        setGroupName(groupName);
        this.createdByUserId = createdByUserId;
    }

    public String getGroupName() {
        return groupName;
    }

    public void setGroupName(String groupName) {
        this.groupName = groupName != null ? groupName.trim() : null;
    }

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(Long createdByUserId) {
        this.createdByUserId = createdByUserId;
    }
}