import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

class Database {

    private static final String URL = "jdbc:mysql://prod-db:3306/shop";
    private static final String USER = "root";
    private static final String PASSWORD = "Pr0d-P@ssw0rd!";

    // The production password is committed in source code.
    static Connection connect() throws SQLException {
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}
