package com.lms.common;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class OpenApiConfig {

    private static final String BASIC_AUTH = "basicAuth";

    private static final String DEV_USER = "rahul@example.com";

    @Bean
    OpenAPI lmsOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("LMS API")
                        .description("""
                                Learning Management System — REST API

                                **Dev credentials:** use any email from the test users list as both username and password (e.g. `%s` / `%s`).

                                Click **Authorize**, enter the credentials, and all endpoints will be pre-authenticated.
                                """.formatted(DEV_USER, DEV_USER))
                        .version("1.0.0"))
                .addSecurityItem(new SecurityRequirement().addList(BASIC_AUTH))
                .components(new Components()
                        .addSecuritySchemes(BASIC_AUTH, new SecurityScheme()
                                .name(BASIC_AUTH)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("basic")
                                .description("Enter `%s` as both username and password".formatted(DEV_USER))));
    }
}
