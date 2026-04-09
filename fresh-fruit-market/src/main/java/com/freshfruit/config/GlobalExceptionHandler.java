package com.freshfruit.config;

import com.freshfruit.dto.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** Bean Validation 錯誤 (@Valid) */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
            .map(FieldError::getDefaultMessage)
            .collect(Collectors.joining("; "));
        log.warn("[GlobalExceptionHandler] 驗證失敗：{}", msg);
        return ApiResponse.error(msg);
    }

    /** 業務邏輯錯誤 (RuntimeException) */
    @ExceptionHandler(RuntimeException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> handleRuntime(RuntimeException ex) {
        log.error("[GlobalExceptionHandler] 業務異常：{}", ex.getMessage(), ex);
        return ApiResponse.error(ex.getMessage());
    }

    /** 其他未預期錯誤 */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ApiResponse<Void> handleGeneral(Exception ex) {
        log.error("[GlobalExceptionHandler] 系統異常：{}", ex.getMessage(), ex);
        return ApiResponse.error("系統發生錯誤，請稍後再試");
    }
}