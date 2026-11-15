package com.enser.cocook.dto;

import com.enser.cocook.dto.meal.MealDTO;
import com.enser.cocook.model.MealPlan;
import com.enser.cocook.model.MealType;

import java.time.LocalDate;

public record MealPlanDTO(
        Long id,
        LocalDate date,
        MealType mealType,
        MealDTO meal,
        Integer quantityGrams,
        boolean cooked
) {
    public static MealPlanDTO from(MealPlan plan) {
        return new MealPlanDTO(
                plan.getId(),
                plan.getDate(),
                plan.getMealType(),
                MealDTO.from(plan.getMeal()),
                plan.getQuantityGrams(),
                plan.isCooked()
        );
    }
}