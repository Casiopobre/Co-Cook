package com.enser.cocook.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "meal_plan_consumptions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"meal_plan_id", "meal_id"}))
@Getter
@Setter
@NoArgsConstructor
public class MealPlanConsumption {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meal_plan_id", nullable = false)
    private MealPlan mealPlan;

    // La comida que salió de la despensa (el plato, o alguno de sus ingredientes)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "meal_id", nullable = false)
    private Meal meal;

    @Column(nullable = false)
    private Integer quantityGrams;
}