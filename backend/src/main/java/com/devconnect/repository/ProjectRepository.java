package com.devconnect.repository;

import com.devconnect.domain.entity.Project;
import com.devconnect.domain.enums.ProjectStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    @EntityGraph(attributePaths = {"owner"})
    Optional<Project> findWithOwnerById(Long id);

    @EntityGraph(attributePaths = {"owner"})
    @Query("""
            SELECT p FROM Project p
            WHERE (:status IS NULL OR p.status = :status)
              AND (:search IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.description, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Project> findAllFiltered(@Param("status") ProjectStatus status,
                                  @Param("search") String search,
                                  Pageable pageable);

    @EntityGraph(attributePaths = {"owner"})
    @Query("""
            SELECT DISTINCT p FROM Project p
            JOIN ProjectMember pm ON pm.project.id = p.id
            WHERE pm.user.id = :userId
              AND (:status IS NULL OR p.status = :status)
              AND (:search IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.description, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Project> findAccessibleByUser(@Param("userId") Long userId,
                                       @Param("status") ProjectStatus status,
                                       @Param("search") String search,
                                       Pageable pageable);

    long countByStatus(ProjectStatus status);
}
