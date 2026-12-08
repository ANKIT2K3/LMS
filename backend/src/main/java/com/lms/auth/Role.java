package com.lms.auth;


import com.fasterxml.jackson.annotation.JsonCreator;

public enum Role {
    LEARNER, TRAINER;

       @JsonCreator 
    public static Role from(String value) {
        return Role.valueOf(value.toUpperCase());
    }
}
