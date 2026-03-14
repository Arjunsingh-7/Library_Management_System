package com.library.service;

import com.library.dto.IssueRequestDto;
import com.library.dto.ReturnRequestDto;
import com.library.exception.ResourceNotFoundException;
import com.library.model.Book;
import com.library.model.IssueBook;
import com.library.model.User;
import com.library.repository.IssueBookRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class IssueBookService {

    private final IssueBookRepository issueBookRepository;
    private final BookService bookService;
    private final UserService userService;

    private static final int MAX_BOOKS_PER_USER = 5;
    private static final int DEFAULT_DUE_DAYS   = 14;   // 2 weeks
    private static final double FINE_PER_DAY    = 2.0;  // ₹2 per day

    // ─── ISSUE BOOK ────────────────────────────────────────────────────────────

    public IssueBook issueBook(IssueRequestDto request) {
        log.info("Issuing book ID: {} to user ID: {}", request.getBookId(), request.getUserId());

        Book book = bookService.getBookById(request.getBookId());
        User user = userService.getUserById(request.getUserId());

        // Business rules
        if (book.getAvailableQuantity() <= 0) {
            throw new IllegalStateException("No copies available for: " + book.getTitle());
        }

        long currentIssued = issueBookRepository.countByUser_UserIdAndStatus(
                user.getUserId(), IssueBook.Status.ISSUED);
        if (currentIssued >= MAX_BOOKS_PER_USER) {
            throw new IllegalStateException(
                "User has reached the maximum limit of " + MAX_BOOKS_PER_USER + " books");
        }

        // Prevent duplicate issue
        issueBookRepository
            .findByBook_BookIdAndUser_UserIdAndStatus(book.getBookId(), user.getUserId(), IssueBook.Status.ISSUED)
            .ifPresent(i -> { throw new IllegalStateException("User already has this book issued"); });

        LocalDate issueDate = LocalDate.now();
        LocalDate dueDate   = request.getDueDate() != null ? request.getDueDate()
                                                           : issueDate.plusDays(DEFAULT_DUE_DAYS);

        IssueBook issue = IssueBook.builder()
                .book(book)
                .user(user)
                .issueDate(issueDate)
                .dueDate(dueDate)
                .status(IssueBook.Status.ISSUED)
                .fineAmount(0.0)
                .remarks(request.getRemarks())
                .build();

        bookService.decrementAvailability(book.getBookId());

        IssueBook saved = issueBookRepository.save(issue);
        log.info("Book issued successfully. Issue ID: {}", saved.getIssueId());
        return saved;
    }

    // ─── RETURN BOOK ───────────────────────────────────────────────────────────

    public IssueBook returnBook(ReturnRequestDto request) {
        log.info("Returning issue ID: {}", request.getIssueId());

        IssueBook issue = issueBookRepository.findById(request.getIssueId())
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Issue record not found with ID: " + request.getIssueId()));

        if (issue.getStatus() == IssueBook.Status.RETURNED) {
            throw new IllegalStateException("This book has already been returned");
        }

        LocalDate returnDate = LocalDate.now();
        double fine = calculateFine(issue.getDueDate(), returnDate);

        issue.setReturnDate(returnDate);
        issue.setStatus(IssueBook.Status.RETURNED);
        issue.setFineAmount(fine);
        issue.setRemarks(request.getRemarks());

        bookService.incrementAvailability(issue.getBook().getBookId());

        IssueBook saved = issueBookRepository.save(issue);
        log.info("Book returned. Issue ID: {}. Fine: ₹{}", saved.getIssueId(), fine);
        return saved;
    }

    // ─── READ ──────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<IssueBook> getAllIssues() {
        return issueBookRepository.findAll();
    }

    @Transactional(readOnly = true)
    public IssueBook getIssueById(Long id) {
        return issueBookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<IssueBook> getIssuesByUser(Long userId) {
        return issueBookRepository.findIssueHistoryByUser(userId);
    }

    @Transactional(readOnly = true)
    public List<IssueBook> getActiveIssues() {
        return issueBookRepository.findByStatus(IssueBook.Status.ISSUED);
    }

    @Transactional(readOnly = true)
    public List<IssueBook> getOverdueBooks() {
        // Also mark overdue records in DB
        return issueBookRepository.findOverdueBooks(LocalDate.now());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardStats() {
        long totalBooks   = bookService.getAllBooks().size();
        long totalUsers   = userService.getAllUsers().size();
        long issued       = issueBookRepository.countCurrentlyIssuedBooks();
        long overdue      = issueBookRepository.countOverdueBooks(LocalDate.now());
        long available    = bookService.getAvailableBooks().size();

        return Map.of(
            "totalBooks",     totalBooks,
            "totalUsers",     totalUsers,
            "currentlyIssued", issued,
            "overdueBooks",   overdue,
            "availableBooks", available
        );
    }

    // ─── OVERDUE UPDATER ───────────────────────────────────────────────────────

    public void markOverdueBooks() {
        List<IssueBook> overdue = issueBookRepository.findOverdueBooks(LocalDate.now());
        overdue.forEach(issue -> {
            issue.setStatus(IssueBook.Status.OVERDUE);
            issue.setFineAmount(calculateFine(issue.getDueDate(), LocalDate.now()));
        });
        issueBookRepository.saveAll(overdue);
        log.info("Marked {} books as overdue", overdue.size());
    }

    // ─── FINE CALCULATION ─────────────────────────────────────────────────────

    private double calculateFine(LocalDate dueDate, LocalDate returnDate) {
        if (!returnDate.isAfter(dueDate)) return 0.0;
        long daysLate = ChronoUnit.DAYS.between(dueDate, returnDate);
        return daysLate * FINE_PER_DAY;
    }
}
