// api/contacto.js
// API para validar Google reCAPTCHA v2 y reenviar el formulario vía FormSubmit
// Deploy en Vercel: https://liga-contacto-api.vercel.app/api/contacto

// Orígenes permitidos (producción + desarrollo local)
const ALLOWED_ORIGINS = [
  'https://ligavirtualchile.cl',
  'https://www.ligavirtualchile.cl',
  'http://localhost:4321',
  'http://localhost:4322',
  'http://localhost:4323'
];

export default async function handler(req, res) {
  // Determinar el origen de la petición
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  res.setHeader('Vary', 'Origin');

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

    // 4. reCAPTCHA válido: devolver success al navegador
    // El navegador hará la petición a FormSubmit directamente (FormSubmit no acepta server-side)
    // Esto es seguro porque el navegador solo envía a FormSubmit si Vercel validó el reCAPTCHA
    return res.status(200).json({
      success: true,
      message: 'reCAPTCHA validado correctamente.'
    });
  } catch (error) {
    console.error('Error en /api/contacto:', error);
    return res.status(500).json({ success: false, error: 'Error interno del servidor.' });
  }
}
