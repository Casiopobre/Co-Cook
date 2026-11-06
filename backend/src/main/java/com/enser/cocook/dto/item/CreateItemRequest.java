package com.enser.cocook.dto.item;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateItemRequest(
        @NotNull(message = "La comida es obligatoria")
        Long mealId,

        @NotNull(message = "La cantidad es obligatoria")
        @Min(value = 1, message = "La cantidad debe ser mayor que 0")
        @Max(value = 100000, message = "La cantidad máxima es 100 kg")
        Integer quantityGrams
) {}