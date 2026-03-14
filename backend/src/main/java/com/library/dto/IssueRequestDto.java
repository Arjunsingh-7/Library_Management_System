package com.library.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDate;

@Data
public class IssueRequestDto {

    @NotNull(message = "Book ID is required")
    private Long bookId;

    @NotNull(message = "User ID is required")
    private Long userId;

    private LocalDate dueDate;   // optional; defaults to 14 days from today

    private String remarks;
}
