package com.enser.cocook.repository;

import com.enser.cocook.model.ShoppingList;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ShoppingListRepository extends JpaRepository<ShoppingList, Long> {

    @Query("SELECT s FROM ShoppingList s JOIN FETCH s.meal m WHERE s.group.id = :groupId ORDER BY m.name")
    List<ShoppingList> findByGroup(@Param("groupId") Long groupId);

    Optional<ShoppingList> findByIdAndGroupId(Long id, Long groupId);

    // Para las compras: solo los elementos de este grupo
    List<ShoppingList> findByIdInAndGroupId(Collection<Long> ids, Long groupId);

    boolean existsByGroupIdAndMealId(Long groupId, Long mealId);
}