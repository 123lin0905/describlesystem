package com.qingheping.controller;

import com.qingheping.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashMap;
import java.util.Map;

/** 现场照片上传：居民端随手拍 / 语音上报的图片 */
@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {

    private final FileStorageService storage;

    @PostMapping
    public Map<String, Object> upload(@RequestParam("file") MultipartFile file) {
        String url = storage.store(file);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("url", url);
        out.put("name", file.getOriginalFilename());
        out.put("size", file.getSize());
        return out;
    }
}
