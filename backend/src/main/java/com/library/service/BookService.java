package com.library.service;

import com.library.exception.ResourceNotFoundException;
import com.library.exception.DuplicateResourceException;
import com.library.model.Book;
import com.library.repository.BookRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BookService {

    private final BookRepository bookRepository;

    // ─── CREATE ────────────────────────────────────────────────────────────────

    public Book addBook(Book book) {
        log.info("Adding new book with ISBN: {}", book.getIsbn());

        if (bookRepository.findByIsbn(book.getIsbn()).isPresent()) {
            throw new DuplicateResourceException("Book with ISBN " + book.getIsbn() + " already exists");
        }

        // Initially all copies are available
        book.setAvailableQuantity(book.getQuantity());
        Book saved = bookRepository.save(book);
        log.info("Book added successfully with ID: {}", saved.getBookId());
        return saved;
    }

    // ─── READ ──────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Book> getAllBooks() {
        return bookRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Book getBookById(Long id) {
        return bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public Book getBookByIsbn(String isbn) {
        return bookRepository.findByIsbn(isbn)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ISBN: " + isbn));
    }

    @Transactional(readOnly = true)
    public List<Book> searchBooks(String keyword) {
        log.info("Searching books with keyword: {}", keyword);
        return bookRepository.searchBooks(keyword);
    }

    @Transactional(readOnly = true)
    public List<Book> getAvailableBooks() {
        return bookRepository.findByAvailableQuantityGreaterThan(0);
    }

    @Transactional(readOnly = true)
    public List<Book> getBooksByCategory(String category) {
        return bookRepository.findByCategoryIgnoreCase(category);
    }

    // ─── UPDATE ────────────────────────────────────────────────────────────────

    public Book updateBook(Long id, Book updatedBook) {
        log.info("Updating book with ID: {}", id);
        Book existing = getBookById(id);

        // Check if new ISBN conflicts with another book
        if (!existing.getIsbn().equals(updatedBook.getIsbn()) &&
            bookRepository.existsByIsbnAndBookIdNot(updatedBook.getIsbn(), id)) {
            throw new DuplicateResourceException("ISBN " + updatedBook.getIsbn() + " is already used by another book");
        }

        // Adjust available quantity if total quantity changes
        int issuedCount = existing.getQuantity() - existing.getAvailableQuantity();
        int newAvailable = updatedBook.getQuantity() - issuedCount;
        if (newAvailable < 0) {
            throw new IllegalArgumentException(
                "Cannot reduce quantity below currently issued count (" + issuedCount + ")");
        }

        existing.setTitle(updatedBook.getTitle());
        existing.setAuthor(updatedBook.getAuthor());
        existing.setCategory(updatedBook.getCategory());
        existing.setIsbn(updatedBook.getIsbn());
        existing.setQuantity(updatedBook.getQuantity());
        existing.setAvailableQuantity(newAvailable);
        existing.setPublisher(updatedBook.getPublisher());
        existing.setPublicationYear(updatedBook.getPublicationYear());
        existing.setDescription(updatedBook.getDescription());

        return bookRepository.save(existing);
    }

    // ─── DELETE ────────────────────────────────────────────────────────────────

    public void deleteBook(Long id) {
        log.info("Deleting book with ID: {}", id);
        Book book = getBookById(id);

        if (book.getAvailableQuantity() < book.getQuantity()) {
            throw new IllegalStateException(
                "Cannot delete book — some copies are currently issued out");
        }

        bookRepository.delete(book);
        log.info("Book deleted successfully with ID: {}", id);
    }

    // ─── INTERNAL HELPERS (called by IssueBookService) ────────────────────────

    public void decrementAvailability(Long bookId) {
        Book book = getBookById(bookId);
        if (book.getAvailableQuantity() <= 0) {
            throw new IllegalStateException("No available copies of: " + book.getTitle());
        }
        book.setAvailableQuantity(book.getAvailableQuantity() - 1);
        bookRepository.save(book);
    }

    public void incrementAvailability(Long bookId) {
        Book book = getBookById(bookId);
        book.setAvailableQuantity(book.getAvailableQuantity() + 1);
        bookRepository.save(book);
    }
}
