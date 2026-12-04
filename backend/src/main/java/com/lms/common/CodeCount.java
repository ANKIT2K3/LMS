package com.lms.common;

/** Result row for "count grouped by lookup code" queries. */
public record CodeCount(String code, Long count) {
}
