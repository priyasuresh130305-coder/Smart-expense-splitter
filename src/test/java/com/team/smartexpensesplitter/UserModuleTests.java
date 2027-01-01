package com.team.smartexpensesplitter;

import com.team.smartexpensesplitter.controller.UserController;
import com.team.smartexpensesplitter.entity.User;
import com.team.smartexpensesplitter.exception.GlobalExceptionHandler;
import com.team.smartexpensesplitter.repository.UserRepository;
import com.team.smartexpensesplitter.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class UserModuleTests {

    @Mock
    private UserRepository userRepository;

    private UserService userService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, new BCryptPasswordEncoder());
        mockMvc = MockMvcBuilders
                .standaloneSetup(new UserController(userService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void registerUser_success_hashesPasswordAndOmitsPasswordInResponse() throws Exception {
        when(userRepository.existsByEmail("priya@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        var result = mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"  Priya  ","email":" priya@example.com ","password":"secret123"}
                                """))
                .andReturn();
        assertEquals(200, result.getResponse().getStatus(),
                "Response body: " + result.getResponse().getContentAsString());
        String json = result.getResponse().getContentAsString();
        assertTrue(json.contains("\"id\":1"), json);
        assertTrue(json.contains("\"name\":\"Priya\""), json);
        assertTrue(json.contains("\"email\":\"priya@example.com\""), json);
        assertFalse(json.contains("password"), json);
    }

    @Test
    void registerUser_duplicateEmail_returns409WithReadableMessage() throws Exception {
        when(userRepository.existsByEmail("priya@example.com")).thenReturn(true);

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Priya","email":"priya@example.com","password":"secret123"}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("An account with this email address already exists."));
    }

    @Test
    void registerUser_invalidInput_returns400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"","email":"not-an-email","password":"123"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void registerUser_malformedJson_returns400() throws Exception {
        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Invalid request format. Please check your input values."));
    }

    @Test
    void getAllUsers_returnsListWithoutPasswords() throws Exception {
        User u1 = new User("Priya", "priya@example.com", "hashed1");
        u1.setId(1L);
        User u2 = new User("Arun", "arun@example.com", "hashed2");
        u2.setId(2L);
        when(userRepository.findAll()).thenReturn(List.of(u1, u2));

        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Priya"))
                .andExpect(jsonPath("$[0].password").doesNotExist())
                .andExpect(jsonPath("$[1].email").value("arun@example.com"));
    }

    @Test
    void getUserById_found_returnsUser() throws Exception {
        User u = new User("Priya", "priya@example.com", "hashed");
        u.setId(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(u));

        mockMvc.perform(get("/api/users/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Priya"))
                .andExpect(jsonPath("$.email").value("priya@example.com"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void getUserById_notFound_returns404() throws Exception {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/users/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("User not found."));
    }

    @Test
    void getUserById_invalidIdFormat_returns400() throws Exception {
        mockMvc.perform(get("/api/users/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Invalid value provided for id."));
    }

    @Test
    void userService_hashesPasswordOnRegister() {
        when(userRepository.existsByEmail("kavi@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User saved = userService.registerUser(new User("Kavi", "kavi@example.com", "mypassword"));
        assertNotEquals("mypassword", saved.getPassword());
        assertTrue(saved.getPassword().startsWith("$2"));
    }

    @Test
    void userService_notFoundThrows404ResponseStatusException() {
        when(userRepository.findById(404L)).thenReturn(Optional.empty());
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> userService.getUserById(404L)
        );
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
