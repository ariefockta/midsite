-- Cleanup duplicate categories (lowercase vs capitalized) per tenant.
-- Keeps the earliest-created category row and reassigns products to it.
-- Run this in your PostgreSQL console after reviewing the output of the SELECT.

-- Step 1: Preview duplicates (dry run)
SELECT
  c1.id AS keep_id,
  c1.name AS keep_name,
  c2.id AS remove_id,
  c2.name AS remove_name,
  c1.tenant_id
FROM category c1
JOIN category c2
  ON c1.tenant_id = c2.tenant_id
  AND lower(c1.name) = lower(c2.name)
  AND c1.created_at < c2.created_at
  AND c1.id <> c2.id
ORDER BY c1.tenant_id, lower(c1.name);

-- Step 2: Reassign products from duplicate categories to the canonical one
UPDATE product p
SET category_id = canon.id
FROM (
  SELECT DISTINCT ON (c.tenant_id, lower(c.name))
    c.id, c.tenant_id, lower(c.name) AS lname
  FROM category c
  ORDER BY c.tenant_id, lower(c.name), c.created_at ASC
) canon
JOIN category dup
  ON dup.tenant_id = canon.tenant_id
  AND lower(dup.name) = canon.lname
  AND dup.id <> canon.id
WHERE p.category_id = dup.id;

-- Step 3: Delete duplicate category rows (keeping earliest per lower(name))
DELETE FROM category
WHERE id IN (
  SELECT c2.id
  FROM category c1
  JOIN category c2
    ON c1.tenant_id = c2.tenant_id
    AND lower(c1.name) = lower(c2.name)
    AND c1.created_at < c2.created_at
    AND c1.id <> c2.id
);
