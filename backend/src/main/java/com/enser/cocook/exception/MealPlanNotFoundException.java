package com.enser.cocook.exception;

public class MealPlanNotFoundException extends RuntimeException {
    public MealPlanNotFoundException() {
        super("Entrada del planificador no encontrada");
    }
}