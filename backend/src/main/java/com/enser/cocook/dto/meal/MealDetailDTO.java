package com.enser.cocook.dto.meal;

import com.enser.cocook.model.Meal;

import java.util.List;

public record MealDetailDTO(
        Long id, String name,
        Double kcalPer100g, Double carbsPer100g, Double proteinsPer100g, Double fatsPer100g,
        boolean copyOnEdit,
        List<IngredientDTO> ingredients
) {
    public record IngredientDTO(MealDTO meal, Integer quantityGrams) {}

    public static MealDetailDTO from(Meal m, boolean copyOnEdit) {
        return new MealDetailDTO(
                m.getId(), m.getName(),
                m.getKcalPer100g(), m.getCarbsPer100g(), m.getProteinsPer100g(), m.getFatsPer100g(),
                copyOnEdit,
                m.getIngredients().stream()
                        .map(i -> new IngredientDTO(MealDTO.from(i.getIngredient()), i.getQuantityGrams()))
                        .toList()
        );
    }
}