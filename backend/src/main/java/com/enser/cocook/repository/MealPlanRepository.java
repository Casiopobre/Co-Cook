package com.enser.cocook.repository;

import com.enser.cocook.model.MealPlan;
import com.enser.cocook.model.MealType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MealPlanRepository extends JpaRepository<MealPlan, Long> {

    // JOIN FETCH trae cada comida en la misma consulta, en vez de una consulta por entrada
    @Query("""
        SELECT mp FROM MealPlan mp
        JOIN FETCH mp.meal
        WHERE mp.group.id = :groupId
          AND mp.date BETWEEN :fromDate AND :toDate
        ORDER BY mp.date
        """)
    List<MealPlan> findByGroupAndRange(@Param("groupId") Long groupId,
                                       @Param("fromDate") LocalDate fromDate,
                                       @Param("toDate") LocalDate toDate);

    boolean existsByGroupIdAndMealTypeAndDate(Long groupId, MealType mealType, LocalDate date);

    // La usa MealAccessService.canSee: ¿está esta comida planificada en mi grupo?
    boolean existsByGroupIdAndMealId(Long groupId, Long mealId);

    // Buscar por id Y grupo evita tocar entradas de otro grupo con solo conocer su id
    Optional<MealPlan> findByIdAndGroupId(Long id, Long groupId);

    // Atómico: si dos personas lo pulsan a la vez, solo a una le devuelve 1
    @Modifying
    @Query("UPDATE MealPlan mp SET mp.cooked = true WHERE mp.id = :id AND mp.cooked = false")
    int markCooked(@Param("id") Long id);

    // Atómico: si dos personas lo pulsan a la vez, solo a una le devuelve 1
    @Modifying
    @Query("UPDATE MealPlan mp SET mp.cooked = false WHERE mp.id = :id AND mp.cooked = true")
    int markUncooked(@Param("id") Long id);
}