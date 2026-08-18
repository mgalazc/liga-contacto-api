# liga-contacto-api

API en Vercel que valida Google reCAPTCHA v2 y reenvía el formulario de contacto de ligavirtualchile.cl vía FormSubmit.

## Endpoint

```
POST https://liga-contacto-api.vercel.app/api/contacto
```

## Variables de entorno (configurar en Vercel Dashboard)

| Variable | Descripción |
|----------|-------------|
| `RECAPTCHA_SECRET_KEY` | Secret Key de Google reCAPTCHA v2 |
| `CONTACT_EMAIL` | (Opcional) Correo destino. Por defecto: `contacto@ligavirtualchile.cl` |

## Deploy

1. Subir este repo a GitHub
2. https://vercel.com/new → importar el repo
3. Vercel detecta automáticamente la estructura `/api`
4. Click en "Deploy"
5. En Settings → Environment Variables, agregar `RECAPTCHA_SECRET_KEY`
6. Redeploy

## Flujo

```mermaid
flowchart LR
    A[Formulario en ligavirtualchile.cl] --> B[POST /api/contacto en Vercel]
    B --> C[Valida token con Google reCAPTCHA]
    C -- success: true --> D[Reenvía vía FormSubmit]
    D --> E[Correo a contacto@ligavirtualchile.cl]
    C -- success: false --> F[Error: captcha inválido]
```
