package com.enser.cocook.exception;

public class MealPlanCookedException extends RuntimeException {
    public MealPlanCookedException() {
        super("Esta comida está cocinada: desmárcala antes de cambiar su cantidad");
    }
}