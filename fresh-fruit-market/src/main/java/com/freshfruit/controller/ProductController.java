package com.freshfruit.controller;

import com.freshfruit.dto.ApiResponse;
import com.freshfruit.model.Product;
import com.freshfruit.service.ProductService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    /**
     * GET /api/products           → 全部商品
     * GET /api/products?category=tropical → 指定分類
     */
    @GetMapping
    public ApiResponse<List<Product>> list(
            @RequestParam(required = false) String category) {

        log.info("[ProductController] GET /products, category={}", category);

        List<Product> products = (category == null || category.equals("all"))
            ? productService.getAllActive()
            : productService.getByCategory(category);

        return ApiResponse.ok(products);
    }

    /** GET /api/products/{id} */
    @GetMapping("/{id}")
    public ApiResponse<Product> get(@PathVariable Long id) {
        log.info("[ProductController] GET /products/{}", id);
        return ApiResponse.ok(productService.getById(id));
    }
}