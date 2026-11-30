package com.enser.cocook.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record GoogleLoginRequest(@NotBlank(message = "Falta el token de Google") String idToken) {}