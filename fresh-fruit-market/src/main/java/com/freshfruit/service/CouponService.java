package com.freshfruit.service;

import com.freshfruit.model.Coupon;
import com.freshfruit.repository.CouponRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class CouponService {

    private final CouponRepository couponRepo;

    /**
     * 驗證優惠碼是否有效
     * @return Optional.empty() 若無效
     */
    public Optional<Coupon> validate(String code) {
        if (code == null || code.isBlank()) {
            log.debug("[CouponService] 未輸入優惠碼");
            return Optional.empty();
        }
        String upper = code.trim().toUpperCase();
        Optional<Coupon> result = couponRepo.findByCodeAndActiveTrue(upper);

        if (result.isPresent()) {
            log.info("[CouponService] 優惠碼有效：code={}, name={}", upper, result.get().getName());
        } else {
            log.warn("[CouponService] 優惠碼無效或已停用：code={}", upper);
        }
        return result;
    }

    /**
     * 計算折扣金額
     * @param coupon   優惠券
     * @param subtotal 小計
     */
    public BigDecimal calcDiscount(Coupon coupon, BigDecimal subtotal) {
        if (subtotal.compareTo(coupon.getMinSpend()) < 0) {
            log.info("[CouponService] 小計 {} 未達優惠門檻 {}，不套用折扣",
                subtotal, coupon.getMinSpend());
            return BigDecimal.ZERO;
        }

        BigDecimal discount;
        if (coupon.getType() == Coupon.CouponType.FIXED) {
            discount = coupon.getValue();
        } else {
            // value = 折扣百分比，例如 20 表示 20% off
            discount = subtotal
                .multiply(coupon.getValue())
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        }

        // 折扣不能超過小計
        discount = discount.min(subtotal);
        log.info("[CouponService] 套用優惠碼 [{}]：subtotal={}, discount={}", coupon.getCode(), subtotal, discount);
        return discount;
    }
}