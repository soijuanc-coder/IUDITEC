// core_engine.js - NÚCLEO IUDITEC 4.0 (PERSISTENCIA EN SERVIDOR PHP / COOLIFY)
var CORE_KEY = 'IUDITEC_DATA';
var API_BASE = window.IUDITEC_API_BASE || '';

var iuditecDB = null;
try {
    iuditecDB = JSON.parse(localStorage.getItem(CORE_KEY));
} catch (e) {
    iuditecDB = null;
}

if (!iuditecDB || typeof iuditecDB !== 'object') {
    iuditecDB = {
        cursos: [],
        alumnos: [],
        contenidos: []
    };
}

if (!Array.isArray(iuditecDB.cursos)) iuditecDB.cursos = [];
if (!Array.isArray(iuditecDB.alumnos)) iuditecDB.alumnos = [];
if (!Array.isArray(iuditecDB.contenidos)) iuditecDB.contenidos = [];

function notifyCoreUpdated() {
    try {
        window.dispatchEvent(new CustomEvent('iuditec:db-updated', { detail: iuditecDB }));
    } catch (e) {}
}

function saveLocalCache() {
    try {
        localStorage.setItem(CORE_KEY, JSON.stringify(iuditecDB));
    } catch (e) {
        console.warn('Caché local llena, operando directo desde servidor.');
    }
}

async function syncFromServer() {
    try {
        const res = await fetch(`${API_BASE}/api/db`, { cache: 'no-store' });
        if (!res.ok) return iuditecDB;
        const remote = await res.json();
        if (remote && typeof remote === 'object') {
            iuditecDB = {
                cursos: Array.isArray(remote.cursos) ? remote.cursos : [],
                alumnos: Array.isArray(remote.alumnos) ? remote.alumnos : [],
                contenidos: Array.isArray(remote.contenidos) ? remote.contenidos : []
            };
            saveLocalCache();
            notifyCoreUpdated();
        }
    } catch (err) {
        console.warn('Modo offline/local activo:', err.message);
    }
    return iuditecDB;
}

async function saveToCore() {
    saveLocalCache();
    notifyCoreUpdated();
    try {
        const res = await fetch(`${API_BASE}/api/db`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(iuditecDB)
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.db) {
                iuditecDB = data.db;
                saveLocalCache();
            }
        }
    } catch (err) {
        console.error('Error sincronizando con el servidor Coolify:', err);
    }
}

async function coreUploadFile(file) {
    if (!file) return null;
    try {
        const res = await fetch(`${API_BASE}/api/upload`, {
            method: 'POST',
            headers: {
                'Content-Type': file.type || 'application/octet-stream',
                'X-File-Name': encodeURIComponent(file.name)
            },
            body: file
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.ok && data.url) {
                return data.url;
            }
        }
    } catch (err) {
        console.warn('Fallo subida al servidor, usando fallback local:', err);
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function coreAddCurso(data) {
    iuditecDB.cursos.push(data);
    await saveToCore();
}

async function coreAddAlumno(data) {
    iuditecDB.alumnos.unshift(data);
    await saveToCore();
    return true;
}

async function coreUpdateAvance(id, valor) {
    if (iuditecDB.alumnos && iuditecDB.alumnos.length > 0) {
        let a = iuditecDB.alumnos.find(x => x.id === id);
        if (a) {
            a.avance = valor;
            await saveToCore();
            return true;
        }
    }
    return false;
}

async function coreResetSystem() {
    if (confirm("⚠️ ¿BORRAR TODA LA BASE DE DATOS EN EL SERVIDOR?")) {
        localStorage.removeItem(CORE_KEY);
        try {
            await fetch(`${API_BASE}/api/db`, { method: 'DELETE' });
        } catch (e) {}
        location.reload();
    }
}

async function coreAddMaterial(cursoNombre, data) {
    const nuevoMaterial = {
        id: Date.now(),
        cursoNombre: cursoNombre,
        type: data.type || data.tipo || 'pdf',
        title: data.title || data.titulo || 'Recurso',
        url: data.url || data.link || '#',
        desc: data.desc || data.descripcion || ''
    };
    iuditecDB.contenidos.push(nuevoMaterial);
    await saveToCore();
    return nuevoMaterial;
}

function coreGetMateriales(cursoNombre) {
    return iuditecDB.contenidos.filter(m => m.cursoNombre === cursoNombre);
}

// Sincronizar automáticamente al abrir cualquier módulo del ecosistema
window.coreReadyPromise = syncFromServer();
