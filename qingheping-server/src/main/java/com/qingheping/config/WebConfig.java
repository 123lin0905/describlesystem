package com.qingheping.config;

import com.qingheping.security.AuthInterceptor;
import com.qingheping.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;
import java.nio.file.Files;

/** 把本地上传目录映射为 /uploads/** 静态资源，供前端直接展示现场照片 */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final FileStorageService storage;
    private final AuthInterceptor authInterceptor;

    /** 统一登录鉴权：拦截全部 /api/** 接口（登录、注册、bootstrap 白名单在拦截器内部放行） */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor).addPathPatterns("/api/**");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = storage.root().toUri().toString();
        try {
            Files.createDirectories(storage.root());
        } catch (IOException ignored) {
        }
        if (!location.endsWith("/")) location += "/";
        registry.addResourceHandler("/uploads/**").addResourceLocations(location).setCachePeriod(3600);
    }
}
