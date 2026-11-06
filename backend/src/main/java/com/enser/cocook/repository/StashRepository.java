package com.enser.cocook.repository;

import com.enser.cocook.model.Stash;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StashRepository extends JpaRepository<Stash, Long> {

    // JOIN FETCH trae cada comida en la misma consulta, en vez de una consulta por elemento
    @Query("SELECT s FROM Stash s JOIN FETCH s.meal m WHERE s.group.id = :groupId ORDER BY m.name")
    List<Stash> findByGroup(@Param("groupId") Long groupId);

    // Buscar por id Y grupo evita tocar elementos de otro grupo con solo conocer su id
    Optional<Stash> findByIdAndGroupId(Long id, Long groupId);

    Optional<Stash> findByGroupIdAndMealId(Long groupId, Long mealId);

    boolean existsByGroupIdAndMealId(Long groupId, Long mealId);
}