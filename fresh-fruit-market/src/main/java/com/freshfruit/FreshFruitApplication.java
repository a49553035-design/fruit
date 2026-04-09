package com.freshfruit;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.core.env.Environment;

@Slf4j
@SpringBootApplication
public class FreshFruitApplication {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(FreshFruitApplication.class);
        Environment env = app.run(args).getEnvironment();

        String port    = env.getProperty("server.port", "8080");
        String context = env.getProperty("server.servlet.context-path", "");

        log.info("==================================================");
        log.info("  🍎 鮮果園 Fresh Fruit Market 啟動成功！");
        log.info("  API Base URL: http://localhost:{}{}", port, context);
        log.info("  Active Profile: {}", String.join(", ", env.getActiveProfiles()));
        log.info("==================================================");
    }
}