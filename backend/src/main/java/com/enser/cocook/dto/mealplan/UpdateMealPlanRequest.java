package com.enser.cocook.dto.mealplan;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record UpdateMealPlanRequest(
        @Min(value = 1, message = "La cantidad debe ser mayor que 0")
        @Max(value = 5000, message = "La cantidad máxima es 5000 g")
        Integer quantityGrams,

        Boolean cooked
) {}