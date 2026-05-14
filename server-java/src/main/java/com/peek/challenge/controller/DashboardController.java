package com.peek.challenge.controller;

import com.peek.challenge.dto.DashboardResponse;
import com.peek.challenge.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
@CrossOrigin(origins = "${app.cors.allowed-origins}")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/today")
    public ResponseEntity<DashboardResponse> getToday() {
        return ResponseEntity.ok(dashboardService.getToday());
    }
}
