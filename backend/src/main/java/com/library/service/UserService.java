package com.library.service;

import com.library.exception.DuplicateResourceException;
import com.library.exception.ResourceNotFoundException;
import com.library.model.User;
import com.library.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserService {

    private final UserRepository userRepository;

    // ─── CREATE ────────────────────────────────────────────────────────────────

    public User addUser(User user) {
        log.info("Registering new user with email: {}", user.getEmail());

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new DuplicateResourceException("Email already registered: " + user.getEmail());
        }

        // Auto-generate membership ID
        if (user.getMembershipId() == null || user.getMembershipId().isBlank()) {
            user.setMembershipId(generateMembershipId(user.getRole()));
        } else if (userRepository.existsByMembershipId(user.getMembershipId())) {
            throw new DuplicateResourceException("Membership ID already exists: " + user.getMembershipId());
        }

        User saved = userRepository.save(user);
        log.info("User registered with ID: {} and MembershipId: {}", saved.getUserId(), saved.getMembershipId());
        return saved;
    }

    // ─── READ ──────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Transactional(readOnly = true)
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
    }

    @Transactional(readOnly = true)
    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
    }

    @Transactional(readOnly = true)
    public User getUserByMembershipId(String membershipId) {
        return userRepository.findByMembershipId(membershipId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with membership ID: " + membershipId));
    }

    @Transactional(readOnly = true)
    public List<User> searchUsers(String keyword) {
        return userRepository.searchUsers(keyword);
    }

    @Transactional(readOnly = true)
    public List<User> getUsersByRole(User.Role role) {
        return userRepository.findByRole(role);
    }

    // ─── UPDATE ────────────────────────────────────────────────────────────────

    public User updateUser(Long id, User updatedUser) {
        log.info("Updating user with ID: {}", id);
        User existing = getUserById(id);

        // Check email conflict with other users
        if (!existing.getEmail().equals(updatedUser.getEmail()) &&
            userRepository.existsByEmail(updatedUser.getEmail())) {
            throw new DuplicateResourceException("Email already registered: " + updatedUser.getEmail());
        }

        existing.setName(updatedUser.getName());
        existing.setEmail(updatedUser.getEmail());
        existing.setPhone(updatedUser.getPhone());
        existing.setRole(updatedUser.getRole());
        existing.setAddress(updatedUser.getAddress());

        return userRepository.save(existing);
    }

    // ─── DELETE ────────────────────────────────────────────────────────────────

    public void deleteUser(Long id) {
        log.info("Deleting user with ID: {}", id);
        User user = getUserById(id);
        userRepository.delete(user);
    }

    // ─── HELPER ───────────────────────────────────────────────────────────────

    private String generateMembershipId(User.Role role) {
        String prefix = switch (role) {
            case STUDENT -> "STU";
            case TEACHER -> "TCH";
            case STAFF   -> "STF";
            case ADMIN   -> "ADM";
        };
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
