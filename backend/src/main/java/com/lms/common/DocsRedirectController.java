package com.lms.common;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Redirects /docs to the Swagger UI index page.
 * This avoids the "No static resource docs" 404 that occurs when SpringDoc's
 * custom path tries to serve a static file through Spring MVC's resource handler.
 */
@Controller
public class DocsRedirectController {

    @GetMapping("/docs")
    public String redirectToDocs() {
        return "redirect:/swagger-ui/index.html";
    }
}
