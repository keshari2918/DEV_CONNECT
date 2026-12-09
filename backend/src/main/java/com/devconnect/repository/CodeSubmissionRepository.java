package com.devconnect.repository;

import com.devconnect.domain.entity.CodeSubmission;
import com.devconnect.domain.enums.SubmissionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CodeSubmissionRepository extends JpaRepository<CodeSubmission, Long> {

    @EntityGraph(attributePaths = {"task", "task.project", "submittedBy", "reviewer"})
    Optional<CodeSubmission> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"submittedBy", "reviewer"})
    Page<CodeSubmission> findByTaskIdOrderByVersionNumberDescCreatedAtDesc(Long taskId, Pageable pageable);

    @EntityGraph(attributePaths = {"task", "task.project", "submittedBy", "reviewer"})
    List<CodeSubmission> findTop5ByTaskProjectIdOrderByCreatedAtDesc(Long projectId);

    int countByTaskId(Long taskId);

    @EntityGraph(attributePaths = {"task", "task.project", "submittedBy", "reviewer"})
    @Query("""
            SELECT s FROM CodeSubmission s
            WHERE s.status = :status
              AND (s.reviewer.id = :userId
                   OR (s.reviewer IS NULL AND EXISTS (
                       SELECT 1 FROM ProjectMember pm
                       WHERE pm.project.id = s.task.project.id
                         AND pm.user.id = :userId
                         AND pm.projectRole IN (com.devconnect.domain.enums.ProjectRole.REVIEWER,
                                                com.devconnect.domain.enums.ProjectRole.LEADER)
                   )))
            ORDER BY s.createdAt DESC
            """)
    List<CodeSubmission> findPendingReviewsForUser(@Param("userId") Long userId,
                                                   @Param("status") SubmissionStatus status);
}
