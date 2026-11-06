package com.enser.cocook.exception;

public class ItemAlreadyExistsException extends RuntimeException {
    public ItemAlreadyExistsException() {
        super("Esta comida ya está en la lista");
    }
}