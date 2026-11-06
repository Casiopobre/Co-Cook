package com.enser.cocook.controller;

import com.enser.cocook.dto.GroupItemDTO;
import com.enser.cocook.dto.item.CreateItemRequest;
import com.enser.cocook.dto.item.UpdateItemRequest;
import com.enser.cocook.model.User;
import com.enser.cocook.service.ShoppingListService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/groups/{groupId}/shopping-list")
@RequiredArgsConstructor
public class ShoppingListController {

    private final ShoppingListService shoppingListService;

    @GetMapping
    public ResponseEntity<List<GroupItemDTO>> list(
            @PathVariable Long groupId, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(shoppingListService.list(groupId, user));
    }

    @PostMapping
    public ResponseEntity<GroupItemDTO> add(
            @PathVariable Long groupId,
            @Valid @RequestBody CreateItemRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(shoppingListService.add(groupId, request, user));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<GroupItemDTO> updateQuantity(
            @PathVariable Long groupId,
            @PathVariable Long id,
            @Valid @RequestBody UpdateItemRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(shoppingListService.updateQuantity(groupId, id, request, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long groupId, @PathVariable Long id, @AuthenticationPrincipal User user) {
        shoppingListService.delete(groupId, id, user);
        return ResponseEntity.noContent().build();
    }
}