package com.qingheping.ai;

import com.qingheping.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.Locale;

/** 把 /uploads/** 照片读成 data URL（长边压到 1024px）供视觉模型使用 */
@Component
@RequiredArgsConstructor
public class ImageLoader {

    private final FileStorageService storage;

    public String dataUrl(String webPath) {
        try {
            if (webPath == null || !webPath.startsWith("/uploads/") || webPath.contains("..")) return null;
            Path p = storage.root().resolve(webPath.substring("/uploads/".length())).normalize();
            if (!p.startsWith(storage.root()) || !Files.exists(p)) return null;
            byte[] raw = Files.readAllBytes(p);
            BufferedImage img = ImageIO.read(p.toFile());
            if (img != null) {
                int w = img.getWidth(), h = img.getHeight(), max = Math.max(w, h);
                if (max > 1024) {
                    double r = 1024.0 / max;
                    int nw = (int) Math.round(w * r), nh = (int) Math.round(h * r);
                    BufferedImage out = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
                    Graphics2D g = out.createGraphics();
                    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                    g.drawImage(img, 0, 0, nw, nh, Color.WHITE, null);
                    g.dispose();
                    img = out;
                } else if (img.getType() != BufferedImage.TYPE_INT_RGB) {
                    BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
                    Graphics2D g = out.createGraphics();
                    g.drawImage(img, 0, 0, Color.WHITE, null);
                    g.dispose();
                    img = out;
                }
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                ImageIO.write(img, "jpg", bo);
                return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(bo.toByteArray());
            }
            if (raw.length > 4 * 1024 * 1024) return null;
            String name = p.getFileName().toString().toLowerCase(Locale.ROOT);
            String mime = name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : name.endsWith(".gif") ? "image/gif" : "image/jpeg";
            return "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(raw);
        } catch (Exception e) {
            return null;
        }
    }
}
