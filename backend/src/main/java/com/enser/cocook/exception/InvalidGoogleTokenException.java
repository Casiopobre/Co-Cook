package com.enser.cocook.exception;

public class InvalidGoogleTokenException extends RuntimeException {
  public InvalidGoogleTokenException() {
    super("No se pudo verificar tu cuenta de Google");
  }
}