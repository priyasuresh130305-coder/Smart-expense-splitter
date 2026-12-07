package com.team.smartexpensesplitter.dto;

public class GroupResponseDTO {

    private Long id;
    private String groupName;
    private Long createdByUserId;
    private String createdByName;

    public GroupResponseDTO() {
    }

    public GroupResponseDTO(Long id, String groupName,
                            Long createdByUserId, String createdByName) {
        this.id = id;
        this.groupName = groupName;
        this.createdByUserId = createdByUserId;
        this.createdByName = createdByName;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getGroupName() {
        return groupName;
    }

    public void setGroupName(String groupName) {
        this.groupName = groupName;
    }

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public void setCreatedByUserId(Long createdByUserId) {
        this.createdByUserId = createdByUserId;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public void setCreatedByName(String createdByName) {
        this.createdByName = createdByName;
    }
}