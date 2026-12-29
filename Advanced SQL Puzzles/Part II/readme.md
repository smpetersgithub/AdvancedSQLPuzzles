# Permutations, Combinations, Sequences, and Random Numbers

This directory contains the SQL scripts to solve the puzzles for **Part II: Permutations, Combinations, Sequences, and Random Numbers**, which can be found in the parent directory.

I hope you enjoy solving these puzzles as much as I have enjoyed creating them (and solving them myself).

⌨️ The scripts provided are written in Microsoft SQL Server T-SQL, but you can modify them to fit your flavor of SQL.

## Overview

As the title suggests, the solutions to the puzzles in Part II involve permutations, combinations, sequences, and random numbers.

The following is an overview of several relevant concepts and techniques that I want to highlight before you begin solving these puzzles.

## Creating a Simple Numbers Table

At the heart of many of these puzzles is a numbers table, also commonly referred to as a tally table.

Numbers tables, much like calendar tables, are versatile tools that can be used to:

- Fill in gaps in data.
- Generate ranges of numbers and dates.
- Create tallies.
- Provide custom sorting.
- Manipulate strings.
- Expand rows of data.
- Generate permutations and combinations.
- Develop set-based solutions as alternatives to iterative solutions.

A numbers table can be created using recursion, and you will find that many of these puzzles can be solved using recursion for certain (if not all) aspects of the puzzle.

### Creating a Numbers Table Using Recursion

Here is the code to create a numbers table using a recursive Common Table Expression (CTE).

```sql
DROP TABLE IF EXISTS #Numbers;

DECLARE @vTotalNumbers INTEGER = 100;

;WITH cte_Number (Number)
AS
(
    SELECT  1 AS Number
    WHERE   @vTotalNumbers >= 1

    UNION ALL

    SELECT  Number + 1
    FROM    cte_Number
    WHERE   Number < @vTotalNumbers
)
SELECT  Number
INTO    #Numbers
FROM    cte_Number
OPTION (MAXRECURSION 0);
```

> A value of 0 for MAXRECURSION means that no limit is imposed on the recursion level. Care should be taken to ensure that the recursive CTE has an appropriate termination condition.

### Creating a Numbers Table Using GO

Here is another little trick to create a numbers table in SQL Server.

This example requires a client utility that recognizes the GO command, such as SQL Server Management Studio (SSMS) or sqlcmd, as GO is not a T-SQL statement.

```sql
SET NOCOUNT ON;

DROP TABLE IF EXISTS #Numbers;
GO

CREATE TABLE #Numbers
(
    Number     INT IDENTITY(1,1) PRIMARY KEY,
    InsertDate DATETIME NOT NULL
);
GO

INSERT INTO #Numbers (InsertDate)
VALUES (GETDATE());
GO 100
```

The GO command instructs the client utility to execute the preceding batch 100 times.

Although this technique is useful for generating small amounts of test data, it is an iterative approach and is generally not the most efficient method for generating large numbers tables.

For additional information, refer to the Microsoft documentation:

- [SQL Server Utilities Statements - GO](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/sql-server-utilities-statements-go)

### Creating a Numbers Table Using GENERATE_SERIES

❗ Introduced in SQL Server 2022 is the GENERATE_SERIES function.

The GENERATE_SERIES function produces a set-based sequence of numeric values. It provides an alternative to many of the cumbersome recursive CTEs and other on-the-fly sequence generation techniques that we have all used at one point or another.

The syntax is:

```sql
GENERATE_SERIES (start, stop [, step])
```

Here is a simple example:

```sql
SELECT  value
FROM    GENERATE_SERIES(1, 5);
```

| value |
|------:|
| 1 |
| 2 |
| 3 |
| 4 |
| 5 |

We can also specify the interval between values.

```sql
SELECT  value
FROM    GENERATE_SERIES(2, 10, 2);
```

| value |
|------:|
| 2 |
| 4 |
| 6 |
| 8 |
| 10 |

To create a temporary numbers table:

```sql
SELECT  value AS Number
INTO    #Numbers
FROM    GENERATE_SERIES(1, 100);
```

> [!NOTE]
> GENERATE_SERIES requires SQL Server 2022 or later and a database compatibility level of 160 or higher.

