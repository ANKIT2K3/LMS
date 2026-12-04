package com.lms.common;

import java.util.Locale;

/** Builds lower-cased LIKE patterns that use '!' as the escape character. */
public final class LikePatterns {
    private LikePatterns() {
    }

    public static String contains(String text) {
        if (text == null || text.isBlank()) {
            return "%";
        }
        String escaped = text.trim().toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return "%" + escaped + "%";
    }
}
