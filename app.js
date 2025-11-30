const express = require("express");
const app = express();
const twilio = require("./components/twilio");
const db = require("./components/database");

// Probar conexión a la base de datos al iniciar
db.testConnection();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.post("/webhook", function (req, res) {
    console.log("=== Webhook recibido ===");
    console.log("Body completo:", JSON.stringify(req.body, null, 2));
    
    let fromNumber = req.body.From || req.body.WaId || '';
    if (fromNumber) {
        fromNumber = fromNumber.replace('whatsapp:', '').replace(/^\+/, '').trim();
    }
    
    // Extraer el mensaje - Twilio puede enviar 'Body' o 'MessageBody'
    const messageBody = (req.body.Body || req.body.MessageBody || '').trim();
    
    console.log("Número remitente:", fromNumber);
    console.log("Mensaje recibido:", messageBody);
    
    if (!fromNumber) {
        console.error("Error: No se pudo obtener el número del remitente");
        return res.status(200).type('text/xml').send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
    }
    
    // Delegar toda la lógica a twilio.js
    const messageSid = req.body.MessageSid || null;
    twilio.handleIncomingMessage(fromNumber, messageBody, messageSid);
    
    // Responder con TwiML vacío para evitar que Twilio envíe "OK"
    res.status(200).type('text/xml').send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
});
app.get("/test", function (req, res) {
    console.log("test recibido");
    res.sendStatus(200);
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log("servidor montado en el puerto", PORT);
    console.log(`http://localhost:${PORT}/webhook`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Error: El puerto ${PORT} ya está en uso.`);
        console.log('\n💡 Soluciones:');
        console.log('1. Cierra la otra aplicación que está usando el puerto 3000');
        console.log('2. O cambia el puerto ejecutando: $env:PORT=3001; node app.js');
        console.log('3. O mata el proceso con: Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process');
        process.exit(1);
    } else {
        throw err;
    }
});

