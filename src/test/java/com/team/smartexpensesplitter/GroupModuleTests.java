package com.team.smartexpensesplitter;

import com.team.smartexpensesplitter.controller.GroupController;
import com.team.smartexpensesplitter.entity.Group;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.exception.GlobalExceptionHandler;
import com.team.smartexpensesplitter.repository.GroupRepository;
import com.team.smartexpensesplitter.repository.UserRepository;
import com.team.smartexpensesplitter.service.GroupService;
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
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class GroupModuleTests {

    @Mock
    private GroupRepository groupRepository;

    @Mock
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        GroupService groupService = new GroupService(groupRepository, userRepository);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new GroupController(groupService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void createGroup_success_trimsNameAndReturnsCreatorName() throws Exception {
        User priya = new User("Priya", "priya@example.com", "hashed");
        priya.setId(1L);

        when(userRepository.findById(1L)).thenReturn(Optional.of(priya));
        when(groupRepository.save(any(Group.class))).thenAnswer(inv -> {
            Group g = inv.getArgument(0);
            g.setId(10L);
            return g;
        });

        mockMvc.perform(post("/api/groups")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupName":"  Ooty Trip  ","createdByUserId":1}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.groupName").value("Ooty Trip"))
                .andExpect(jsonPath("$.createdByUserId").value(1))
                .andExpect(jsonPath("$.createdByName").value("Priya"));
    }

    @Test
    void createGroup_missingFields_returns400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/groups")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupName":"   ","createdByUserId":null}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.groupName").exists())
                .andExpect(jsonPath("$.fieldErrors.createdByUserId").exists());
    }

    @Test
    void createGroup_unknownCreator_returns404() throws Exception {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/groups")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"groupName":"Goa Trip","createdByUserId":99}
                                """))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Selected user not found."));
    }

    @Test
    void getAllGroups_returnsGroupsWithCreatorNames() throws Exception {
        User priya = new User("Priya", "priya@example.com", "hashed");
        priya.setId(1L);
        Group g1 = new Group("Ooty Trip", priya);
        g1.setId(1L);
        Group g2 = new Group("Flat Expenses", priya);
        g2.setId(2L);
        when(groupRepository.findAll()).thenReturn(List.of(g1, g2));

        mockMvc.perform(get("/api/groups"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].groupName").value("Ooty Trip"))
                .andExpect(jsonPath("$[0].createdByName").value("Priya"))
                .andExpect(jsonPath("$[1].groupName").value("Flat Expenses"));
    }

    @Test
    void getGroupById_notFound_returns404() throws Exception {
        when(groupRepository.findById(55L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/groups/55"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Group not found."));
    }
}
