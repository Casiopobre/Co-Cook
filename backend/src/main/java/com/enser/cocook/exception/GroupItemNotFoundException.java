package com.enser.cocook.exception;

public class GroupItemNotFoundException extends RuntimeException {
    public GroupItemNotFoundException() {
        super("Elemento no encontrado");
    }
}