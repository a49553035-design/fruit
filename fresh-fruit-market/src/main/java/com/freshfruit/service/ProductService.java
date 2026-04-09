package com.freshfruit.service;

import com.freshfruit.model.Product;
import com.freshfruit.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepo;

    public List<Product> getAllActive() {
        log.debug("[ProductService] 查詢全部上架商品");
        List<Product> list = productRepo.findByActiveTrue();
        log.info("[ProductService] 共找到 {} 件商品", list.size());
        return list;
    }

    public List<Product> getByCategory(String category) {
        log.debug("[ProductService] 查詢分類商品：category={}", category);
        List<Product> list = productRepo.findByCategoryAndActiveTrue(category);
        log.info("[ProductService] 分類 [{}] 找到 {} 件商品", category, list.size());
        return list;
    }

    public Product getById(Long id) {
        log.debug("[ProductService] 查詢商品 id={}", id);
        return productRepo.findById(id)
            .orElseThrow(() -> {
                log.warn("[ProductService] 找不到商品 id={}", id);
                return new RuntimeException("找不到商品：id=" + id);
            });
    }
}