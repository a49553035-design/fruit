package com.freshfruit.controller;

import com.freshfruit.dto.ApiResponse;
import com.freshfruit.dto.CheckoutRequest;
import com.freshfruit.model.Order;
import com.freshfruit.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    /**
     * POST /api/orders/checkout
     * Body: { "items": [{"id":1,"quantity":2}], "couponCode":"FRESH80" }
     */
    @PostMapping("/checkout")
    public ApiResponse<Order> checkout(@Valid @RequestBody CheckoutRequest req) {
        log.info("[OrderController] POST /orders/checkout, items={}, coupon={}",
            req.getItems().size(), req.getCouponCode());
        Order order = orderService.checkout(req);
        return ApiResponse.ok("訂單建立成功", order);
    }

    /** GET /api/orders → 所有訂單（管理用） */
    @GetMapping
    public ApiResponse<List<Order>> list() {
        log.info("[OrderController] GET /orders");
        return ApiResponse.ok(orderService.getAll());
    }
}