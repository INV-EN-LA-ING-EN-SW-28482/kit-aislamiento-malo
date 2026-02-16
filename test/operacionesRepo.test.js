// test/operaciones.int.test.js
const { pool } = require("../src/db/pool");
const {
    insertarOperacion,
    obtenerPorId,
    contarPorEtiqueta,
    listarPorEtiqueta,
    insertarConcurrencia
} = require("../src/operacionesRepo");

jest.setTimeout(20000);

describe("Integración con PostgreSQL (6 pruebas)", () => {
    beforeAll(async () => {
        const r = await pool.query("SELECT 1 AS ok;");
        expect(r.rows[0].ok).toBe(1);
    });

    afterAll(async () => {
        await pool.end();
    });

    test("T1: inserción básica persiste en BD", async () => {
        const etiqueta = "T1";
        const c0 = await contarPorEtiqueta(etiqueta);
        expect(c0).toBe(0);

        const fila = await insertarOperacion({
            etiqueta,
            tipo: "suma",
            a: 2,
            b: 3
        });

        expect(fila.etiqueta).toBe(etiqueta);
        expect(fila.tipo).toBe("suma");
        expect(Number(fila.a)).toBe(2);
        expect(Number(fila.b)).toBe(3);
        expect(Number(fila.resultado)).toBe(5);

        const c1 = await contarPorEtiqueta(etiqueta);
        expect(c1).toBe(1);
    });

    test("T2: obtener por id devuelve los mismos valores", async () => {
        const etiqueta = "T2";
        const c0 = await contarPorEtiqueta(etiqueta);
        expect(c0).toBe(0);

        const fila = await insertarOperacion({
            etiqueta,
            tipo: "mul",
            a: 4,
            b: 5
        });

        const encontrada = await obtenerPorId(fila.id);
        expect(encontrada).not.toBeNull();
        expect(encontrada.id).toBe(fila.id);
        expect(encontrada.etiqueta).toBe(etiqueta);
        expect(encontrada.tipo).toBe("mul");
        expect(Number(encontrada.resultado)).toBe(20);
    });

    test("T3: tipo inválido provoca error y no inserta", async () => {
        const etiqueta = "T3";
        const c0 = await contarPorEtiqueta(etiqueta);
        expect(c0).toBe(0);

        await expect(
            insertarOperacion({
                etiqueta,
                tipo: "potencia",
                a: 2,
                b: 8
            })
        ).rejects.toThrow(/Tipo inválido/);

        const c1 = await contarPorEtiqueta(etiqueta);
        expect(c1).toBe(0);
    });

    test("T4: listar últimas N respeta orden (id DESC) y límite", async () => {
        const etiqueta = "T4";
        const c0 = await contarPorEtiqueta(etiqueta);
        expect(c0).toBe(0);

        await insertarOperacion({ etiqueta, tipo: "suma", a: 1, b: 1 }); // resultado 2
        await insertarOperacion({ etiqueta, tipo: "suma", a: 2, b: 2 }); // resultado 4
        await insertarOperacion({ etiqueta, tipo: "suma", a: 3, b: 3 }); // resultado 6

        const ultimas2 = await listarPorEtiqueta(etiqueta, 2);
        expect(ultimas2.length).toBe(2);
        expect(ultimas2[0].id).toBeGreaterThan(ultimas2[1].id);
    });

    test("T5: la suite asume estado inicial vacío (detecta acumulación entre repeticiones)", async () => {
        const etiqueta = "T5";
        const c0 = await contarPorEtiqueta(etiqueta);

        // Este assert es el que distingue aislamiento:
        // - Aislamiento BUENO: antes de cada repetición se resetea, entonces c0 = 0
        // - Aislamiento MALO: sin reset, en repeticiones posteriores c0 > 0 y esto falla
        expect(c0).toBe(0);

        await insertarOperacion({ etiqueta, tipo: "resta", a: 10, b: 3 }); // 7
        const c1 = await contarPorEtiqueta(etiqueta);
        expect(c1).toBe(1);
    });

    test("T6: inserciones concurrentes crean exactamente N filas", async () => {
        const etiqueta = "T6";
        const c0 = await contarPorEtiqueta(etiqueta);
        expect(c0).toBe(0);

        const n = 10;
        const filas = await insertarConcurrencia({ etiquetaBase: etiqueta, n });
        expect(filas.length).toBe(n);

        const c1 = await contarPorEtiqueta(etiqueta);
        expect(c1).toBe(n);
    });
});