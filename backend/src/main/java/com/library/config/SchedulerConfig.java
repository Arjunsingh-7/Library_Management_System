package com.library.config;

import com.library.service.IssueBookService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@EnableScheduling
@RequiredArgsConstructor
@Slf4j
public class SchedulerConfig {

    private final IssueBookService issueBookService;

    // Runs every day at midnight
    @Scheduled(cron = "0 0 0 * * *")
    public void markOverdueBooksDaily() {
        log.info("Running scheduled task: marking overdue books...");
        issueBookService.markOverdueBooks();
    }
}
