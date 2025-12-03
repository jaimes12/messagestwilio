require('dotenv').config();

// Configuración para OpenRouter
const apiKey = process.env.OPENROUTER_API_KEY || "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";
const apiUrl = "https://openrouter.ai/api/v1/chat/completions";

async function getAIResponse(userPrompt, context = null, messageHistory = []) {
    try {
        const messages = [];
        
        // Agregar mensaje del sistema
        messages.push({ 
            role: "system", 
            content: "Eres un asistente de ventas amigable. IMPORTANTE: Tus respuestas deben ser BREVES y CONCISAS, máximo 2-3 oraciones cortas. No uses listas largas ni párrafos extensos. Responde de forma directa y al punto. Límite máximo: 300 caracteres." 
        });
        
        // Agregar contexto si existe
        if (context && context.trim() !== "") {
            messages.push({ role: "user", content: `Contexto: ${context}` });
        }
        
        // Agregar historial de mensajes anteriores (últimos 4)
        if (messageHistory && messageHistory.length > 0) {
            console.log(`Agregando ${messageHistory.length} mensajes de historial al contexto`);
            messageHistory.forEach(msg => {
                messages.push({ role: msg.role, content: msg.content });
            });
        }
        
        // Agregar el prompt del usuario actual
        messages.push({ role: "user", content: userPrompt });

        const requestBody = {
            model: "openai/gpt-3.5-turbo", // Modelo en formato OpenRouter
            messages: messages,
            max_tokens: 200 // Limitar respuesta para no exceder 1600 chars de WhatsApp
        };

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': 'https://localhost:3000', // Requerido por OpenRouter
                'X-Title': 'WhatsApp Bot' // Opcional pero recomendado
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Error en la respuesta de OpenRouter:', response.status, errorText);
            return "Lo siento, hubo un error al procesar tu mensaje. Por favor intenta de nuevo.";
        }

        const responseData = await response.json();
        
        if (responseData.choices && responseData.choices.length > 0) {
            return responseData.choices[0].message.content;
        } else {
            return "Lo siento, no pude generar una respuesta. Por favor intenta de nuevo.";
        }
    } catch (error) {
        console.error('Error al llamar a la API de OpenRouter:', error);
        return "Lo siento, hubo un error al procesar tu mensaje. Por favor intenta de nuevo.";
    }
}

module.exports = { getAIResponse };
