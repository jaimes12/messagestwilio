require('dotenv').config();
const mysql = require('mysql2/promise');

// Configuración de conexión MySQL
const dbConfig = {
    host: 'MYSQL1001.site4now.net',
    database: 'db_ab699f_message',
    user: 'ab699f_message',
    password: 'Angel122',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
};

// Pool de conexiones
const pool = mysql.createPool(dbConfig);

console.log('✓ Conectando a MySQL:', dbConfig.host);

// Función para obtener o crear un contacto
async function getOrCreateContact(phoneNumber, phoneNumberFormatted) {
    const connection = await pool.getConnection();
    try {
        // Buscar contacto existente
        const [rows] = await connection.execute(
            'SELECT * FROM contacts WHERE phone_number = ?',
            [phoneNumber]
        );

        if (rows.length > 0) {
            // Actualizar último contacto y contador
            await connection.execute(
                'UPDATE contacts SET last_contact_at = NOW(), message_count = message_count + 1, updated_at = NOW() WHERE id = ?',
                [rows[0].id]
            );
            console.log(`✓ Contacto encontrado: ${phoneNumber} (ID: ${rows[0].id})`);
            return rows[0];
        } else {
            // Crear nuevo contacto
            const [result] = await connection.execute(
                'INSERT INTO contacts (phone_number, phone_number_formatted, first_contact_at, last_contact_at, message_count) VALUES (?, ?, NOW(), NOW(), 1)',
                [phoneNumber, phoneNumberFormatted]
            );
            // Obtener el contacto creado
            const [newContact] = await connection.execute(
                'SELECT * FROM contacts WHERE id = ?',
                [result.insertId]
            );
            console.log(`✓ Nuevo contacto creado: ${phoneNumber} (ID: ${result.insertId})`);
            return newContact[0];
        }
    } catch (error) {
        console.error('✗ Error en getOrCreateContact:', error.message);
        throw error;
    } finally {
        connection.release();
    }
}

// Función para guardar un mensaje
async function saveMessage(contactId, messageData) {
    const connection = await pool.getConnection();
    try {
        const {
            messageSid = null,
            direction,
            messageBody,
            aiResponse = null,
            messageType = 'text',
            status = 'sent',
            twilioStatus = null,
            errorMessage = null,
            conversationId = null
        } = messageData;

        const [result] = await connection.execute(
            `INSERT INTO messages 
            (contact_id, conversation_id, message_sid, direction, message_body, ai_response, 
             message_type, status, twilio_status, error_message, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [contactId, conversationId, messageSid, direction, messageBody, aiResponse, 
             messageType, status, twilioStatus, errorMessage]
        );

        console.log(`✓ Mensaje guardado en DB (ID: ${result.insertId}, direction: ${direction})`);
        return result.insertId;
    } catch (error) {
        console.error('✗ Error en saveMessage:', error.message);
        throw error;
    } finally {
        connection.release();
    }
}

// Función para obtener o crear una conversación
async function getOrCreateConversation(contactId) {
    const connection = await pool.getConnection();
    try {
        // Buscar conversación activa
        const [rows] = await connection.execute(
            'SELECT * FROM conversations WHERE contact_id = ? AND status = "active" ORDER BY last_message_at DESC LIMIT 1',
            [contactId]
        );

        if (rows.length > 0) {
            // Actualizar última conversación
            await connection.execute(
                'UPDATE conversations SET last_message_at = NOW(), message_count = message_count + 1, updated_at = NOW() WHERE id = ?',
                [rows[0].id]
            );
            return rows[0];
        } else {
            // Crear nueva conversación
            const [result] = await connection.execute(
                'INSERT INTO conversations (contact_id, started_at, last_message_at, message_count, status) VALUES (?, NOW(), NOW(), 1, "active")',
                [contactId]
            );
            // Obtener la conversación creada
            const [newConversation] = await connection.execute(
                'SELECT * FROM conversations WHERE id = ?',
                [result.insertId]
            );
            console.log(`✓ Nueva conversación creada (ID: ${result.insertId})`);
            return newConversation[0];
        }
    } catch (error) {
        console.error('✗ Error en getOrCreateConversation:', error.message);
        throw error;
    } finally {
        connection.release();
    }
}

// Función para obtener el historial de mensajes de un contacto
async function getContactMessages(contactId, limit = 10) {
    const connection = await pool.getConnection();
    try {
        // Usar query en lugar de execute para LIMIT (MySQL no soporta LIMIT con placeholders en execute)
        const [rows] = await connection.query(
            `SELECT * FROM messages WHERE contact_id = ? ORDER BY created_at DESC LIMIT ${parseInt(limit)}`,
            [contactId]
        );
        console.log(`✓ Obtenidos ${rows.length} mensajes del contacto ${contactId}`);
        return rows.reverse(); // Ordenar cronológicamente (más antiguo primero)
    } catch (error) {
        console.error('✗ Error en getContactMessages:', error.message);
        return [];
    } finally {
        connection.release();
    }
}

// Función para obtener todos los contactos
async function getAllContacts(limit = 100) {
    const connection = await pool.getConnection();
    try {
        const [rows] = await connection.execute(
            'SELECT * FROM contacts ORDER BY last_contact_at DESC LIMIT ?',
            [limit]
        );
        return rows;
    } catch (error) {
        console.error('✗ Error en getAllContacts:', error.message);
        return [];
    } finally {
        connection.release();
    }
}

// Función para actualizar el nombre de un contacto
async function updateContactName(contactId, name) {
    const connection = await pool.getConnection();
    try {
        await connection.execute(
            'UPDATE contacts SET name = ?, updated_at = NOW() WHERE id = ?',
            [name, contactId]
        );
        return true;
    } catch (error) {
        console.error('✗ Error en updateContactName:', error.message);
        return false;
    } finally {
        connection.release();
    }
}

// Función para probar la conexión
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        console.log('✓ Conexión a MySQL establecida correctamente');
        return true;
    } catch (error) {
        console.error('✗ Error al conectar con MySQL:', error.message);
        return false;
    }
}

// Cerrar el pool al terminar la aplicación
process.on('SIGINT', async () => {
    await pool.end();
    console.log('Conexión a MySQL cerrada');
    process.exit(0);
});

module.exports = {
    getOrCreateContact,
    saveMessage,
    getOrCreateConversation,
    getContactMessages,
    getAllContacts,
    updateContactName,
    testConnection
};
