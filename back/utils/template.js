const escapeHtml = (v = "") =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const template = (code, name, subject) => {
  const isLink = /^https?:\/\//.test(String(code));
  const codeHtml = isLink
    ? `<a href="${escapeHtml(code)}" style="color:#2F5BEA;text-decoration:none;word-break:break-all;">${escapeHtml(code)}</a>`
    : escapeHtml(code);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${escapeHtml(subject)}</title>
  <style>
    body { margin:0; padding:0; width:100%; -webkit-text-size-adjust:100%; }
    table { border-collapse:collapse; }
    @media only screen and (max-width:620px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .code { font-size:26px !important; letter-spacing:6px !important; }
    }
    @media (prefers-color-scheme: dark) {
      .bg { background:#0E131C !important; }
      .card { background:#161C28 !important; border-color:#242D3E !important; }
      .heading, .code { color:#F1F4FA !important; }
      .code-box { background:#1E2635 !important; border-color:#2A3446 !important; }
      .text { color:#B4BDCE !important; }
    }
  </style>
</head>
<body class="bg" style="margin:0;padding:0;background:#EEF1F6;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#EEF1F6;">
    Your verification code is ${codeHtml}. It expires in 10 minutes.
  </div>

  <table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF1F6;">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="container" width="560" cellpadding="0" cellspacing="0" border="0" style="width:560px;max-width:560px;">

          <tr>
            <td class="px heading" style="padding:0 8px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:-0.2px;color:#141B2B;">
              <span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#2F5BEA;margin-right:8px;"></span>Ecommerce
            </td>
          </tr>

          <tr>
            <td class="card" style="background:#FFFFFF;border:1px solid #E3E8F0;border-top:4px solid #2F5BEA;border-radius:14px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="px" style="padding:40px 44px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">

                    <h1 class="heading" style="margin:0 0 20px;font-size:26px;line-height:34px;font-weight:700;letter-spacing:-0.4px;color:#141B2B;">${escapeHtml(subject)}</h1>

                    <p class="text" style="margin:0 0 16px;font-size:16px;line-height:26px;color:#3B4556;">Hi ${escapeHtml(name)},</p>
                    <p class="text" style="margin:0 0 24px;font-size:16px;line-height:26px;color:#3B4556;">Enter the code below to continue. It expires in 10 minutes.</p>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
                      <tr>
                        <td align="center" class="code-box" style="background:#F2F5FA;border:1px solid #E1E7F0;border-radius:10px;padding:22px 16px;">
                          <span class="code" style="font-family:'SF Mono',Menlo,Consolas,monospace;font-size:32px;line-height:36px;font-weight:700;letter-spacing:8px;color:#141B2B;">${codeHtml}</span>
                        </td>
                      </tr>
                    </table>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td class="text" style="border-top:1px solid #E6EBF2;padding-top:20px;font-size:14px;line-height:22px;color:#7A8499;">
                          If you didn't request this, you can safely ignore this email. Never share this code with anyone.
                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="px text" style="padding:24px 8px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:19px;color:#8A94A8;text-align:center;">
              &copy; ${new Date().getFullYear()} Ecommerce. All rights reserved.
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>`;
};

module.exports = template;
