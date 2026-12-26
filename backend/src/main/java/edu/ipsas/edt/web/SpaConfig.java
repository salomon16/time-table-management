package edu.ipsas.edt.web;

import java.io.IOException;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/** Sert Angular depuis le jar ; les adresses gérées par son routeur renvoient index.html. */
@Configuration
class SpaConfig implements WebMvcConfigurer {
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String chemin, Resource racine) throws IOException {
                        Resource fichier = super.getResource(chemin, racine);
                        if (fichier != null || chemin.startsWith("api/") || chemin.contains(".")) {
                            return fichier;
                        }
                        return super.getResource("index.html", racine);
                    }
                });
    }
}
