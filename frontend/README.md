# Smart Expense Splitter – Frontend

A simple HTML, CSS and JavaScript frontend for the existing Spring Boot backend.

## Files
- `index.html` – page layout and forms
- `styles.css` – dashboard styling and responsive layout
- `app.js` – calls the Spring Boot REST APIs

## Start the application
1. Start MySQL and make sure the `smart_expense_splitter` database is available.
2. Run `SmartExpenseSplitterApplication.java` from IntelliJ.
3. Wait until the Spring Boot console says Tomcat has started on port 8080.
4. Open this folder in File Explorer.
5. Double-click `index.html` to open it in a browser.
6. Keep the Backend URL as `http://localhost:8080`, then use the menu to try the modules.

## CORS configuration (only if the browser blocks requests)
Postman does not enforce browser CORS rules. If the frontend shows a CORS error, add this configuration to the backend.

Create `config/CorsConfig.java` under `com.team.smartexpensesplitter`:

```java
package com.team.smartexpensesplitter.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.List;

@Configuration
public class CorsConfig {
    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of("*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsFilter(source);
    }
}
```

For a deployed application, replace the wildcard origin with the exact frontend origin and configure credentials/security deliberately. This sample is for local development.

## Important notes
- This frontend calls the existing API paths; it does not create new backend functionality.
- Register a user before using that user's ID in other forms.
- Create a group and add users as group members before adding expenses or payments.
- Generate expense splits before checking balances.
- Both payer and receiver must exist and be members of the selected group for a payment.
- Payment tracking records a payment; it does not automatically alter the balance calculation in the current backend.
- The current backend has no user-list endpoint in the controller shown, so this frontend asks you to enter IDs manually.
