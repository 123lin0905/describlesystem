package com.qingheping.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** 登录图形验证码：服务端生成并校验，5 分钟有效，一次性使用 */
@Service
public class CaptchaService {

    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final long TTL_MS = 5 * 60 * 1000;
    private final SecureRandom rnd = new SecureRandom();
    private final Map<String, long[]> expiry = new ConcurrentHashMap<>();
    private final Map<String, String> codes = new ConcurrentHashMap<>();

    /** 仅本地自动化测试使用：为 true 时接口同时返回验证码明文 */
    @Value("${qingheping.captcha.echo:false}")
    private boolean echo;

    public Map<String, Object> create() {
        cleanup();
        String code = randomCode();
        String id = UUID.randomUUID().toString().replace("-", "");
        codes.put(id, code);
        expiry.put(id, new long[] { System.currentTimeMillis() + TTL_MS });
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("image", "data:image/png;base64," + Base64.getEncoder().encodeToString(draw(code)));
        if (echo) m.put("code", code);
        return m;
    }

    /** 校验并作废（无论对错都只能用一次） */
    public boolean verify(String id, String input) {
        if (id == null || input == null) return false;
        String code = codes.remove(id);
        long[] exp = expiry.remove(id);
        if (code == null || exp == null || exp[0] < System.currentTimeMillis()) return false;
        return code.equalsIgnoreCase(input.trim());
    }

    private String randomCode() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 4; i++) sb.append(CHARS.charAt(rnd.nextInt(CHARS.length())));
        return sb.toString();
    }

    private byte[] draw(String code) {
        int w = 112, h = 40;
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setColor(new Color(238, 247, 245));
        g.fillRect(0, 0, w, h);
        for (int i = 0; i < 40; i++) {
            g.setColor(new Color(150 + rnd.nextInt(80), 180 + rnd.nextInt(60), 170 + rnd.nextInt(70)));
            g.fillOval(rnd.nextInt(w), rnd.nextInt(h), 2, 2);
        }
        g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 24));
        for (int i = 0; i < code.length(); i++) {
            AffineTransform old = g.getTransform();
            int x = 12 + i * 24, y = 29 + rnd.nextInt(5) - 2;
            g.rotate((rnd.nextDouble() - 0.5) * 0.6, x + 8, y - 8);
            g.setColor(new Color(10 + rnd.nextInt(40), 90 + rnd.nextInt(50), 90 + rnd.nextInt(40)));
            g.drawString(String.valueOf(code.charAt(i)), x, y);
            g.setTransform(old);
        }
        g.setStroke(new BasicStroke(1.4f));
        for (int i = 0; i < 3; i++) {
            g.setColor(new Color(60 + rnd.nextInt(80), 140 + rnd.nextInt(60), 130 + rnd.nextInt(60)));
            g.drawLine(rnd.nextInt(w / 3), rnd.nextInt(h), w - rnd.nextInt(w / 3), rnd.nextInt(h));
        }
        g.dispose();
        try {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            ImageIO.write(img, "png", bo);
            return bo.toByteArray();
        } catch (Exception e) {
            return new byte[0];
        }
    }

    private void cleanup() {
        long now = System.currentTimeMillis();
        expiry.entrySet().removeIf(e -> {
            boolean dead = e.getValue()[0] < now;
            if (dead) codes.remove(e.getKey());
            return dead;
        });
    }
}