Although GENERATE_SERIES simplifies on-demand sequence generation, persistent numbers tables can still be useful, particularly when indexing, statistics, or repeated access to the same set of numbers is beneficial.

For additional information, refer to the Microsoft documentation:

- [GENERATE_SERIES (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/generate-series-transact-sql)

## Permutations and Combinations

A permutation is a way in which a set of elements can be ordered or arranged. A combination is a selection of elements where the order of those elements is irrelevant.

The fundamental difference between permutations and combinations is:

- **Permutations:** Order matters.
- **Combinations:** Order does not matter.

We often use the word combination loosely without considering whether order is important.

Consider the following examples.

### The Cheeseburger

> My cheeseburger has a combination of the toppings lettuce, tomato, and onion.

Here, we do not care about the order. It is the same cheeseburger if the toppings are described as "onion, lettuce, and tomato" or "tomato, lettuce, and onion."

The same selection of ingredients is described regardless of their order.

This is an example of a **combination**.

### The Combination Lock

> The combination to my locker is 23-56-12.

Here, the order is important. A different arrangement of the numbers will not open the lock.

Although commonly referred to as a combination lock, it is mathematically more accurate to describe the code as an ordered sequence.

If the numbers are distinct and cannot be repeated, the possible arrangements are permutations. If repetition is allowed, they are ordered selections with repetition.

### Calculating Permutations and Combinations

Let:

- $n$ represent the total number of available elements.
- $r$ represent the number of elements being selected.

#### Permutations Without Repetition

Order matters, and an element cannot be selected more than once.

$$
P(n,r) = \frac{n!}{(n-r)!}
$$

#### Combinations Without Repetition

Order does not matter, and an element cannot be selected more than once.

$$
C(n,r) = \frac{n!}{r!(n-r)!}
$$

#### Permutations With Repetition

Order matters, and an element can be selected more than once.

$$
P(n,r) = n^r
$$

#### Combinations With Repetition

Order does not matter, and an element can be selected more than once.

$$
C(n,r) = \frac{(n+r-1)!}{r!(n-1)!}
$$

The following table illustrates the differences when selecting 3 elements from a set of 10 elements.

| Selection Type | Order Matters | Repetition Allowed | Result |
|---|:---:|:---:|---:|
| Permutations without repetition | Yes | No | 720 |
| Combinations without repetition | No | No | 120 |
| Permutations with repetition | Yes | Yes | 1,000 |
| Combinations with repetition | No | Yes | 220 |

### Permutations Can Get Very Large!

When calculating all possible arrangements of a set of distinct elements, the number of permutations grows substantially with each additional element.

The number of permutations of $n$ distinct elements is calculated using the factorial of $n$.

$$
n! = n \times (n-1) \times (n-2) \times \cdots \times 1
$$

The following table illustrates how quickly the number of permutations increases.

| Number of Elements | Factorial | Permutations |
|---:|---:|---:|
| 1 | 1! | 1 |
| 2 | 2! | 2 |
| 3 | 3! | 6 |
| 4 | 4! | 24 |
| 5 | 5! | 120 |
| 6 | 6! | 720 |
| 7 | 7! | 5,040 |
| 8 | 8! | 40,320 |
| 9 | 9! | 362,880 |
| 10 | 10! | 3,628,800 |
| 11 | 11! | 39,916,800 |
| 12 | 12! | 479,001,600 |
| 13 | 13! | 6,227,020,800 |

This rapid growth is commonly referred to as **combinatorial explosion**.

> [!WARNING]
> Before generating permutations or combinations, consider the potential cardinality of the result set. A seemingly insignificant increase in the number of elements can result in a substantial increase in execution time, memory consumption, and storage requirements.

Whenever possible, consider eliminating invalid candidates during the generation process rather than generating every possible candidate and filtering the results afterward.

This technique is commonly referred to as **pruning the search space**.

### Representing Permutations and Combinations

When solving these puzzles, consider using a delimited string to represent a permutation or combination.

For example:

```text
1,3,5,2,4
```

Although storing multiple logical values in a single column is generally inconsistent with First Normal Form (1NF), it can be a practical technique for representing intermediate results when solving puzzles.

This approach can be particularly useful when constructing recursive solutions, where the current state of a permutation is carried forward to the next iteration.

When individual elements need to be evaluated, the delimited string can be split into rows.

The solution to Puzzle #9, **Find the Spaces**, provides an example of parsing a string using recursion.

Alternatively, you can use the STRING_SPLIT function.

```sql
SELECT  value,
        ordinal
FROM    STRING_SPLIT('1,3,5,2,4', ',', 1)
ORDER BY ordinal;
```

| value | ordinal |
|---:|---:|
| 1 | 1 |
| 3 | 2 |
| 5 | 3 |
| 2 | 4 |
| 4 | 5 |

> [!NOTE]
> The enable_ordinal argument was introduced in SQL Server 2022. Without an explicit ORDER BY clause, the order of the rows returned by STRING_SPLIT is not guaranteed.

For additional information, refer to the Microsoft documentation:

- [STRING_SPLIT (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/string-split-transact-sql)

## Sequences

A sequence is an ordered collection of elements that follows a defined pattern or rule.

Examples of sequences include:

- Consecutive integers.
- Even and odd numbers.
- Dates.
- Fibonacci numbers.
- Repeating patterns.
- Ascending and descending numeric values.

### Sequences and Sequential Dependencies

An ordered sequence does not necessarily imply a dependency between its elements.

However, a sequential dependency exists when the value or state of an element depends on one or more preceding elements or states.

For example:

- The next integer can be derived by adding one to the current integer.
- The next date can be derived by adding one day to the current date.
- The next Fibonacci number is calculated by adding the two preceding numbers.
- The next state of a game may depend on the current state and the outcome of a random event.

Recognizing sequential dependencies can help identify problems that lend themselves to recursive solutions.

However, not every sequence requires recursion or iterative processing. Many sequences can be generated more efficiently using set-based operations or mathematical expressions.

### The SQL Server SEQUENCE Object

Microsoft SQL Server provides the SEQUENCE object, which generates a sequence of numeric values.

The values can be generated:

- In ascending or descending order.
- At a defined interval.
- Within defined minimum and maximum values.
- With or without cycling when the sequence is exhausted.

A SEQUENCE object acts much like an IDENTITY column, but unlike an IDENTITY column, it is a schema-scoped database object that is independent of any particular table.

Here is an example of creating a cycling sequence.

```sql
CREATE SEQUENCE dbo.SequenceExample
    AS INT
    START WITH 1
    INCREMENT BY 1
    MINVALUE 1
    MAXVALUE 3
    CYCLE;
```

To retrieve the next value from the sequence:

```sql
SELECT NEXT VALUE FOR dbo.SequenceExample;
```

Repeated calls will produce the following sequence, assuming no other sessions consume values:

```text
1, 2, 3, 1, 2, 3, 1, 2, 3 ...
```

An ascending sequence configured with CYCLE restarts at its minimum value, while a descending sequence restarts at its maximum value.

### Benefits of the SEQUENCE Object

- Generated values can be used across multiple tables or columns.
- Values can be generated independently of an INSERT statement.
- The sequence can increment or decrement by a defined interval.
- Values can be recycled using the CYCLE option.
- Ranges of sequence values can be allocated in advance.

### Limitations of the SEQUENCE Object

- It is a persistent, schema-scoped database object.
- Creating the object requires appropriate database permissions.
- The numeric arguments in the CREATE SEQUENCE statement cannot be supplied directly using variables.
- Sequence values can contain gaps.
- Sequence values are generated outside the scope of the current transaction and can be consumed even if the transaction is rolled back.
- Sequence values are not guaranteed to be unique, particularly when using the CYCLE option.

Dynamic SQL can be used to create a SEQUENCE object with variable-driven configuration values.

However, when solving puzzles, it may be more practical to generate a sequence using a temporary table, a recursive CTE, GENERATE_SERIES, a WHILE loop, or a mathematical expression.

For additional information, refer to the Microsoft documentation:

- [CREATE SEQUENCE (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-sequence-transact-sql)
- [NEXT VALUE FOR (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/next-value-for-transact-sql)

### Creating a Repeating Sequence Using Modulo

Not every repeating sequence requires a SEQUENCE object.

Consider a real-world example where a website displays a different quote each day and cycles through the available quotes when they are exhausted.

| CalendarDate | SequenceID | Quote |
|---|---:|---|
| 01/01/2023 | 1 | SQL is the language that lets you manage and manipulate data in a relational database. |
| 01/02/2023 | 2 | SQL is the cornerstone of modern data management. |
| 01/03/2023 | 3 | SQL is the foundation of modern data analytics and reporting. |
| 01/04/2023 | 1 | SQL is the language that lets you manage and manipulate data in a relational database. |
| 01/05/2023 | 2 | SQL is the cornerstone of modern data management. |
| 01/06/2023 | 3 | SQL is the foundation of modern data analytics and reporting. |
| 01/07/2023 | 1 | SQL is the language that lets you manage and manipulate data in a relational database. |
| 01/08/2023 | 2 | SQL is the cornerstone of modern data management. |
| 01/09/2023 | 3 | SQL is the foundation of modern data analytics and reporting. |

One way to accomplish this is to create a sequence table and join it to a calendar table and a quotes table.

However, an alternative set-based solution is to use the modulo operator.

The following expression generates a repeating sequence between 1 and n, assuming RowNumber begins at 1 and n is greater than zero.

```sql
((RowNumber - 1) % n) + 1
```

Here is an example using GENERATE_SERIES.

```sql
DECLARE @vTotalQuotes INT = 3;

SELECT  value AS RowNumber,
        ((value - 1) % @vTotalQuotes) + 1
            AS SequenceNumber
FROM    GENERATE_SERIES(1, 9)
ORDER BY value;
```

| RowNumber | SequenceNumber |
|---:|---:|
| 1 | 1 |
| 2 | 2 |
| 3 | 3 |
| 4 | 1 |
| 5 | 2 |
| 6 | 3 |
| 7 | 1 |
| 8 | 2 |
| 9 | 3 |

Assuming the calendar table and quotes table contain consecutive row numbers beginning at 1, the SQL to generate the desired result would be:

```sql
DECLARE @vTotalQuotes INT;

SELECT  @vTotalQuotes = COUNT(*)
FROM    Quotes;

SELECT  c.CalendarDate,
        q.RowNumber AS SequenceID,
        q.Quote
FROM    CalendarTable c INNER JOIN
        Quotes q ON
            ((c.RowNumber - 1) %
                NULLIF(@vTotalQuotes, 0)) + 1
                = q.RowNumber
ORDER BY c.CalendarDate;
```

This technique eliminates the need to create and maintain a separate SEQUENCE object or sequence table.

> Just because a problem involves a sequence does not mean that its solution requires sequential processing.

## Random Numbers

Microsoft SQL Server provides several functions that can be used when generating random or pseudo-random values.

These include:

- RAND()
- NEWID()
- CRYPT_GEN_RANDOM()

Each function has different characteristics, benefits, and limitations.

### RAND

The RAND function generates a pseudo-random float value greater than or equal to 0 and less than 1.

$$
0 \leq x < 1
$$

```sql
SELECT RAND();
```

One benefit of the RAND function is that it accepts an optional seed argument.

```sql
SELECT RAND(12345);
```

Providing the same seed produces the same result, which can be particularly useful when creating reproducible tests and simulations.

If the seed argument is omitted, SQL Server determines the seed or continues the pseudo-random sequence established within the connection.

A limitation of RAND is that when it is used directly in a typical set-based SQL statement, the same value can be returned for every row.

```sql
SELECT  value AS Number,
        RAND() AS RandomNumber
FROM    GENERATE_SERIES(1, 10);
```

This behavior makes RAND less convenient when a different random value is required for each row.

### NEWID

The NEWID function creates a value of type UNIQUEIDENTIFIER.

Although the primary purpose of NEWID is to generate unique identifiers, it can also be used to randomize the order of rows in a result set.

```sql
SELECT  *
FROM    #Numbers
ORDER BY NEWID();
```

Unlike a typical invocation of RAND in a set-based query, NEWID can generate a different value for each row.

This characteristic makes NEWID useful when solving puzzles that require random ordering or generating random events.

However, sorting a large result set using ORDER BY NEWID() can be computationally expensive.

### Generating Random Integers

If you need a random integer, such as when simulating dice rolls, there are numerous techniques available in SQL Server.

One commonly used technique for generating integers between 1 and n is:

```sql
ABS(CHECKSUM(NEWID()) % n) + 1
```

For example, to simulate rolling a six-sided die:

```sql
SELECT ABS(CHECKSUM(NEWID()) % 6) + 1;
```

To generate 100 dice rolls:

```sql
SELECT  value AS RollNumber,
        ABS(CHECKSUM(NEWID()) % 6) + 1
            AS DiceRoll
FROM    GENERATE_SERIES(1, 100);
```

This technique is convenient and generally sufficient for recreational puzzles and basic simulations.

However, it does not guarantee a perfectly uniform distribution.

### Modulo Bias

Modulo bias occurs when a range of possible input values cannot be divided evenly among the desired output values.

For example, suppose a random number generator produces integers between 0 and 9 with equal probability.

Applying the modulo operator with a divisor of 3 produces the following results.

| Input Value | Input % 3 |
|---:|---:|
| 0 | 0 |
| 1 | 1 |
| 2 | 2 |
| 3 | 0 |
| 4 | 1 |
| 5 | 2 |
| 6 | 0 |
| 7 | 1 |
| 8 | 2 |
| 9 | 0 |

The resulting distribution is:

| Result | Count | Probability |
|---:|---:|---:|
| 0 | 4 | 40% |
| 1 | 3 | 30% |
| 2 | 3 | 30% |

Although the original input values were uniformly distributed, the resulting values are not.

This is an example of **modulo bias**.

The same principle applies when using CHECKSUM(NEWID()) with the modulo operator. Additionally, CHECKSUM itself is not documented as a uniformly distributed random number generator.

For many recreational puzzles, these limitations may be insignificant. However, they should be understood before using such techniques in applications where statistical accuracy is important.

One technique for eliminating modulo bias from uniformly distributed input values is **rejection sampling**, where input values outside an evenly divisible range are discarded and regenerated.

### CRYPT_GEN_RANDOM

SQL Server also provides the CRYPT_GEN_RANDOM function, which generates cryptographically secure random bytes.

```sql
SELECT CRYPT_GEN_RANDOM(4);
```

This function can be useful when a stronger source of random values is required.

However, converting cryptographically generated random bytes into integers within a specified range still requires care to avoid introducing bias.

For additional information, refer to the Microsoft documentation:

- [RAND (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/rand-transact-sql)
- [NEWID (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/newid-transact-sql)
- [CHECKSUM (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/checksum-transact-sql)
- [CRYPT_GEN_RANDOM (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/crypt-gen-random-transact-sql)

## Randomness, Uniformity, and Independence

When generating random numbers, it is important to understand the distinction between randomness, uniformity, and independence.

| Concept | Description |
|---|---|
| Randomness | The unpredictability of generated outcomes. |
| Uniformity | Each possible outcome has an equal probability of occurring. |
| Independence | The outcome of one event does not influence the probability of another event. |

These concepts are related but are not interchangeable.

For example, consider the following repeating sequence:

```text
1,2,3,4,5,6,1,2,3,4,5,6,1,2,3,4,5,6
```

Each number occurs exactly one-sixth of the time.

Although this sequence exhibits a perfectly uniform empirical distribution, it is clearly predictable and does not represent independent random events.

> A uniform distribution alone does not establish randomness or independence.

## Validating the Distribution of Random Numbers

❗ Before implementing a random number generator, consider whether the generated values exhibit the statistical properties required by your application.

### The Law of Large Numbers

The Law of Large Numbers states that, under appropriate conditions, the observed average or relative frequency of an outcome approaches its expected value or probability as the number of observations increases.

For example, when rolling a fair six-sided die, the probability of rolling any particular number is:

$$
P(X=x) = \frac{1}{6}
$$

Approximately 16.67% of the rolls should produce each possible outcome over a sufficiently large number of rolls.

However, this does not mean that each outcome must occur exactly one-sixth of the time.

Random variation is expected, even when the underlying random number generator is unbiased.

### Testing the Distribution Using SQL

Here is a script that generates one million random integers between 1 and 6 and calculates the observed and expected frequencies of each outcome.

```sql
SET NOCOUNT ON;

DROP TABLE IF EXISTS #RandomNumbers;

DECLARE @vSampleSize INT = 1000000;
DECLARE @vMaxNumber  INT = 6;

SELECT  ABS(CHECKSUM(NEWID()) % @vMaxNumber) + 1
            AS RandomNumber
INTO    #RandomNumbers
FROM    GENERATE_SERIES(1, @vSampleSize);

;WITH cte_Observed AS
(
    SELECT  RandomNumber,
            COUNT_BIG(*) AS ObservedCount
    FROM    #RandomNumbers
    GROUP BY RandomNumber
)
SELECT  g.value AS RandomNumber,
        COALESCE(o.ObservedCount, 0)
            AS ObservedCount,
        1.0 * @vSampleSize / @vMaxNumber
            AS ExpectedCount,
        100.0 * COALESCE(o.ObservedCount, 0)
            / @vSampleSize
            AS ObservedPercentage,
        100.0 / @vMaxNumber
            AS ExpectedPercentage
FROM    GENERATE_SERIES(1, @vMaxNumber) g
        LEFT JOIN cte_Observed o
            ON g.value = o.RandomNumber
ORDER BY g.value;
```

Notice that the generated random numbers are materialized in a temporary table before performing the statistical analysis.

This is important because a CTE does not guarantee materialization, and nondeterministic expressions can potentially be evaluated more than once.

Additionally, the LEFT JOIN ensures that all possible outcomes are included in the results, even if a particular outcome never occurs.

### The Chi-Square Goodness-of-Fit Test

If you want to evaluate the distribution using a statistical measure, the Chi-Square Goodness-of-Fit Test can be used to assess the difference between observed and expected frequencies.

The Chi-Square statistic is calculated as follows:

$$
\chi^2 = \sum_{i=1}^{k}
\frac{(O_i-E_i)^2}{E_i}
$$

Where:

- $O_i$ is the observed frequency of outcome i.
- $E_i$ is the expected frequency of outcome i.
- $k$ is the number of possible outcomes.

Using the random numbers generated in the previous example, we can calculate the Chi-Square statistic using SQL.

```sql
;WITH cte_Observed AS
(
    SELECT  RandomNumber,
            COUNT_BIG(*) AS ObservedCount
    FROM    #RandomNumbers
    GROUP BY RandomNumber
),
cte_Distribution AS
(
    SELECT  g.value AS RandomNumber,
            CAST(COALESCE(o.ObservedCount, 0)
                AS FLOAT) AS ObservedCount,
            1.0 * @vSampleSize / @vMaxNumber
                AS ExpectedCount
    FROM    GENERATE_SERIES(1, @vMaxNumber) g
            LEFT JOIN cte_Observed o
                ON g.value = o.RandomNumber
)
SELECT  SUM(
            POWER(ObservedCount - ExpectedCount, 2)
            / ExpectedCount
        ) AS ChiSquareStatistic,
        @vMaxNumber - 1 AS DegreesOfFreedom
FROM    cte_Distribution;
```

For a six-sided die, assuming independent observations and a specified uniform distribution, the degrees of freedom are:

$$
df = 6 - 1 = 5
$$

At a significance level of 0.05, the critical Chi-Square value for five degrees of freedom is approximately 11.070.

A calculated statistic greater than this critical value provides statistical evidence against the hypothesis that the outcomes follow the expected uniform distribution.

A statistic below this value means that we have insufficient evidence to reject the hypothesis.

> [!IMPORTANT]
> Passing a Chi-Square Goodness-of-Fit Test does not prove that a random number generator is unbiased, unpredictable, or produces independent outcomes. It only indicates that the observed frequencies are not statistically inconsistent with the expected distribution at the selected significance level.

Additional statistical tests may be required to evaluate independence, serial correlation, and other properties of the generated sequence.

### Creating Reusable Validation Scripts

Consider creating a reusable stored procedure that evaluates a collection of generated random numbers.

The stored procedure could report:

- Sample size.
- Observed frequencies.
- Expected frequencies.
- Observed probabilities.
- Expected probabilities.
- Minimum and maximum values.
- Mean and standard deviation.
- Chi-Square statistic.
- Degrees of freedom.
- Serial correlation.

This allows the same validation techniques to be applied to different random number generation methods.

Note that SQL Server restricts the direct use of certain nondeterministic functions, such as NEWID and RAND, within T-SQL user-defined functions. A stored procedure or a set-based query may therefore be more appropriate for encapsulating random number generation.

## Set-Based Simulation

When solving puzzles that involve random events, such as the **Dice Roll Game**, many developers will initially gravitate toward an iterative solution.

A traditional iterative solution might:

1. Generate a dice roll.
2. Evaluate the result.
3. Perform the necessary calculations, updates, or inserts.
4. Determine whether the termination condition has been satisfied.
5. Repeat the process.

However, an alternative approach is to generate a sufficiently large set of random events in advance and use set-based operations to evaluate those events.

SQL Server provides several features that are particularly useful for this approach:

- Numbers tables.
- GENERATE_SERIES.
- Common Table Expressions (CTEs).
- Window functions.
- Running totals.
- Conditional aggregation.
- Ranking functions.

Rather than generating and evaluating each event individually, we can generate a collection of candidate events and use window functions to identify the point at which a termination condition is satisfied.

### Example: Rolling Dice Until a Target Is Reached

Suppose we want to determine how many times a six-sided die must be rolled before the cumulative total reaches or exceeds 100.

Instead of repeatedly rolling the die using a WHILE loop, we can generate a collection of dice rolls and calculate a running total.

```sql
DROP TABLE IF EXISTS #DiceRolls;

DECLARE @vTotalRolls INT = 100;
DECLARE @vTarget     INT = 100;

SELECT  value AS RollNumber,
        ABS(CHECKSUM(NEWID()) % 6) + 1
            AS DiceRoll
INTO    #DiceRolls
FROM    GENERATE_SERIES(1, @vTotalRolls);

;WITH cte_RunningTotal AS
(
    SELECT  RollNumber,
            DiceRoll,
            SUM(DiceRoll) OVER
            (
                ORDER BY RollNumber
                ROWS BETWEEN UNBOUNDED PRECEDING
                    AND CURRENT ROW
            ) AS RunningTotal
    FROM    #DiceRolls
)
SELECT  TOP (1)
        RollNumber,
        DiceRoll,
        RunningTotal
FROM    cte_RunningTotal
WHERE   RunningTotal >= @vTarget
ORDER BY RollNumber;
```

In this particular example, generating 100 dice rolls guarantees that the target of 100 will be reached because the minimum value of each dice roll is 1.

However, in more complex simulations, the number of events required to satisfy the termination condition may not be known in advance.

In those scenarios, validation must be performed to ensure that the initial collection contains enough events. If it does not, additional events may need to be generated.

### Recognizing Sequential Dependencies

Not every simulation can be expressed efficiently using set-based operations.

Some simulations contain sequential dependencies where the outcome of the current event determines the rules, probabilities, or available actions of the next event.

These types of problems may be better suited to recursive or iterative solutions.

The challenge is to recognize which aspects of a problem require sequential processing and which aspects can be evaluated independently using set-based operations.

Although set-based solutions can often provide more concise and performant alternatives to iterative solutions, performance should always be evaluated rather than assumed.

> Just because a problem is described as an iterative process does not mean its solution must be iterative.

## Final Thoughts

When solving these puzzles, consider the underlying mathematical and logical relationships before writing your SQL solution.

Ask yourself:

- Does the order of the elements matter?
- Can elements be repeated?
- How large can the result set become?
- Can invalid candidates be eliminated early?
- Does the problem contain sequential dependencies?
- Can a mathematical expression replace iterative processing?
- Can random events be generated in advance?
- Can window functions replace a loop?
- Is recursion necessary, or is there a more efficient set-based alternative?

Recognizing these patterns is often more important than knowing the specific SQL syntax required to implement the solution.

The objective of these puzzles is not simply to arrive at the correct answer, but to explore different ways of thinking about problems and develop creative, efficient, and maintainable SQL solutions.

Happy puzzling! 🧩
