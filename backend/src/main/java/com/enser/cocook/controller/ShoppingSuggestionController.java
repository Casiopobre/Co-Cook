package com.enser.cocook.controller;

import com.enser.cocook.dto.ShoppingSuggestionDTO;
import com.enser.cocook.model.User;
import com.enser.cocook.service.ShoppingSuggestionService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/groups/{groupId}/shopping-suggestions")
@RequiredArgsConstructor
public class ShoppingSuggestionController {

    private final ShoppingSuggestionService suggestionService;

    @GetMapping
    public ResponseEntity<List<ShoppingSuggestionDTO>> list(
            @PathVariable Long groupId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(suggestionService.suggest(groupId, from, to, user));
    }
}