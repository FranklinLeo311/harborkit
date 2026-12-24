/** Texts for the HarborQuery page (site/query.ts). scripts/check-queries.mjs converts every sample to every database. */
/** The npm version in site/public/harborquery. To update: `npm pack harborquery@<version>`, copy its dist/harborquery.js there under the new name, change this. */
export const QUERY_VERSION = '0.1.1';
export type Db = 'mssql' | 'mysql' | 'postgres' | 'snowflake' | 'mongodb';
export const DATABASES: { value: Db; label: string }[] = [{ value: 'mssql', label: 'SQL Server' }, { value: 'mysql', label: 'MySQL' }, { value: 'postgres', label: 'PostgreSQL' }, { value: 'snowflake', label: 'Snowflake' }, { value: 'mongodb', label: 'MongoDB' }];

/** The made-up shop that the samples use. */
export const SHOP = `CREATE TABLE customers (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  city VARCHAR(50),
  country VARCHAR(2) NOT NULL,
  manager_id INT
);
CREATE TABLE orders (
  id INT PRIMARY KEY,
  customer_id INT,
  status VARCHAR(10) NOT NULL,
  total DECIMAL(12,2),
  order_date DATE
);
CREATE TABLE items (
  id INT PRIMARY KEY,
  order_id INT NOT NULL,
  product VARCHAR(40) NOT NULL,
  qty INT NOT NULL,
  price DECIMAL(12,2) NOT NULL
);`;

export interface Sample { id: string; group: string; title: string; text: string; from: Db; to: Db; code: string }
export const SAMPLES: Sample[] = [
  { id: 'joins', group: 'Reading data', title: 'Three joins with totals', text: 'Joins, a filter, grouping, a sum of a calculation, HAVING and the top 5.', from: 'mssql', to: 'mongodb', code: `SELECT TOP 5 c.name,
       COUNT(DISTINCT o.id) AS orders,
       SUM(i.qty * i.price) AS spent
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN items i ON i.order_id = o.id
WHERE o.status = 'paid' AND c.country IN ('IN', 'UK')
GROUP BY c.name
HAVING SUM(i.qty * i.price) > 100
ORDER BY spent DESC;` },
  { id: 'left-join', group: 'Reading data', title: 'Customers without orders', text: 'A left join that keeps only the rows without a match.', from: 'mysql', to: 'postgres', code: `SELECT c.id, c.name, IFNULL(c.city, 'unknown') AS city
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL
ORDER BY c.name
LIMIT 10;` },
  { id: 'arithmetic', group: 'Reading data', title: 'Arithmetic and CASE', text: 'Tax, rounding and a label worked out from the total.', from: 'postgres', to: 'mssql', code: `SELECT id,
       ROUND(total * 1.18, 2) AS with_tax,
       CASE WHEN total >= 1000 THEN 'large'
            WHEN total >= 100 THEN 'medium'
            ELSE 'small' END AS size
FROM orders
WHERE total IS NOT NULL
ORDER BY with_tax DESC
LIMIT 20;` },
  { id: 'dates', group: 'Reading data', title: 'Sales per month', text: 'Date functions, which every database writes in its own way.', from: 'mssql', to: 'snowflake', code: `SELECT YEAR(order_date) AS y, MONTH(order_date) AS m,
       SUM(total) AS sales, AVG(total) AS average
FROM orders
WHERE order_date >= DATEADD(month, -6, '2026-12-01')
GROUP BY YEAR(order_date), MONTH(order_date)
ORDER BY y, m;` },
  { id: 'cte', group: 'Advanced', title: 'WITH and a subquery', text: 'Customers who spent more than the average customer.', from: 'postgres', to: 'mongodb', code: `WITH spent AS (
  SELECT customer_id, SUM(total) AS total
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT c.name, s.total
FROM spent s
JOIN customers c ON c.id = s.customer_id
WHERE s.total > (SELECT AVG(total) FROM spent)
ORDER BY s.total DESC;` },
  { id: 'window', group: 'Advanced', title: 'Running total and rank', text: 'Window functions with PARTITION BY.', from: 'postgres', to: 'mongodb', code: `SELECT id, customer_id, total,
       SUM(total) OVER (PARTITION BY customer_id ORDER BY id) AS running_total,
       RANK() OVER (ORDER BY total DESC) AS place
FROM orders;` },
  { id: 'qualify', group: 'Advanced', title: 'Latest order per customer', text: 'Snowflake’s QUALIFY, for databases that do not have it.', from: 'snowflake', to: 'mysql', code: `SELECT id, customer_id, total, order_date
FROM orders
QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, id DESC) = 1;` },
  { id: 'apply', group: 'Advanced', title: 'CROSS APPLY', text: 'The two largest orders of every customer.', from: 'mssql', to: 'postgres', code: `SELECT c.name, x.id, x.total
FROM customers c
CROSS APPLY (
  SELECT TOP 2 o.id, o.total
  FROM orders o
  WHERE o.customer_id = c.id
  ORDER BY o.total DESC, o.id
) x;` },
  { id: 'aggregate', group: 'From MongoDB', title: 'Aggregation pipeline', text: 'Match, lookup, unwind and group become joins and GROUP BY.', from: 'mongodb', to: 'mysql', code: `db.orders.aggregate([
  { $match: { status: "paid", total: { $gte: 50 } } },
  { $lookup: { from: "customers", localField: "customer_id", foreignField: "id", as: "c" } },
  { $unwind: "$c" },
  { $group: { _id: "$c.country", orders: { $sum: 1 }, sales: { $sum: "$total" } } },
  { $sort: { sales: -1 } },
  { $limit: 5 }
])` },
  { id: 'find', group: 'From MongoDB', title: 'find with a sort', text: 'Conditions, chosen fields, sorting and paging.', from: 'mongodb', to: 'mssql', code: `db.orders.find(
  { status: { $in: ["paid", "open"] }, total: { $gt: 100 } },
  { _id: 0, id: 1, status: 1, total: 1 }
).sort({ total: -1, id: 1 }).skip(10).limit(10)` },
  { id: 'update', group: 'Changing data', title: 'Update rows', text: 'A calculation in SET with a condition.', from: 'mssql', to: 'mongodb', code: `UPDATE orders
SET total = total * 0.9, status = 'sale'
WHERE status = 'open' AND total > 500;` },
  { id: 'upsert', group: 'Changing data', title: 'Insert or update', text: 'An upsert: MERGE, ON CONFLICT, ON DUPLICATE KEY or updateOne.', from: 'postgres', to: 'mysql', code: `INSERT INTO customers (id, name, country)
VALUES (8, 'Hana Mori', 'JP')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, country = EXCLUDED.country;` },
  { id: 'table', group: 'Tables and indexes', title: 'Create a table', text: 'Column types, a generated key and defaults.', from: 'mssql', to: 'postgres', code: `CREATE TABLE payments (
  id INT IDENTITY(1,1) PRIMARY KEY,
  order_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  note NVARCHAR(200),
  paid_at DATETIME2 DEFAULT SYSDATETIME()
);` },
  { id: 'index', group: 'Tables and indexes', title: 'Create an index', text: 'An index over two columns, one of them descending.', from: 'mysql', to: 'mongodb', code: `CREATE INDEX ix_orders_customer_date ON orders (customer_id, order_date DESC);` },
];
