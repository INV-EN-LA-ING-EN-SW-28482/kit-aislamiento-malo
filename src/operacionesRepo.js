// src/operacionesRepo.js
const { pool } = require("./db/pool");

function quoteIdent(ident) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(ident)) {
        throw new Error(`Identificador SQL inválido: ${ident}`);
    }
    return `"${ident}"`;
}

function qualifyTable(table) {
    const parts = table.split(".");
    if (parts.length === 1) {
        return quoteIdent(parts[0]);
    }
    if (parts.length === 2) {
        return `${quoteIdent(parts[0])}.${quoteIdent(parts[1])}`;
    }
    throw new Error(`Nombre de tabla inválido: ${table}`);
}

async function detectarTabla() {
    if (process.env.KIT_TABLE) {
        return qualifyTable(process.env.KIT_TABLE);
    }

    const sql = `
        SELECT table_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
        GROUP BY table_name
        HAVING
            SUM(CASE WHEN column_name = 'etiqueta' THEN 1 ELSE 0 END) > 0
            AND SUM(CASE WHEN column_name = 'tipo' THEN 1 ELSE 0 END) > 0
            AND SUM(CASE WHEN column_name = 'a' THEN 1 ELSE 0 END) > 0
            AND SUM(CASE WHEN column_name = 'b' THEN 1 ELSE 0 END) > 0
            AND SUM(CASE WHEN column_name = 'resultado' THEN 1 ELSE 0 END) > 0
            AND SUM(CASE WHEN column_name = 'creado_en' THEN 1 ELSE 0 END) > 0
        ORDER BY table_name
        LIMIT 1;
    `;

    const res = await pool.query(sql);
    if (res.rowCount === 0) {
        throw new Error(
            "No se encontró una tabla compatible en schema public. " +
            "Cree una tabla con columnas: etiqueta, tipo, a, b, resultado, creado_en " +
            "o defina KIT_TABLE=<su_tabla>."
        );
    }

    return qualifyTable(res.rows[0].table_name);
}

function validarTipo(tipo) {
    const permitidos = new Set(["suma", "resta", "mul", "div"]);
    if (!permitidos.has(tipo)) {
        throw new Error(`Tipo inválido: ${tipo}. Permitidos: suma, resta, mul, div`);
    }
}

function validarOperandos(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
        throw new Error("Operandos inválidos: a y b deben ser números finitos.");
    }
}

function calcular(tipo, a, b) {
    switch (tipo) {
        case "suma":
            return a + b;
        case "resta":
            return a - b;
        case "mul":
            return a * b;
        case "div":
            if (b === 0) {
                throw new Error("División por cero no permitida.");
            }
            return a / b;
        default:
            throw new Error("Tipo no soportado.");
    }
}

async function insertarOperacion({ etiqueta, tipo, a, b }) {
    if (!etiqueta || typeof etiqueta !== "string") {
        throw new Error("Etiqueta inválida.");
    }
    validarTipo(tipo);
    validarOperandos(a, b);

    const resultado = calcular(tipo, a, b);
    const tabla = await detectarTabla();

    const sql = `
        INSERT INTO ${tabla} (etiqueta, tipo, a, b, resultado)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
    `;

    const res = await pool.query(sql, [etiqueta, tipo, a, b, resultado]);
    return res.rows[0];
}

async function obtenerPorId(id) {
    const tabla = await detectarTabla();
    const sql = `SELECT * FROM ${tabla} WHERE id = $1;`;
    const res = await pool.query(sql, [id]);
    return res.rowCount ? res.rows[0] : null;
}

async function contarPorEtiqueta(etiqueta) {
    const tabla = await detectarTabla();
    const sql = `SELECT COUNT(*)::int AS c FROM ${tabla} WHERE etiqueta = $1;`;
    const res = await pool.query(sql, [etiqueta]);
    return res.rows[0].c;
}

async function listarPorEtiqueta(etiqueta, limite) {
    const tabla = await detectarTabla();
    const sql = `
        SELECT *
        FROM ${tabla}
        WHERE etiqueta = $1
        ORDER BY id DESC
        LIMIT $2;
    `;
    const res = await pool.query(sql, [etiqueta, limite]);
    return res.rows;
}

async function insertarConcurrencia({ etiquetaBase, n }) {
    const promesas = [];
    for (let i = 1; i <= n; i++) {
        promesas.push(
            insertarOperacion({
                etiqueta: etiquetaBase,
                tipo: "suma",
                a: i,
                b: i + 1
            })
        );
    }
    return Promise.all(promesas);
}

module.exports = {
    insertarOperacion,
    obtenerPorId,
    contarPorEtiqueta,
    listarPorEtiqueta,
    insertarConcurrencia
};