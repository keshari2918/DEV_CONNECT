package com.devconnect.repository;

import com.devconnect.domain.entity.Review;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    @EntityGraph(attributePaths = {"reviewer", "submission", "submission.task", "submission.task.project"})
    Optional<Review> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"reviewer"})
    List<Review> findBySubmissionIdOrderByReviewedAtDesc(Long submissionId);

    @Query("""
            SELECT r.reviewer.id, r.reviewer.name, COUNT(r)
            FROM Review r
            WHERE r.submission.task.project.id = :projectId
            GROUP BY r.reviewer.id, r.reviewer.name
            """)
    List<Object[]> countReviewsByReviewerInProject(@Param("projectId") Long projectId);
}
