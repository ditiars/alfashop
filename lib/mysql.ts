import mysql from "mysql2/promise";

const host = process.env.DB_HOST || process.env.TIDB_HOST || "localhost";
const port = parseInt(
  process.env.DB_PORT || process.env.TIDB_PORT || "3306",
  10,
);
const user = process.env.DB_USER || process.env.TIDB_USER || "root";
const password = process.env.DB_PASS ?? process.env.TIDB_PASSWORD ?? "";
const database =
  process.env.DB_NAME || process.env.TIDB_DATABASE || "alfashop";

// Aktifkan TLS/SSL otomatis untuk TiDB Cloud (*.tidbcloud.com / port 4000) atau saat DB_SSL=true
const shouldUseSsl =
  process.env.DB_SSL === "true" ||
  (process.env.DB_SSL !== "false" &&
    (host.includes("tidbcloud.com") || port === 4000));

// Konfigurasi koneksi database MySQL / TiDB Cloud
const config: mysql.PoolOptions = {
  host,
  port: Number.isFinite(port) ? port : 3306,
  user,
  password,
  database,
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || "10", 10) || 10,
  queueLimit: 0,
  connectTimeout: 20000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  ...(shouldUseSsl
    ? {
        ssl: {
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
        },
      }
    : {}),
};

declare global {
  var _mysqlPool: mysql.Pool | undefined;
}

if (!global._mysqlPool) {
  global._mysqlPool = mysql.createPool(config);
}

export const pool = global._mysqlPool;

export async function query(sql: string, values?: any[]) {
  try {
    const [results] = await pool.execute(sql, values);
    return results;
  } catch (error: any) {
    if (error && !error.message) {
      if (
        error.errors &&
        Array.isArray(error.errors) &&
        error.errors.length > 0
      ) {
        error.message = error.errors.map((e: any) => e.message).join(" | ");
      } else {
        error.message = "Database error occurred";
      }
    }
    throw error;
  }
}
