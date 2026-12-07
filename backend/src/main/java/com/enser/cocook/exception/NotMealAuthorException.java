package com.enser.cocook.exception;

public class NotMealAuthorException extends RuntimeException {
    public NotMealAuthorException() {
        super("Solo quien creó la comida puede eliminarla");
    }
}