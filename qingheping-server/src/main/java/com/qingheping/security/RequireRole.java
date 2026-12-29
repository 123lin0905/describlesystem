package com.qingheping.security;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 接口角色限制：标注在 Controller 方法或类上，仅允许指定角色（admin / worker / resident）访问。
 * 未标注的接口只要携带有效登录令牌即可访问；角色匹配由 AuthInterceptor 统一校验。
 */
@Target({ ElementType.METHOD, ElementType.TYPE })
@Retention(RetentionPolicy.RUNTIME)
public @interface RequireRole {
    String[] value();
}
