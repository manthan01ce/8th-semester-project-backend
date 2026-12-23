const { google } = require('googleapis');
const fs = require('fs');
require('dotenv').config();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

oauth2Client.setCredentials({
  refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
});

const drive = google.drive({ version: 'v3', auth: oauth2Client });

async function uploadToDrive(filePath, fileName) {
  const response = await drive.files.create({
    requestBody: {
      name: fileName,
      mimeType: 'application/sql',
    },
    media: {
      mimeType: 'application/sql',
      body: fs.createReadStream(filePath),
    },
  });

  return response.data;
}

module.exports = uploadToDrive;
