package com.library.controller;

import com.library.dto.IssueRequestDto;
import com.library.dto.ReturnRequestDto;
import com.library.model.IssueBook;
import com.library.service.IssueBookService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class IssueBookController {

    private final IssueBookService issueBookService;

    // POST /api/issue-book — Issue a book to a user
    @PostMapping("/issue-book")
    public ResponseEntity<IssueBook> issueBook(@Valid @RequestBody IssueRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                             .body(issueBookService.issueBook(request));
    }

    // POST /api/return-book — Return a book
    @PostMapping("/return-book")
    public ResponseEntity<IssueBook> returnBook(@Valid @RequestBody ReturnRequestDto request) {
        return ResponseEntity.ok(issueBookService.returnBook(request));
    }

    // GET /api/issues — All issue records
    @GetMapping("/issues")
    public ResponseEntity<List<IssueBook>> getAllIssues() {
        return ResponseEntity.ok(issueBookService.getAllIssues());
    }

    // GET /api/issues/{id}
    @GetMapping("/issues/{id}")
    public ResponseEntity<IssueBook> getIssueById(@PathVariable Long id) {
        return ResponseEntity.ok(issueBookService.getIssueById(id));
    }

    // GET /api/issues/user/{userId} — Issue history for a user
    @GetMapping("/issues/user/{userId}")
    public ResponseEntity<List<IssueBook>> getIssuesByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(issueBookService.getIssuesByUser(userId));
    }

    // GET /api/issues/active — Currently issued books
    @GetMapping("/issues/active")
    public ResponseEntity<List<IssueBook>> getActiveIssues() {
        return ResponseEntity.ok(issueBookService.getActiveIssues());
    }

    // GET /api/issues/overdue — Overdue books
    @GetMapping("/issues/overdue")
    public ResponseEntity<List<IssueBook>> getOverdueBooks() {
        return ResponseEntity.ok(issueBookService.getOverdueBooks());
    }

    // GET /api/dashboard — Stats for the dashboard
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboard() {
        return ResponseEntity.ok(issueBookService.getDashboardStats());
    }

    // POST /api/issues/mark-overdue — Manually trigger overdue marking
    @PostMapping("/issues/mark-overdue")
    public ResponseEntity<String> markOverdue() {
        issueBookService.markOverdueBooks();
        return ResponseEntity.ok("Overdue books marked successfully");
    }
}
