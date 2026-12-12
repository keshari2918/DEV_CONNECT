package com.devconnect.config;

import com.devconnect.domain.entity.*;
import com.devconnect.domain.enums.*;
import com.devconnect.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;

/**
 * Optional local development seeder.
 * Never active in production: requires both the "dev" Spring profile and SEED_DEMO_DATA=true,
 * plus an explicit SEED_DEMO_PASSWORD environment variable.
 */
@Component
@Profile("dev")
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = false)
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;
    private final String seedPassword;

    public DataInitializer(
            UserRepository userRepository,
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            PasswordEncoder passwordEncoder,
            @Value("${SEED_DEMO_PASSWORD:}") String seedPassword) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedPassword = seedPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0 || !StringUtils.hasText(seedPassword)) {
            return;
        }

        String encodedPassword = passwordEncoder.encode(seedPassword);

        User admin = createUser("Platform Admin", "admin@devconnect.local", encodedPassword, PlatformRole.ADMIN);
        User leader = createUser("Alex Rivera", "leader@devconnect.local", encodedPassword, PlatformRole.TEAM_LEADER);
        User dev = createUser("Jordan Chen", "dev@devconnect.local", encodedPassword, PlatformRole.DEVELOPER);
        User reviewer = createUser("Samira Patel", "reviewer@devconnect.local", encodedPassword, PlatformRole.REVIEWER);

        Project project = new Project();
        project.setName("DevConnect Core API");
        project.setDescription("Collaborative workspace for backend services and review workflows.");
        project.setOwner(leader);
        project.setStatus(ProjectStatus.ACTIVE);
        project.setAllowSelfApproval(false);
        project = projectRepository.save(project);

        addMember(project, leader, ProjectRole.LEADER);
        addMember(project, dev, ProjectRole.DEVELOPER);
        addMember(project, reviewer, ProjectRole.REVIEWER);
        addMember(project, admin, ProjectRole.LEADER);

        Task t1 = new Task();
        t1.setProject(project);
        t1.setTitle("Implement JWT refresh validation");
        t1.setDescription("Add expiration checks and unit tests for token validation.");
        t1.setAssignee(dev);
        t1.setReviewer(reviewer);
        t1.setCreatedBy(leader);
        t1.setPriority(TaskPriority.HIGH);
        t1.setStatus(TaskStatus.IN_PROGRESS);
        t1.setDueDate(LocalDate.now().plusDays(5));
        taskRepository.save(t1);

        Task t2 = new Task();
        t2.setProject(project);
        t2.setTitle("Add pagination to project task board");
        t2.setDescription("Support status, priority, and due date filters with stable sorting.");
        t2.setAssignee(dev);
        t2.setReviewer(reviewer);
        t2.setCreatedBy(leader);
        t2.setPriority(TaskPriority.MEDIUM);
        t2.setStatus(TaskStatus.TODO);
        t2.setDueDate(LocalDate.now().plusDays(10));
        taskRepository.save(t2);

        log.info("Seeded local dev workspace data");
    }

    private User createUser(String name, String email, String encodedPassword, PlatformRole role) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(encodedPassword);
        u.setPlatformRole(role);
        u.setAuthProvider(AuthProvider.LOCAL);
        u.setActive(true);
        return userRepository.save(u);
    }

    private void addMember(Project project, User user, ProjectRole role) {
        ProjectMember pm = new ProjectMember();
        pm.setProject(project);
        pm.setUser(user);
        pm.setProjectRole(role);
        projectMemberRepository.save(pm);
    }
}
