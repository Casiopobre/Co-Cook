package com.enser.cocook.dto.mealplan;

import com.enser.cocook.model.MealType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateMealPlanRequest(
        @NotNull(message = "La fecha es obligatoria")
        LocalDate date,

        @NotNull(message = "La franja es obligatoria")
        MealType mealType,

        @NotNull(message = "La comida es obligatoria")
        Long mealId,

        @NotNull(message = "La cantidad es obligatoria")
        @Min(value = 1, message = "La cantidad debe ser mayor que 0")
        @Max(value = 5000, message = "La cantidad máxima es 5000 g")
        Integer quantityGrams
) {}