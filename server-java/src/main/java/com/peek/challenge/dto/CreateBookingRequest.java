package com.peek.challenge.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateBookingRequest(
        @NotNull Long eventId,
        @NotBlank String firstName,
        @NotBlank String lastName,
        @NotNull @Min(1) Integer participantCount,
        @NotBlank @Email String customerEmail,
        String notes
) {}
