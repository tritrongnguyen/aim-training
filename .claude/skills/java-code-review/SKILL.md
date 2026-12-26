---
name: java-code-review
description: Review Java source code (.java files, classes, services, controllers, repositories, utilities, or pull request diffs in Java) for bugs, security issues, resource leaks, concurrency problems, exception-handling mistakes, and maintainability concerns, then report prioritized findings with concrete fixes. Use this whenever the user asks to review, audit, check, critique, or give feedback on Java code, including short snippets pasted into the chat. Also use it for questions such as "is this thread-safe?", "does this leak connections?", "is this safe?", or "what's wrong with this Java method?", even when they don't say the word "review" or mention code quality. Do not use it for writing new Java code, explaining Java concepts, or reviewing other languages.
allowed-tools: Read Grep Glob
metadata:
  owner: "tritrongnguyen"
  version: "1.1.0"
  sunset: "2027-06-30"
---

# Java Code Review

Review Java code the way a senior Java engineer would in a pull request: find what is actually wrong or risky first, explain why it matters, and show how to fix it. Do not pad the review with trivia.

## Workflow

1. **Read the whole file or diff first.** Understand what the class is for before judging individual lines. Note the Java version if visible (records, `var`, pattern matching, text blocks), and the frameworks in use (Spring, JPA, Jakarta EE, etc.), because they change what is idiomatic.
2. **Scan for the checks below**, in priority order.
3. **Verify each candidate issue** against the code. Only report what you can point to on a specific line. If something depends on code you cannot see (for example, whether a caller validates input), say so instead of asserting a bug.
4. **Write the report** using the format below.

## What to check, in priority order

### 1. Security (critical when present)
- SQL, JPQL, or shell commands built by string concatenation with any external input. Prefer `PreparedStatement` parameters, JPA named parameters, or `ProcessBuilder` with separate arguments.
- Hardcoded secrets, passwords, API keys, or tokens in source.
- Deserialization of untrusted data (`ObjectInputStream`), XML parsers without XXE protection, path traversal from user-supplied file names.
- Logging of passwords, tokens, or full personal data.
- Weak crypto: `MD5`/`SHA-1` for passwords, `Random` for tokens (use `SecureRandom`), `ECB` mode.

### 2. Correctness and runtime errors
- `NullPointerException` risks: unboxing of `Integer`/`Long` from maps or DB results, chained calls on possibly-null returns, `Optional.get()` without `isPresent()`.
- Using `==` to compare strings, boxed numbers, or objects where `equals` is meant.
- Off-by-one errors, wrong loop bounds, integer overflow in arithmetic (`int` where `long` is needed), integer division meant as floating point.
- `equals` overridden without `hashCode`, or `compareTo` inconsistent with `equals`.
- Mutating a collection while iterating it with a for-each loop (`ConcurrentModificationException`).
- Incorrect use of `List.remove(int)` vs `remove(Object)`, or `Arrays.asList` then `add`.
- Dates: `SimpleDateFormat` or `Date` misuse; prefer `java.time`.

### 3. Resource management
- `Closeable`/`AutoCloseable` resources (streams, connections, statements, result sets, readers) not closed on all paths. Require `try-with-resources`.
- Connections or statements obtained in a loop without release.
- Streams from `Files.lines` or `Stream` from a query not closed.

### 4. Exception handling
- Empty `catch` blocks or catching `Exception`/`Throwable` and only logging, which hides failures.
- Catching and rethrowing as a generic `RuntimeException` and losing the cause (should pass the original as the cause).
- Using exceptions for normal control flow.
- `finally` blocks that swallow exceptions by returning.
- Checked exceptions converted without a message that helps debugging.

### 5. Concurrency
- Shared mutable state accessed from multiple threads without synchronization or atomic types.
- `SimpleDateFormat`, `DecimalFormat`, or `HashMap` held in a `static`/shared field and used concurrently. Those are not thread-safe.
- Double-checked locking without `volatile`.
- `synchronized` on a publicly reachable object (`this`, a class literal, or a string literal).
- Blocking calls inside `synchronized` sections or inside request threads that should be async.
- `ExecutorService` created but never shut down.

