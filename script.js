/**
 * IUDITEC - Core Interactivity System
 * Versión: 1.3.0
 */

const ACADEMIC_DATA = {
    user: "Estudiante_Dev",
    course: "Automatización e IA Aplicada",
    progress: 0,
    isLive: true,
    resources: [
        { id: 1, title: "Docs: Arquitectura y Automatización", type: "pdf" },
        { id: 2, title: "Repo: Core-IUDITEC", type: "github" }
    ]
};

const chatDisplay = document.getElementById('chat');
const inputField = document.getElementById('inputField');
const videoContainer = document.querySelector('.video-container');

const IUDI_BOT_TERMINAL = {
    processCommand(input) {
        const cmd = input.toLowerCase().trim();
        this.log(`Procesando solicitud: ${cmd}...`, "system");

        setTimeout(() => {
            switch (cmd) {
                case '/clase':
                    this.triggerLiveStream();
                    break;
                case '/recursos':
                    this.showResources();
                    break;
                case '/status':
                    this.log(`Usuario: ${ACADEMIC_DATA.user} | Progreso: ${ACADEMIC_DATA.progress}%`, "info");
                    break;
                case '/clear':
                    if (chatDisplay) chatDisplay.innerHTML = "> Terminal limpia.";
                    break;
                default:
                    this.log(`Error: Comando "${cmd}" no reconocido. Usa /clase, /recursos o /status.`, "error");
            }
        }, 400);
    },

    log(message, type = "default") {
        if (!chatDisplay) return;
        const colors = {
            default: "#f1f5f9",
            system: "#38bdf8",
            info: "#22c55e",
            error: "#ef4444"
        };
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        chatDisplay.innerHTML += `<div style="color: ${colors[type]}; margin-top: 5px;">
            <span style="opacity: 0.5">[${timestamp}]</span> &gt; ${message}
        </div>`;
        chatDisplay.scrollTop = chatDisplay.scrollHeight;
    },

    triggerLiveStream() {
        this.log("Sincronizando con el servidor de video...", "system");
        if (videoContainer) {
            videoContainer.style.border = "2px solid #22c55e";
        }
        this.log("¡Streaming listo!", "info");
    },

    showResources() {
        this.log("Listando recursos disponibles:", "info");
        ACADEMIC_DATA.resources.forEach(res => {
            this.log(`- [${res.type.toUpperCase()}] ${res.title}`);
        });
    }
};

if (inputField) {
    inputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && inputField.value.trim() !== "") {
            const userText = inputField.value.trim();
            IUDI_BOT_TERMINAL.log(userText, "default");
            IUDI_BOT_TERMINAL.processCommand(userText);
            inputField.value = '';
        }
    });
}
