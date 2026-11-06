package com.enser.cocook.controller;

import com.enser.cocook.dto.GroupItemDTO;
import com.enser.cocook.dto.item.CreatePurchaseRequest;
import com.enser.cocook.model.User;
import com.enser.cocook.service.PurchaseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/groups/{groupId}/purchases")
@RequiredArgsConstructor
public class PurchaseController {

    private final PurchaseService purchaseService;

    // Devuelve los elementos de la despensa que han cambiado con la compra
    @PostMapping
    public ResponseEntity<List<GroupItemDTO>> create(
            @PathVariable Long groupId,
            @Valid @RequestBody CreatePurchaseRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(purchaseService.create(groupId, request, user));
    }
}