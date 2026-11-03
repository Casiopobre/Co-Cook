package com.enser.cocook.exception;

public class MealSlotTakenException extends RuntimeException {
    public MealSlotTakenException() {
        super("Ya hay una comida planificada en esta franja");
    }
}