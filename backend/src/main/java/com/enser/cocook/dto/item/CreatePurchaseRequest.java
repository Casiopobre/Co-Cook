package com.enser.cocook.dto.item;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreatePurchaseRequest(
        @NotEmpty(message = "Indica al menos un elemento")
        @Size(max = 100, message = "Máximo 100 elementos por compra")
        List<@NotNull Long> itemIds
) {}