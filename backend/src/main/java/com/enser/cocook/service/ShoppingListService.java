package com.enser.cocook.service;

import com.enser.cocook.dto.GroupItemDTO;
import com.enser.cocook.dto.item.CreateItemRequest;
import com.enser.cocook.dto.item.UpdateItemRequest;
import com.enser.cocook.exception.GroupItemNotFoundException;
import com.enser.cocook.exception.ItemAlreadyExistsException;
import com.enser.cocook.exception.MealNotFoundException;
import com.enser.cocook.model.Meal;
import com.enser.cocook.model.ShoppingList;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.MealRepository;
import com.enser.cocook.repository.ShoppingListRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ShoppingListService {

    private final ShoppingListRepository shoppingListRepository;
    private final MealRepository mealRepository;
    private final GroupRepository groupRepository;
    private final MealAccessService access;
    private final GroupAccess groupAccess;

    public List<GroupItemDTO> list(Long groupId, User principal) {
        groupAccess.requireMember(groupId, principal);
        return shoppingListRepository.findByGroup(groupId).stream().map(GroupItemDTO::from).toList();
    }

    public GroupItemDTO add(Long groupId, CreateItemRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        Meal meal = mealRepository.findById(request.mealId()).orElseThrow(MealNotFoundException::new);
        if (!access.canSee(principal, meal)) throw new MealNotFoundException();

        if (shoppingListRepository.existsByGroupIdAndMealId(groupId, meal.getId())) {
            throw new ItemAlreadyExistsException();
        }

        ShoppingList item = new ShoppingList();
        item.setGroup(groupRepository.getReferenceById(groupId));
        item.setMeal(meal);
        item.setQuantityGrams(request.quantityGrams());

        try {
            return GroupItemDTO.from(shoppingListRepository.save(item));
        } catch (DataIntegrityViolationException e) {
            throw new ItemAlreadyExistsException();
        }
    }

    @Transactional
    public GroupItemDTO updateQuantity(Long groupId, Long id, UpdateItemRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        ShoppingList item = shoppingListRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(GroupItemNotFoundException::new);

        item.setQuantityGrams(request.quantityGrams());
        return GroupItemDTO.from(item);
    }

    public void delete(Long groupId, Long id, User principal) {
        groupAccess.requireMember(groupId, principal);

        ShoppingList item = shoppingListRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(GroupItemNotFoundException::new);
        shoppingListRepository.delete(item);
    }
}