package com.qingheping.security;

/** 已登录但无权执行该操作（或越权访问其他社区 / 他人数据），统一映射为 HTTP 403 */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
