import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import javax.sql.DataSource;

class UserLookup {

    private final DataSource dataSource;

    UserLookup(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    // userId comes straight from the HTTP request and is concatenated into the SQL.
    String findEmail(String userId) throws Exception {
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT email FROM users WHERE id = " + userId)) {
            return rs.next() ? rs.getString("email") : null;
        }
    }
}
