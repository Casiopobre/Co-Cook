// controller/MealPlanController.java
package com.enser.cocook.controller;

import com.enser.cocook.dto.MealPlanDTO;
import com.enser.cocook.dto.mealplan.CreateMealPlanRequest;
import com.enser.cocook.dto.mealplan.UpdateMealPlanRequest;
import com.enser.cocook.model.User;
import com.enser.cocook.service.MealPlanService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/groups/{groupId}/meal-plans")
@RequiredArgsConstructor
public class MealPlanController {

    private final MealPlanService mealPlanService;

    @GetMapping
    public ResponseEntity<List<MealPlanDTO>> list(
            @PathVariable Long groupId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(mealPlanService.list(groupId, from, to, user));
    }

    @PostMapping
    public ResponseEntity<MealPlanDTO> create(
            @PathVariable Long groupId,
            @Valid @RequestBody CreateMealPlanRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(mealPlanService.create(groupId, request, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long groupId,
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        mealPlanService.delete(groupId, id, user);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}")
    public ResponseEntity<MealPlanDTO> updateQuantity(
            @PathVariable Long groupId,
            @PathVariable Long id,
            @Valid @RequestBody UpdateMealPlanRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(mealPlanService.updateQuantity(groupId, id, request, user));
    }
}