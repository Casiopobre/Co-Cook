package com.enser.cocook.service;

import com.enser.cocook.dto.GroupItemDTO;
import com.enser.cocook.dto.item.CreatePurchaseRequest;
import com.enser.cocook.dto.item.CreatePurchaseRequest.PlannedPurchaseItem;
import com.enser.cocook.exception.GroupItemNotFoundException;
import com.enser.cocook.exception.InvalidPurchaseException;
import com.enser.cocook.model.Meal;
import com.enser.cocook.model.ShoppingList;
import com.enser.cocook.model.Stash;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.MealRepository;
import com.enser.cocook.repository.ShoppingListRepository;
import com.enser.cocook.repository.StashRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseService {

    private final ShoppingListRepository shoppingListRepository;
    private final StashRepository stashRepository;
    private final MealRepository mealRepository;
    private final GroupRepository groupRepository;
    private final ShoppingSuggestionService suggestionService;
    private final GroupAccess groupAccess;

    @Transactional
    public List<GroupItemDTO> create(Long groupId, CreatePurchaseRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        Set<Long> ids = new LinkedHashSet<>(request.itemIds() == null ? List.of() : request.itemIds());
        List<PlannedPurchaseItem> planned =
                request.plannedItems() == null ? List.of() : request.plannedItems();
        if (ids.isEmpty() && planned.isEmpty()) {
            throw new InvalidPurchaseException("Indica al menos un elemento");
        }

        // Lo que entra en la despensa, por comida (una misma comida puede venir de las dos fuentes)
        Map<Long, Integer> toAdd = new LinkedHashMap<>();
        Map<Long, Meal> meals = new HashMap<>();

        // 1) Elementos de la lista de la compra
        List<ShoppingList> items = ids.isEmpty()
                ? List.of()
                : shoppingListRepository.findByIdInAndGroupId(ids, groupId);
        // Si falta alguno (otra persona del grupo ya lo compró o lo quitó), no se hace nada
        if (items.size() != ids.size()) throw new GroupItemNotFoundException();

        for (ShoppingList item : items) {
            Meal meal = item.getMeal();
            meals.put(meal.getId(), meal);
            toAdd.merge(meal.getId(), item.getQuantityGrams(), Integer::sum);
        }

        // 2) Sugerencias del planificador
        if (!planned.isEmpty()) {
            Set<Long> plannedIds =
                    planned.stream().map(PlannedPurchaseItem::mealId).collect(Collectors.toSet());
            if (plannedIds.size() != planned.size()) {
                throw new InvalidPurchaseException("Un elemento no puede aparecer dos veces");
            }

            Set<Long> required = suggestionService.requiredMealIds(groupId);
            Map<Long, Meal> found = mealRepository.findAllById(plannedIds).stream()
                    .collect(Collectors.toMap(Meal::getId, Function.identity()));

            for (PlannedPurchaseItem item : planned) {
                Meal meal = found.get(item.mealId());
                if (meal == null || !required.contains(meal.getId())) {
                    throw new GroupItemNotFoundException();
                }
                meals.put(meal.getId(), meal);
                toAdd.merge(meal.getId(), item.quantityGrams(), Integer::sum);
            }
        }

        List<Stash> updated = new ArrayList<>();
        for (Map.Entry<Long, Integer> entry : toAdd.entrySet()) {
            Stash stash = stashRepository.findByGroupIdAndMealId(groupId, entry.getKey())
                    .orElseGet(() -> {
                        Stash created = new Stash();
                        created.setGroup(groupRepository.getReferenceById(groupId));
                        created.setMeal(meals.get(entry.getKey()));
                        created.setQuantityGrams(0);
                        return created;
                    });

            stash.setQuantityGrams(stash.getQuantityGrams() + entry.getValue());
            updated.add(stashRepository.save(stash));
        }

        shoppingListRepository.deleteAll(items);
        return updated.stream().map(GroupItemDTO::from).toList();
    }
}