package com.enser.cocook.service;

import com.enser.cocook.dto.GroupItemDTO;
import com.enser.cocook.dto.item.CreatePurchaseRequest;
import com.enser.cocook.exception.GroupItemNotFoundException;
import com.enser.cocook.model.ShoppingList;
import com.enser.cocook.model.Stash;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.ShoppingListRepository;
import com.enser.cocook.repository.StashRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class PurchaseService {

    private final ShoppingListRepository shoppingListRepository;
    private final StashRepository stashRepository;
    private final GroupAccess groupAccess;

    @Transactional
    public List<GroupItemDTO> create(Long groupId, CreatePurchaseRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        Set<Long> ids = new LinkedHashSet<>(request.itemIds());
        List<ShoppingList> items = shoppingListRepository.findByIdInAndGroupId(ids, groupId);

        // Si falta alguno (otra persona del grupo ya lo compró o lo quitó), no se hace nada
        if (items.size() != ids.size()) throw new GroupItemNotFoundException();

        List<Stash> updated = new ArrayList<>();
        for (ShoppingList item : items) {
            Stash stash = stashRepository.findByGroupIdAndMealId(groupId, item.getMeal().getId())
                    .orElseGet(() -> {
                        Stash created = new Stash();
                        created.setGroup(item.getGroup());
                        created.setMeal(item.getMeal());
                        created.setQuantityGrams(0);
                        return created;
                    });

            stash.setQuantityGrams(stash.getQuantityGrams() + item.getQuantityGrams());
            updated.add(stashRepository.save(stash));
        }

        shoppingListRepository.deleteAll(items);
        return updated.stream().map(GroupItemDTO::from).toList();
    }
}