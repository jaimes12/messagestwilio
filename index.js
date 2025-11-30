require('dotenv').config();
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

if (!accountSid || !authToken) {
    console.error('Error: TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN deben estar configurados en el archivo .env');
    process.exit(1);
}

const client = require('twilio')(accountSid, authToken);

// Configuración del mensaje
const messageConfig = {
    from: process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886',
    contentSid: process.env.TWILIO_CONTENT_SID || 'HXb5b62575e6e4ff6129ad7c8efe1f983e',
    contentVariables: process.env.TWILIO_CONTENT_VARIABLES || '{"1":"12/1","2":"3pm"}',
    to: process.env.TWILIO_WHATSAPP_TO || 'whatsapp:+5214494924132'
};

console.log('Enviando mensaje de WhatsApp...');
console.log('Configuración:', {
    from: messageConfig.from,
    to: messageConfig.to,
    contentSid: messageConfig.contentSid
});

client.messages
    .create(messageConfig)
    .then(message => {
        console.log('✓ Mensaje enviado exitosamente!');
        console.log('Message SID:', message.sid);
        console.log('Estado:', message.status);
    })
    .catch(error => {
        console.error('✗ Error al enviar el mensaje:', error.message);
        if (error.code) {
            console.error('Código de error:', error.code);
        }
    })
    .done();

