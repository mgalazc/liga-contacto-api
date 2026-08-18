// api/contacto.js
// API para validar Google reCAPTCHA v2 y reenviar el formulario vía FormSubmit
// Deploy en Vercel: https://liga-contacto-api.vercel.app/api/contacto

export default async function handler(req, res) {
  // Headers CORS para todas las respuestas
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  // Responder al preflight request (OPTIONS) que envía el navegador
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  // Solo permitir POST
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Método no permitido.' });
  }

  try {
    const { nombre, correo, motivo, mensaje, 'g-recaptcha-response': recaptchaToken } = req.body || {};

    // 1. Validar que lleguen los campos obligatorios
    if (!nombre || !correo || !motivo || !mensaje) {
      return res.status(400).json({ success: false, error: 'Faltan campos obligatorios.' });
    }

    // 2. Validar que el token de reCAPTCHA esté presente
    if (!recaptchaToken) {
      return res.status(400).json({ success: false, error: 'Captcha no completado.' });
    }

    // 3. Verificar el token con la Secret Key en el servidor de Google
    const secretKey = process.env.RECAPTCHA_SECRET_KEY;
    if (!secretKey) {
      console.error('RECAPTCHA_SECRET_KEY no está definida en variables de entorno de Vercel');
      return res.status(500).json({ success: false, error: 'Error de configuración del servidor.' });
    }

    const verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';
    const verifyRes = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${secretKey}&response=${recaptchaToken}`
    });

    const verifyData = await verifyRes.json();

    if (!verifyData.success) {
      return res.status(400).json({
        success: false,
        error: 'Verificación de captcha fallida.',
        details: verifyData['error-codes'] || []
      });
    }

    // 4. Reenviar el correo a través de FormSubmit
    const contactEmail = process.env.CONTACT_EMAIL || 'contacto@ligavirtualchile.cl';
    const formsubmitRes = await fetch(`https://formsubmit.co/ajax/${contactEmail}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        nombre,
        correo,
        motivo,
        mensaje,
        _subject: `Nuevo mensaje de contacto - ${motivo}`,
        _template: 'table'
      })
    });

    if (!formsubmitRes.ok) {
      const errText = await formsubmitRes.text();
      console.error('FormSubmit error:', errText);
      return res.status(502).json({ success: false, error: 'No se pudo enviar el correo.' });
    }

    return res.status(200).json({ success: true, message: 'Mensaje enviado correctamente.' });
  } catch (error) {
    console.error('Error en /api/contacto:', error);
    return res.status(500).json({ success: false, error: 'Error interno del servidor.' });
  }
}
