package com.team.smartexpensesplitter.dto;

public class GroupMemberResponseDTO {

    private Long id;
    private Long groupId;
    private String groupName;
    private Long userId;
    private String userName;
    private String email;

    public GroupMemberResponseDTO() {
    }

    public GroupMemberResponseDTO(
            Long id,
            Long groupId,
            String groupName,
            Long userId,
            String userName,
            String email) {

        this.id = id;
        this.groupId = groupId;
        this.groupName = groupName;
        this.userId = userId;
        this.userName = userName;
        this.email = email;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getGroupId() {
        return groupId;
    }

    public void setGroupId(Long groupId) {
        this.groupId = groupId;
    }

    public String getGroupName() {
        return groupName;
    }

    public void setGroupName(String groupName) {
        this.groupName = groupName;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}