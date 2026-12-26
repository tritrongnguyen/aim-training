package com.example.shop;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

// Sample file for practicing the java-code-review skill.
// It contains intentional problems of different severities.
public class OrderService {

    private static final String DB_URL = "jdbc:mysql://localhost:3306/shop";
    private static final String DB_USER = "root";
    private static final String DB_PASSWORD = "Sup3rSecret!";

    private static final SimpleDateFormat DATE_FORMAT = new SimpleDateFormat("yyyy-MM-dd");

    private final Map<String, Integer> stock = new HashMap<>();
    private final List<String> processedOrders = new ArrayList<>();

    public OrderService() {
        stock.put("LAPTOP", 5);
        stock.put("MOUSE", 0);
    }

    // Looks up an order by customer name.
    public String findOrderStatus(String customerName) throws Exception {
        Connection conn = DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
        Statement stmt = conn.createStatement();
        ResultSet rs = stmt.executeQuery(
                "SELECT status FROM orders WHERE customer = '" + customerName + "'");
        if (rs.next()) {
            return rs.getString("status");
        }
        return null;
    }

    // Reduces stock when an item is ordered.
    public int reserveItem(String item, int quantity) {
        Integer available = stock.get(item);
        if (available == null) {
            return -1;
        }
        if (available - quantity < 0) {
            throw new RuntimeException("not enough stock");
        }
        stock.put(item, available - quantity);
        return available - quantity;
    }

    // Removes cancelled orders from the processed list.
    public void removeCancelled(List<String> cancelledIds) {
        for (String id : processedOrders) {
            if (cancelledIds.contains(id)) {
                processedOrders.remove(id);
            }
        }
    }

    // Checks whether the order status is "PAID".
    public boolean isPaid(String status) {
        return status == "PAID";
    }

    // Returns the discounted price. Price is in cents.
    public int applyDiscount(int priceInCents, int percentOff) {
        return priceInCents * (100 - percentOff) / 100;
    }

    // Creates a token for password reset emails.
    public String createResetToken() {
        Random random = new Random();
        return String.valueOf(random.nextInt(1_000_000));
    }

    // Formats the order date for display.
    public String formatOrderDate(Date date) {
        return DATE_FORMAT.format(date);
    }

    // Reads the order count for a customer. Swallows errors to keep the page working.
    public int countOrders(String customerId) {
        try {
            Connection conn = DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
            Statement stmt = conn.createStatement();
            ResultSet rs = stmt.executeQuery(
                    "SELECT COUNT(*) FROM orders WHERE customer_id = '" + customerId + "'");
            rs.next();
            return rs.getInt(1);
        } catch (Exception e) {
        }
        return 0;
    }

    // Returns a summary line for the order.
    public String summarize(Map<String, Integer> lineItems) {
        String summary = "";
        for (String key : lineItems.keySet()) {
            Integer qty = lineItems.get(key);
            summary = summary + key + " x" + qty + "; ";
        }
        return summary;
    }
}
