package com.freshfruit.controller;

import com.freshfruit.dto.ApiResponse;
import com.freshfruit.model.Coupon;
import com.freshfruit.service.CouponService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/coupons")
@RequiredArgsConstructor
public class CouponController {

    private final CouponService couponService;

    /**
     * POST /api/coupons/validate
     * Body: { "code": "FRESH80" }
     */
    @PostMapping("/validate")
    public ApiResponse<?> validate(@RequestBody Map<String, String> body) {
        String code = body.get("code");
        log.info("[CouponController] POST /coupons/validate, code={}", code);

        Optional<Coupon> coupon = couponService.validate(code);
        if (coupon.isEmpty()) {
            return ApiResponse.error("優惠碼無效");
        }

        Coupon c = coupon.get();
        return ApiResponse.ok(Map.of(
            "code",     c.getCode(),
            "name",     c.getName(),
            "type",     c.getType().name(),
            "value",    c.getValue(),
            "minSpend", c.getMinSpend()
        ));
    }
}