package com.freshfruit.service;

import com.freshfruit.dto.CheckoutRequest;
import com.freshfruit.model.*;
import com.freshfruit.repository.OrderRepository;
import com.freshfruit.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository    orderRepo;
    private final ProductRepository  productRepo;
    private final CouponService      couponService;

    @Transactional
    public Order checkout(CheckoutRequest req) {
        log.info("[OrderService] 開始結帳，共 {} 種商品，優惠碼={}",
            req.getItems().size(), req.getCouponCode());

        BigDecimal subtotal = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();

        // ---- 驗證商品並計算小計 ----
        for (CheckoutRequest.CartItemDto dto : req.getItems()) {
            Product product = productRepo.findById(dto.getId())
                .orElseThrow(() -> {
                    log.error("[OrderService] 結帳時找不到商品 id={}", dto.getId());
                    return new RuntimeException("找不到商品：id=" + dto.getId());
                });

            if (!product.getActive()) {
                log.warn("[OrderService] 商品 [{}] 已下架，略過", product.getName());
                continue;
            }

            BigDecimal itemSubtotal = product.getPrice()
                .multiply(BigDecimal.valueOf(dto.getQuantity()));
            subtotal = subtotal.add(itemSubtotal);

            log.debug("[OrderService] 加入商品：name={}, qty={}, 小計={}",
                product.getName(), dto.getQuantity(), itemSubtotal);

            orderItems.add(OrderItem.builder()
                .productId(product.getId())
                .productName(product.getName())
                .unitPrice(product.getPrice())
                .quantity(dto.getQuantity())
                .subtotal(itemSubtotal)
                .build());
        }

        // ---- 優惠券折扣 ----
        BigDecimal discount = BigDecimal.ZERO;
        String usedCode = null;

        Optional<Coupon> couponOpt = couponService.validate(req.getCouponCode());
        if (couponOpt.isPresent()) {
            discount = couponService.calcDiscount(couponOpt.get(), subtotal);
            usedCode = couponOpt.get().getCode();
        }

        BigDecimal total = subtotal.subtract(discount).max(BigDecimal.ZERO);
        log.info("[OrderService] 結帳金額：subtotal={}, discount={}, total={}", subtotal, discount, total);

        // ---- 建立訂單 ----
        Order order = Order.builder()
            .subtotal(subtotal)
            .discount(discount)
            .total(total)
            .couponCode(usedCode)
            .status(Order.OrderStatus.COMPLETED)
            .build();

        // 建立雙向關聯
        orderItems.forEach(item -> item.setOrder(order));
        order.getItems().addAll(orderItems);

        Order saved = orderRepo.save(order);
        log.info("[OrderService] 訂單建立成功：orderId={}, total={}", saved.getId(), saved.getTotal());
        return saved;
    }

    public List<Order> getAll() {
        log.debug("[OrderService] 查詢所有訂單");
        return orderRepo.findAllByOrderByCreatedAtDesc();
    }
}