package com.enser.cocook.service;

import com.enser.cocook.dto.UserDTO;
import com.enser.cocook.dto.auth.*;
import com.enser.cocook.exception.EmailAlreadyExistsException;
import com.enser.cocook.exception.InvalidCredentialsException;
import com.enser.cocook.exception.InvalidGoogleTokenException;
import com.enser.cocook.model.Group;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.UserRepository;
import com.enser.cocook.security.GoogleTokenVerifier;
import com.enser.cocook.security.JwtService;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final GroupRepository groupRepository;
    private final PasswordEncoder passwordEncoder;
    private final InviteCodeGenerator inviteCodeGenerator;
    private final JwtService jwtService;
    private final GoogleTokenVerifier googleTokenVerifier;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new EmailAlreadyExistsException(request.email());
        }

        // Cada usuario nuevo empieza en su propio grupo
        Group ownGroup = new Group();
        ownGroup.setName(request.username() + "'s group");
        ownGroup.setInviteCode(inviteCodeGenerator.generateUnique());
        groupRepository.save(ownGroup);

        User user = new User();
        user.setUsername(request.username());
        user.setEmail(request.email());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setImageRoute("/images/default-avatar.png");
        user.setGroup(ownGroup);

        userRepository.save(user);

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, UserDTO.from(user));
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(InvalidCredentialsException::new);

        if (user.getPasswordHash() == null
                || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, UserDTO.from(user));
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        GoogleIdToken.Payload payload = googleTokenVerifier.verify(request.idToken());

        String googleId = payload.getSubject(); // identificador estable de la cuenta de Google
        String email = payload.getEmail();

        // Se vincula por email, así que Google debe garantizar que es de quien inicia sesión
        if (email == null || !Boolean.TRUE.equals(payload.getEmailVerified())) {
            throw new InvalidGoogleTokenException();
        }

        User user = userRepository.findByGoogleId(googleId)
                .or(() -> userRepository.findByEmail(email).map(existing -> {
                    // Ese email ya está vinculado a otra cuenta de Google
                    if (existing.getGoogleId() != null) throw new EmailAlreadyExistsException(email);
                    existing.setGoogleId(googleId); // vincula la cuenta existente; se guarda al terminar
                    return existing;
                }))
                .orElseGet(() -> createGoogleUser(googleId, email, payload));

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, UserDTO.from(user));
    }

    private User createGoogleUser(String googleId, String email, GoogleIdToken.Payload payload) {
        String name = (String) payload.get("name");
        String username = (name != null && !name.isBlank()) ? name.trim() : email.substring(0, email.indexOf('@'));
        if (username.length() > 80) username = username.substring(0, 80);

        String picture = (String) payload.get("picture");
        boolean validPicture = picture != null && picture.length() <= 255;

        Group ownGroup = new Group();
        ownGroup.setName(username + "'s group");
        ownGroup.setInviteCode(inviteCodeGenerator.generateUnique());
        groupRepository.save(ownGroup);

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setGoogleId(googleId); // sin contraseña: entra siempre con Google
        user.setImageRoute(validPicture ? picture : "/images/default-avatar.png");
        user.setGroup(ownGroup);
        return userRepository.save(user);
    }

    public UserDTO getCurrentUser(User principal) {
        return UserDTO.from(principal);
    }
}