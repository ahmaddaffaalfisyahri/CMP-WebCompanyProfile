const nodemailer = require('nodemailer');

const singleEmail = /^[^\s@,;<>"\\]+@[^\s@,;<>"\\]+\.[^\s@,;<>"\\]+$/;

function isEmailAddress(value) {
    return typeof value === 'string' && value.length <= 254 && singleEmail.test(value);
}

const host = process.env.CMP_SMTP_HOST?.trim();
const port = Number(process.env.CMP_SMTP_PORT || 465);
const user = process.env.CMP_SMTP_USER?.trim();
const pass = process.env.CMP_SMTP_PASS;
const from = process.env.CMP_MAIL_FROM?.trim() || user;
const to = process.env.CMP_MAIL_TO?.trim() || 'info@ciptamajupersada.com';
const secure = process.env.CMP_SMTP_SECURE === undefined ? port === 465 : process.env.CMP_SMTP_SECURE === 'true';

const transport = host && user && pass && isEmailAddress(from) && isEmailAddress(to) && Number.isInteger(port) && port > 0 && port < 65536
    ? nodemailer.createTransport({
        host, port, secure, requireTLS: !secure, auth: { user, pass },
        connectionTimeout: 7000, greetingTimeout: 7000, socketTimeout: 12000, dnsTimeout: 7000,
        disableFileAccess: true, disableUrlAccess: true, maxRecipients: 1,
    })
    : null;

async function sendEmail(id, fields) {
    const result = await transport.sendMail({
        from: { name: 'Website CMP', address: from },
        messageId: `<${id}@ciptamajupersada.com>`,
        ...fields,
    });
    if (!result.accepted?.length) throw new Error('SMTP recipient was not accepted');
}

async function sendContactEmail(message) {
    const lines = [
        'Ada pesan baru dari formulir kontak CMP.', '',
        `Nama: ${message.name}`,
        `Email: ${message.email}`,
        `Telepon: ${message.phone}`,
        `Subjek: ${message.subject}`, '', message.message, '',
        'Buka pesan di panel admin CMP:', 'https://ciptamajupersada.com/admin',
    ];
    await sendEmail(message.id, {
        to,
        replyTo: { address: message.email },
        subject: 'Pesan baru dari website CMP',
        text: lines.join('\n'),
    });
}

function sendReplyEmail(message, reply) {
    return sendEmail(`reply_${reply.id}`, {
        to: message.email,
        replyTo: { address: to },
        subject: reply.subject,
        text: reply.text,
    });
}

module.exports = { isEmailAddress, emailConfigured: Boolean(transport), sendContactEmail, sendReplyEmail };
