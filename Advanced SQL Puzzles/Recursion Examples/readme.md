### Hierarchical Relationships and Sequential Dependencies

Recursion is not limited to hierarchical data. It can also be used to process data that exhibits **sequential dependencies**.

While a traditional hierarchy defines relationships between parent and child nodes, a sequential dependency defines a relationship between successive elements or states in a sequence.

#### Explicit Hierarchies

An explicit hierarchy exists when parent-child relationships are directly defined within the data.

Common examples include:

- **Organizational charts:** Employees report to managers, forming a hierarchical structure within an organization.
- **File systems:** Directories contain files and other directories.
- **Bills of materials:** Products are composed of assemblies, subassemblies, and individual components.
- **Family trees:** Individuals are connected through ancestral relationships.

Recursive Common Table Expressions (CTEs) allow us to traverse these relationships without knowing the depth of the hierarchy in advance.

#### Sequential Dependencies

Numbers, dates, words, and sentences are not necessarily hierarchical structures in the traditional sense. However, their inherent ordering can be exploited to construct recursive solutions.

Examples include:

- **Numbers:** The next integer in a sequence can be derived by adding one to the current integer.
- **Dates:** The next date in a sequence can be derived by adding one day to the current date.
- **Words:** Characters occupy specific positions within a word. Rearranging the letters in "angel" can produce "glean," an entirely different word.
- **Sentences:** The order of words contributes to the meaning and grammatical structure of a sentence.
- **Fibonacci sequences:** Each subsequent number is calculated from the sum of the two preceding numbers.
- **Running calculations:** The current result can be calculated using the result of a previous iteration.

In each of these examples, recursion can be used to navigate, generate, or manipulate a sequence by deriving the next step from the current state.

Although an ordered sequence does not necessarily imply a dependency, a recursive solution can establish one by using the results of the previous iteration to calculate the next.

#### The Underlying Principle

Regardless of whether we are traversing a hierarchy or processing a sequential dependency, a recursive solution generally consists of three fundamental components:

1. **Base Case (Anchor Member):** Establishes the initial state or starting point of the recursion.
2. **Recursive Relationship (Recursive Member):** Defines how the results of the previous iteration are used to produce the next iteration.
3. **Termination Condition:** Determines when the recursion ends. In a recursive CTE, recursion naturally terminates when the recursive member returns no additional rows.

> Recursion does not require a traditional hierarchy; it requires a base case, a recursive relationship, and a termination condition.

Recognizing these patterns allows us to apply recursion to a wide variety of SQL challenges beyond traditional hierarchical data processing.