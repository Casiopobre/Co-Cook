package com.enser.cocook.security;

import com.enser.cocook.exception.InvalidGoogleTokenException;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

@Slf4j
@Component
public class GoogleTokenVerifier {

    private final GoogleIdTokenVerifier verifier;

    public GoogleTokenVerifier(@Value("${google.client-id}") String clientId) {
        this.verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(List.of(clientId)) // rechaza tokens emitidos para otra aplicación
                .build();
    }

    /** Verifica firma, audiencia, emisor y caducidad. Devuelve los datos del usuario. */
    public GoogleIdToken.Payload verify(String idToken) {
        try {
            GoogleIdToken token = verifier.verify(idToken);
            if (token == null) throw new InvalidGoogleTokenException();
            return token.getPayload();
        } catch (GeneralSecurityException | IOException | IllegalArgumentException e) {
            log.warn("No se pudo verificar el token de Google: {}", e.getMessage());
            throw new InvalidGoogleTokenException();
        }
    }
}