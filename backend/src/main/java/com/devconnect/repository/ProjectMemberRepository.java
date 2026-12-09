package com.devconnect.repository;

import com.devconnect.domain.entity.ProjectMember;
import com.devconnect.domain.enums.ProjectRole;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {

    @EntityGraph(attributePaths = {"user"})
    List<ProjectMember> findByProjectIdOrderByJoinedAtAsc(Long projectId);

    @EntityGraph(attributePaths = {"project", "project.owner"})
    List<ProjectMember> findByUserId(Long userId);

    Optional<ProjectMember> findByProjectIdAndUserId(Long projectId, Long userId);

    boolean existsByProjectIdAndUserId(Long projectId, Long userId);

    long countByProjectIdAndProjectRole(Long projectId, ProjectRole role);

    @Query("SELECT pm.user.id FROM ProjectMember pm WHERE pm.project.id = :projectId AND pm.projectRole IN :roles")
    List<Long> findUserIdsByProjectIdAndRoles(@Param("projectId") Long projectId,
                                              @Param("roles") List<ProjectRole> roles);
}
