const nodemailer = require('nodemailer');
const crypto = require('crypto');

const { EMAIL_USER, EMAIL_PASS, EMAIL_TO } = process.env;

let transporter = null;
if (EMAIL_USER && EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'Gmail',
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });
} else {
  console.warn('EMAIL_USER/EMAIL_PASS not set - expiry notification emails are disabled.');
}

const sendExpiryNotification = async (message) => {
  if (!transporter) {
    console.log('Skipping expiry notification email (email not configured).');
    return;
  }
  const timestamp = new Date().toISOString();
  const mailOptions = {
    from: EMAIL_USER,
    to: EMAIL_TO || EMAIL_USER,
    subject: `Vaccine Expiry Alert - ${timestamp}`,
    messageId: `<${crypto.randomBytes(16).toString('hex')}@vetcare.local>`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; padding: 20px;">
        <div style="padding: 20px; background-color: #fff;">
          <h1 style="color: #ff6347; text-align: center;">Stock Expiry Alert</h1>
          <p style="font-size: 16px; line-height: 1.6;">Dear Doctor,</p>
          <p style="font-size: 16px; line-height: 1.6;">${message}</p>
          <p style="font-size: 16px; line-height: 1.6;">
            Please take necessary action to avoid the shortage/wastage of stock.
          </p>
          <p>Regards,<br/>VetCare</p>
        </div>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

module.exports = { sendExpiryNotification };
