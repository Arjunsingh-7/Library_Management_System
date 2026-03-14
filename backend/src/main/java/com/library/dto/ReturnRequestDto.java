package com.library.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReturnRequestDto {

    @NotNull(message = "Issue ID is required")
    private Long issueId;

    private String remarks;
}
