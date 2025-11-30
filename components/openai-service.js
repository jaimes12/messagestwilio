require('dotenv').config();

const apiKey = process.env.OPENAI_API_KEY || "tu_openai_api_key_aqui";
const apiUrl = "https://api.openai.com/v1/chat/completions";

async function getAIResponse(userPrompt, context = null, messageHistory = []) {
    try {
        const messages = [];
        
        // Agregar mensaje del sistema
        messages.push({ role: "system", content: "Eres un asistente útil y amigable." });
        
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
            model: "gpt-3.5-turbo",
            messages: messages
        };

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Error en la respuesta de OpenAI:', response.status, errorText);
            return "Lo siento, hubo un error al procesar tu mensaje. Por favor intenta de nuevo.";
        }

        const responseData = await response.json();
        
        if (responseData.choices && responseData.choices.length > 0) {
            return responseData.choices[0].message.content;
        } else {
            return "Lo siento, no pude generar una respuesta. Por favor intenta de nuevo.";
        }
    } catch (error) {
        console.error('Error al llamar a la API de OpenAI:', error);
        return "Lo siento, hubo un error al procesar tu mensaje. Por favor intenta de nuevo.";
    }
}

module.exports = { getAIResponse };

