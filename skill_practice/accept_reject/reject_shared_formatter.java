import java.text.SimpleDateFormat;
import java.util.Date;

class InvoiceNumbering {

    // Shared across request threads: SimpleDateFormat is not thread-safe, and counter++ is a race.
    private static final SimpleDateFormat FORMAT = new SimpleDateFormat("yyyyMMdd");
    private static int counter = 0;

    String nextNumber(Date issuedOn) {
        counter++;
        return FORMAT.format(issuedOn) + "-" + counter;
    }
}
