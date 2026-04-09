package com.freshfruit.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;
import java.util.List;

@Data
public class CheckoutRequest {

    @NotEmpty(message = "購物車不能為空")
    private List<CartItemDto> items;

    private String couponCode;

    @Data
    public static class CartItemDto {
        private Long    id;       // product id
        private Integer quantity;
    }
}