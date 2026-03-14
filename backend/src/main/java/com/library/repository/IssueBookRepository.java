package com.library.repository;

import com.library.model.IssueBook;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface IssueBookRepository extends JpaRepository<IssueBook, Long> {

    // Get all active issues for a user
    List<IssueBook> findByUser_UserIdAndStatus(Long userId, IssueBook.Status status);

    // Get all issues for a book
    List<IssueBook> findByBook_BookId(Long bookId);

    // Get all issues by status
    List<IssueBook> findByStatus(IssueBook.Status status);

    // Check if user already has this book issued
    Optional<IssueBook> findByBook_BookIdAndUser_UserIdAndStatus(
        Long bookId, Long userId, IssueBook.Status status);

    // Count how many books a user currently has issued
    long countByUser_UserIdAndStatus(Long userId, IssueBook.Status status);

    // Find overdue books (due date passed and not returned)
    @Query("SELECT i FROM IssueBook i WHERE i.status = 'ISSUED' AND i.dueDate < :today")
    List<IssueBook> findOverdueBooks(@Param("today") LocalDate today);

    // Get issue history for a user
    @Query("SELECT i FROM IssueBook i WHERE i.user.userId = :userId ORDER BY i.issueDate DESC")
    List<IssueBook> findIssueHistoryByUser(@Param("userId") Long userId);

    // Dashboard stats
    @Query("SELECT COUNT(i) FROM IssueBook i WHERE i.status = 'ISSUED'")
    long countCurrentlyIssuedBooks();

    @Query("SELECT COUNT(i) FROM IssueBook i WHERE i.status = 'ISSUED' AND i.dueDate < :today")
    long countOverdueBooks(@Param("today") LocalDate today);
}
