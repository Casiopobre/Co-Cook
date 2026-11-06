package com.enser.cocook.service;

import com.enser.cocook.dto.GroupItemDTO;
import com.enser.cocook.dto.item.CreateItemRequest;
import com.enser.cocook.dto.item.UpdateItemRequest;
import com.enser.cocook.exception.GroupItemNotFoundException;
import com.enser.cocook.exception.ItemAlreadyExistsException;
import com.enser.cocook.exception.MealNotFoundException;
import com.enser.cocook.model.Meal;
import com.enser.cocook.model.Stash;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.MealRepository;
import com.enser.cocook.repository.StashRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StashService {

    private final StashRepository stashRepository;
    private final MealRepository mealRepository;
    private final GroupRepository groupRepository;
    private final MealAccessService access;
    private final GroupAccess groupAccess;

    public List<GroupItemDTO> list(Long groupId, User principal) {
        groupAccess.requireMember(groupId, principal);
        return stashRepository.findByGroup(groupId).stream().map(GroupItemDTO::from).toList();
    }

    public GroupItemDTO add(Long groupId, CreateItemRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        Meal meal = mealRepository.findById(request.mealId()).orElseThrow(MealNotFoundException::new);
        // Si no es del catálogo, ni la tienes guardada, ni está planificada en tu grupo, para ti no existe
        if (!access.canSee(principal, meal)) throw new MealNotFoundException();

        if (stashRepository.existsByGroupIdAndMealId(groupId, meal.getId())) {
            throw new ItemAlreadyExistsException();
        }

        Stash item = new Stash();
        item.setGroup(groupRepository.getReferenceById(groupId));
        item.setMeal(meal);
        item.setQuantityGrams(request.quantityGrams());

        try {
            return GroupItemDTO.from(stashRepository.save(item));
        } catch (DataIntegrityViolationException e) {
            throw new ItemAlreadyExistsException(); // otra persona la añadió a la vez
        }
    }

    @Transactional
    public GroupItemDTO updateQuantity(Long groupId, Long id, UpdateItemRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        // Si el elemento es de otro grupo, no se distingue de uno que no existe
        Stash item = stashRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(GroupItemNotFoundException::new);

        item.setQuantityGrams(request.quantityGrams());
        return GroupItemDTO.from(item);
    }

    public void delete(Long groupId, Long id, User principal) {
        groupAccess.requireMember(groupId, principal);

        Stash item = stashRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(GroupItemNotFoundException::new);
        stashRepository.delete(item);
    }
}