import mysql from "mysql2/promise";

// Konfigurasi koneksi database MySQL lokal
const config: mysql.PoolOptions = {
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "alfashop",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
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
