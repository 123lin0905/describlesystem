package com.qingheping.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * 现场照片存储：保存到本地上传目录（默认 ./uploads），返回 /uploads/** 访问路径。
 */
@Service
public class FileStorageService {

    private static final Set<String> IMAGE_EXT = Set.of("jpg", "jpeg", "png", "webp", "gif", "bmp");
    private static final DateTimeFormatter YM = DateTimeFormatter.ofPattern("yyyy/MM");

    @Value("${qingheping.upload-dir:./uploads}")
    private String uploadDir;

    /** 上传根目录（绝对路径） */
    public Path root() {
        return Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    /** 保存图片并返回站内访问路径，如 /uploads/2026/12/xxx.jpg */
    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("请选择要上传的照片");
        if (file.getSize() > 10L * 1024 * 1024) throw new IllegalArgumentException("单张照片不能超过 10MB");
        String ext = extOf(file);
        String orig = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        int dot = orig.lastIndexOf('.');
        String rawExt = dot >= 0 ? orig.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
        String ct = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (!ct.startsWith("image/") && !IMAGE_EXT.contains(rawExt)) {
            throw new IllegalArgumentException("仅支持上传 JPG / PNG / WebP 等图片文件");
        }
        String sub = LocalDate.now().format(YM);
        String name = UUID.randomUUID().toString().replace("-", "") + "." + ext;
        try {
            Path dir = root().resolve(sub);
            Files.createDirectories(dir);
            file.transferTo(dir.resolve(name).toFile());
        } catch (IOException e) {
            throw new IllegalStateException("照片保存失败：" + e.getMessage(), e);
        }
        return "/uploads/" + sub + "/" + name;
    }

    private String extOf(MultipartFile file) {
        String orig = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        int dot = orig.lastIndexOf('.');
        String ext = dot >= 0 ? orig.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
        if (IMAGE_EXT.contains(ext)) return ext;
        String ct = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (ct.contains("png")) return "png";
        if (ct.contains("webp")) return "webp";
        if (ct.contains("gif")) return "gif";
        return "jpg";
    }
}
