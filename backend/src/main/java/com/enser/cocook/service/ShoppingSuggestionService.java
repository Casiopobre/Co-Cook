package com.enser.cocook.service;

import com.enser.cocook.dto.meal.MealDTO;
import com.enser.cocook.dto.ShoppingSuggestionDTO;
import com.enser.cocook.exception.InvalidDateRangeException;
import com.enser.cocook.model.*;
import com.enser.cocook.repository.MealPlanRepository;
import com.enser.cocook.repository.ShoppingListRepository;
import com.enser.cocook.repository.StashRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ShoppingSuggestionService {

    public static final int MAX_DAYS = 31;

    private static final int MAX_DEPTH = 8;      // por si hubiera una receta que se contiene a sí misma
    private static final double EPSILON = 1e-6;

    private final MealPlanRepository mealPlanRepository;
    private final StashRepository stashRepository;
    private final ShoppingListRepository shoppingListRepository;
    private final GroupAccess groupAccess;

    // Acumula el resultado del cálculo, por comida "hoja" (la que se compra: sin ingredientes)
    private static class Tally {
        final Map<Long, Meal> meals = new HashMap<>();
        final Map<Long, Double> demand = new HashMap<>();
        final Map<Long, Double> shortfall = new HashMap<>();
        final Map<Long, LocalDate> neededFrom = new HashMap<>();
    }

    @Transactional(readOnly = true)
    public List<ShoppingSuggestionDTO> suggest(Long groupId, LocalDate from, LocalDate to, User principal) {
        groupAccess.requireMember(groupId, principal);

        if (to.isBefore(from)) {
            throw new InvalidDateRangeException("La fecha final no puede ser anterior a la inicial");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new InvalidDateRangeException("El rango máximo es de " + MAX_DAYS + " días");
        }

        // Lo ya cocinado ya salió de la despensa: no hay que volver a comprarlo
        List<MealPlan> plans = mealPlanRepository.findByGroupAndRange(groupId, from, to).stream()
                .filter(plan -> !plan.isCooked())
                .sorted(Comparator.comparing(MealPlan::getDate))
                .toList();

        Map<Long, Integer> stashGrams = new HashMap<>();
        for (Stash s : stashRepository.findByGroup(groupId)) {
            stashGrams.put(s.getMeal().getId(), s.getQuantityGrams());
        }
        Map<Long, Integer> listGrams = new HashMap<>();
        for (ShoppingList s : shoppingListRepository.findByGroup(groupId)) {
            listGrams.put(s.getMeal().getId(), s.getQuantityGrams());
        }

        // La despensa se va gastando por orden de fecha: lo primero que se cocina es lo que ya tienes
        Map<Long, Double> stashLeft = new HashMap<>();
        stashGrams.forEach((id, grams) -> stashLeft.put(id, grams.doubleValue()));

        Tally tally = new Tally();
        for (MealPlan plan : plans) {
            cover(plan.getMeal(), plan.getQuantityGrams(), plan.getDate(), 0, stashLeft, tally);
        }

        List<ShoppingSuggestionDTO> result = new ArrayList<>();
        for (Map.Entry<Long, Double> entry : tally.shortfall.entrySet()) {
            Long id = entry.getKey();
            int inList = listGrams.getOrDefault(id, 0);

            // Lo que ya has apuntado a mano en la lista cuenta como cubierto
            int missing = (int) Math.ceil(entry.getValue() - inList - EPSILON);
            if (missing <= 0) continue;

            result.add(new ShoppingSuggestionDTO(
                    MealDTO.from(tally.meals.get(id)),
                    (int) Math.ceil(tally.demand.get(id) - EPSILON),
                    stashGrams.getOrDefault(id, 0),
                    inList,
                    missing,
                    tally.neededFrom.get(id)
            ));
        }
        // Lo más urgente primero; a igualdad de fecha, por nombre
        result.sort(Comparator
                .comparing(ShoppingSuggestionDTO::neededFrom)
                .thenComparing(s -> s.meal().name(), String.CASE_INSENSITIVE_ORDER));
        return result;
    }

    /** Todas las comidas que el planificador necesita (platos e ingredientes, a cualquier profundidad). */
    @Transactional(readOnly = true)
    public Set<Long> requiredMealIds(Long groupId) {
        // Un día de margen por si cliente y servidor están en husos horarios distintos
        LocalDate from = LocalDate.now().minusDays(1);
        Set<Long> ids = new HashSet<>();
        for (MealPlan plan : mealPlanRepository.findByGroupAndRange(
                groupId, from, from.plusDays(MAX_DAYS - 1L))) {
            if (!plan.isCooked()) collectIds(plan.getMeal(), 0, ids);
        }
        return ids;
    }

    private void collectIds(Meal meal, int depth, Set<Long> ids) {
        if (!ids.add(meal.getId()) || depth >= MAX_DEPTH) return;
        for (MealIngredient part : meal.getIngredients()) {
            collectIds(part.getIngredient(), depth + 1, ids);
        }
    }

    private void cover(Meal meal, double grams, LocalDate date, int depth,
                       Map<Long, Double> stashLeft, Tally tally) {
        Long id = meal.getId();

        // Primero se usa lo que haya de esta misma comida en la despensa
        double fromStash = Math.min(stashLeft.getOrDefault(id, 0.0), grams);
        if (fromStash > 0) stashLeft.merge(id, -fromStash, Double::sum);
        double remaining = grams - fromStash;

        List<MealIngredient> parts = meal.getIngredients();
        double total = parts.stream().mapToInt(MealIngredient::getQuantityGrams).sum();
        boolean composite = !parts.isEmpty() && total > 0 && depth < MAX_DEPTH;

        if (!composite) {
            tally.meals.putIfAbsent(id, meal);
            tally.demand.merge(id, grams, Double::sum);
            if (remaining > EPSILON) {
                tally.shortfall.merge(id, remaining, Double::sum);
                // Los planes llegan ordenados por fecha: el primero que falla es el más temprano
                tally.neededFrom.putIfAbsent(id, date);
            }
            return;
        }

        if (remaining <= EPSILON) return; // la despensa cubre el plato entero

        // Lo que falta del plato se reparte entre sus ingredientes, en la proporción de la receta
        for (MealIngredient part : parts) {
            cover(part.getIngredient(), remaining * part.getQuantityGrams() / total,
                    date, depth + 1, stashLeft, tally);
        }
    }
}