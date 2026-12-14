// Java Placement OS — Concept Sandbox drills (spec feature #9).
// Practice-first "predict the output" exercises. Static content; no execution engine —
// the learner predicts first, then reveals and explains why.

export interface SandboxDrill {
  id: string;
  topicId: string; // roadmap topic link
  title: string;
  code: string;
  output: string;
  why: string;
}

const d = (
  id: string,
  topicId: string,
  title: string,
  code: string,
  output: string,
  why: string
): SandboxDrill => ({ id, topicId, title, code, output, why });

export const SANDBOX_DRILLS: SandboxDrill[] = [
  d(
    'drill-integer-cache',
    'variables-types',
    'Integer caching trap',
    `Integer a = 127;
Integer b = 127;
Integer c = 128;
Integer d2 = 128;

System.out.println(a == b);
System.out.println(c == d2);`,
    `true
false`,
    'Autoboxing uses Integer.valueOf(), which caches -128..127. Both a and b point to the same cached object, so == is true. 128 is outside the cache, so two distinct objects are created and == compares references → false. Always use .equals() for wrappers.'
  ),
  d(
    'drill-string-pool',
    'strings',
    'String pool vs new String',
    `String s1 = "hello";
String s2 = "hello";
String s3 = new String("hello");

System.out.println(s1 == s2);
System.out.println(s1 == s3);
System.out.println(s1.equals(s3));`,
    `true
false
true`,
    'Literals are interned in the String pool — s1 and s2 share one object. new String("hello") forces a fresh heap object, so == fails on references. equals() compares character content, so it is true.'
  ),
  d(
    'drill-string-immutability',
    'strings',
    'Immutability + reference reassignment',
    `String s = "abc";
s.concat("def");
System.out.println(s);

s = s.concat("def");
System.out.println(s);`,
    `abc
abcdef`,
    'Strings are immutable — concat() returns a NEW string and does not mutate s. The first call ignores the returned value. The second call reassigns s to the new object.'
  ),
  d(
    'drill-list-remove',
    'list',
    'remove(int) vs remove(Object)',
    `List<Integer> list = new ArrayList<>();
list.add(10);
list.add(20);
list.add(30);

list.remove(1);
System.out.println(list);`,
    `[10, 30]`,
    'With List<Integer>, remove(1) matches the overload remove(int index), NOT remove(Object). It removes the element at index 1 (the value 20). To remove the value 1 you would need list.remove(Integer.valueOf(1)).'
  ),
  d(
    'drill-hashmap-order',
    'map',
    'HashMap ordering',
    `Map<String, Integer> map = new HashMap<>();
map.put("B", 2);
map.put("A", 1);
map.put("C", 3);

for (var e : map.entrySet()) {
    System.out.print(e.getKey());
}`,
    `ABC  (or any permutation — unordered!)`,
    'HashMap makes NO ordering guarantee. Iteration order depends on hash buckets and capacity, not insertion or sorted order. Need insertion order? LinkedHashMap. Sorted? TreeMap.'
  ),
  d(
    'drill-hashmap-overwrite',
    'map',
    'Duplicate keys overwrite',
    `Map<String, Integer> map = new HashMap<>();
map.put("A", 10);
map.put("B", 20);
map.put("A", 30);

System.out.println(map.size());
System.out.println(map.get("A"));`,
    `2
30`,
    'put() with an existing key REPLACES the value and keeps one entry per key. Size stays 2, and get("A") returns the latest value 30.'
  ),
  d(
    'drill-treeset-duplicate',
    'set',
    'TreeSet dedup + sorting',
    `Set<Integer> set = new TreeSet<>();
set.add(30);
set.add(10);
set.add(20);
set.add(10);

System.out.println(set.size());
System.out.println(set);`,
    `3
[10, 20, 30]`,
    'TreeSet stores unique elements in sorted order (natural ordering via compareTo). The duplicate 10 is ignored, so size is 3 and iteration prints ascending.'
  ),
  d(
    'drill-override-vs-overload',
    'polymorphism',
    'Dynamic dispatch',
    `class Animal { void speak() { System.out.println("generic"); } }
class Dog extends Animal { void speak() { System.out.println("woof"); } }

Animal a = new Dog();
a.speak();`,
    `woof`,
    'Overridden methods bind at RUNTIME based on the actual object type (Dog), not the reference type (Animal). This is dynamic dispatch — the core of runtime polymorphism.'
  ),
  d(
    'drill-finally-return',
    'exceptions',
    'finally beats return',
    `static int test() {
    try {
        return 1;
    } finally {
        System.out.println("finally");
    }
}

public static void main(String[] args) {
    System.out.println(test());
}`,
    `finally
1`,
    'The finally block executes even when the try block returns. Only System.exit() or a JVM crash skips it. If finally itself returned a value, it would override the try\'s return.'
  ),
  d(
    'drill-int-division',
    'operators-io',
    'Integer division truncation',
    `System.out.println(7 / 2);
System.out.println(7 % 2);
System.out.println(7.0 / 2);
System.out.println((double) (7 / 2));`,
    `3
1
3.5
3.0`,
    'int / int truncates toward zero (3). % gives the remainder (1). If either operand is a double (7.0), floating-point division runs (3.5). Casting AFTER division is too late — (double)(7/2) casts the already-truncated 3.'
  ),
  d(
    'drill-static-shared',
    'classes-objects',
    'static is shared state',
    `class Counter {
    static int count = 0;
    int instanceCount = 0;
}
Counter c1 = new Counter();
Counter c2 = new Counter();
c1.count++;
c1.instanceCount++;
c2.count++;
c2.instanceCount++;

System.out.println(c2.count + " " + c2.instanceCount);`,
    `2 1`,
    'static fields belong to the CLASS — all instances see the same variable, so both increments are visible via c2 (value 2). Instance fields are per-object, so c2.instanceCount only reflects its own increment (1).'
  ),
  d(
    'drill-stream-lazy',
    'streams',
    'Streams are lazy',
    `List<String> names = List.of("Ann", "Bob", "Cy");
Stream<String> s = names.stream()
    .filter(n -> { System.out.println("filter " + n); return true; });

System.out.println("pipeline built");
long count = s.count();
System.out.println("count=" + count);`,
    `pipeline built
filter Ann
filter Bob
filter Cy
count=3`,
    'Intermediate operations (filter) do nothing until a TERMINAL operation runs. count() triggers execution, pulling each element through the pipeline at that moment.'
  ),
];

export function getSandboxDrill(id: string): SandboxDrill | undefined {
  return SANDBOX_DRILLS.find((x) => x.id === id);
}
