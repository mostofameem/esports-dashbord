package com.exabyting.esports.config;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Enables Spring's caching abstraction and registers the in-memory caches the
 * app uses (currently just the dashboard snapshot).
 *
 * <p>Switches to a distributed cache (Redis) when the deployment story needs it;
 * for now an in-process {@code ConcurrentMapCache} is fine because the data is
 * short-lived and re-fetches are cheap.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    /** Public cache names — referenced by {@code @Cacheable}/{@code @CacheEvict}. */
    public static final String DASHBOARD = "dashboard";

    @Bean
    public SimpleCacheManager cacheManager() {
        SimpleCacheManager mgr = new SimpleCacheManager();
        mgr.setCaches(List.of(
                new ConcurrentMapCache(DASHBOARD)
        ));
        return mgr;
    }
}
