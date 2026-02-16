// src/db/pool.js
const { Pool } = require("pg");

const pool = new Pool({
    host: process.env.PGHOST || "localhost",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "kit_db",
    user: process.env.PGUSER || "kit_user",
    password: process.env.PGPASSWORD || "kit_pass",
    max: Number(process.env.PGPOOL_MAX || 10),
    idleTimeoutMillis: Number(process.env.PGPOOL_IDLE_MS || 30000),
    connectionTimeoutMillis: Number(process.env.PGPOOL_CONN_MS || 10000)
});

module.exports = { pool };
