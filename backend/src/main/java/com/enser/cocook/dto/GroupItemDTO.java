package com.enser.cocook.dto;

import com.enser.cocook.dto.meal.MealDTO;
import com.enser.cocook.model.ShoppingList;
import com.enser.cocook.model.Stash;

public record GroupItemDTO(Long id, MealDTO meal, Integer quantityGrams) {

    public static GroupItemDTO from(Stash item) {
        return new GroupItemDTO(item.getId(), MealDTO.from(item.getMeal()), item.getQuantityGrams());
    }

    public static GroupItemDTO from(ShoppingList item) {
        return new GroupItemDTO(item.getId(), MealDTO.from(item.getMeal()), item.getQuantityGrams());
    }
}