// service/MealAccessService.java
package com.enser.cocook.service;

import com.enser.cocook.model.Meal;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.MealPlanRepository;
import com.enser.cocook.repository.SavedMealRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class MealAccessService {

    private final SavedMealRepository savedMealRepository;
    private final MealPlanRepository mealPlanRepository;

    /** Verla: catálogo, guardada por mí o planificada en mi grupo. */
    public boolean canSee(User user, Meal meal) {
        return meal.isFromCatalog()
                || savedMealRepository.existsByUserIdAndMealId(user.getId(), meal.getId())
                || mealPlanRepository.existsByGroupIdAndMealId(user.getGroup().getId(), meal.getId());
    }

    /** Planificarla: catálogo o guardada por mí. Lo que solo ves en el calendario, se guarda antes. */
    public boolean canPlan(User user, Meal meal) {
        return meal.isFromCatalog()
                || savedMealRepository.existsByUserIdAndMealId(user.getId(), meal.getId());
    }
}