# 📚 Library Management System

A full-stack Library Management System built with **Spring Boot** (backend) and **HTML/CSS/JS** (frontend).

---
## Screenshots

![Dashboard](screenshots/dashboard.png.png)

## 🗂️ Project Structure

```
library-management-system/
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/library/
│         ├── LibraryManagementApplication.java
│         ├── config/
│         │     ├── CorsConfig.java
│         │     └── SchedulerConfig.java
│         ├── controller/
│         │     ├── BookController.java
│         │     ├── UserController.java
│         │     └── IssueBookController.java
│         ├── service/
│         │     ├── BookService.java
│         │     ├── UserService.java
│         │     └── IssueBookService.java
│         ├── repository/
│         │     ├── BookRepository.java
│         │     ├── UserRepository.java
│         │     └── IssueBookRepository.java
│         ├── model/
│         │     ├── Book.java
│         │     ├── User.java
│         │     └── IssueBook.java
│         ├── dto/
│         │     ├── IssueRequestDto.java
│         │     └── ReturnRequestDto.java
│         └── exception/
│               ├── GlobalExceptionHandler.java
│               ├── ResourceNotFoundException.java
│               └── DuplicateResourceException.java
│
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│         ├── api.js
│         └── app.js
│
└── README.md
```

---

## ⚙️ Prerequisites

| Tool | Version |
|------|---------|
| Java | 17+     |
| Maven | 3.8+   |
| MySQL | 8.0+   |
| Browser | Any modern browser |

---

## 🚀 Setup Instructions

### 1. MySQL Database Setup

```sql
CREATE DATABASE library_db;
-- Tables are auto-created by Hibernate (ddl-auto=update)
```

### 2. Configure Database Credentials

Edit `backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/library_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD_HERE
```

### 3. Run the Backend

```bash
cd backend
mvn spring-boot:run
```

The server starts at: **http://localhost:8080**

### 4. Open the Frontend

Simply open `frontend/index.html` in your browser:

```bash
# Option 1: Direct open
open frontend/index.html

# Option 2: Using VS Code Live Server (recommended)
# Right-click index.html → Open with Live Server
```

---

## 📡 REST API Reference

### Books

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/books` | Get all books |
| GET    | `/api/books/{id}` | Get book by ID |
| GET    | `/api/books/isbn/{isbn}` | Get by ISBN |
| GET    | `/api/books/search?keyword=` | Search books |
| GET    | `/api/books/available` | Available books only |
| GET    | `/api/books/category/{cat}` | Filter by category |
| POST   | `/api/books` | Add a new book |
| PUT    | `/api/books/{id}` | Update a book |
| DELETE | `/api/books/{id}` | Delete a book |

### Users / Members

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/users` | Get all users |
| GET    | `/api/users/{id}` | Get user by ID |
| GET    | `/api/users/search?keyword=` | Search users |
| GET    | `/api/users/role/{role}` | Filter by role |
| POST   | `/api/users` | Register new user |
| PUT    | `/api/users/{id}` | Update user |
| DELETE | `/api/users/{id}` | Delete user |

### Issue / Return

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | `/api/issue-book` | Issue book to user |
| POST   | `/api/return-book` | Return a book |
| GET    | `/api/issues` | All issue records |
| GET    | `/api/issues/active` | Currently issued |
| GET    | `/api/issues/overdue` | Overdue books |
| GET    | `/api/issues/user/{userId}` | User's issue history |
| GET    | `/api/dashboard` | Dashboard statistics |

---

## 📦 Sample API Payloads

### Add Book
```json
POST /api/books
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "978-0132350884",
  "category": "Technology",
  "quantity": 5,
  "publisher": "Prentice Hall",
  "publicationYear": 2008
}
```

### Register User
```json
POST /api/users
{
  "name": "Ravi Kumar",
  "email": "ravi@example.com",
  "phone": "9876543210",
  "role": "STUDENT"
}
```

### Issue Book
```json
POST /api/issue-book
{
  "bookId": 1,
  "userId": 1,
  "dueDate": "2026-03-28",
  "remarks": "First time borrower"
}
```

### Return Book
```json
POST /api/return-book
{
  "issueId": 1,
  "remarks": "Returned in good condition"
}
```

---

## 🔧 Business Rules

- A user can borrow a **maximum of 5 books** at a time
- Default loan period is **14 days**
- **Fine: ₹2 per day** for overdue books
- A book cannot be deleted if copies are currently issued
- Overdue books are auto-marked daily via a scheduled task
- Membership IDs are auto-generated (e.g. `STU-A1B2C3`, `TCH-X9Y8Z7`)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Java 17, Spring Boot 3.2 |
| ORM | Spring Data JPA / Hibernate |
| Database | MySQL 8 |
| Validation | Spring Validation (Jakarta) |
| Boilerplate | Lombok |
| Frontend | HTML5, CSS3, Vanilla JS |
| API Style | RESTful JSON |
