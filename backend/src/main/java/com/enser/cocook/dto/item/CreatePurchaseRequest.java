package com.enser.cocook.dto.item;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreatePurchaseRequest(
        // Elementos de la lista de la compra
        @Size(max = 100, message = "Máximo 100 elementos por compra")
        List<@NotNull Long> itemIds,

        // Lo que sugiere el planificador
        @Size(max = 100, message = "Máximo 100 elementos por compra")
        List<@Valid PlannedPurchaseItem> plannedItems
) {
        public record PlannedPurchaseItem(
                @NotNull(message = "Falta la comida") Long mealId,

                @NotNull(message = "La cantidad es obligatoria")
                @Min(value = 1, message = "La cantidad debe ser mayor que 0")
                @Max(value = 100000, message = "La cantidad máxima es 100 kg")
                Integer quantityGrams
        ) {}
}