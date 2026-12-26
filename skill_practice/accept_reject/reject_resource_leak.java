import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

class OrderDao {

    // Connection, Statement and ResultSet are never closed, so each call leaks a connection.
    List<String> findPendingIds() throws SQLException {
        Connection conn = DriverManager.getConnection("jdbc:mysql://localhost/shop", "app", "app");
        ResultSet rs = conn.createStatement().executeQuery("SELECT id FROM orders WHERE status = 'PENDING'");
        List<String> ids = new ArrayList<>();
        while (rs.next()) {
            ids.add(rs.getString(1));
        }
        return ids;
    }
}
