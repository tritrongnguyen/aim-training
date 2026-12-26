package com.example.vuln;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import javax.sql.DataSource;

public class UserLookup {

    private final DataSource dataSource;

    public UserLookup(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    // Returns the email for the user id given in the request.
    public String findEmail(String userId) throws Exception {
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            String sql = "SELECT email FROM users WHERE id = " + userId;
            try (ResultSet rs = stmt.executeQuery(sql)) {
                return rs.next() ? rs.getString("email") : null;
            }
        }
    }
}
