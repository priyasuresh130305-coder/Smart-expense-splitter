package com.team.smartexpensesplitter;

import com.team.smartexpensesplitter.controller.GroupMemberController;
import com.team.smartexpensesplitter.entity.Group;
import com.team.smartexpensesplitter.entity.GroupMember;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.exception.GlobalExceptionHandler;
import com.team.smartexpensesplitter.repository.GroupMemberRepository;
import com.team.smartexpensesplitter.repository.GroupRepository;
import com.team.smartexpensesplitter.repository.UserRepository;
import com.team.smartexpensesplitter.service.GroupMemberService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class GroupMemberModuleTests {

    @Mock
    private GroupMemberRepository groupMemberRepository;

    @Mock
    private GroupRepository groupRepository;

    @Mock
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        GroupMemberService service = new GroupMemberService(
                groupMemberRepository, groupRepository, userRepository);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new GroupMemberController(service))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void addMember_success_returnsMemberDetails() throws Exception {
        User priya = new User("Priya", "priya@example.com", "hashed");
        priya.setId(3L);
        Group ooty = new Group("Ooty Trip", priya);
        ooty.setId(1L);

        when(groupRepository.findById(1L)).thenReturn(Optional.of(ooty));
        when(userRepository.findById(3L)).thenReturn(Optional.of(priya));
        when(groupMemberRepository.existsByGroup_IdAndUser_Id(1L, 3L)).thenReturn(false);
        when(groupMemberRepository.save(any(GroupMember.class))).thenAnswer(inv -> {
            GroupMember gm = inv.getArgument(0);
            gm.setId(10L);
            return gm;
        });

        mockMvc.perform(post("/api/group-members")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupId":1,"userId":3}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.groupName").value("Ooty Trip"))
                .andExpect(jsonPath("$.userName").value("Priya"))
                .andExpect(jsonPath("$.email").value("priya@example.com"));
    }

    @Test
    void addMember_duplicate_returns409Conflict() throws Exception {
        User priya = new User("Priya", "priya@example.com", "hashed");
        priya.setId(3L);
        Group ooty = new Group("Ooty Trip", priya);
        ooty.setId(1L);

        when(groupRepository.findById(1L)).thenReturn(Optional.of(ooty));
        when(userRepository.findById(3L)).thenReturn(Optional.of(priya));
        when(groupMemberRepository.existsByGroup_IdAndUser_Id(1L, 3L)).thenReturn(true);

        mockMvc.perform(post("/api/group-members")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupId":1,"userId":3}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("This user is already a member of the selected group."));
    }

    @Test
    void addMember_missingIds_returns400() throws Exception {
        mockMvc.perform(post("/api/group-members")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupId":null,"userId":null}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.groupId").exists())
                .andExpect(jsonPath("$.fieldErrors.userId").exists());
    }

    @Test
    void addMember_unknownGroup_returns404() throws Exception {
        when(groupRepository.findById(99L)).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/group-members")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupId":99,"userId":3}
                                """))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Selected group not found."));
    }

    @Test
    void getGroupMembers_success_returnsMemberList() throws Exception {
        User priya = new User("Priya", "priya@example.com", "hashed");
        priya.setId(3L);
        Group ooty = new Group("Ooty Trip", priya);
        ooty.setId(1L);
        GroupMember gm = new GroupMember(ooty, priya);
        gm.setId(5L);

        when(groupRepository.existsById(1L)).thenReturn(true);
        when(groupMemberRepository.findByGroup_Id(1L)).thenReturn(List.of(gm));

        mockMvc.perform(get("/api/group-members/group/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].userName").value("Priya"))
                .andExpect(jsonPath("$[0].email").value("priya@example.com"));
    }

    @Test
    void getGroupMembers_unknownGroup_returns404() throws Exception {
        when(groupRepository.existsById(99L)).thenReturn(false);

        mockMvc.perform(get("/api/group-members/group/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Group not found."));
    }

    @Test
    void removeMember_success_deletesRecord() throws Exception {
        User priya = new User("Priya", "priya@example.com", "hashed");
        priya.setId(3L);
        Group ooty = new Group("Ooty Trip", priya);
        ooty.setId(1L);
        GroupMember gm = new GroupMember(ooty, priya);
        gm.setId(5L);

        when(groupMemberRepository.findById(5L)).thenReturn(Optional.of(gm));

        mockMvc.perform(delete("/api/group-members/5"))
                .andExpect(status().isOk())
                .andExpect(content().string("Group member removed successfully"));

        verify(groupMemberRepository).delete(gm);
    }

    @Test
    void removeMember_notFound_returns404() throws Exception {
        when(groupMemberRepository.findById(404L)).thenReturn(Optional.empty());

        mockMvc.perform(delete("/api/group-members/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Group member not found."));
    }
}
