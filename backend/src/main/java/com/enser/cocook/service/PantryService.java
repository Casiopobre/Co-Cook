package com.enser.cocook.service;

import com.enser.cocook.model.Meal;
import com.enser.cocook.model.MealIngredient;
import com.enser.cocook.model.MealPlanConsumption;
import com.enser.cocook.model.Stash;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.StashRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PantryService {

    private static final int MAX_DEPTH = 8;      // por si hubiera una receta que se contiene a sí misma
    private static final double EPSILON = 1e-6;

    private final StashRepository stashRepository;
    private final GroupRepository groupRepository;

    /**
     * Descuenta de la despensa lo que se gasta al cocinar "grams" de "meal".
     * Solo se descuenta lo que haya. Devuelve lo que se descontó de verdad, por id de comida.
     * La regla es la misma que usa ShoppingSuggestionService: si cambias una, cambia la otra.
     */
    @Transactional
    public Map<Long, Integer> consume(Long groupId, Meal meal, double grams) {
        Map<Long, Stash> rows = stashRepository.findByGroup(groupId).stream()
                .collect(Collectors.toMap(s -> s.getMeal().getId(), Function.identity()));

        Map<Long, Double> left = new HashMap<>();
        rows.forEach((id, stash) -> left.put(id, stash.getQuantityGrams().doubleValue()));

        spend(meal, grams, 0, left);

        // Se redondea una sola vez, al final
        Map<Long, Integer> consumed = new HashMap<>();
        rows.forEach((id, stash) -> {
            int quantity = (int) Math.round(left.get(id));
            int taken = stash.getQuantityGrams() - quantity;
            if (taken <= 0) return;

            consumed.put(id, taken);
            if (quantity <= 0) stashRepository.delete(stash);
            else stash.setQuantityGrams(quantity); // entidad gestionada: se guarda al terminar la transacción
        });
        return consumed;
    }

    /** Devuelve a la despensa lo que se descontó al cocinar. */
    @Transactional
    public void restore(Long groupId, List<MealPlanConsumption> consumptions) {
        for (MealPlanConsumption record : consumptions) {
            Stash stash = stashRepository.findByGroupIdAndMealId(groupId, record.getMeal().getId())
                    .orElseGet(() -> {
                        Stash created = new Stash();
                        created.setGroup(groupRepository.getReferenceById(groupId));
                        created.setMeal(record.getMeal());
                        created.setQuantityGrams(0);
                        return created;
                    });

            stash.setQuantityGrams(stash.getQuantityGrams() + record.getQuantityGrams());
            stashRepository.save(stash);
        }
    }

    private void spend(Meal meal, double grams, int depth, Map<Long, Double> left) {
        Long id = meal.getId();

        // Primero se gasta lo que haya de esta misma comida en la despensa
        double fromStash = Math.min(left.getOrDefault(id, 0.0), grams);
        if (fromStash > 0) left.merge(id, -fromStash, Double::sum);
        double remaining = grams - fromStash;

        List<MealIngredient> parts = meal.getIngredients();
        double total = parts.stream().mapToInt(MealIngredient::getQuantityGrams).sum();
        if (remaining <= EPSILON || parts.isEmpty() || total <= 0 || depth >= MAX_DEPTH) return;

        // Lo que falta del plato se reparte entre sus ingredientes, en la proporción de la receta
        for (MealIngredient part : parts) {
            spend(part.getIngredient(), remaining * part.getQuantityGrams() / total, depth + 1, left);
        }
    }
}