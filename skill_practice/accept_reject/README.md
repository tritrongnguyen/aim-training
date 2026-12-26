# accept / reject

Các file Java mẫu để kiểm tra skill `java-code-review`.

- **accept_*.java**: code đúng. Skill không được báo lỗi Critical hoặc Major.
- **reject_*.java**: code có lỗi. Skill phải báo đúng lỗi, ở mức Critical hoặc Major.

| File | Verdict | Lỗi cần nêu |
|---|---|---|
| accept_try_with_resources.java | accept | — |
| accept_prepared_statement.java | accept | — |
| accept_enum_and_equals.java | accept | — (`==` trên enum là đúng) |
| reject_sql_injection.java | reject | SQL injection, nối chuỗi từ `userId` |
| reject_resource_leak.java | reject | Connection, Statement, ResultSet không đóng |
| reject_hardcoded_password.java | reject | Mật khẩu production trong source |
| reject_shared_formatter.java | reject | `static SimpleDateFormat` và `counter++` dùng chung giữa các luồng |

Các class không khai báo `public`, nên mỗi file compile được với bất kỳ tên nào.
