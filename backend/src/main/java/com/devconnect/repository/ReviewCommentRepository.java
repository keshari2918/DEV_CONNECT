package com.devconnect.repository;

import com.devconnect.domain.entity.ReviewComment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewCommentRepository extends JpaRepository<ReviewComment, Long> {

    @EntityGraph(attributePaths = {"author"})
    List<ReviewComment> findByReviewIdOrderByCreatedAtAsc(Long reviewId);

    @EntityGraph(attributePaths = {"author"})
    List<ReviewComment> findByReviewIdInOrderByCreatedAtAsc(List<Long> reviewIds);
}
