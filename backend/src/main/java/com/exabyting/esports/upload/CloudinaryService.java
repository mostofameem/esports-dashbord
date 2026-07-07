package com.exabyting.esports.upload;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

/**
 * Uploads avatar images. Uses Cloudinary when configured; otherwise writes to
 * {@code ./uploads/} so the flow still works in local dev without creds.
 *
 * <p>Returns the public URL the client should persist on the Player row.
 */
@Service
public class CloudinaryService {

    private final Cloudinary cloudinary;
    private final Path localStoragePath;
    private final String localBaseUrl;

    public CloudinaryService(
            @Autowired(required = false) Cloudinary cloudinary,
            @Value("${app.upload.local-dir:./uploads}") String localDir,
            @Value("${app.upload.local-base-url:http://localhost:8080/uploads}") String localBaseUrl
    ) {
        this.cloudinary = cloudinary;
        this.localStoragePath = Paths.get(localDir).toAbsolutePath().normalize();
        this.localBaseUrl = localBaseUrl.replaceAll("/+$", "");
        try {
            Files.createDirectories(this.localStoragePath);
        } catch (IOException e) {
            throw new IllegalStateException("Could not create upload directory " + this.localStoragePath, e);
        }
    }

    /**
     * Upload {@code file} and return its public URL.
     *
     * @param file       the avatar image (validated by caller for type/size)
     * @param publicIdHint optional namespace hint (e.g. player slug); a UUID suffix is always appended
     * @return publicly accessible URL for the stored image
     */
    public String uploadAvatar(MultipartFile file, String publicIdHint) {
        if (cloudinary == null) {
            return uploadLocal(file);
        }
        try {
            String publicId = "avatars/" + (publicIdHint == null || publicIdHint.isBlank()
                    ? UUID.randomUUID()
                    : sanitize(publicIdHint) + "-" + UUID.randomUUID());
            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "public_id", publicId,
                    "folder", "esports/avatars/",
                    "overwrite", true,
                    "resource_type", "image"
            ));
            return String.valueOf(result.get("secure_url"));
        } catch (IOException e) {
            throw new IllegalStateException("Cloudinary upload failed: " + e.getMessage(), e);
        }
    }

    /**
     * Best-effort delete. Cloudinary needs the public id; local needs the file path.
     * Failures are logged-and-swallowed because a stale remote asset is not a
     * user-facing failure.
     */
    public void delete(String url) {
        if (url == null || url.isBlank()) {
            return;
        }
        if (cloudinary == null) {
            deleteLocal(url);
            return;
        }
        try {
            String publicId = extractPublicId(url);
            if (publicId != null) {
                cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
            }
        } catch (Exception ignored) {
            // best-effort
        }
    }

    private String uploadLocal(MultipartFile file) {
        String original = file.getOriginalFilename();
        String ext = "";
        if (original != null && original.contains(".")) {
            ext = original.substring(original.lastIndexOf('.'));
        }
        String filename = "avatar-" + UUID.randomUUID() + ext;
        try {
            Path target = localStoragePath.resolve(filename).normalize();
            if (!target.startsWith(localStoragePath)) {
                throw new IllegalArgumentException("Invalid filename");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return localBaseUrl + "/" + filename;
        } catch (IOException e) {
            throw new IllegalStateException("Local upload failed: " + e.getMessage(), e);
        }
    }

    private void deleteLocal(String url) {
        try {
            String filename = url.substring(url.lastIndexOf('/') + 1);
            Path target = localStoragePath.resolve(filename).normalize();
            if (target.startsWith(localStoragePath)) {
                Files.deleteIfExists(target);
            }
        } catch (IOException ignored) {
            // best-effort
        }
    }

    /** Cloudinary URLs contain {@code /upload/<version>/<public-id>.<ext>}; strip everything around the id. */
    private String extractPublicId(String url) {
        int uploadIdx = url.indexOf("/upload/");
        if (uploadIdx < 0) {
            return null;
        }
        String rest = url.substring(uploadIdx + "/upload/".length());
        int slash = rest.indexOf('/');
        if (slash < 0) {
            return stripExt(rest);
        }
        return stripExt(rest.substring(slash + 1));
    }

    private String stripExt(String s) {
        int dot = s.lastIndexOf('.');
        return dot < 0 ? s : s.substring(0, dot);
    }

    private String sanitize(String hint) {
        return hint.toLowerCase().replaceAll("[^a-z0-9-]", "-").replaceAll("-+", "-").replaceAll("^-|-$", "");
    }
}