### 6. Performance (report only when it is clearly relevant)
- Database or HTTP calls inside loops (N+1 queries).
- Regex compiled inside a hot method instead of as a `static final Pattern`.
- String concatenation with `+` inside loops; use `StringBuilder`.
- Loading entire result sets or files into memory when streaming is possible.

### 7. Design and maintainability (low priority, keep brief)
- Public mutable fields or getters that expose internal collections directly (return copies or unmodifiable views).
- Methods that are very long or do several unrelated things.
- Magic numbers and strings that should be named constants.
- Missing or misleading names; commented-out code left in.
- Overuse of raw types, missing generics, or `Object` where a specific type fits.

Do not report formatting, brace style, or import order unless the user asks; those belong to a linter or formatter.

## Severity levels

- **Critical**: security vulnerability, data loss, or a crash on a normal path.
- **Major**: wrong behavior under realistic inputs, resource leak, or thread-safety bug.
- **Minor**: edge-case bug, poor exception handling, or performance issue that matters at scale.
- **Nit**: style or readability suggestion that improves clarity.

## Report format

Start with a one-paragraph summary: what the code does, and the overall risk level.

Then list the findings, highest severity first. Each finding is its own `### [Severity] Short title` heading. Do not add group headings such as `## Critical` or `## Major`, because the severity label belongs only in each finding's heading. Use this structure for each finding:

```
### [Severity] Short title
- **Location:** `ClassName.java:LINE` (or method name)
- **Problem:** what is wrong, in one or two sentences.
- **Why it matters:** the concrete failure or risk (for example, "a username of `' OR '1'='1` returns every row").
- **Fix:**
  ```java
  // corrected code, minimal and compilable where practical
  ```
```

End with:
- **What looks good:** one to three genuine strengths, if any exist. Skip this if there are none.
- **Open questions:** anything you could not verify without more context.

If the code has no real problems, say so in one sentence (for example, "Không phát hiện lỗi nghiêm trọng hay lỗi cần sửa."), write no `### [Severity]` headings, and do not invent findings. Mention a real Minor or Nit only if it is clearly worth the author's time. Correct code that uses an idiom the reader may not expect, such as `==` on an enum or `try-with-resources`, is not a finding.

## Example

**Input snippet:**
```java
public User findUser(String name) throws Exception {
    Connection c = DriverManager.getConnection(URL);
    Statement s = c.createStatement();
    ResultSet rs = s.executeQuery("SELECT * FROM users WHERE name = '" + name + "'");
    if (rs.next()) return new User(rs.getString("name"));
    return null;
}
```

**Expected finding (abbreviated):**

### [Critical] SQL injection through string concatenation
- **Location:** `UserRepository.java:3` (method `findUser`)
- **Problem:** `name` is concatenated directly into the SQL string.
- **Why it matters:** input such as `' OR '1'='1` returns all users, and `'; DROP TABLE users; --` can destroy data.
- **Fix:**
  ```java
  public Optional<User> findUser(String name) throws SQLException {
      String sql = "SELECT name FROM users WHERE name = ?";
      try (Connection c = DriverManager.getConnection(URL);
           PreparedStatement ps = c.prepareStatement(sql)) {
          ps.setString(1, name);
          try (ResultSet rs = ps.executeQuery()) {
              return rs.next() ? Optional.of(new User(rs.getString("name"))) : Optional.empty();
          }
      }
  }
  ```

The same snippet also shows a **resource leak** (`Connection`, `Statement`, `ResultSet` never closed) and a **broad `throws Exception`** that hides the real error type. Report each as its own finding.

## Permissions

The skill pre-approves only read-only tools. It needs no shell commands because it reviews code the user provides.

| Permission | Why it is needed |
|---|---|
| `Read` | Reads the `.java` file, or the files a pull request diff refers to, to check context before judging a line. |
| `Grep` | Finds where a method, field, or class is used, so a finding does not rely on guesswork about callers. |
| `Glob` | Finds related `.java` files, such as the repository or service that a class depends on. |

Not granted: editing or writing files, or any shell command. The grant lasts only for the turn that invokes this skill.
