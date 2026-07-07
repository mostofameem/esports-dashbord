package com.exabyting.esports.upload;

import com.cloudinary.Cloudinary;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.Map;

/**
 * Builds the {@link Cloudinary} client from {@code app.cloudinary.*} properties.
 *
 * <p>All three values must be non-blank for the bean to be created. When any
 * are missing (e.g. local dev without Cloudinary creds), the bean resolves to
 * {@code null} and {@link CloudinaryService} falls back to local disk serving
 * via {@code ./uploads/}.
 */
@Configuration
public class CloudinaryConfig {

    @Value("${app.cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${app.cloudinary.api-key:}")
    private String apiKey;

    @Value("${app.cloudinary.api-secret:}")
    private String apiSecret;

    @Bean
    public Cloudinary cloudinary() {
        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            return null;
        }
        Map<String, String> config = new HashMap<>();
        config.put("cloud_name", cloudName);
        config.put("api_key", apiKey);
        config.put("api_secret", apiSecret);
        return new Cloudinary(config);
    }
}
