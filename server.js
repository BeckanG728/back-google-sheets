// ============================================================
//  PROYECTO 2: Proxy Node.js + Express
//  Resuelve el problema CORS entre el frontend y Apps Script.
//
//  Instalación:  npm install
//  Configuración: cp .env.example .env  →  edita APPS_SCRIPT_URL
//  Ejecución:    npm start   (o npm run dev con nodemon)
//
//  El proxy escucha en http://localhost:3001
//  El frontend apunta a  http://localhost:3001/api/...
// ============================================================

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();
const PORT = process.env.PORT || 3001;
const GAS_URL = process.env.APPS_SCRIPT_URL;

// ── Validación al arrancar ───────────────────────────────────
if (!GAS_URL || GAS_URL.includes("TU_ID_AQUI")) {
    console.error("\n❌  Falta configurar APPS_SCRIPT_URL en el archivo .env\n");
    process.exit(1);
}

// ── Middlewares ──────────────────────────────────────────────
app.use(express.json());

// CORS: acepta peticiones solo del origen del frontend
app.use(cors({
    origin: process.env.ALLOWED_ORIGIN || "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
}));

// ── Health check ─────────────────────────────────────────────
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── GET /api/registros → devuelve todos los registros ────────
app.get("/api/registros", async (req, res) => {
    try {
        const response = await fetch(`${GAS_URL}?action=getAll`, {
            method: "GET",
            redirect: "follow",
        });

        const data = await response.json();
        res.json(data);

    } catch (err) {
        console.error("[GET] Error al contactar Apps Script:", err.message);
        res.status(502).json({
            success: false,
            error: "No se pudo conectar con Google Apps Script",
            detalle: err.message,
        });
    }
});

// ── POST /api/registros → guarda un nuevo registro ───────────
app.post("/api/registros", async (req, res) => {
    const { nombre, email, telefono, ciudad, mensaje } = req.body;

    // Validación básica
    if (!nombre || !email) {
        return res.status(400).json({
            success: false,
            error: "Los campos nombre y email son obligatorios",
        });
    }

    try {
        const response = await fetch(GAS_URL, {
            method: "POST",
            redirect: "follow",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ nombre, email, telefono, ciudad, mensaje }),
        });

        const data = await response.json();
        res.json(data);

    } catch (err) {
        console.error("[POST] Error al contactar Apps Script:", err.message);
        res.status(502).json({
            success: false,
            error: "No se pudo conectar con Google Apps Script",
            detalle: err.message,
        });
    }
});

// ── Arranque ─────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n✅  Proxy corriendo en http://localhost:${PORT}`);
    console.log(`📡  Apuntando a: ${GAS_URL}\n`);
    console.log(`   GET  http://localhost:${PORT}/api/registros`);
    console.log(`   POST http://localhost:${PORT}/api/registros\n`);
});