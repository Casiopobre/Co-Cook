package com.enser.cocook.dto;

import com.enser.cocook.dto.meal.MealDTO;

import java.time.LocalDate;

public record ShoppingSuggestionDTO(
        MealDTO meal,
        int neededGrams,     // lo que piden las comidas planificadas
        int stashGrams,      // lo que hay en la despensa
        int listGrams,       // lo que ya está apuntado en la lista de la compra
        int missingGrams,    // lo que falta: lo que se propone comprar
        LocalDate neededFrom // primer día para el que falta
) {}