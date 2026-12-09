package com.devconnect.repository;

import com.devconnect.domain.entity.Task;
import com.devconnect.domain.enums.TaskPriority;
import com.devconnect.domain.enums.TaskStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long> {

    @EntityGraph(attributePaths = {"project", "assignee", "reviewer", "createdBy"})
    Optional<Task> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"project", "assignee", "reviewer", "createdBy"})
    @Query("""
            SELECT t FROM Task t
            WHERE t.project.id = :projectId
              AND (:status IS NULL OR t.status = :status)
              AND (:priority IS NULL OR t.priority = :priority)
              AND (:assigneeId IS NULL OR t.assignee.id = :assigneeId)
              AND (:dueBefore IS NULL OR t.dueDate <= :dueBefore)
              AND (:dueAfter IS NULL OR t.dueDate >= :dueAfter)
              AND (:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(t.description, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Task> findProjectTasks(@Param("projectId") Long projectId,
                                @Param("status") TaskStatus status,
                                @Param("priority") TaskPriority priority,
                                @Param("assigneeId") Long assigneeId,
                                @Param("dueBefore") LocalDate dueBefore,
                                @Param("dueAfter") LocalDate dueAfter,
                                @Param("search") String search,
                                Pageable pageable);

    @EntityGraph(attributePaths = {"project", "assignee", "reviewer", "createdBy"})
    @Query("""
            SELECT t FROM Task t
            WHERE (:isAdmin = true OR EXISTS (
                    SELECT 1 FROM ProjectMember pm WHERE pm.project.id = t.project.id AND pm.user.id = :userId
                  ))
              AND (:projectId IS NULL OR t.project.id = :projectId)
              AND (:status IS NULL OR t.status = :status)
              AND (:priority IS NULL OR t.priority = :priority)
              AND (:assigneeId IS NULL OR t.assignee.id = :assigneeId)
              AND (:dueBefore IS NULL OR t.dueDate <= :dueBefore)
              AND (:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(t.description, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Task> searchAccessibleTasks(@Param("userId") Long userId,
                                     @Param("isAdmin") boolean isAdmin,
                                     @Param("projectId") Long projectId,
                                     @Param("status") TaskStatus status,
                                     @Param("priority") TaskPriority priority,
                                     @Param("assigneeId") Long assigneeId,
                                     @Param("dueBefore") LocalDate dueBefore,
                                     @Param("search") String search,
                                     Pageable pageable);

    @EntityGraph(attributePaths = {"project", "assignee", "reviewer", "createdBy"})
    List<Task> findTop10ByAssigneeIdAndStatusNotOrderByDueDateAscCreatedAtDesc(Long assigneeId, TaskStatus excludedStatus);

    long countByProjectId(Long projectId);

    long countByProjectIdAndStatus(Long projectId, TaskStatus status);

    @Query("""
            SELECT COUNT(t) FROM Task t
            WHERE t.project.id = :projectId
              AND t.dueDate IS NOT NULL
              AND t.dueDate < :today
              AND t.status <> com.devconnect.domain.enums.TaskStatus.COMPLETED
            """)
    long countOverdueByProjectId(@Param("projectId") Long projectId, @Param("today") LocalDate today);

    @Query("""
            SELECT t.assignee.id, t.assignee.name, COUNT(t)
            FROM Task t
            WHERE t.project.id = :projectId
              AND t.assignee IS NOT NULL
              AND t.status = com.devconnect.domain.enums.TaskStatus.COMPLETED
            GROUP BY t.assignee.id, t.assignee.name
            """)
    List<Object[]> countCompletedTasksByAssignee(@Param("projectId") Long projectId);

    @Modifying
    @Query("UPDATE Task t SET t.assignee = NULL WHERE t.project.id = :projectId AND t.assignee.id = :userId")
    void unassignUserFromProjectTasks(@Param("projectId") Long projectId, @Param("userId") Long userId);

    @Modifying
    @Query("UPDATE Task t SET t.reviewer = NULL WHERE t.project.id = :projectId AND t.reviewer.id = :userId")
    void unassignReviewerFromProjectTasks(@Param("projectId") Long projectId, @Param("userId") Long userId);
}
