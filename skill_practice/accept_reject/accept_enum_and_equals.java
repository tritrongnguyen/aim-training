enum OrderStatus { PENDING, PAID, CANCELLED }

class StatusChecks {

    // == is correct for enums: each constant is a singleton.
    boolean isPaid(OrderStatus status) {
        return status == OrderStatus.PAID;
    }

    // Strings are compared with equals, and the constant is on the left to avoid NPE.
    boolean isPaidCode(String code) {
        return "PAID".equals(code);
    }
}
