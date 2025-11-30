# Proyecto Twilio WhatsApp

Proyecto Node.js para enviar mensajes de WhatsApp usando la API de Twilio.

## Requisitos Previos

- Node.js (versión 14 o superior)
- Cuenta de Twilio con WhatsApp habilitado
- Credenciales de Twilio (Account SID y Auth Token)

## Instalación

1. Clona o descarga este proyecto

2. Instala las dependencias:
```bash
npm install
```

3. Configura las variables de entorno (opcional):
   - Crea un archivo `.env` y agrega tus credenciales de Twilio:
   ```
   TWILIO_ACCOUNT_SID=tu_account_sid
   TWILIO_AUTH_TOKEN=tu_auth_token
   ```
   
   **Nota:** Si no creas el archivo `.env`, el código usará las credenciales por defecto del archivo `twilio.js`.

## Uso

Ejecuta el proyecto con:
```bash
npm start
```

O directamente con Node:
```bash
node app.js
```

## Configuración

El proyecto está estructurado de la siguiente manera:

- **`twilio.js`**: Módulo que contiene la función `sendTextMessage(sender, message)` que envía mensajes de texto simples
- **`app.js`**: Archivo principal que importa y usa la función `sendTextMessage`

### Ejemplo de uso de la función:

```javascript
const { sendTextMessage } = require('./twilio');

sendTextMessage('5214494924132', 'Hola, este es un mensaje de prueba!')
    .then(() => {
        console.log('Mensaje enviado exitosamente!');
    })
    .catch((error) => {
        console.error('Error:', error.message);
    });
```

## Notas Importantes

- Si estás usando el sandbox de Twilio, el número de destino debe estar registrado enviando un mensaje al número de Twilio primero
- El número `sender` debe pasarse sin el prefijo `whatsapp:+`, solo el número con código de país
- La función `sendTextMessage` retorna una Promise, por lo que puedes usar `.then()` y `.catch()` o `async/await`

## Estructura del Proyecto

```
twilio/
├── twilio.js         # Módulo con la función sendTextMessage
├── app.js            # Archivo principal de ejemplo
├── index.js          # Archivo alternativo (versión anterior)
├── package.json      # Dependencias del proyecto
├── env.example.txt   # Ejemplo de variables de entorno
├── .gitignore        # Archivos a ignorar en Git
└── README.md         # Este archivo
```

