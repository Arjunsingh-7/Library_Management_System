package com.library;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class LibraryManagementApplication {

    public static void main(String[] args) {
        
        SpringApplication.run(LibraryManagementApplication.class, args);
        System.out.println("===========================================");
        System.out.println("  Library Management System is running!   ");
        System.out.println("  API Base URL: http://localhost:8080/api  ");
        System.out.println("===========================================");
    }
}
