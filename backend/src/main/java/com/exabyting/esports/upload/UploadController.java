package com.exabyting.esports.upload;

import com.exabyting.esports.common.ApiResponse;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Avatar upload endpoint. Mounted at {@code /upload}; runtime URLs follow the
 * {@code /api/admin/upload/**} split.
 */
@RestController
public class UploadController {

    private static final long MAX_AVATAR_BYTES = 2L * 1024 * 1024; // 2 MiB

    private final CloudinaryService uploadService;

    public UploadController(CloudinaryService uploadService) {
        this.uploadService = uploadService;
    }

    /**
     * Upload an avatar image. Returns the public URL to be saved on the Player row.
     *
     * @return {@code { url: "..." }}
     */
    @PostMapping("/admin/upload/avatar")
    public ApiResponse<AvatarUploadDto> uploadAvatar(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("file is required");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new IllegalArgumentException("only image/* uploads are accepted");
        }
        if (file.getSize() > MAX_AVATAR_BYTES) {
            throw new IllegalArgumentException("avatar must be ≤ 2 MiB");
        }
        String url = uploadService.uploadAvatar(file, null);
        return ApiResponse.ok(new AvatarUploadDto(url));
    }

    /** Response payload for {@link #uploadAvatar}. */
    public record AvatarUploadDto(String url) {
    }
}
