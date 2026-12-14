ALTER TABLE preparation_questions
  ADD COLUMN IF NOT EXISTS topic_position integer DEFAULT 37,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 99999;

CREATE INDEX IF NOT EXISTS idx_preparation_sort ON preparation_questions(sort_order);

-- Populate for DSA 450 problems (topics stored as JSONB array like ["Array"])
UPDATE preparation_questions SET
  topic_position = CASE (topics->>0)
    WHEN 'Array' THEN 6
    WHEN 'Matrix' THEN 8
    WHEN 'String' THEN 7
    WHEN 'Searching & Sorting' THEN 13
    WHEN 'LinkedList' THEN 10
    WHEN 'Binary Trees' THEN 18
    WHEN 'Binary Search Trees' THEN 19
    WHEN 'Greedy' THEN 26
    WHEN 'Stacks & Queues' THEN 11
    WHEN 'Heap' THEN 20
    WHEN 'Graph' THEN 22
    WHEN 'Dynamic Programming' THEN 28
    WHEN 'BackTracking' THEN 25
    WHEN 'Trie' THEN 21
    WHEN 'Bit Manipulation' THEN 17
    ELSE 37
  END,
  sort_order = (CASE (topics->>0)
    WHEN 'Array' THEN 6
    WHEN 'Matrix' THEN 8
    WHEN 'String' THEN 7
    WHEN 'Searching & Sorting' THEN 13
    WHEN 'LinkedList' THEN 10
    WHEN 'Binary Trees' THEN 18
    WHEN 'Binary Search Trees' THEN 19
    WHEN 'Greedy' THEN 26
    WHEN 'Stacks & Queues' THEN 11
    WHEN 'Heap' THEN 20
    WHEN 'Graph' THEN 22
    WHEN 'Dynamic Programming' THEN 28
    WHEN 'BackTracking' THEN 25
    WHEN 'Trie' THEN 21
    WHEN 'Bit Manipulation' THEN 17
    ELSE 37
  END * 1000) + CASE difficulty
    WHEN 'Easy' THEN 0
    WHEN 'Medium' THEN 500
    WHEN 'Hard' THEN 800
    ELSE 500
  END
WHERE category = 'dsa450';