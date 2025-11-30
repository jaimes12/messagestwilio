# Guía para Pasar a Producción con Twilio WhatsApp

## 📋 Requisitos Previos

1. **Cuenta de Twilio activa** (puede ser trial, pero mejor cuenta verificada)
2. **Webhook público** (usando ngrok o servidor en la nube)
3. **Política de privacidad** (URL pública)
4. **Términos de servicio** (URL pública)

## 🚀 Pasos para Solicitar Acceso a Producción

### Paso 1: Solicitar Acceso en Twilio Console

1. Ve a: **Messaging** → **Try it out** → **Send a WhatsApp message**
2. Busca el botón **"Request WhatsApp Access"** o **"Get Started with WhatsApp Business API"**
3. Completa el formulario con:
   - **Business Name**: Nombre de tu negocio
   - **Use Case**: Describe para qué usarás WhatsApp (ej: "Atención al cliente automatizada")
   - **Message Volume**: Volumen estimado de mensajes por mes
   - **Privacy Policy URL**: URL pública de tu política de privacidad
   - **Terms of Service URL**: URL pública de tus términos de servicio
   - **Business Description**: Descripción detallada de tu negocio

### Paso 2: Esperar Aprobación

- **Tiempo de aprobación**: 1-7 días (puede variar)
- Twilio revisará tu solicitud
- Te notificarán por email cuando esté aprobada

### Paso 3: Configurar Número de Producción

Una vez aprobado:

1. Ve a **Messaging** → **Settings** → **WhatsApp Senders**
2. Twilio te asignará un número o podrás usar uno verificado
3. Copia el número asignado (formato: `whatsapp:+1234567890`)

### Paso 4: Configurar Webhook de Producción

1. En la misma sección, configura el webhook:
   - **When a message comes in**: `https://tu-dominio.com/webhook`
   - **Method**: POST
2. Guarda los cambios

### Paso 5: Actualizar Variables de Entorno

Crea o actualiza tu archivo `.env`:

```env
TWILIO_ACCOUNT_SID=tu_account_sid
TWILIO_AUTH_TOKEN=tu_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+TU_NUMERO_PRODUCCION
```

**Importante**: Reemplaza `TU_NUMERO_PRODUCCION` con el número que Twilio te asignó.

### Paso 6: Reiniciar el Servidor

```bash
npm start
```

## ✅ Verificación

Una vez configurado:
- ✅ Cualquier número puede enviar mensajes sin registro previo
- ✅ No hay límite de números participantes
- ✅ Funciona 24/7 sin restricciones del Sandbox

## 💰 Costos

- **Acceso a WhatsApp Business API**: Puede ser gratis (depende del caso de uso)
- **Mensajes enviados**: ~$0.005 - $0.01 por mensaje (varía por país)
- **Mensajes recibidos**: ~$0.005 por mensaje

Consulta los precios actuales en: https://www.twilio.com/whatsapp/pricing

## 🔄 Cambiar entre Sandbox y Producción

Solo necesitas cambiar la variable `TWILIO_WHATSAPP_FROM` en tu `.env`:

**Sandbox:**
```env
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

**Producción:**
```env
TWILIO_WHATSAPP_FROM=whatsapp:+TU_NUMERO_PRODUCCION
```

## 📝 Notas Importantes

- El código **NO necesita cambios**, solo la configuración
- Asegúrate de que tu webhook sea HTTPS (no HTTP)
- Mantén tu servidor siempre corriendo o usa un servicio en la nube
- Considera usar un servicio como Heroku, Railway, o AWS para producción

## 🆘 Problemas Comunes

**"No puedo encontrar la opción de solicitar acceso"**
- Asegúrate de estar en la sección correcta: Messaging → Try it out
- Algunas cuentas nuevas pueden tener restricciones

**"Mi solicitud fue rechazada"**
- Revisa que tu caso de uso sea legítimo
- Asegúrate de tener políticas de privacidad y términos de servicio
- Contacta al soporte de Twilio para más detalles

**"No recibo mensajes en producción"**
- Verifica que el webhook esté configurado correctamente
- Asegúrate de que tu servidor esté accesible públicamente
- Revisa los logs de Twilio en la consola


