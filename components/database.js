require('dotenv').config();
const mysql = require('mysql2/promise');

// Configuración de la base de datos desde la cadena de conexión
const connectionString = process.env.DB_CONNECTION_STRING || 
    "Server=MYSQL1001.site4now.net;Database=db_ab699f_message;Uid=ab699f_message;Pwd=Angel122";

// Parsear la cadena de conexión
function parseConnectionString(connStr) {
    const config = {};
    connStr.split(';').forEach(part => {
        const [key, value] = part.split('=');
        if (key && value) {
            switch(key.trim().toLowerCase()) {
                case 'server':
                    config.host = value.trim();
                    break;
                case 'database':
                    config.database = value.trim();
                    break;
                case 'uid':
                case 'user id':
                    config.user = value.trim();
                    break;
                case 'pwd':
                case 'password':
                    config.password = value.trim();
                    break;
            }
        }
    });
    
    // Configuración adicional para MySQL
    config.waitForConnections = true;
    config.connectionLimit = 10;
    config.queueLimit = 0;
    config.charset = 'utf8mb4';
    config.timezone = 'Z';
    
    return config;
}

const dbConfig = parseConnectionString(connectionString);

// Pool de conexiones
const pool = mysql.createPool(dbConfig);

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
            return newContact[0];
        }
    } catch (error) {
        console.error('Error en getOrCreateContact:', error);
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
            messageSid,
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

        return result.insertId;
    } catch (error) {
        console.error('Error en saveMessage:', error);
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
            return newConversation[0];
        }
    } catch (error) {
        console.error('Error en getOrCreateConversation:', error);
        throw error;
    } finally {
        connection.release();
    }
}

// Función para obtener el historial de mensajes de un contacto
async function getContactMessages(contactId, limit = 50) {
    const connection = await pool.getConnection();
    try {
        const [rows] = await connection.execute(
            'SELECT * FROM messages WHERE contact_id = ? ORDER BY created_at DESC LIMIT ?',
            [contactId, limit]
        );
        return rows.reverse(); // Ordenar cronológicamente
    } catch (error) {
        console.error('Error en getContactMessages:', error);
        throw error;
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
        console.error('Error en getAllContacts:', error);
        throw error;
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
        console.error('Error en updateContactName:', error);
        throw error;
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
