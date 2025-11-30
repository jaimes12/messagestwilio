require('dotenv').config();

const accountSid = process.env.TWILIO_ACCOUNT_SID || 'tu_account_sid_aqui';
const authToken = process.env.TWILIO_AUTH_TOKEN || 'tu_auth_token_aqui';
const openAIService = require('./openai-service');
const { SALES_CONTEXT } = require('./sales-context');
const db = require('./database');

const client = require('twilio')(accountSid, authToken);

async function sendTextMessage(sender, message, contactId = null, conversationId = null) {
    return new Promise(async (resolve, reject) => {
        try {
            // Asegurarse de que el número no tenga '+' al inicio para evitar doble +
            const cleanNumber = sender.replace(/^\+/, '');
            const toNumber = 'whatsapp:+' + cleanNumber;
            console.log(`Enviando mensaje a: ${toNumber}`);
            console.log(`Mensaje: ${message}`);
            
            // Usar número de producción si está configurado, sino usar Sandbox
            const fromNumber = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
            
            const twilioMessage = await client.messages.create({
                from: fromNumber,
                body: message,
                to: toNumber
            });
            
            console.log(`✓ Mensaje enviado exitosamente. SID: ${twilioMessage.sid}`);
            
            // Guardar mensaje en la base de datos si tenemos contactId
            if (contactId) {
                try {
                    await db.saveMessage(contactId, {
                        messageSid: twilioMessage.sid,
                        direction: 'outbound',
                        messageBody: message,
                        aiResponse: null,
                        status: twilioMessage.status,
                        twilioStatus: twilioMessage.status,
                        conversationId: conversationId
                    });
                } catch (dbError) {
                    console.error('Error al guardar mensaje en DB:', dbError);
                    // No fallar si hay error en DB, solo loguear
                }
            }
            
            resolve(twilioMessage);
        } catch (err) {
            console.error(`✗ Error al enviar mensaje:`, err);
            
            // Guardar mensaje con error en la base de datos si tenemos contactId
            if (contactId) {
                try {
                    await db.saveMessage(contactId, {
                        direction: 'outbound',
                        messageBody: message,
                        status: 'failed',
                        errorMessage: err.message,
                        conversationId: conversationId
                    });
                } catch (dbError) {
                    console.error('Error al guardar mensaje con error en DB:', dbError);
                }
            }
            
            reject(err);
        }
    });
}

function showMenu() {
    return `🤖 *Menú Principal*

¿Qué deseas hacer?

1️⃣ - Precios
2️⃣ - Ejemplos
3️⃣ - ¿Cómo chatear con IA?

Escribe el número de la opción o simplemente escribe tu mensaje para chatear con la IA.`;
}

function getChatWithIAInfo() {
    return `💬 *¿Cómo chatear con IA?*

¡Es muy fácil! Simplemente escribe tu mensaje y te responderé automáticamente.

Puedes:
• Hacerme preguntas
• Pedirme ayuda
• Conversar sobre cualquier tema
• Solicitar información

Ejemplos:
• "¿Qué es el clima hoy?"
• "Explícame qué es JavaScript"
• "Ayúdame con mi tarea de matemáticas"

¡Escribe lo que quieras y empezamos a chatear! 😊`;
}

async function handleIncomingMessage(fromNumber, messageBody, messageSid = null) {
    const message = messageBody.trim().toLowerCase();
    let contact = null;
    let conversation = null;
    
    try {
        // Obtener o crear contacto en la base de datos
        const phoneNumberFormatted = `whatsapp:+${fromNumber}`;
        contact = await db.getOrCreateContact(fromNumber, phoneNumberFormatted);
        
        // Obtener o crear conversación
        conversation = await db.getOrCreateConversation(contact.id);
        
        // Guardar mensaje entrante en la base de datos
        try {
            await db.saveMessage(contact.id, {
                messageSid: messageSid,
                direction: 'inbound',
                messageBody: messageBody,
                conversationId: conversation.id
            });
        } catch (dbError) {
            console.error('Error al guardar mensaje entrante en DB:', dbError);
            // Continuar aunque falle el guardado en DB
        }
        
        // Mostrar menú si el usuario escribe "menu" o "menú"
        if (message === "menu" || message === "menú" || message === "0") {
            console.log("Mostrando menú");
            await sendTextMessage(fromNumber, showMenu(), contact.id, conversation.id);
            return;
        }
        
        // Opción 1: Precios
        if (message === "1") {
            console.log("Enviando información de precios");
            await sendTextMessage(fromNumber, "precio test", contact.id, conversation.id);
            return;
        }
        
        // Opción 2: Ejemplos
        if (message === "2") {
            console.log("Enviando ejemplos");
            await sendTextMessage(fromNumber, "ejemplo test", contact.id, conversation.id);
            return;
        }
        
        // Opción 3: ¿Cómo chatear con IA?
        if (message === "3") {
            console.log("Enviando información sobre cómo chatear con IA");
            await sendTextMessage(fromNumber, getChatWithIAInfo(), contact.id, conversation.id);
            return;
        }
        
        // Si no es una opción del menú, procesar con OpenAI usando el contexto de ventas
        console.log(`Procesando mensaje de ${fromNumber}: ${messageBody}`);
        
        // Obtener los últimos 4 mensajes para contexto
        let messageHistory = [];
        try {
            const recentMessages = await db.getContactMessages(contact.id, 4);
            // Formatear el historial (excluyendo el mensaje actual que acabamos de guardar)
            messageHistory = recentMessages
                .filter(msg => msg.message_body !== messageBody) // Excluir el mensaje actual
                .slice(0, 4) // Tomar máximo 4
                .map(msg => ({
                    role: msg.direction === 'inbound' ? 'user' : 'assistant',
                    content: msg.direction === 'inbound' ? msg.message_body : (msg.ai_response || msg.message_body)
                }));
            console.log(`Contexto: ${messageHistory.length} mensajes anteriores`);
        } catch (historyError) {
            console.error('Error al obtener historial de mensajes:', historyError);
            // Continuar sin historial si hay error
        }
        
        // Obtener respuesta de OpenAI con el contexto de ventas y el historial
        const aiResponse = await openAIService.getAIResponse(messageBody, SALES_CONTEXT, messageHistory);
        
        console.log(`Respuesta de IA generada: ${aiResponse}`);
        
        // Guardar respuesta de IA en la base de datos
        try {
            await db.saveMessage(contact.id, {
                direction: 'outbound',
                messageBody: aiResponse,
                aiResponse: aiResponse,
                conversationId: conversation.id
            });
        } catch (dbError) {
            console.error('Error al guardar respuesta de IA en DB:', dbError);
        }
        
        // Enviar la respuesta al usuario
        await sendTextMessage(fromNumber, aiResponse, contact.id, conversation.id);
        console.log("✓ Respuesta enviada exitosamente");
    } catch (err) {
        console.error("✗ Error al procesar mensaje:", err.message);
        
        // Guardar error en la base de datos si tenemos contacto
        if (contact) {
            try {
                await db.saveMessage(contact.id, {
                    direction: 'inbound',
                    messageBody: messageBody,
                    status: 'error',
                    errorMessage: err.message,
                    conversationId: conversation ? conversation.id : null
                });
            } catch (dbError) {
                console.error('Error al guardar error en DB:', dbError);
            }
        }
        
        // Enviar mensaje de error al usuario
        await sendTextMessage(fromNumber, "Lo siento, hubo un error al procesar tu mensaje. Por favor intenta de nuevo.", contact ? contact.id : null, conversation ? conversation.id : null)
            .catch((sendErr) => {
                console.error("✗ Error al enviar mensaje de error:", sendErr.message);
            });
    }
}

module.exports = { sendTextMessage, handleIncomingMessage };

